const test = require('node:test');
const {
    assert, fs, os, path,
    loadInstallerCleaners,
} = require('./helpers/localization-fixtures');

function injectLoadingOverlay(t, source) {
    const { inject2xBundles } = loadInstallerCleaners();
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-loading-overlay-'));
    t.after(() => {
        try {
            fs.rmSync(tempDir, { recursive: true, force: true });
        } catch (_) {}
    });
    const distDir = path.join(tempDir, 'dist');
    fs.mkdirSync(distDir);
    fs.writeFileSync(path.join(distDir, 'main.js'), 'const gotTheLock = electron_1.app.requestSingleInstanceLock();\n');
    fs.writeFileSync(path.join(distDir, 'preload.js'), '');
    const loadingPath = path.join(distDir, 'loadingOverlay.js');
    fs.writeFileSync(loadingPath, source);
    const ok = inject2xBundles(tempDir);
    let content = '';
    try {
        content = fs.readFileSync(loadingPath, 'utf8');
    } catch (_) {}
    return { ok, content };
}

test('localizes the classic loading overlay text and stays idempotent', t => {
    const classic = 'html: `<div class="text">Loading Antigravity</div>`,\n';
    const first = injectLoadingOverlay(t, classic);
    assert.equal(first.ok, true);
    assert.match(first.content, /正在加载 Antigravity/);
    assert.doesNotMatch(first.content, />Loading Antigravity</);

    const second = injectLoadingOverlay(t, first.content);
    assert.equal(second.ok, true);
    assert.match(second.content, /正在加载 Antigravity/);
});

test('accepts the 2.18.1 logo-only loading overlay without English text', t => {
    const logoOnly = 'animation: logo-pulse 2.2s infinite ease-in-out;\n<path d="M144" />\n';
    const result = injectLoadingOverlay(t, logoOnly);
    assert.equal(result.ok, true);
    assert.match(result.content, /logo-pulse/);
    assert.doesNotMatch(result.content, /Loading Antigravity|正在加载/);
});

test('fails closed when the loading overlay matches no known shape', t => {
    const result = injectLoadingOverlay(t, 'exports.attachLoadingOverlay = () => {};\n');
    assert.equal(result.ok, false);
});
