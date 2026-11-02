const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { patchToolCardSource, TOOL_CARD_SOURCE_MARKER } = require('../lib/tool-card-source');
const { translateDomFixture } = require('./helpers/localization-fixtures');
const rows = require('./fixtures/tool-card-states');
const source = fs.readFileSync(path.join(__dirname, 'fixtures/tool-card-source.txt'), 'utf8');

function runtime(code) {
    const A = {
        createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
        Fragment: 'fragment', useState: value => [value, () => {}], useCallback: fn => fn, useEffect: () => {},
    };
    const context = { A, aZ: () => () => true, QY: status => status === 'RUNNING',
        J: { CortexStepStatus: Object.fromEntries(['WAITING', 'RUNNING', 'CANCELED', 'ERROR', 'DONE'].map(x => [x, x])) },
        Hi: (...parts) => parts.join(' '), vZ: ({ text }) => text,
        bC: () => ({ renderers: { runCommand: { outputDisplay: () => null, commandLineDisplay: () => null } } }),
        oq: () => ({}), jg: value => !value?.trim(), wE: () => ({ openUrlInSystemBrowser() {} }),
    };
    for (const [, name] of code.matchAll(/A\.createElement\((\w+)[,)]/g)) {
        if (!(name in context)) context[name] = name;
    }
    vm.runInNewContext(code + ';globalThis.result={registry:toolCardRegistry,title:wZ,untouched};', context);
    return context.result;
}

function expand(element) {
    if (element == null || element === false) return null;
    if (typeof element !== 'object') return element;
    if (typeof element.type === 'function') return expand(element.type(element.props));
    return { ...element, props: { ...element.props, children: element.props.children.map(expand) } };
}

function walk(element, visit) {
    if (!element || typeof element !== 'object') return;
    visit(element);
    for (const child of element.props.children) walk(child, visit);
}
function text(element) {
    return element == null ? '' : typeof element !== 'object' ? String(element) : element.props.children.map(text).join('');
}

function assertDomDoesNotRewrite(tree) {
    translateDomFixture({ sourceText: '', sourceTitle: '', exercise({ target, FakeElement, dispatch }) {
        let writes = 0;
        function build(value, parent) {
            if (value == null) return null;
            if (typeof value !== 'object') {
                let stored = String(value);
                return { nodeType: 3, parentElement: parent, parentNode: parent,
                    get nodeValue() { return stored; }, set nodeValue(next) { if (next !== stored) writes++; stored = next; } };
            }
            const attrs = Object.fromEntries(Object.entries(value.props).filter(([key, val]) => key !== 'children' && typeof val === 'string'));
            const node = new FakeElement(String(value.type).toUpperCase(), attrs);
            const setAttribute = node.setAttribute.bind(node);
            node.setAttribute = (key, val) => { if (node.getAttribute(key) !== val) writes++; setAttribute(key, val); };
            node.parentElement = node.parentNode = parent;
            node.childNodes = value.props.children.map(child => build(child, node)).filter(Boolean);
            return node;
        }
        const root = build(tree, target);
        target.childNodes = [root];
        dispatch([{ type: 'childList', target, addedNodes: [root] }]);
        assert.equal(root.textContent, text(tree));
        assert.equal(writes, 0, 'DOM fallback must not rewrite controlled UI or raw payload');
    } });
}

test('source entry validates the complete scope and rejects missing, duplicate and mixed patch states', () => {
    const patched = patchToolCardSource(source);
    assert.equal(source.includes(TOOL_CARD_SOURCE_MARKER), false);
    assert.equal(patched.split(TOOL_CARD_SOURCE_MARKER).length - 1, 1);
    new vm.Script(patched);
    assert.equal(patchToolCardSource(patched), patched);
    assert.throws(() => patchToolCardSource(null), /must be a string/);
    assert.throws(() => patchToolCardSource(source.replace('Moving Mouse in Browser', 'Moving pointer')), /anchors/);
    assert.throws(() => patchToolCardSource(source + source), /anchors/);
    assert.throws(() => patchToolCardSource(source + '(wZ,{prefix:"Run",tooltipText:h'), /anchors/);
    assert.throws(() => patchToolCardSource(patched.replace('已在浏览器中移动鼠标', 'Moved Mouse in Browser')), /anchors/);
    const originalRuntime = runtime(source), patchedRuntime = runtime(patched);
    assert.equal(JSON.stringify(patchedRuntime.untouched), JSON.stringify(originalRuntime.untouched));
});

test('unowned title calls and running command-status outputs keep their previous behavior', () => {
    const original = runtime(source), patched = runtime(patchToolCardSource(source));
    for (const props of [
        { prefix: 'Run', content: 'Moving Mouse in Browser', tooltipText: 'Read' },
        { customTitle: 'Read' },
        { customTitle: { type: 'button', props: { children: ['Open'] } } },
        { prefix: 'Unknown', content: { type: 'button', props: { children: ['Open'] } }, progressMessage: 'Read' },
    ]) assert.equal(JSON.stringify(expand(patched.title(props))), JSON.stringify(expand(original.title(props))));
    for (const waitDurationSeconds of [0, 7]) {
        const input = { step: { waitDurationSeconds }, status: 'RUNNING' };
        assert.equal(JSON.stringify(expand(patched.registry.commandStatus.renderer(input))), JSON.stringify(expand(original.registry.commandStatus.renderer(input))));
    }
    const input = { step: { userRejected: true, commandLine: 'Read' }, status: 'ERROR' };
    assert.equal(text(expand(patched.registry.runCommand.renderer(input).props.title)), text(expand(original.registry.runCommand.renderer(input).props.title)));
});

test('actual frozen renderer excerpts route all 21 states and preserve raw title data', () => {
    const original = runtime(source), patched = runtime(patchToolCardSource(source));
    for (const row of rows) {
        const input = { step: row.step, status: row.state, metadata: row.meta };
        const before = JSON.stringify(input);
        const rawTitle = expand(original.registry[row.tool].renderer(input).props.title);
        const title = expand(patched.registry[row.tool].renderer(input).props.title);
        assert.equal(JSON.stringify(input), before);
        assert.equal(text(title), row.en ? text(rawTitle).replace(row.en, row.zh) : text(rawTitle), row.tool + '/' + row.state);
        const rawAttributes = [], attributes = [];
        walk(rawTitle, node => { if (node.props.title !== undefined) rawAttributes.push(node.props.title); });
        walk(title, node => { if (node.props.title !== undefined) attributes.push(node.props.title); });
        assert.deepEqual(attributes, rawAttributes.map(value => row.field === 'content' ? row.zh : value));
        assert.equal(title.props['data-ag-localization-skip'], undefined, 'whole title is never skipped');
        assertDomDoesNotRewrite(title);
    }
});

test('raw title attribute gate preserves only title while mixed JSX controls still translate', () => {
    const { title: render } = runtime(patchToolCardSource(source));
    const tree = expand(render({ __agToolCard: 1, tooltipText: 'Read', content: { type: 'button', props: { children: ['Open'] } } }));
    const content = tree.props.children[1];
    assert.equal(content.props['data-ag-tool-card-raw-title'], 'true');
    assert.equal(content.props['data-ag-localization-skip'], undefined);
    const result = translateDomFixture({ sourceText: 'Open', sourceTitle: 'Read',
        targetAttributes: { 'data-ag-tool-card-raw-title': 'true', 'aria-label': 'Open' },
        exercise({ target }) { assert.equal(target.getAttribute('aria-label'), '打开'); } });
    assert.equal(result.title, 'Read');
    assert.equal(result.text, '打开');
    for (const marker of [undefined, '', 'false', 'TRUE']) {
        assert.notEqual(translateDomFixture({ sourceTitle: 'Read', targetAttributes: marker === undefined ? {} : { 'data-ag-tool-card-raw-title': marker } }).title, 'Read');
    }
});

test('optional frozen complete source parses and patches idempotently', { skip: !process.env.AG_TOOL_CARD_FROZEN_SOURCE }, () => {
    const bytes = fs.readFileSync(process.env.AG_TOOL_CARD_FROZEN_SOURCE);
    const full = process.env.AG_TOOL_CARD_FROZEN_SOURCE.endsWith('.gz') ? require('node:zlib').gunzipSync(bytes).toString() : bytes.toString();
    const patched = patchToolCardSource(full);
    new vm.Script(patched);
    assert.equal(patchToolCardSource(patched), patched);
});
