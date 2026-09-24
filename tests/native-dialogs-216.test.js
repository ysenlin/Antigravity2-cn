const test = require('node:test');
const {
    assert, fs, os, path, vm,
    loadInstallerCleaners,
} = require('./helpers/localization-fixtures');

test('translates 2.16.0 native workspace and WSL dialog titles through the main-process wrapper', t => {
    const { inject2xBundles } = loadInstallerCleaners();
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-native-dialogs-'));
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

    const captured = [];
    const electron = {
        dialog: {
            showOpenDialog(options) {
                captured.push(options);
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

    const cases = [
        ['Open workspace', '打开工作区'],
        ['Open workspaces', '打开工作区'],
        ['Cannot open folder', '无法打开文件夹'],
        ['Folder is on the Windows filesystem', '文件夹位于 Windows 文件系统中'],
        ['WSL setup failed', 'WSL 设置失败'],
    ];
    for (const [title, expected] of cases) {
        electron.dialog.showOpenDialog({ title });
    }
    assert.deepEqual(captured.map(options => options.title), cases.map(([, expected]) => expected));

    electron.dialog.showOpenDialog({ title: 'wsl.exe --install' });
    assert.equal(captured.at(-1).title, 'wsl.exe --install');
});

test('waits for local language-server HTTPS readiness before loading the home URL', t => {
    const { inject2xBundles } = loadInstallerCleaners();
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-https-ready-'));
    t.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));
    const distDir = path.join(tempDir, 'dist');
    fs.mkdirSync(distDir);
    const mainPath = path.join(distDir, 'main.js');
    fs.writeFileSync(mainPath, 'const gotTheLock = electron_1.app.requestSingleInstanceLock();\n');
    fs.writeFileSync(path.join(distDir, 'preload.js'), '');

    assert.equal(inject2xBundles(tempDir), true);
    const injectedMain = fs.readFileSync(mainPath, 'utf8');
    assert.match(injectedMain, /BrowserWindow\.prototype\.loadURL/);
    assert.match(injectedMain, /waitLocalHttpsReady/);
    assert.match(injectedMain, /127\.0\.0\.1/);
});
