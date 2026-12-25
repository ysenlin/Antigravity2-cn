const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { generateLocalizationScript } = require('./helpers/localization-fixtures');
const { createMissingTranslationAudit } = require('../lib/runtime-audit');

test('runtime collection is opt-in, bounded, preserves sources and excludes sensitive identifiers', () => {
    const audit = createMissingTranslationAudit(2);
    audit.record('Unknown UI message', 'text');
    assert.equal(audit.dump().items.length, 0);
    audit.setEnabled(true);
    audit.record('Unknown UI message', 'text');
    audit.record('Unknown UI message', 'title');
    audit.record('Unknown blocked UI', 'text', 'blocked');
    for (const text of ['https://example.com', 'Error at /Users/example/private.txt', 'Contact private@example.com', 'C:\\private\\data', 'Permissions;Appearance;Models', 'General;Appearance;Project 4K;Notifications;Models;Customizations;Developer']) audit.record(text, 'text');
    assert.equal(audit.dump().items.length, 1);
    assert.deepEqual(audit.dump().items[0].sources, ['text', 'title']);
    audit.setEnabled(true, { includeBlocked: true });
    audit.record('Unknown blocked UI', 'text', 'blocked');
    audit.record('Overflow message', 'text');
    assert.equal(audit.dump().items.length, 2);
    assert.equal(audit.dump().truncated, true);
    assert.equal(audit.dump().items[1].category, 'blocked');
    audit.setEnabled(false);
    assert.equal(audit.dump().items.length, 0);
});

function rendererFixture() {
    class Element {
        constructor(tagName = 'DIV', attrs = {}) {
            Object.assign(this, { nodeType: 1, tagName, className: '', childNodes: [], parentElement: null, parentNode: null, shadowRoot: null });
            this.attributes = new Map(Object.entries(attrs));
        }
        getAttribute(name) { return this.attributes.get(name) ?? null; }
        setAttribute(name, value) { this.attributes.set(name, value); }
        getAttributeNames() { return [...this.attributes.keys()]; }
    }
    const body = new Element('BODY');
    const button = new Element('BUTTON', { 'data-tooltip-custom-label': 'Unknown initial tooltip', 'data-tooltip-id': 'Stop Execution', 'data-tooltip-place': 'top' });
    button.parentElement = button.parentNode = body;
    body.childNodes.push(button);
    const observed = [];
    let callback;
    class Notification { constructor(title, options) { this.title = title; this.options = options; } }
    const window = { Notification, addEventListener() {} };
    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 }, Element,
        MutationObserver: class { constructor(cb) { callback = cb; } observe(node, options) { observed.push(options); } },
        document: { body, documentElement: body, readyState: 'complete', addEventListener() {} },
        window, console, setTimeout: () => 0,
    });
    const mutate = mutation => {
        const filter = observed[0].attributeFilter;
        if (mutation.type !== 'attributes' || !filter || filter.includes(mutation.attributeName)) callback([mutation]);
    };
    return { window, button, body, Element, mutate };
}

test('observes arbitrary data-tooltip suffixes and collects notification misses only when enabled', () => {
    const f = rendererFixture();
    assert.equal(JSON.parse(f.window.__dumpMissingTranslations()).items.length, 0);
    assert.equal(f.button.getAttribute('data-tooltip-id'), 'Stop Execution', 'tooltip linkage IDs are machine-readable');
    assert.equal(f.button.getAttribute('data-tooltip-place'), 'top');
    f.button.setAttribute('data-tooltip-custom-label', 'Stop Execution');
    f.mutate({ type: 'attributes', target: f.button, attributeName: 'data-tooltip-custom-label' });
    assert.equal(f.button.getAttribute('data-tooltip-custom-label'), '停止执行');
    f.window.__setLocalizationAuditEnabled(true);
    f.button.setAttribute('data-tooltip-custom-label', 'Unknown updated tooltip');
    f.mutate({ type: 'attributes', target: f.button, attributeName: 'data-tooltip-custom-label' });
    const options = { body: 'Unknown notification body', tag: 'keep-original-tag' };
    const notification = new f.window.Notification('Unknown notification title', options);
    assert.equal(notification.options.body, options.body);
    assert.equal(notification.options.tag, options.tag);
    assert.equal(options.body, 'Unknown notification body');
    const guardedTitle = 'Running a completely unknown\n  background workflow';
    assert.equal(new f.window.Notification(guardedTitle).title, guardedTitle, 'guarded dynamic messages retain original whitespace');
    const items = JSON.parse(f.window.__dumpMissingTranslations()).items;
    assert.ok(items.some(item => item.sources.includes('data-tooltip-custom-label')));
    assert.ok(items.some(item => item.sources.includes('notification.title')));
    assert.ok(items.some(item => item.sources.includes('notification.body')));
    f.window.__setLocalizationAuditEnabled(true, { includeBlocked: true });
    const blocked = new f.Element('DIV', { title: 'Unknown blocked tooltip' });
    blocked.className = 'artifact-container';
    blocked.parentElement = blocked.parentNode = f.body;
    blocked.childNodes.push({ nodeType: 3, nodeValue: 'Unknown blocked label', parentElement: blocked });
    f.mutate({ type: 'childList', addedNodes: [blocked] });
    const blockedItems = JSON.parse(f.window.__dumpMissingTranslations()).items.filter(item => item.category === 'blocked');
    assert.equal(blockedItems.length, 2);
    assert.equal(blocked.getAttribute('title'), 'Unknown blocked tooltip');
    const user = new f.Element('DIV', { 'data-testid': 'user-input-step' });
    user.parentElement = f.body;
    const text = { nodeType: 3, nodeValue: 'Private user message never collected', parentElement: user };
    f.mutate({ type: 'characterData', target: text });
    assert.ok(!JSON.parse(f.window.__dumpMissingTranslations()).items.some(item => item.text === text.nodeValue));
});
