const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { localizeRemoteSshSource, remoteSshSurfaces } = require('../lib/remote-ssh');
const {
    findMissingRequiredInjectionSurfaces,
    inject2xBundles,
    patchTrayJsContent,
    patchWebviewPopupSecurityJsContent,
    patchClipboardPromptJsContent,
    patchDeviceChooserJsContent,
    patchWebauthnJsContent,
    patchCablev2JsContent,
} = require('../lib/injections');

test('clipboard permission keeps the requesting origin and defaults to Block', () => {
    const original = [
        'const pendingClipboardPromptWindows = new WeakSet();',
        'const promptOptions = {',
        "buttons: ['Allow', 'Block'],",
        'defaultId: 1, cancelId: 1,',
        "title: 'Clipboard access',",
        'message: `${origin} wants to read your clipboard.`,',
        "detail: 'Only allow clipboard access if you expect this site to paste text or data.',",
        '}; promptOptions',
    ].join('\n');
    const localized = patchClipboardPromptJsContent(original);
    const opts = vm.runInNewContext(localized, { origin: 'https://example.com:8123' });
    assert.equal(opts.message, 'https://example.com:8123 想要读取你的剪贴板。');
    assert.equal(opts.buttons[0], '允许');
    assert.equal(opts.buttons[opts.defaultId], '阻止');
    assert.equal(opts.buttons[opts.cancelId], '阻止');
    assert.equal(patchClipboardPromptJsContent(localized), localized);
    assert.equal(patchClipboardPromptJsContent(original.replace('Clipboard access', 'Changed')), null);
    assert.equal(patchClipboardPromptJsContent(original + original), null);
    assert.equal(patchClipboardPromptJsContent('old browser'), 'old browser');
});

const callbackPageSource = [
    'function page(title, text) {',
    `    return ('<!doctype html><html lang="en"><head><meta charset="utf-8">' +`,
    '        `<title>${title}</title></head><body><p>${text}</p></body></html>`);',
    '}',
    "const SIGNED_IN = page('You have successfully authenticated.', 'You can close this tab and return to Antigravity.');",
    String.raw`function rejectCallback(res) { respond(res, 404, 'text/plain; charset=utf-8', 'Not found\n'); }`,
    `function unreachablePage(host) {`,
    '    return page("Sign-in didn\'t finish", `Antigravity couldn\'t reach ${host} to finish signing in. ` +',
    "        'Sign in again from Antigravity.');",
    '}',
    `function otherIssuerPage(host) {`,
    '    return page("Sign-in didn\'t finish", \'This sign-in came back from another server than the sign-in page you \' +',
    '        `agreed to, so Antigravity didn\'t pass it on to ${host}.`);',
    '}',
    `function failedPage(host, status) {`,
    '    return page("Sign-in didn\'t finish", `Antigravity on ${host} couldn\'t finish signing in (HTTP ${status}). ` +',
    "        'Sign in again from Antigravity.');",
    '}',
].join('\n');

test('SSH browser callback is a required independent surface when imported', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-callback-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const remote = path.join(root, 'dist', 'remote');
    fs.mkdirSync(remote, { recursive: true });
    assert.ok(!remoteSshSurfaces(root).includes('dist/remote/signInCallback.js'));
    fs.writeFileSync(path.join(remote, 'sshConnection.js'), 'const callback = require("./signInCallback");');
    assert.ok(remoteSshSurfaces(root).includes('dist/remote/signInCallback.js'));
});

test('SSH browser callback translates locally generated pages and preserves escaped host and status', () => {
    const localized = localizeRemoteSshSource('signInCallback.js', callbackPageSource);
    assert.equal(localizeRemoteSshSource('signInCallback.js', localized), localized);
    assert.throws(() => localizeRemoteSshSource('signInCallback.js', callbackPageSource.replace('HTTP ${status}', 'status ${status}')), /SSH signInCallback.js/);
    const replies = [];
    const run = vm.runInNewContext(`${localized}\n({ SIGNED_IN, rejectCallback, unreachablePage, otherIssuerPage, failedPage })`, { respond: (...args) => replies.push(args) });
    assert.match(run.SIGNED_IN, /lang="zh-CN".*<title>身份验证成功。<\/title>.*现在可以关闭此标签页/);
    const host = 'dev&lt;box&gt;';
    assert.ok(run.unreachablePage(host).includes(`无法连接到 ${host} 完成登录。请从 Antigravity 重新登录。`));
    assert.ok(run.otherIssuerPage(host).includes(`未将登录结果转发到 ${host}。`));
    assert.ok(run.failedPage(host, 503).includes(`${host} 上的 Antigravity 未能完成登录（HTTP 503）。请从 Antigravity 重新登录。`));
    run.rejectCallback(null);
    assert.deepEqual(replies, [[null, 404, 'text/plain; charset=utf-8', '未找到\n']]);
});

test('a moved shared window controls label cannot silently pass preflight or injection', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-shared-controls-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const dist = path.join(root, 'dist');
    fs.mkdirSync(dist, { recursive: true });
    fs.writeFileSync(path.join(dist, 'loadingOverlay.js'), `const controls = require('./customWindowControls');\nconst logo = 'logo-pulse';\n`);
    const controls = path.join(dist, 'customWindowControls.js');
    assert.ok(findMissingRequiredInjectionSurfaces(root).includes('dist/customWindowControls.js'));
    fs.writeFileSync(controls, "const WINDOW_CONTROL_LABELS = { minimize: 'Collapse' };\n");
    assert.equal(inject2xBundles(root), false);
});

test('Computer Use tray localizes the desktop-agent stop action and preserves its ID and callback', () => {
    const source = `function createTray(actions, onClick) {
        electron_1.Menu.buildFromTemplate(actions);
        new electron_1.MenuItem(options);
    }`;
    const patched = patchTrayJsContent(source);
    const click = () => {};
    const translated = vm.runInNewContext(`${patched}\ntranslateTrayMenuItem(action);`, {
        action: { label: 'Stop all desktop agents', id: 'stopAll', click },
    });
    assert.equal(translated.label, '停止所有桌面智能体');
    assert.equal(translated.id, 'stopAll');
    assert.equal(translated.click, click);
});

test('2.41.1 official SSH manager localizes both new disconnect details', { skip: !process.env.AG_ASAR_2411_DIST }, () => {
    const original = fs.readFileSync(path.join(process.env.AG_ASAR_2411_DIST, 'remote', 'remoteManager.js'), 'utf8');
    const localized = localizeRemoteSshSource('remoteManager.js', original);
    assert.ok(localized.includes('detail: `无法加载 ${label}（${errorDescription || errorCode}）。`'));
    assert.ok(localized.includes('detail: `窗口意外停止（${reason}）。`'));
    assert.ok(localized.includes("title: '麦克风权限',"));
    assert.ok(localized.includes('message: `允许 ${label} 使用您的麦克风吗？`,'));
    assert.ok(localized.includes("title: '选择其他 SSH 配置文件',"));
    assert.ok(localized.includes("buttons: ['选择其他文件…', '取消'],"));
    assert.equal(localizeRemoteSshSource('remoteManager.js', localized), localized);
    assert.throws(() => localizeRemoteSshSource('remoteManager.js', original.replace('The window stopped unexpectedly', 'The window closed unexpectedly')), /SSH remoteManager.js/);
});

test('2.41.2 optional native dialog surfaces localize idempotently and fail closed on anchor drift', { skip: !process.env.AG_ASAR_2411_DIST }, () => {
    const cases = [
        ['webviewPopupSecurity.js', patchWebviewPopupSecurityJsContent, "label: '连接信息…',", "label: 'Connection info…',"],
        ['deviceChooser.js', patchDeviceChooserJsContent, "title: '连接设备',", "title: 'Connect a device',"],
        ['webauthn.js', patchWebauthnJsContent, "title: '选择通行密钥',", "title: 'Choose a Passkey',"],
        ['cablev2.js', patchCablev2JsContent, '<title>通行密钥</title>', '<title>Passkeys</title>'],
    ];
    for (const [fileName, patcher, expected, driftTarget] of cases) {
        const original = fs.readFileSync(path.join(process.env.AG_ASAR_2411_DIST, fileName), 'utf8');
        const localized = patcher(original);
        assert.ok(localized && localized.includes(expected), fileName);
        assert.equal(patcher(localized), localized, `${fileName} must be idempotent`);
        new vm.Script(localized, { filename: fileName });
        assert.equal(patcher(original.replace(driftTarget, '/* drifted */')), null, `${fileName} must fail closed on drift`);
    }
});
