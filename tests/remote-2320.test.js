const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const dictionary = require('../lib/dictionary');
const { RAW_SSH_DIALOG_FIELDS, localizeRemoteSshSource, remoteSshSurfaces } = require('../lib/remote-ssh');
const { findMissingRequiredInjectionSurfaces, inject2xBundles } = require('../lib/injections');

const sshPreload = `(() => {
    const asks = document.getElementById('asks');
    const text = document.getElementById('message');
    asks.textContent = \`\${label} asks:\`;
    text.textContent = message;
})();`;

test('localizes the SSH prompt label once and preserves the remote message', () => {
    const localized = localizeRemoteSshSource('sshPromptPreload.js', sshPreload);
    assert.equal(localizeRemoteSshSource('sshPromptPreload.js', localized), localized);
    const asks = {};
    const message = {};
    const label = 'demo <&> @SSH';
    const rawMessage = 'Continue';
    const document = { getElementById: id => id === 'asks' ? asks : message };
    vm.runInNewContext(localized, { document, label, message: rawMessage });
    assert.equal(asks.textContent, `${label} 请求输入：`);
    assert.equal(message.textContent, rawMessage);
});

test('SSH prompt localization refuses absent, duplicated and partial targets', () => {
    for (const source of [sshPreload.replace(' asks:', ' asked:'), sshPreload + sshPreload, sshPreload.replace(' asks:', ' 请求输入：')]) {
        assert.throws(() => localizeRemoteSshSource('sshPromptPreload.js', source), /SSH/);
    }
});

test('SSH surface discovery needs no dictionary and a missing translation aborts before packing', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-ssh-injection-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    fs.mkdirSync(path.join(root, 'dist'));
    const main = path.join(root, 'dist/main.js');
    fs.writeFileSync(main, '');
    const loader = t.mock.method(dictionary, 'loadDictionary', () => ({}));
    assert.deepEqual(remoteSshSurfaces(root), []);
    fs.writeFileSync(main, 'require("./remote/remoteManager");');
    const surfaces = remoteSshSurfaces(root);
    assert.ok(surfaces.includes('dist/remote/sshPromptPreload.js'));
    assert.ok(findMissingRequiredInjectionSurfaces(root).includes('dist/remote/sshPromptPreload.js'));
    assert.equal(loader.mock.callCount(), 0);
    fs.mkdirSync(path.join(root, 'dist/remote'));
    for (const file of surfaces) fs.writeFileSync(path.join(root, file), '');
    assert.equal(inject2xBundles(root), false);
    assert.equal(loader.mock.callCount(), 1);
    assert.equal(fs.existsSync(root), false);
});

test('the injected Electron dialog translates buttons without touching SSH challenge text', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-ssh-dialog-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    fs.mkdirSync(path.join(root, 'dist'));
    const main = path.join(root, 'dist/main.js');
    fs.writeFileSync(main, 'const gotTheLock = electron_1.app.requestSingleInstanceLock();\n');
    fs.writeFileSync(path.join(root, 'dist/preload.js'), '');
    assert.equal(inject2xBundles(root), true);
    const mainSource = fs.readFileSync(main, 'utf8');
    const wrapper = mainSource.slice(0, mainSource.indexOf('/* --- MAIN TRANSLATION END --- */'));
    const dialog = { showMessageBox: (parent, options) => ({ parent, options }) };
    vm.runInNewContext(wrapper, { require: () => ({ dialog }) });
    const marker = Symbol.for(RAW_SSH_DIALOG_FIELDS);
    const parent = {};
    const signal = new AbortController().signal;
    const result = dialog.showMessageBox(parent, {
        [marker]: ['detail'], message: 'Touch your security key', detail: 'Cancel',
        buttons: ['Cancel'], signal, defaultId: 0, cancelId: 0,
    });
    assert.equal(result.parent, parent);
    assert.equal(result.options.message, '请触碰安全密钥');
    assert.equal(result.options.detail, 'Cancel');
    assert.equal(result.options.buttons[0], '取消');
    assert.equal(result.options.signal, signal);
    assert.equal(result.options.defaultId, 0);
    assert.equal(result.options.cancelId, 0);
    assert.equal(Object.hasOwn(result.options, marker), false);
});
