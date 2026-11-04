const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { generateJs } = require('../lib/renderer');

function runtime() {
    const reads = { attributes: 0, textContent: 0, childNodes: 0 };
    class Element {
        constructor(tagName = 'DIV', attrs = {}) {
            this.nodeType = 1; this.tagName = tagName;
            this.attrs = { ...attrs }; this.className = attrs.class || '';
            this.nodes = []; this.parentElement = this.parentNode = null;
        }
        get childNodes() { reads.childNodes++; return this.nodes; }
        get textContent() {
            reads.textContent++;
            return this.nodes.map(n => n.nodeType === 3 ? n.nodeValue : n.textContent).join('');
        }
        set textContent(value) { this.nodes = [text(value, this)]; }
        getAttribute(name) { reads.attributes++; return this.attrs[name] ?? null; }
        setAttribute(name, value) { this.attrs[name] = value; if (name === 'class') this.className = value; }
        querySelector() { return null; }
        attachShadow() { return { nodeType: 11, host: this, childNodes: [] }; }
    }
    const text = (value, parent) => ({ nodeType: 3, nodeValue: value, parentElement: parent, parentNode: parent });
    const append = (parent, child) => { parent.nodes.push(child); child.parentElement = child.parentNode = parent; return child; };
    const source = generateJs().replace('    const obsOpts = {', `
    globalThis.guardApi={skip:isInLocalizationSkipZone,blocked:isInBlockedZone,fastpick:translateFastpickShowMoreElement,
        cache:typeof withLocalizationGuardCache==='function'?withLocalizationGuardCache:null};
    const obsOpts = {`);
    const context = { Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 }, Element,
        document: { readyState: 'loading', addEventListener() {} },
        window: { addEventListener() {} }, MutationObserver: class { observe() {} }, setTimeout() {}, console };
    vm.runInNewContext(source, context);
    return { ...context.guardApi, Element, text, append, reads, reset() { for (const k of Object.keys(reads)) reads[k] = 0; } };
}

test('guard cache shares skip modes only within one synchronous batch and restores after exceptions', () => {
    const r = runtime(), root = new r.Element(), target = r.append(root, new r.Element());
    assert.equal(typeof r.cache, 'function');
    r.reset();
    r.cache(() => {
        for (let i = 0; i < 10; i++) { assert.equal(r.skip(target, true), false); assert.equal(r.skip(target), false); }
        const before = r.reads.attributes;
        assert.throws(() => r.cache(() => { assert.equal(r.skip(target), false); throw Error('nested'); }), /nested/);
        assert.equal(r.skip(target), false);
        assert.equal(r.reads.attributes, before);
    });
    assert.ok(r.reads.attributes < 60, JSON.stringify(r.reads));
    root.setAttribute('data-testid', 'user-input-step');
    r.cache(() => { assert.equal(r.skip(target, true), false); assert.equal(r.skip(target), true); });
    root.setAttribute('data-ag-localization-skip', '');
    assert.throws(() => r.cache(() => { assert.equal(r.skip(target, true), true); throw Error('stop'); }), /stop/);
    const safe = new r.Element();
    target.parentElement = target.parentNode = safe;
    assert.equal(r.skip(target), false);
    r.cache(() => assert.equal(r.skip(target), false));
    safe.setAttribute('data-ag-localization-skip', '');
    r.cache(() => assert.equal(r.skip(target, true), true));
});

test('ordinary large containers avoid aggregated textContent while full Show N more templates still qualify', () => {
    const r = runtime(), root = new r.Element('CODE'), target = r.append(root, new r.Element());
    target.nodes.push(r.text('Ordinary output '.repeat(10000), target));
    r.reset();
    assert.equal(r.blocked(target), true);
    assert.equal(r.fastpick(target), false);
    assert.equal(r.reads.textContent, 0, 'nonmatching prefix must not aggregate a large subtree');
    for (const label of ['Show 3 more...', '  sHoW\n' + '9'.repeat(1000) + '\tmore…  ']) {
        const button = new r.Element();
        button.nodes = [r.text(label.slice(0, 2), button), r.text(label.slice(2), button)];
        const blocked = new r.Element('CODE'); r.append(blocked, button);
        assert.equal(r.blocked(button), false);
        assert.equal(r.fastpick(button), true);
        assert.match(button.textContent, /再显示 \d+ 项\.\.\./);
        button.nodes = [r.text('Show something else', button)];
        assert.equal(r.blocked(button), true);
    }
    const changing = r.append(new r.Element('CODE'), new r.Element());
    changing.nodes = [r.text('Show 2 more...', changing)];
    if (r.cache) r.cache(() => {
        assert.equal(r.blocked(changing), false);
        assert.equal(r.fastpick(changing), true);
        assert.equal(r.blocked(changing), true, 'self-written translated text must not leave a stale blocked exception');
        changing.nodes = [r.text('Show 8 more...', changing)];
        assert.equal(r.blocked(changing), false, 'same-batch text replacement must be rechecked');
    });
});

test('guard results retain input-relative depth, Shadow hosts and content safety boundaries', () => {
    const r = runtime();
    const check = callback => typeof r.cache === 'function' ? r.cache(callback) : callback();
    check(() => {
        const code = new r.Element('CODE'); let deepest = code;
        for (let i = 0; i < 12; i++) deepest = r.append(deepest, new r.Element());
        assert.equal(r.blocked(deepest), false);
        assert.equal(r.blocked(deepest.parentElement), true);
        for (const attrs of [{ 'data-resource-name': '' }, { 'data-resource-uri': '' }, { 'data-testid': 'comment-card-text' },
            { 'data-ag-localization-skip': '' }, { contenteditable: 'true' }, { class: 'explorer-folders-view' }]) {
            const host = new r.Element('DIV', attrs), shadow = host.attachShadow();
            const leaf = r.text('Read', null); leaf.parentNode = shadow;
            assert.equal(r.skip(leaf), true);
        }
        const editor = new r.Element('DIV', { contenteditable: 'true' });
        assert.equal(r.skip(editor), false);
        assert.equal(r.skip(r.text('Read', editor)), true);
        const identified = new r.Element('CODE', { id: 'fastpick-show-more-1' });
        assert.equal(r.blocked(identified), false);
        const noId = r.append(new r.Element('CODE'), new r.Element());
        noId.nodes = [r.text('Show 7 more...', noId)];
        assert.equal(r.blocked(noId), false);
    });
});
