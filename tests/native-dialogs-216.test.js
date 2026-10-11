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
    const msgCaptured = [];
    const saveCaptured = [];
    const electron = {
        dialog: {
            showOpenDialog(options) {
                captured.push(options);
                return options;
            },
            showMessageBox(options) {
                msgCaptured.push(options);
                return options;
            },
            showSaveDialog(options) {
                saveCaptured.push(options);
                return options;
            },
        },
    };
    const sandbox = {
        require: name => {
            assert.equal(name, 'electron');
            return electron;
        },
    };
    vm.runInNewContext('"use strict";\n' + injectedMain.slice(start, end), sandbox);
    assert.equal(sandbox.__agLocalizationAudit, undefined, 'main auditing is disabled by default');

    const cases = [
        ['Open workspace', '打开工作区'],
        ['Open workspaces', '打开工作区'],
        ['Cannot open folder', '无法打开文件夹'],
        ['Folder is on the Windows filesystem', '文件夹位于 Windows 文件系统中'],
        ['WSL setup failed', 'WSL 设置失败'],
        ['  Open workspace\n', '打开工作区'],
        ['open workspace', '打开工作区'],
    ];
    for (const [title, expected] of cases) {
        electron.dialog.showOpenDialog({ title });
    }
    assert.deepEqual(captured.map(options => options.title), cases.map(([, expected]) => expected));

    electron.dialog.showOpenDialog({ title: 'wsl.exe --install' });
    assert.equal(captured.at(-1).title, 'wsl.exe --install');

    for (const title of ['Unknown diagnostic:\n  first line\n  second line', 'File: /tmp/my  folder/report.txt', 'Unmatched “quoted” message', 'constructor', '__proto__']) {
        electron.dialog.showOpenDialog({ title });
        assert.equal(captured.at(-1).title, title, 'unknown strings must remain byte-for-byte unchanged');
    }

    // 验证 showMessageBox 包含 checkboxLabel 和 buttons
    electron.dialog.showMessageBox({
        title: 'Confirm Quit',
        message: 'Are you sure you want to quit?',
        detail: 'There may be agents or background tasks running.',
        checkboxLabel: 'Do not ask again',
        buttons: ['Quit', 'Cancel'],
    });
    assert.deepEqual(JSON.parse(JSON.stringify(msgCaptured[0])), {
        title: '确认退出',
        message: '您确定要退出吗？',
        detail: '可能有正在运行的智能体或后台任务。',
        checkboxLabel: '不再询问',
        buttons: ['退出', '取消'],
    });

    // 验证 showSaveDialog 与 filters
    electron.dialog.showSaveDialog({
        title: 'Save File',
        buttonLabel: 'Save',
        nameFieldLabel: 'File name:',
        filters: [
            { name: 'All Files', extensions: ['*'] },
            { name: 'JSON Files', extensions: ['json'] },
        ],
    });
    assert.deepEqual(JSON.parse(JSON.stringify(saveCaptured[0])), {
        title: '保存文件',
        buttonLabel: '保存',
        nameFieldLabel: '文件名：',
        filters: [
            { name: '所有文件', extensions: ['*'] },
            { name: 'JSON 文件', extensions: ['json'] },
        ],
    });
});

test('main-process strict mode supports readonly Electron exports and all dialog overloads with opt-in auditing', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-strict-notification-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    fs.mkdirSync(path.join(root, 'dist'));
    fs.writeFileSync(path.join(root, 'dist/main.js'), '"use strict";\nconst gotTheLock = electron_1.app.requestSingleInstanceLock();\n');
    fs.writeFileSync(path.join(root, 'dist/preload.js'), '');
    assert.equal(loadInstallerCleaners().inject2xBundles(root), true);
    const source = fs.readFileSync(path.join(root, 'dist/main.js'), 'utf8');
    const start = source.indexOf('/* --- MAIN TRANSLATION START --- */');
    const end = source.indexOf('/* --- MAIN TRANSLATION END --- */', start) + '/* --- MAIN TRANSLATION END --- */'.length;
    class Notification {
        static isSupported() { return true; }
        constructor(options) { this.options = options; Object.assign(this, options); }
        show() { return { title: this.title, body: this.body }; }
    }
    const originalNotification = Notification;
    const calls = [];
    const result = Promise.resolve({ canceled: false });
    const dialog = {};
    for (const method of ['showMessageBox', 'showMessageBoxSync', 'showOpenDialog', 'showOpenDialogSync', 'showSaveDialog', 'showSaveDialogSync']) {
        dialog[method] = function(...args) { assert.equal(this, dialog); calls.push({ method, args }); return result; };
    }
    // Electron 44's defineProperties exposes lazy, non-configurable getters.
    // A mutable plain object hides an exception that aborts dialog setup.
    const electron = Object.defineProperties({}, {
        Notification: { enumerable: true, get: () => Notification },
        dialog: { enumerable: true, get: () => dialog },
    });
    const sandbox = { require: () => electron, process: { env: { ANTIGRAVITY_LOCALIZATION_DEBUG: '1' } } };
    vm.runInNewContext('"use strict";\n' + source.slice(start, end), sandbox);
    assert.equal(electron.Notification, originalNotification);
    const parentWindow = { id: 123 };
    for (const method of Object.keys(dialog)) {
        const options = Object.freeze({ title: 'save file', message: 'Unknown dialog message', checkboxLabel: 'Do not ask again', defaultPath: '/tmp/my  folder/report.json', filters: [{ name: 'JSON Files', extensions: ['json'] }] });
        assert.equal(dialog[method](parentWindow, options), result);
        assert.equal(calls.at(-1).args[0], parentWindow);
        assert.equal(calls.at(-1).args[1].title, '保存文件');
        assert.equal(calls.at(-1).args[1].defaultPath, options.defaultPath);
        assert.equal(calls.at(-1).args[1].filters[0].name, 'JSON 文件');
        assert.equal(options.title, 'save file');
    }
    const quitOptions = Object.freeze({
        type: 'question', buttons: ['Cancel', 'Quit'], defaultId: 1, cancelId: 0,
        title: 'Confirm Quit', message: 'Are you sure you want to quit?',
        detail: 'There may be agents or background tasks running.',
    });
    assert.equal(dialog.showMessageBox(parentWindow, quitOptions), result);
    assert.equal(calls.at(-1).args[0], parentWindow);
    assert.deepEqual(JSON.parse(JSON.stringify(calls.at(-1).args[1])), {
        type: 'question', buttons: ['取消', '退出'], defaultId: 1, cancelId: 0,
        title: '确认退出', message: '您确定要退出吗？',
        detail: '可能有正在运行的智能体或后台任务。',
    });
    assert.equal(quitOptions.buttons[0], 'Cancel');
    const options = Object.freeze({ title: 'Unknown notification title', body: 'Unknown notification body', tag: 'keep' });
    const notification = new electron.Notification(options);
    notification.show();
    assert.ok(notification instanceof originalNotification);
    assert.equal(electron.Notification.isSupported(), true);
    assert.equal(notification.options.tag, 'keep');
    assert.equal(options.body, 'Unknown notification body');
    const items = sandbox.__agLocalizationAudit.dump().items;
    assert.ok(items.some(item => item.sources.includes('showSaveDialogSync.message')));
    assert.ok(items.some(item => item.sources.includes('notification.body')));
    notification.title = 'Task completed';
    notification.body = 'Read 2 files';
    assert.deepEqual(notification.show(), { title: '任务已完成', body: '已读取 2 个文件' });
    notification.body = 'Unknown notification\n  payload';
    assert.equal(notification.show().body, 'Unknown notification\n  payload');
    const errors = [];
    const failure = new Error('native initialization failed');
    vm.runInNewContext(source.slice(start, end), {
        require() { throw failure; },
        console: { error(...args) { errors.push(args); } },
    });
    assert.equal(errors.length, 1, 'native initialization must not fail silently');
    assert.match(errors[0][0], /主进程汉化初始化失败/);
    assert.equal(errors[0][1], failure);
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
