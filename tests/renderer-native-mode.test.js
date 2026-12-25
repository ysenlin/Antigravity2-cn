const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { generateJs } = require('../lib/renderer');

const nativeId = 'a'.repeat(64);

function run({ marker = nativeId, loading = false, nativeOnly = false } = {}) {
    let observers = 0;
    let timers = 0;
    let ready;
    const notifications = [];
    class Element {
        constructor() { this.nodeType = 1; this.tagName = 'BODY'; this.childNodes = []; this.style = {}; }
        getAttribute(name) { return name === 'data-ag-cn-native-frontend' ? marker : null; }
        getAttributeNames() { return []; }
        attachShadow() { return null; }
        get textContent() { return ''; }
    }
    const originalShadow = Element.prototype.attachShadow;
    const root = new Element();
    const text = { nodeType: 3, nodeValue: 'Settings', parentElement: root, parentNode: root };
    root.childNodes.push(text);
    const window = {
        addEventListener() {},
        Notification: class { constructor(title, options) { notifications.push({ title, options }); } },
    };
    vm.runInNewContext(generateJs(nativeId, { nativeOnly }), {
        Element, Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        MutationObserver: class { constructor() { observers++; } observe() {} },
        document: {
            body: root, documentElement: root, readyState: loading ? 'loading' : 'complete',
            addEventListener(type, callback) { if (type === 'DOMContentLoaded') ready = callback; },
        },
        window, console, setTimeout() { timers++; },
    });
    return {
        counts: () => ({ observers, timers, shadowPatched: Element.prototype.attachShadow !== originalShadow }),
        ready: () => ready?.(), setMarker(value) { marker = value; }, window, notifications, text,
    };
}

test('production preload script omits DOM observer/traversal/guard code, shrinks payload, and keeps notifications', () => {
    const productionJs = generateJs(nativeId);
    for (const forbidden of [
        'MutationObserver',
        'attachShadow',
        'function translateNode(',
        'function isInLocalizationSkipZone(',
        'function isInBlockedZone(',
        'withLocalizationTraversalBatch',
        'REPLACEMENT_ENTRIES_PLACEHOLDER',
    ]) {
        assert.equal(productionJs.includes(forbidden), false, `production preload must not include ${forbidden}`);
    }
    assert.ok(Buffer.byteLength(productionJs, 'utf8') < 650 * 1024, `expected slimmed preload bundle, got ${Buffer.byteLength(productionJs, 'utf8')} bytes`);
    for (const marker of [null, 'b'.repeat(64), nativeId]) {
        const fixture = run({ marker, loading: true });
        fixture.ready();
        assert.deepEqual(fixture.counts(), { observers: 0, timers: 0, shadowPatched: false });
        assert.equal(fixture.text.nodeValue, 'Settings');
        new fixture.window.Notification('Settings', { body: '3 plugins. Add bundle installs all of them.' });
        assert.equal(fixture.notifications[0].title, '设置');
        assert.equal(fixture.notifications[0].options.body, '3 个插件。添加插件包即可全部安装。');
        const unknown = 'Unexpected  notification';
        new fixture.window.Notification(unknown);
        assert.equal(fixture.notifications[1].title, unknown);
        // Exact bootstrap aliases translate, while non-exact wrapped strings must not be partially rewritten via longEntries.
        new fixture.window.Notification('Create a project on this computer or remotely.', {
            body: '(Create a project on this computer or remotely.)',
        });
        assert.equal(fixture.notifications[2].title, '在此计算机或远程创建项目。');
        assert.equal(fixture.notifications[2].options.body, '(Create a project on this computer or remotely.)');
    }
});

test('native mode refuses malformed source identities', () => {
    assert.throws(() => generateJs('not-a-source-identity'), /identity/i);
});
