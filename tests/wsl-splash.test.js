const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {
    localizeWslProvisionSplash,
    translateWslSplashStatus,
} = require('../lib/wsl-splash');

const OFFICIAL_SPLASH_SOURCE = `function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function createProvisionSplash(distro) {
    const html = \`<div>Setting up WSL: \${escapeHtml(distro)}</div>
      <div id="status">&nbsp;</div>\`;
    return {
        setStatus(text) {
            void win.webContents.executeJavaScript(\`document.getElementById('status').textContent = \${JSON.stringify(text)}\`);
        },
    };
}`;

test('localizes the independent WSL splash heading and status hook once', () => {
    const localized = localizeWslProvisionSplash(OFFICIAL_SPLASH_SOURCE);

    assert.match(localized, /正在设置 WSL： \$\{escapeHtml\(distro\)\}/);
    assert.match(localized, /JSON\.stringify\(translateWslSplashStatus\(text\)\)/);
    assert.equal(localized.split('WSL SPLASH TRANSLATION START').length - 1, 1);
    assert.doesNotThrow(() => new vm.Script(localized));
    assert.equal(localizeWslProvisionSplash(localized), localized);
});

test('translates only known main-process statuses and preserves distro names', () => {
    assert.equal(
        translateWslSplashStatus('Downloading the Antigravity binary…'),
        '正在下载 Antigravity 二进制文件…',
    );
    assert.equal(
        translateWslSplashStatus('Installing into Ubuntu-24.04…'),
        '正在安装到 Ubuntu-24.04…',
    );
    assert.equal(
        translateWslSplashStatus('Installing into My Distro…'),
        '正在安装到 My Distro…',
    );
    assert.equal(translateWslSplashStatus('Future WSL status'), 'Future WSL status');
});

test('fails closed when the official heading or status insertion point is absent or ambiguous', () => {
    assert.throws(
        () => localizeWslProvisionSplash(OFFICIAL_SPLASH_SOURCE.replace('Setting up WSL:', 'WSL setup:')),
        /expected exactly one official WSL splash heading/i,
    );
    assert.throws(
        () => localizeWslProvisionSplash(`${OFFICIAL_SPLASH_SOURCE}\n${OFFICIAL_SPLASH_SOURCE}`),
        /expected exactly one official WSL splash heading/i,
    );
    assert.throws(
        () => localizeWslProvisionSplash(OFFICIAL_SPLASH_SOURCE.replace('JSON.stringify(text)', 'String(text)')),
        /expected exactly one official WSL splash status hook/i,
    );
    const corrupted = localizeWslProvisionSplash(OFFICIAL_SPLASH_SOURCE).replace('return text;', "return 'oops';");
    assert.throws(
        () => localizeWslProvisionSplash(corrupted),
        /invalid or partial WSL splash translation markers/i,
    );
});
