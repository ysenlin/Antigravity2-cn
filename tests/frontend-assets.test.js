const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { patchFrontendHostSource, markNativeFrontend } = require('../lib/frontend-assets');

test('frontend host hooks require unique anchors and remain byte-identical on reinstall', () => {
    const original = 'before();\r\nregister();\r\nafter();\r\n';
    const patched = patchFrontendHostSource(original, 'register();', 'native();', 'test');
    assert.equal(patchFrontendHostSource(patched, 'register();', 'native();', 'test'), patched);
    assert.equal(patchFrontendHostSource(patched, 'register();', null, 'test'), original);
    assert.throws(() => patchFrontendHostSource(original + 'register();', 'register();', 'native();', 'test'), /unique/i);
    assert.throws(() => patchFrontendHostSource('missing();', 'register();', 'native();', 'test'), /unique/i);
    assert.throws(() => patchFrontendHostSource(patched.replace(' END --- */', ''), 'register();', 'native();', 'test'), /marker/i);
});

test('native source announces its exact content identity after successful application execution', () => {
    const input = 'globalThis.called = true;';
    const { source, nativeId, sourceSha256 } = markNativeFrontend(input);
    let seen;
    const context = { document: { documentElement: { setAttribute(name, value) { seen = { name, value }; } } } };
    vm.runInNewContext(source, context);
    assert.equal(context.called, true);
    assert.deepEqual(seen, { name: 'data-ag-cn-native-frontend', value: nativeId });
    assert.match(nativeId, /^[a-f0-9]{64}$/);
    assert.match(sourceSha256, /^[a-f0-9]{64}$/);
    assert.notEqual(nativeId, sourceSha256);
    assert.equal(markNativeFrontend(input).source, source);
    assert.throws(() => markNativeFrontend(''), /empty/i);
});

test('an application script that throws never suppresses the compatibility engine', () => {
    let marked = false;
    const { source } = markNativeFrontend('throw new Error("application stopped");');
    assert.throws(() => vm.runInNewContext(source, {
        document: { documentElement: { setAttribute() { marked = true; } } },
    }), /application stopped/);
    assert.equal(marked, false);
});
