const test = require('node:test');
const {
    assert, fs, os, path, vm,
    loadInstallerCleaners,
} = require('./helpers/localization-fixtures');

const { translateCompositeErrorText } = require('../lib/composite-errors');
const { loadDictionary } = require('../lib/dictionary');

const LONG_WINDOWS_FS_WARNING = 'This folder is on the Windows filesystem. Accessing it from WSL (via /mnt) can be slow — for best performance keep projects inside the WSL filesystem.';

test('covers 2.17.0 WSL dialog static titles and details in the dictionary', () => {
    const dict = loadDictionary();
    const cases = [
        ['WSL distro not found', '未找到 WSL 发行版'],
        ['Antigravity opened on Windows instead.', '已改为在 Windows 中打开 Antigravity。'],
        [LONG_WINDOWS_FS_WARNING, '此文件夹位于 Windows 文件系统中。从 WSL（通过 /mnt）访问可能较慢——为获得最佳性能，请将项目保存在 WSL 文件系统内。'],
    ];
    for (const [source, expected] of cases) {
        assert.equal(dict[source], expected, `missing or wrong translation for ${JSON.stringify(source)}`);
    }
});

test('translates 2.17.0 WSL composite errors while preserving distro names and paths', () => {
    assert.equal(
        translateCompositeErrorText('The WSL distro "Ubuntu-24.04" is no longer installed.'),
        'WSL 发行版 "Ubuntu-24.04" 已不存在。',
    );
    assert.equal(
        translateCompositeErrorText('The WSL distro "My Distro" is no longer installed.'),
        'WSL 发行版 "My Distro" 已不存在。',
    );
    assert.equal(
        translateCompositeErrorText('This folder belongs to the WSL distro "Ubuntu-22.04", but this window is connected to "Ubuntu-24.04".'),
        '此文件夹属于 WSL 发行版 "Ubuntu-22.04"，但当前窗口已连接到 "Ubuntu-24.04"。',
    );
    assert.equal(
        translateCompositeErrorText('This location cannot be opened in WSL: C:\\Work\\app'),
        '无法在 WSL 中打开此位置：C:\\Work\\app',
    );
    assert.equal(
        translateCompositeErrorText('Failed to install the server into WSL distro "Ubuntu-24.04":\nspawn wsl.exe ENOENT'),
        '无法将服务安装到 WSL 发行版 "Ubuntu-24.04"：spawn wsl.exe ENOENT',
    );
    // Unknown shapes fall back unchanged.
    assert.equal(translateCompositeErrorText('The WSL distro is gone'), 'The WSL distro is gone');
    assert.equal(translateCompositeErrorText('Failed to install something else'), 'Failed to install something else');
});

test('routes 2.17.0 WSL dialogs through the main-process title/message/detail wrapper', t => {
    const { inject2xBundles } = loadInstallerCleaners();
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-wsl-217-'));
    t.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));
    const distDir = path.join(tempDir, 'dist');
    fs.mkdirSync(distDir);
    const mainPath = path.join(distDir, 'main.js');
    fs.writeFileSync(mainPath, 'const gotTheLock = electron_1.app.requestSingleInstanceLock();\n');
    fs.writeFileSync(path.join(distDir, 'preload.js'), '');

    assert.equal(inject2xBundles(tempDir), true);
    const injectedMain = fs.readFileSync(mainPath, 'utf8');
    const startMarker = '/* --- MAIN TRANSLATION START --- */';
    const endMarker = '/* --- MAIN TRANSLATION END --- */';
    const start = injectedMain.indexOf(startMarker);
    const end = injectedMain.indexOf(endMarker, start) + endMarker.length;
    assert(start >= 0 && end > start, 'main-process translation wrapper is present');

    const boxes = [];
    const messages = [];
    const electron = {
        dialog: {
            showErrorBox(title, content) {
                boxes.push([title, content]);
            },
            showMessageBox(options) {
                messages.push(options);
                return options;
            },
        },
    };
    vm.runInNewContext(injectedMain.slice(start, end), {
        require: name => {
            assert.equal(name, 'electron');
            return electron;
        },
    });

    electron.dialog.showMessageBox({
        type: 'warning',
        title: 'WSL distro not found',
        message: 'The WSL distro "Ubuntu-24.04" is no longer installed.',
        detail: 'Antigravity opened on Windows instead.',
    });
    assert.equal(messages[0].type, 'warning');
    assert.equal(messages[0].title, '未找到 WSL 发行版');
    assert.equal(messages[0].message, 'WSL 发行版 "Ubuntu-24.04" 已不存在。');
    assert.equal(messages[0].detail, '已改为在 Windows 中打开 Antigravity。');

    electron.dialog.showMessageBox({
        type: 'warning',
        message: 'Folder is on the Windows filesystem',
        detail: LONG_WINDOWS_FS_WARNING,
    });
    assert.equal(messages[1].message, '文件夹位于 Windows 文件系统中');
    assert.equal(
        messages[1].detail,
        '此文件夹位于 Windows 文件系统中。从 WSL（通过 /mnt）访问可能较慢——为获得最佳性能，请将项目保存在 WSL 文件系统内。',
    );

    electron.dialog.showErrorBox(
        'Cannot open folder',
        'This location cannot be opened in WSL: D:\\Temp\\demo',
    );
    assert.equal(boxes[0][0], '无法打开文件夹');
    assert.equal(boxes[0][1], '无法在 WSL 中打开此位置：D:\\Temp\\demo');

    electron.dialog.showErrorBox(
        'WSL setup failed',
        'Failed to install the server into WSL distro "Ubuntu-24.04":\nspawn wsl.exe ENOENT',
    );
    assert.equal(boxes[1][0], 'WSL 设置失败');
    assert.equal(boxes[1][1], '无法将服务安装到 WSL 发行版 "Ubuntu-24.04"：spawn wsl.exe ENOENT');
});
