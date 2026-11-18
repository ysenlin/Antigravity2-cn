const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { localizeRemoteSshSource, remoteSshSurfaces } = require('../lib/remote-ssh');
const fixtures = process.env.ANTIGRAVITY_SSH_FIXTURE_ROOT;

test('SSH passthrough preload rejects an unknown structure', () => {
    assert.throws(() => localizeRemoteSshSource('sshPromptPreload.js', 'heading.textContent = title;'), /SSH.*未知透传结构/);
});

test('official 2.32.2 and 2.33.0 SSH sources localize idempotently and remain parseable', { skip: !fixtures }, () => {
    for (const version of ['2.32.2', '2.33.0']) {
        const root = path.join(fixtures, `host-${version}`);
        for (const relative of remoteSshSurfaces(root)) {
            const source = fs.readFileSync(path.join(root, relative), 'utf8');
            const localized = localizeRemoteSshSource(path.basename(relative), source);
            new vm.Script(localized);
            assert.equal(localizeRemoteSshSource(path.basename(relative), localized), localized);
            if (version === '2.33.0' && relative.endsWith('sshPromptPreload.js')) assert.equal(localized, source);
        }
    }
});

test('2.33.0 title localization preserves SSH parser words and host data', { skip: !fixtures }, async () => {
    const source = fs.readFileSync(path.join(fixtures, 'host-2.33.0/dist/remote/sshPrompts.js'), 'utf8');
    const localized = localizeRemoteSshSource('sshPrompts.js', source);
    const secrets = text => text.slice(text.indexOf('const SSH_SECRETS ='), text.indexOf('function sshSecretAsked('));
    assert.equal(secrets(localized), secrets(source));
    assert.throws(() => localizeRemoteSshSource('sshPrompts.js', source.replace('message: title,', 'message: unknown,')), /SSH/);
    const exports = {};
    const boxes = [];
    vm.runInNewContext(localized, { exports, require: id => id === 'electron' ? { dialog: { showMessageBox: async (_parent, options) => { boxes.push(options); return { response: 1 }; } } } : id === './types' ? { sanitizeRemoteText: text => text } : id === 'electron-log/main' ? { info() {} } : {}, AbortController });
    const label = 'Password <&> @HOST';
    assert.equal(exports.promptTitle('secret', "user@box's password:", label, true), 'user@box 的密码');
    assert.equal(exports.promptTitle('secret', "user@box's password:", label, false), `${label} 的密码`);
    assert.equal(exports.promptTitle('secret', 'OTP:', label, false), `${label} 的验证码`);
    assert.equal(exports.promptTitle('confirm', "The authenticity of host 'box (1.2.3.4)' can't be established.", label, true), '信任 box？');
    assert.equal(exports.promptTitle('confirm', "The authenticity of host 'box (1.2.3.4)' can't be established.", label, false), `来自 ${label} 的问题`);
    assert.equal(exports.promptTitle('confirm', 'Unknown host question (yes/no)?', label, true), `来自 ${label} 的问题`);
    const parent = { isDestroyed: () => false, isMinimized: () => false, show() {}, focus() {}, once() {}, off() {} };
    await exports.askOnWindow(parent, label, { kind: 'confirm', message: 'Cancel', signal: new AbortController().signal });
    assert.equal(boxes[0].detail, 'Cancel');
    assert.equal(boxes[0].message, `来自 ${label} 的问题`);
    assert.deepEqual(Array.from(boxes[0][Symbol.for('antigravity.localization.rawSshDialogFields')]), ['message', 'detail']);
    assert.equal(boxes[0].defaultId, 1);
    assert.equal(boxes[0].cancelId, 1);
    assert.deepEqual(Array.from(boxes[0].buttons), ['Yes', 'No']);
});

test('2.33.0 takeover and restart sheets preserve choices and all host/version fields', { skip: !fixtures }, () => {
    const source = fs.readFileSync(path.join(fixtures, 'host-2.33.0/dist/remote/remoteManager.js'), 'utf8');
    const localized = localizeRemoteSshSource('remoteManager.js', source);
    const sheets = localized.slice(localized.indexOf('function takeOverSheet('), localized.indexOf('/** One server process:'));
    const context = { types_1: { sanitizeRemoteText: text => text } };
    vm.runInNewContext(sheets, context);
    for (const state of ['live', 'stale']) {
        for (const own of [true, false]) {
            const sheet = context.takeOverSheet({ label: 'Alias@HOST', lastServerPid: 7 }, { host: 'Remote@HOST', here: 'Here@HOST', pid: 7, state }, own);
            assert.equal(sheet.defaultId, 1);
            assert.equal(sheet.cancelId, 1);
            assert.deepEqual(Array.from(sheet.buttons), ['Take Over', 'Cancel']);
            assert.ok(sheet.message.includes('Remote@HOST'));
            for (const name of ['Alias@HOST', 'Remote@HOST', 'Here@HOST']) assert.ok(sheet.detail.includes(name));
            assert.match(sheet.message, /[\u4e00-\u9fff]/);
        }
    }
    for (const terminals of [0, 2]) {
        const sheet = context.restartSheet('Alias@HOST', { server: { version: '2.32.2' }, terminals }, '2.33.0');
        assert.deepEqual(Array.from(sheet.buttons), ['Restart', 'Later']);
        assert.equal(sheet.defaultId, 1);
        assert.equal(sheet.cancelId, 1);
        for (const value of ['Alias@HOST', '2.32.2', '2.33.0']) assert.ok(sheet.message.includes(value));
        assert.equal(sheet.detail.includes('终端'), terminals !== 0);
    }
});
