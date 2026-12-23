const test = require('node:test');
const { format } = require('node:util');
const {
    assert, fs, os, path, vm, dictionary,
    generateLocalizationScript,
    loadConversationTitlePatch,
    loadInstallerCleaners,
    loadGovernanceControls,
    translateTextNode,
    translateSplitTextNodes,
    translateAttribute,
    translateNotification,
    translateDomFixture,
    translateSplitThinkingFixture,
    translateSplitDeleteProjectFixture,
} = require('./helpers/localization-fixtures');

// Keep Chinese installer logs in the runner's serialized diagnostic channel.
// Raw stdout can corrupt IPC on affected Node versions: nodejs/node#64706.
test.beforeEach(t => {
    for (const method of ['log', 'warn', 'error']) {
        t.mock.method(console, method, (...args) => t.diagnostic(`[${method}] ${format(...args)}`));
    }
});

test('ships Simplified Chinese localization only', () => {
    const dictionarySource = fs.readFileSync(require.resolve('../lib/dictionary.js'), 'utf8');

    assert.doesNotMatch(dictionarySource, /USE_TW|--tw|dicts_tw/);
    assert.doesNotMatch(dictionarySource, /lack_translations|\/Users\/ysl/);
    for (const removedPath of ['dicts_tw', 'README_TW.md', '双击安装繁体中文.bat', '双击安装繁体中文.command']) {
        assert.equal(fs.existsSync(path.join(__dirname, '..', removedPath)), false, removedPath);
    }
});

test('fails closed on macOS signing errors and verifies Windows ASAR integrity resources', () => {
    const integritySource = fs.readFileSync(require.resolve('../lib/integrity.js'), 'utf8');

    assert.ok(integritySource.includes("['-dr', 'com.apple.quarantine', targetApp]"));
    assert.ok(integritySource.includes("['--verify', '--deep', '--strict', '--verbose=2', targetApp]"));
    assert.ok(integritySource.includes('Windows ELECTRONASAR resource verification failed'));
    assert.ok(integritySource.includes('Get-AuthenticodeSignature'));
});

test('fails closed when a dictionary directory is missing, empty, or malformed', () => {
    const { loadDictionaryFromDir } = loadGovernanceControls();
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-dicts-'));
    const emptyDir = path.join(tempRoot, 'empty');
    fs.mkdirSync(emptyDir);

    try {
        assert.throws(() => loadDictionaryFromDir(path.join(tempRoot, 'missing')), /词典目录不存在/);
        assert.throws(() => loadDictionaryFromDir(emptyDir), /没有 JSON 文件/);

        fs.writeFileSync(path.join(emptyDir, 'valid.json'), JSON.stringify({ Hello: '你好' }), 'utf8');
        assert.equal(loadDictionaryFromDir(emptyDir).Hello, '你好');

        fs.writeFileSync(path.join(emptyDir, 'broken.json'), '{', 'utf8');
        assert.throws(() => loadDictionaryFromDir(emptyDir), /broken\.json 读取或解析失败/);
    } finally {
        fs.rmSync(tempRoot, { recursive: true, force: true });
    }
});

test('requires an explicit marker for isolated-copy operations and all 2.x injection surfaces', () => {
    const {
        ISOLATED_COPY_MARKER,
        REQUIRED_2X_INJECTION_SURFACES,
        findMissingRequiredInjectionSurfaces,
        validateIsolatedCopyMode,
    } = loadGovernanceControls();
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-isolated-'));
    const resourcesDir = path.join(tempRoot, 'resources');
    const extractedDir = path.join(tempRoot, 'extracted');
    const messages = [];
    const logger = { error: message => messages.push(message) };
    fs.mkdirSync(resourcesDir);
    fs.mkdirSync(extractedDir);

    try {
        assert.equal(validateIsolatedCopyMode(resourcesDir, '', true, logger), false);
        assert.match(messages.pop(), /必须与 --install-dir 一起使用/);
        assert.equal(validateIsolatedCopyMode(resourcesDir, tempRoot, true, logger), false);
        assert.match(messages.pop(), /缺少标记文件/);

        fs.writeFileSync(path.join(resourcesDir, ISOLATED_COPY_MARKER), '', 'utf8');
        assert.equal(validateIsolatedCopyMode(resourcesDir, tempRoot, true, logger), true);
        assert.equal(findMissingRequiredInjectionSurfaces(extractedDir).length, REQUIRED_2X_INJECTION_SURFACES.length);

        for (const relativePath of REQUIRED_2X_INJECTION_SURFACES) {
            const target = path.join(extractedDir, ...relativePath.split('/'));
            fs.mkdirSync(path.dirname(target), { recursive: true });
            fs.writeFileSync(target, '', 'utf8');
        }
        assert.deepEqual(Array.from(findMissingRequiredInjectionSurfaces(extractedDir)), []);

        const mainPath = path.join(extractedDir, 'dist', 'main.js');
        fs.writeFileSync(mainPath, 'const provisionSplash_1 = require("./provisionSplash");\n', 'utf8');
        assert.deepEqual(Array.from(findMissingRequiredInjectionSurfaces(extractedDir)), ['dist/provisionSplash.js']);
        fs.writeFileSync(path.join(extractedDir, 'dist', 'provisionSplash.js'), '', 'utf8');
        assert.deepEqual(Array.from(findMissingRequiredInjectionSurfaces(extractedDir)), []);

        fs.rmSync(path.join(extractedDir, 'dist', 'provisionSplash.js'));
        fs.writeFileSync(mainPath, 'const gotTheLock = electron_1.app.requestSingleInstanceLock();\n', 'utf8');
        assert.deepEqual(Array.from(findMissingRequiredInjectionSurfaces(extractedDir)), []);
    } finally {
        fs.rmSync(tempRoot, { recursive: true, force: true });
    }
});

test('skips process changes for isolated copies and verifies real process termination', () => {
    const { closeAntigravityProcesses } = loadGovernanceControls();
    const logs = [];
    const logger = {
        log: message => logs.push(message),
        warn: message => logs.push(message),
        error: message => logs.push(message),
    };
    const skippedCalls = [];
    assert.equal(closeAntigravityProcesses({
        skipProcessStop: true,
        platform: 'win32',
        runCommandFile: (...args) => skippedCalls.push(args),
        sleep() {},
        logger,
    }), true);
    assert.equal(skippedCalls.length, 0);

    let windowsQueryCount = 0;
    const windowsCalls = [];
    assert.equal(closeAntigravityProcesses({
        platform: 'win32',
        runCommandFile(command, args) {
            windowsCalls.push([command, args]);
            if (command === 'tasklist.exe') {
                windowsQueryCount++;
                return {
                    success: true,
                    stdout: windowsQueryCount === 1 ? '"Antigravity.exe","4242","Console","1","50,000 K"' : '',
                    stderr: '',
                };
            }
            return { success: true, stdout: '', stderr: '' };
        },
        sleep() {},
        logger,
    }), true);
    assert.deepEqual(windowsCalls.map(call => call[0]), ['tasklist.exe', 'taskkill.exe', 'tasklist.exe']);

    assert.equal(closeAntigravityProcesses({
        platform: 'win32',
        runCommandFile: () => ({ success: false, stdout: '', stderr: 'query failed' }),
        sleep() {},
        logger,
    }), false);

    let macQueryCount = 0;
    const killedPids = [];
    assert.equal(closeAntigravityProcesses({
        platform: 'darwin',
        runCommandFile(command, args) {
            if (command === '/bin/kill') {
                killedPids.push(args[1]);
                return { success: true, stdout: '', stderr: '' };
            }
            macQueryCount++;
            return {
                success: true,
                stdout: macQueryCount === 1
                    ? ' 4242 /Applications/Antigravity.app/Contents/MacOS/Antigravity\n 4343 /Applications/Antigravity IDE.app/Contents/MacOS/Antigravity IDE'
                    : ' 4343 /Applications/Antigravity IDE.app/Contents/MacOS/Antigravity IDE',
                stderr: '',
            };
        },
        sleep() {},
        logger,
    }), true);
    assert.deepEqual(killedPids, ['4242']);
});

test('macOS process checks leave tools reading official app resources alone', () => {
    const { closeAntigravityProcesses } = require('../lib/processes');
    const killed = [];
    const commands = [];
    const readers = ' 4343 /usr/local/bin/node audit.js /Volumes/Antigravity/Antigravity.app/Contents/Resources/bin/language_server';
    const ok = closeAntigravityProcesses({
        platform: 'darwin',
        runCommandFile(command, args) {
            if (command === '/bin/kill') {
                killed.push(args[1]);
                return { success: true };
            }
            commands.push(args);
            const reader = args.includes('pid=,comm=') ? ' 4343 /usr/local/bin/node' : readers;
            const app = ' 4242 /Applications/Antigravity.app/Contents/MacOS/Antigravity';
            return { success: true, stdout: commands.length === 1 ? app + '\n' + reader : reader };
        },
        sleep() {},
        logger: { log() {}, warn() {}, error() {} },
    });
    assert.deepEqual(killed, ['4242']);
    assert.equal(ok, true);
});

test('hardens the Windows installer lifecycle and command execution', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');
    const integritySource = fs.readFileSync(require.resolve('../lib/integrity.js'), 'utf8');
    const ioSource = fs.readFileSync(require.resolve('../lib/io.js'), 'utf8');
    const processesSource = fs.readFileSync(require.resolve('../lib/processes.js'), 'utf8');
    const installBat = fs.readFileSync(require.resolve('../双击安装中文汉化.bat'), 'utf8');
    const restoreBat = fs.readFileSync(require.resolve('../双击卸载还原官方英文.bat'), 'utf8');
    for (const entry of [installBat, restoreBat]) assert.doesNotMatch(entry, /\btaskkill\b/i, 'the CLI validates isolation and backups before stopping processes');

    assert.match(integritySource, /function ensureWindowsExecutableBackup\(resourcesDir\)/);
    assert.match(integritySource, /function restoreWindowsExecutable\(resourcesDir\)/);
    assert.match(integritySource, /return \{ required: true, restored: false \};\s*}\s*\n\s*try \{\s*copyFileWithRetry\(backupPath, exePath\)/);
    assert.match(engineSource, /function rollbackFailed20\(resourcesDir, reason, options = \{\}\)/);
    assert.match(engineSource, /return rollbackFailed20\(resourcesDir, 'ASAR 打包失败', options\)/);
    assert.match(engineSource, /return rollbackFailed20\(resourcesDir, 'ASAR 完整性同步失败', options\)/);
    assert.match(engineSource, /return rollbackFailed20\(resourcesDir, '应用重签名失败', options\)/);
    assert.match(engineSource, /catch \(error\) \{\s*console\.error\(`\[\u9519\u8bef\] ASAR 完整性同步异常/);
    assert.match(integritySource, /未找到 Antigravity\.exe，无法同步 Windows ElectronAsar 资源[\s\S]*?return false;/);
    assert.match(engineSource, /require\('\.\/lib\/asar'\)\.extractAll/);
    assert.match(engineSource, /require\('\.\/lib\/asar'\)\.pack/);
    assert.doesNotMatch(engineSource, /@electron\/asar/);
    assert.doesNotMatch(engineSource, /runNpxCommand\(\['-y'/);
    const asarSource = fs.readFileSync(require.resolve('../lib/asar.js'), 'utf8');
    assert.match(asarSource, /function extractAll\(/);
    assert.match(asarSource, /function pack\(/);
    const integritySource2 = fs.readFileSync(require.resolve('../lib/integrity.js'), 'utf8');
    assert.match(integritySource2, /vendoredResedit|vendor[\\/]node_modules[\\/]resedit/);
    assert.match(ioSource, /Atomics\.wait/);
    assert.match(integritySource, /for \(let attempt = 1; attempt <= 20; attempt\+\+\)/);
    assert.match(integritySource, /setTimeout\(resolve, 500\)/);
    assert.match(processesSource, /正在结束 Antigravity 运行进程以解除文件锁/);
    assert.match(processesSource, /runCommandFile\('taskkill\.exe', \['\/f', '\/im', 'Antigravity\.exe', '\/t'\]\)/);
    assert.doesNotMatch(processesSource, /execSync\('taskkill/);
    assert.match(engineSource, /--isolated-copy/);
    assert.match(engineSource, /function install20\(resourcesDir, options = \{\}\)[\s\S]*?validateIsolatedCopyMode\(resourcesDir, options\.manualDir, options\.isolatedCopy\)/);
    assert.match(engineSource, /function restore20\(resourcesDir, options = \{\}\)[\s\S]*?validateIsolatedCopyMode\(resourcesDir, options\.manualDir, options\.isolatedCopy\)/);
    assert.match(installBat, /^chcp 65001 >nul$/m);
    assert.match(restoreBat, /^chcp 65001 >nul$/m);
});

test('removes injected blocks without accumulating whitespace across reinstalls', () => {
    const {
        SIGNATURE_START,
        SIGNATURE_END,
        cleanMarkedBlock,
        cleanJsContent,
        cleanMenuJsContent,
        cleanTrayJsContent,
    } = loadInstallerCleaners();

    const officialMain = '"use strict";\nconst value = true;\n';
    const injectedMain = `/* --- MAIN TRANSLATION START --- */\nbody\n/* --- MAIN TRANSLATION END --- */\n${officialMain}`;
    assert.equal(
        cleanMarkedBlock(injectedMain, '/* --- MAIN TRANSLATION START --- */', '/* --- MAIN TRANSLATION END --- */'),
        officialMain,
    );

    const officialPreload = "electron.contextBridge.exposeInMainWorld('ide', ideAPI);\n";
    const injectedPreload = `${officialPreload}\n${SIGNATURE_START}\nbody\r\nbody\n${SIGNATURE_END}`;
    assert.equal(cleanJsContent(injectedPreload), officialPreload);

    const officialMenu = [
        'function setupApplicationMenu() {',
        '    // Re-apply the menu so the change takes effect.',
        '    electron.Menu.setApplicationMenu(menu);',
        '}',
        '',
    ].join('\n');
    const injectedMenu = officialMenu.replace(
        '    electron.Menu.setApplicationMenu(menu);',
        [
            '    ',
            '    // ==========================================',
            '    // Antigravity Native Menu Chinese Translation',
            '    // ==========================================',
            '    translateMenu(menu.items);',
            '    ',
            '    electron.Menu.setApplicationMenu(menu);',
        ].join('\n'),
    );
    assert.equal(cleanMenuJsContent(injectedMenu), officialMenu);

    const officialTray = [
        'function createTray(actions) {',
        '    // On macOS use a template image.',
        '}',
        '',
    ].join('\n');
    const injectedTray = officialTray.replace(
        'function createTray(actions) {',
        [
            'function createTray(actions) {',
            '    /* --- TRAY TRANSLATION START --- */',
            '    body',
            '    /* --- TRAY TRANSLATION END --- */',
        ].join('\n'),
    );
    assert.equal(cleanTrayJsContent(injectedTray), officialTray);
});


test('identifies the embedded wizard as part of Antigravity in terminal logs', () => {
    const injectionsSource = fs.readFileSync(require.resolve('../lib/injections.js'), 'utf8');

    assert.match(injectionsSource, /\[修改\] 正在汉化 Antigravity 内置向导\.\.\./);
    assert.match(injectionsSource, /\[修改\] Antigravity 内置向导汉化成功！/);
    assert.doesNotMatch(injectionsSource, /console\.log\(`\[修改\].*IDE 安装向导/);
});

test('2.16 menu injection translates after asynchronous WSL items are added', async () => {
    const { patchMenuJsContent, cleanMenuJsContent } = require('../lib/injections');
    const officialMenu = [
        'function setupApplicationMenu() {',
        '    const menu = electron_1.Menu.getApplicationMenu();',
        '    electron_1.Menu.setApplicationMenu(menu);',
        '    void addWslConnectMenu(menu);',
        '}',
        'async function addWslConnectMenu(menu) {',
        '    const template = await Promise.resolve(wslEnabled ? { label: "Connect to WSL", submenu: { items: [{ label: "Ubuntu-24.04" }] } } : null);',
        '    if (!template) return;',
        '    const file = menu.items.find((item) => item.label === "File");',
        '    if (file) file.submenu.items.push(template);',
        '    electron_1.Menu.setApplicationMenu(menu);',
        '}',
        '',
    ].join('\n');
    const patched = patchMenuJsContent(officialMenu);
    assert.ok(patched);
    assert.equal(cleanMenuJsContent(patched), officialMenu);
    assert.equal(patchMenuJsContent(patched), patched);

    for (const wslEnabled of [false, true]) {
        const menu = { items: [{ label: 'File', submenu: { items: [] } }] };
        const applied = [];
        vm.runInNewContext(`${patched}\nsetupApplicationMenu();`, {
            wslEnabled,
            electron_1: { Menu: { getApplicationMenu: () => menu, setApplicationMenu: () => applied.push(menu.items[0].label) } },
        });
        await new Promise(setImmediate);
        assert.equal(menu.items[0].label, '文件');
        assert.equal(applied.at(-1), '文件');
        assert.equal(menu.items[0].submenu.items.length, wslEnabled ? 1 : 0);
        if (wslEnabled) {
            assert.equal(menu.items[0].submenu.items[0].label, '连接到 WSL');
            assert.equal(menu.items[0].submenu.items[0].submenu.items[0].label, 'Ubuntu-24.04');
        }
    }
});

test('menu injection translates Electron default Edit substitutions and speech third-level items', () => {
    const { patchMenuJsContent } = require('../lib/injections');
    const officialMenu = [
        'function setupApplicationMenu() {',
        '    const menu = electron_1.Menu.getApplicationMenu();',
        '    electron_1.Menu.setApplicationMenu(menu);',
        '}',
        '',
    ].join('\n');
    const patched = patchMenuJsContent(officialMenu);
    assert.ok(patched);

    const menu = {
        items: [{
            label: 'Edit',
            submenu: {
                items: [
                    { label: 'Undo' },
                    {
                        label: 'Substitutions',
                        submenu: {
                            items: [
                                { label: 'Show Substitutions' },
                                { label: 'Smart Quotes' },
                                { label: 'Smart Dashes' },
                                { label: 'Text Replacement' },
                            ],
                        },
                    },
                    {
                        label: 'Speech',
                        submenu: {
                            items: [
                                { label: 'Start Speaking' },
                                { label: 'Stop Speaking' },
                            ],
                        },
                    },
                ],
            },
        }],
    };
    vm.runInNewContext(`${patched}\nsetupApplicationMenu();`, {
        electron_1: { Menu: { getApplicationMenu: () => menu, setApplicationMenu: () => {} } },
    });
    const edit = menu.items[0];
    assert.equal(edit.label, '编辑');
    assert.equal(edit.submenu.items[0].label, '撤销');
    const substitutions = edit.submenu.items[1];
    assert.equal(substitutions.label, '替换');
    assert.equal(substitutions.submenu.items[0].label, '显示替换');
    assert.equal(substitutions.submenu.items[1].label, '智能引号');
    assert.equal(substitutions.submenu.items[2].label, '智能破折号');
    assert.equal(substitutions.submenu.items[3].label, '文本替换');
    const speech = edit.submenu.items[2];
    assert.equal(speech.label, '语音');
    assert.equal(speech.submenu.items[0].label, '开始朗读');
    assert.equal(speech.submenu.items[1].label, '停止朗读');
});

test('menu and tray injection upgrade an older translation map without requiring byte-identical content', () => {
    const { patchMenuJsContent, patchTrayJsContent, cleanMenuJsContent, cleanTrayJsContent } = require('../lib/injections');
    const officialMenu = [
        'function setupApplicationMenu() {',
        '    const menu = electron_1.Menu.getApplicationMenu();',
        '    electron_1.Menu.setApplicationMenu(menu);',
        '    void addWslConnectMenu(menu);',
        '}',
        '',
    ].join('\n');
    const freshMenu = patchMenuJsContent(officialMenu);
    assert.ok(freshMenu);
    assert.equal(patchMenuJsContent(freshMenu), freshMenu);

    // 模拟旧映射：去掉 Show Substitutions 等新键后的标记块
    const olderMenu = freshMenu.replace(
        "    'Show Substitutions': '显示替换', 'Smart Quotes': '智能引号', 'Smart Dashes': '智能破折号',\n    'Text Replacement': '文本替换', 'Start Speaking': '开始朗读', 'Stop Speaking': '停止朗读',\n",
        '',
    );
    assert.notEqual(olderMenu, freshMenu);
    const upgradedMenu = patchMenuJsContent(olderMenu);
    assert.equal(upgradedMenu, freshMenu);
    assert.equal(cleanMenuJsContent(upgradedMenu), cleanMenuJsContent(freshMenu));

    const officialTray = [
        'let tray = null;',
        'function createTray(actions) {',
        '    tray = electron_1.Menu.buildFromTemplate(actions);',
        '}',
        'function insertTrayMenuItem(options) {',
        '    return new electron_1.MenuItem(options);',
        '}',
        '',
    ].join('\n');
    const freshTray = patchTrayJsContent(officialTray);
    assert.ok(freshTray);
    assert.equal(patchTrayJsContent(freshTray), freshTray);
    const olderTray = freshTray.replace("'Connect to WSL': '连接到 WSL',\n    'Reopen Locally': '在本地重新打开'", '');
    assert.notEqual(olderTray, freshTray);
    const upgradedTray = patchTrayJsContent(olderTray);
    assert.equal(upgradedTray, freshTray);
    assert.equal(cleanTrayJsContent(upgradedTray), cleanTrayJsContent(freshTray));

    // 锚点丢失时仍 fail closed
    assert.equal(patchMenuJsContent(freshMenu.replace('electron_1.Menu.setApplicationMenu(menu);', '')), null);
    assert.equal(patchTrayJsContent(freshTray.replace('function createTray(actions) {', 'function createTray() {')), null);
});

test('tray injection accepts 2.19 createTray(actions, onClick) and still rejects unknown signatures', () => {
    const { patchTrayJsContent, cleanTrayJsContent } = require('../lib/injections');
    const tray219 = [
        'let tray = null;',
        'function createTray(actions, onClick) {',
        '    tray = electron_1.Menu.buildFromTemplate(actions);',
        '    if (onClick && !utils_1.isMacOS()) {',
        '        tray.on("click", onClick);',
        '    }',
        '}',
        'function insertTrayMenuItem(options) {',
        '    return new electron_1.MenuItem(options);',
        '}',
        'function updateTrayAgentCount(count) {',
        '    countItem.label =',
        '        (count > 0 ? `${count}` : \'No\') +',
        '            \' agent\' +',
        '            (count === 1 ? \'\' : \'s\') +',
        '            \' running\';',
        '}',
        '',
    ].join('\n');
    const patched = patchTrayJsContent(tray219);
    assert.ok(patched, '2.19 createTray(actions, onClick) must be accepted');
    assert.equal(patched.includes('translateTrayMenuItem'), true);
    assert.equal(patched.includes('function createTray(actions, onClick) {'), true);
    assert.equal(patchTrayJsContent(patched), patched);
    assert.equal(cleanTrayJsContent(patched).includes('translateTrayMenuItem'), false);
    assert.equal(patchTrayJsContent(tray219.replace('function createTray(actions, onClick) {', 'function createTray(actions, opts) {')), null);
});

test('menu injection rejects unrecognized duplicate application-menu calls', () => {
    const { patchMenuJsContent, cleanMenuJsContent } = require('../lib/injections');
    const legacyMenu = [
        'function setupApplicationMenu() {',
        "    const menu = { items: [{ label: 'File', submenu: { items: [{ label: 'New Window' }] } }] };",
        '    electron_1.Menu.setApplicationMenu(menu);',
        '}',
    ].join('\n');
    const patchedLegacy = patchMenuJsContent(legacyMenu);
    const applied = [];
    vm.runInNewContext(`${patchedLegacy}\nsetupApplicationMenu();`, {
        electron_1: { Menu: { setApplicationMenu: menu => applied.push(menu) } },
    });
    assert.equal(applied[0].items[0].label, '文件');
    assert.equal(applied[0].items[0].submenu.items[0].label, '新建窗口');
    assert.equal(cleanMenuJsContent(patchedLegacy), legacyMenu);
    assert.equal(patchMenuJsContent(patchedLegacy), patchedLegacy);
    assert.equal(patchMenuJsContent('electron_1.Menu.setApplicationMenu(menu);\nelectron_1.Menu.setApplicationMenu(menu);'), null);
});

test('2.16 main and tray patches localize Dock and asynchronous WSL menus without changing distro names', () => {
    const { patchMainDockMenuContent, patchTrayJsContent } = require('../lib/injections');
    const mainSource = [
        'if (electron_1.app.dock) {',
        '  const dockMenu = electron_1.Menu.buildFromTemplate([{',
        "    label: 'New Window',",
        '    click() {},',
        '  }]);',
        '  electron_1.app.dock.setMenu(dockMenu);',
        '}',
    ].join('\n');
    const patchedMain = patchMainDockMenuContent(mainSource);
    assert.match(patchedMain, /label: '新建窗口'/);
    assert.equal(patchMainDockMenuContent(patchedMain), patchedMain);
    assert.equal(patchMainDockMenuContent(mainSource.replace("label: 'New Window',", "label: 'Open Window',")), null);

    const traySource = [
        'let tray = null;',
        'let contextMenu = null;',
        'function createTray(actions) {',
        '  tray = { setContextMenu(menu) { this.menu = menu; } };',
        '  contextMenu = electron_1.Menu.buildFromTemplate(actions);',
        '  tray.setContextMenu(contextMenu);',
        '}',
        'function insertTrayMenuItem(position, options) {',
        '  contextMenu.insert(Math.min(position, contextMenu.items.length), new electron_1.MenuItem(options));',
        '  tray.setContextMenu(contextMenu);',
        '}',
    ].join('\n');
    const patchedTray = patchTrayJsContent(traySource);
    assert.ok(patchedTray);
    assert.equal(patchTrayJsContent(patchedTray), patchedTray);
    const menu = { items: [], insert(position, item) { this.items.splice(position, 0, item); } };
    const context = {
        electron_1: {
            Menu: { buildFromTemplate(actions) { menu.items.push(...actions); return menu; } },
            MenuItem: function MenuItem(options) { Object.assign(this, options); },
        },
    };
    vm.runInNewContext(`${patchedTray}\ncreateTray([{ label: 'No agents running' }]);\ninsertTrayMenuItem(1, { label: 'Connect to WSL', submenu: [{ label: 'Ubuntu-24.04' }] });\ninsertTrayMenuItem(2, { label: 'Reopen Locally' });`, context);
    assert.equal(menu.items[0].label, '无运行中的智能体');
    assert.equal(menu.items[1].label, '连接到 WSL');
    assert.equal(menu.items[1].submenu[0].label, 'Ubuntu-24.04');
    assert.equal(menu.items[2].label, '在本地重新打开');
});

test('patches the shared 2.10/2.11/2.12/2.13 conversation-title prompt in place and remains idempotent', () => {
    const {
        CONVERSATION_TITLE_PROMPT_210,
        LOCALIZED_CONVERSATION_TITLE_PROMPT_210,
        patchConversationTitlePromptBuffer,
    } = loadConversationTitlePatch();
    const originalPrompt = Buffer.from(CONVERSATION_TITLE_PROMPT_210, 'utf8');
    const localizedPrompt = Buffer.from(LOCALIZED_CONVERSATION_TITLE_PROMPT_210, 'utf8');
    const fixture = Buffer.concat([Buffer.from('prefix:'), originalPrompt, Buffer.from(':suffix')]);

    assert.ok(localizedPrompt.length <= originalPrompt.length);

    const first = patchConversationTitlePromptBuffer(fixture);
    assert.equal(first.changed, true);
    assert.equal(first.buffer.length, fixture.length);
    assert.equal(first.buffer.includes(originalPrompt), false);
    assert.equal(first.buffer.includes(localizedPrompt), true);

    const second = patchConversationTitlePromptBuffer(first.buffer);
    assert.equal(second.changed, false);
    assert.equal(second.buffer.length, fixture.length);
    assert.equal(Buffer.compare(second.buffer, first.buffer), 0);

    assert.throws(
        () => patchConversationTitlePromptBuffer(Buffer.from('unknown language server')),
        /expected exactly one original or localized conversation title prompt/,
    );
});

test('patches both title templates and upgrades a legacy-only patch without changing other bytes', () => {
    const {
        CONVERSATION_TITLE_PROMPT_210, LOCALIZED_CONVERSATION_TITLE_PROMPT_210,
        patchConversationTitlePromptBuffer, evaluateLanguageServerOfficiality,
    } = loadConversationTitlePatch();
    const attachmentPrompt = CONVERSATION_TITLE_PROMPT_210.replace('Respond with ONLY',
        'The USER may attach images and other files or media; use them to make the title specific to what the USER is asking about. Respond with ONLY');
    const legacy = Buffer.from(CONVERSATION_TITLE_PROMPT_210);
    const attachment = Buffer.from(attachmentPrompt);
    const prefix = Buffer.from('prefix:');
    const middle = Buffer.from(':between:');
    const suffix = Buffer.from(':suffix');
    const official = Buffer.concat([prefix, legacy, middle, attachment, suffix]);
    const first = patchConversationTitlePromptBuffer(official);
    assert.equal(first.changed, true);
    assert.equal(first.buffer.length, official.length);
    assert.equal(first.buffer.includes(legacy), false);
    assert.equal(first.buffer.includes(attachment), false);
    assert.ok(first.buffer.includes(Buffer.from(LOCALIZED_CONVERSATION_TITLE_PROMPT_210)));
    assert.ok(first.buffer.includes(Buffer.from('Use images and other attached files or media to make the title specific.')));
    assert.deepEqual(first.buffer.subarray(0, prefix.length), prefix);
    assert.deepEqual(first.buffer.subarray(prefix.length + legacy.length, prefix.length + legacy.length + middle.length), middle);
    assert.deepEqual(first.buffer.subarray(-suffix.length), suffix);
    assert.equal(patchConversationTitlePromptBuffer(first.buffer).changed, false);

    const partial = Buffer.from(official);
    patchConversationTitlePromptBuffer(legacy).buffer.copy(partial, prefix.length);
    const upgraded = patchConversationTitlePromptBuffer(partial);
    assert.equal(upgraded.changed, true);
    assert.deepEqual(upgraded.buffer, first.buffer);
    for (const bad of [
        Buffer.concat([official, attachment]),
        Buffer.concat([legacy, Buffer.from('You are a conversation title generator. Unknown template.')]),
    ]) {
        assert.throws(() => patchConversationTitlePromptBuffer(bad), /conversation title prompt/);
        assert.equal(evaluateLanguageServerOfficiality(Buffer.concat([bad, Buffer.alloc(1024 * 1024)]), new Set()).ok, false);
    }
});

test('patches the 2.23 attachment-only title template and restores its locked official bytes', () => {
    const {
        CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS, LOCALIZED_CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS,
        SUBAGENT_ROLE_DESCRIPTION, TOOL_SUMMARY_DESCRIPTION, COMMAND_TOOL_SUMMARY_DESCRIPTION,
        patchConversationTitlePromptBuffer, evaluateLanguageServerOfficiality,
        patchLanguageServerInPlace, restoreLanguageServerFromBackup, getLanguageServerMetaPath,
    } = loadConversationTitlePatch();
    const title = Buffer.from(CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS);
    const field = 'json:"toolSummary" jsonschema:"required" jsonschema_description:"';
    const prefix = Buffer.from('TypeName:DeepCoder\0CommandLine:git status --short\0');
    const suffix = Buffer.from(JSON.stringify(field + COMMAND_TOOL_SUMMARY_DESCRIPTION + '"').repeat(4));
    const official = Buffer.concat([prefix, title, Buffer.from('\0' + SUBAGENT_ROLE_DESCRIPTION + '\0'
        + TOOL_SUMMARY_DESCRIPTION + '\0' + field + COMMAND_TOOL_SUMMARY_DESCRIPTION + '"\0'), suffix,
        Buffer.alloc(1024 * 1024)]);
    const first = patchConversationTitlePromptBuffer(official);
    assert.equal(first.changed, true);
    assert.equal(first.buffer.length, official.length);
    assert.ok(!first.buffer.includes(title));
    assert.ok(first.buffer.includes(Buffer.from(LOCALIZED_CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS)));
    assert.deepEqual(first.buffer.subarray(0, prefix.length), prefix);
    assert.deepEqual(first.buffer.subarray(official.length - suffix.length - 1024 * 1024),
        official.subarray(official.length - suffix.length - 1024 * 1024));
    assert.equal(patchConversationTitlePromptBuffer(first.buffer).changed, false);
    assert.equal(evaluateLanguageServerOfficiality(official, new Set()).ok, true);
    assert.equal(evaluateLanguageServerOfficiality(first.buffer, new Set()).ok, false);
    assert.equal(evaluateLanguageServerOfficiality(official, new Set(), { strictHash: true }).ok, false);
    for (const bad of [
        Buffer.concat([official, title]),
        Buffer.concat([official, Buffer.from('You are a conversation title generator. Unknown template.')]),
        Buffer.from(TOOL_SUMMARY_DESCRIPTION),
    ]) {
        assert.throws(() => patchConversationTitlePromptBuffer(bad), /conversation title prompt/);
        assert.equal(evaluateLanguageServerOfficiality(bad, new Set()).ok, false);
    }
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-title-223-'));
    const target = path.join(tmpRoot, 'language_server');
    try {
        fs.writeFileSync(target, official);
        assert.equal(patchLanguageServerInPlace(target, new Set(), { resign: false }), true);
        assert.deepEqual(fs.readFileSync(target + '.bak'), official);
        assert.equal(JSON.parse(fs.readFileSync(getLanguageServerMetaPath(target))).sha256,
            evaluateLanguageServerOfficiality(official, new Set()).hash);
        assert.equal(patchLanguageServerInPlace(target, new Set(), { resign: false }), true);
        assert.deepEqual(fs.readFileSync(target), first.buffer);
        assert.deepEqual(restoreLanguageServerFromBackup(target, new Set()), { required: true, restored: true });
        assert.deepEqual(fs.readFileSync(target), official);
        assert.equal(fs.existsSync(target + '.bak'), false);
        assert.equal(fs.existsSync(getLanguageServerMetaPath(target)), false);
    } finally {
        fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
});

test('patches the subagent display Role description without changing invocation identifiers', () => {
    const { CONVERSATION_TITLE_PROMPT_210, SUBAGENT_ROLE_DESCRIPTION, LOCALIZED_SUBAGENT_ROLE_DESCRIPTION, patchConversationTitlePromptBuffer, evaluateLanguageServerOfficiality } = loadConversationTitlePatch();
    assert.equal(typeof SUBAGENT_ROLE_DESCRIPTION, 'string');
    const prefix = Buffer.from(CONVERSATION_TITLE_PROMPT_210 + '\0TypeName:DeepCoder\0Role=jsonschema_description:"');
    const suffix = Buffer.from('"\0Name:worker_name\0');
    const official = Buffer.concat([prefix, Buffer.from(SUBAGENT_ROLE_DESCRIPTION), suffix]);
    const patched = patchConversationTitlePromptBuffer(official);
    assert.equal(patched.buffer.length, official.length);
    assert.ok(patched.buffer.includes(Buffer.from(LOCALIZED_SUBAGENT_ROLE_DESCRIPTION)));
    assert.match(LOCALIZED_SUBAGENT_ROLE_DESCRIPTION, /Simplified Chinese/);
    assert.ok(!patched.buffer.includes(Buffer.from(SUBAGENT_ROLE_DESCRIPTION)));
    assert.deepEqual(patched.buffer.subarray(-suffix.length), suffix);
    assert.equal(patchConversationTitlePromptBuffer(patched.buffer).changed, false);
    const titleOnly = patchConversationTitlePromptBuffer(Buffer.from(CONVERSATION_TITLE_PROMPT_210)).buffer;
    const partial = Buffer.concat([titleOnly, prefix.subarray(Buffer.byteLength(CONVERSATION_TITLE_PROMPT_210)), Buffer.from(SUBAGENT_ROLE_DESCRIPTION), suffix]);
    assert.deepEqual(patchConversationTitlePromptBuffer(partial).buffer, patched.buffer);
    for (const bad of [Buffer.concat([official, Buffer.from(SUBAGENT_ROLE_DESCRIPTION)]), Buffer.concat([Buffer.from(CONVERSATION_TITLE_PROMPT_210), Buffer.from("A 2-5 word description of the subagent's role. Unknown variant.")]), Buffer.from(CONVERSATION_TITLE_PROMPT_210 + '\0json:"Role" jsonschema:"required" jsonschema_description:"Unknown updated Role description."')]) {
        assert.throws(() => patchConversationTitlePromptBuffer(bad), /conversation title prompt/);
        assert.equal(evaluateLanguageServerOfficiality(Buffer.concat([bad, Buffer.alloc(1024 * 1024)]), new Set()).ok, false);
    }
});

test('upgrades a backed-up partial title patch, rejects unrelated changes, and restores the official bytes', () => {
    const {
        CONVERSATION_TITLE_PROMPT_210, patchConversationTitlePromptBuffer,
        patchLanguageServerInPlace, restoreLanguageServerFromBackup, getLanguageServerMetaPath,
    } = loadConversationTitlePatch();
    const legacy = Buffer.from(CONVERSATION_TITLE_PROMPT_210);
    const attachment = Buffer.from(CONVERSATION_TITLE_PROMPT_210.replace('Respond with ONLY',
        'The USER may attach images and other files or media; use them to make the title specific to what the USER is asking about. Respond with ONLY'));
    const official = Buffer.concat([legacy, Buffer.from(':between:'), attachment, Buffer.alloc(1024 * 1024, 0x42)]);
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-title-dual-'));
    const target = path.join(tmpRoot, 'language_server');
    try {
        const partial = Buffer.from(official);
        patchConversationTitlePromptBuffer(legacy).buffer.copy(partial);
        fs.writeFileSync(target, partial);
        fs.writeFileSync(target + '.bak', official);
        const tampered = Buffer.from(partial);
        tampered[tampered.length - 1] ^= 1;
        fs.writeFileSync(target, tampered);
        assert.equal(patchLanguageServerInPlace(target, new Set(), { resign: false }), false);
        assert.deepEqual(fs.readFileSync(target), tampered);
        fs.writeFileSync(target, partial);
        assert.equal(patchLanguageServerInPlace(target, new Set(), { resign: false }), true);
        const patched = fs.readFileSync(target);
        assert.equal(patched.includes(attachment), false);
        assert.equal(patchLanguageServerInPlace(target, new Set(), { resign: false }), true);
        assert.deepEqual(fs.readFileSync(target), patched);
        assert.deepEqual(fs.readFileSync(target + '.bak'), official);
        assert.deepEqual(restoreLanguageServerFromBackup(target, new Set()), { required: true, restored: true });
        assert.deepEqual(fs.readFileSync(target), official);
        assert.equal(fs.existsSync(target + '.bak'), false);
        assert.equal(fs.existsSync(getLanguageServerMetaPath(target)), false);
        const { LOCALIZED_CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS } = loadConversationTitlePatch();
        fs.writeFileSync(target, Buffer.from(LOCALIZED_CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS));
        assert.deepEqual(restoreLanguageServerFromBackup(target, new Set()), { required: true, restored: false });
    } finally {
        fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
});

test('localizes generic and command tool summaries without touching Go type symbols or command fields', () => {
    const {
        CONVERSATION_TITLE_PROMPT_210, TOOL_SUMMARY_DESCRIPTION, LOCALIZED_TOOL_SUMMARY_DESCRIPTION,
        COMMAND_TOOL_SUMMARY_DESCRIPTION, LOCALIZED_COMMAND_TOOL_SUMMARY_DESCRIPTION,
        patchConversationTitlePromptBuffer, evaluateLanguageServerOfficiality, restoreLanguageServerFromBackup,
    } = loadConversationTitlePatch();
    assert.equal(typeof TOOL_SUMMARY_DESCRIPTION, 'string');
    assert.equal(typeof COMMAND_TOOL_SUMMARY_DESCRIPTION, 'string');
    const field = 'json:"toolSummary" jsonschema:"required" jsonschema_description:"';
    // Go also stores this description in escaped type names; those are not runtime schema tags.
    const symbols = Buffer.from(JSON.stringify(field + COMMAND_TOOL_SUMMARY_DESCRIPTION + '"').repeat(4));
    const prefix = Buffer.from(CONVERSATION_TITLE_PROMPT_210 + '\0CommandLine:git status --short\0');
    const official = Buffer.concat([prefix, Buffer.from(TOOL_SUMMARY_DESCRIPTION + '\0' + field + COMMAND_TOOL_SUMMARY_DESCRIPTION + '"\0'), symbols]);
    const patched = patchConversationTitlePromptBuffer(official);
    assert.equal(patched.buffer.length, official.length);
    assert.ok(patched.buffer.includes(Buffer.from(LOCALIZED_TOOL_SUMMARY_DESCRIPTION)));
    assert.ok(patched.buffer.includes(Buffer.from(field + LOCALIZED_COMMAND_TOOL_SUMMARY_DESCRIPTION)));
    assert.ok(patched.buffer.includes(Buffer.from('CommandLine:git status --short')));
    assert.deepEqual(patched.buffer.subarray(-symbols.length), symbols);
    assert.equal(patched.buffer.includes(Buffer.from(TOOL_SUMMARY_DESCRIPTION)), false);
    assert.equal(patched.buffer.includes(Buffer.from(field + COMMAND_TOOL_SUMMARY_DESCRIPTION)), false);
    assert.equal(patchConversationTitlePromptBuffer(patched.buffer).changed, false);
    for (const text of [LOCALIZED_TOOL_SUMMARY_DESCRIPTION, LOCALIZED_COMMAND_TOOL_SUMMARY_DESCRIPTION]) {
        assert.match(text, /Simplified Chinese/);
        assert.match(text, /Do not use English prose/);
        assert.match(text, /technical identifiers/);
    }
    const partial = Buffer.from(official);
    patchConversationTitlePromptBuffer(Buffer.from(CONVERSATION_TITLE_PROMPT_210)).buffer.copy(partial);
    assert.deepEqual(patchConversationTitlePromptBuffer(partial).buffer, patched.buffer);
    const initialSummary = "Brief task label in the USER's language; Simplified Chinese for Chinese requests. Use a noun phrase, 2-5 words for alphabetic languages, sentence case. Preserve technical identifiers.";
    const initialCommandSummary = "Brief command task noun phrase in USER's language; Simplified Chinese for Chinese requests. Use 2-5 words in alphabetic languages, sentence case. Preserve technical identifiers.";
    const initial = Buffer.from(patched.buffer);
    for (const [currentText, previousText, size] of [
        [LOCALIZED_TOOL_SUMMARY_DESCRIPTION, initialSummary, Buffer.byteLength(TOOL_SUMMARY_DESCRIPTION)],
        [field + LOCALIZED_COMMAND_TOOL_SUMMARY_DESCRIPTION, field + initialCommandSummary, Buffer.byteLength(field + COMMAND_TOOL_SUMMARY_DESCRIPTION)],
    ]) {
        Buffer.from(previousText.padEnd(size, ' ')).copy(initial, initial.indexOf(currentText));
    }
    assert.deepEqual(patchConversationTitlePromptBuffer(initial).buffer, patched.buffer);
    assert.equal(evaluateLanguageServerOfficiality(Buffer.concat([initial, Buffer.alloc(1024 * 1024)]), new Set()).ok, false);
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-summary-no-backup-'));
    try {
        const target = path.join(tmpRoot, 'language_server');
        const previousOnly = Buffer.from(initialSummary + '\0' + field + initialCommandSummary);
        fs.writeFileSync(target, previousOnly);
        const restore = restoreLanguageServerFromBackup(target, new Set());
        assert.equal(restore.required, true);
        assert.equal(restore.restored, false);
        assert.deepEqual(fs.readFileSync(target), previousOnly);
    } finally {
        fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
    for (const bad of [
        Buffer.concat([official, Buffer.from(TOOL_SUMMARY_DESCRIPTION)]),
        Buffer.concat([official, Buffer.from(field + COMMAND_TOOL_SUMMARY_DESCRIPTION)]),
        Buffer.from(CONVERSATION_TITLE_PROMPT_210 + '\0' + field + 'Unknown command summary description.'),
        Buffer.from(CONVERSATION_TITLE_PROMPT_210 + '\0Brief 2-5 word noun phrase describing the specific task. Unknown variant.'),
    ]) {
        assert.throws(() => patchConversationTitlePromptBuffer(bad), /conversation title prompt/);
        assert.equal(evaluateLanguageServerOfficiality(Buffer.concat([bad, Buffer.alloc(1024 * 1024)]), new Set()).ok, false);
    }
});

test('ties the conversation-title language patch to install rollback and official restore', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');
    const titlePromptSource = fs.readFileSync(require.resolve('../lib/title-prompt.js'), 'utf8');

    assert.match(titlePromptSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_211 = "701d9a66ee57b272fd7961f1a2f380be6e11daa7819530af059bbc4b2e82337d";/);
    assert.match(titlePromptSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_2120 = "c1382418c46362916ebc35b967684a4dcd44169963ba1feff31f99589832a20e";/);
    assert.match(titlePromptSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_2122 = "424ed4ef6fc9cb470ce785d8f4b392de3fa94fd16d030e6ff83e043440659f94";/);
    assert.match(titlePromptSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_213 = "a027c2931cb4d8440403006dc1cb4c91e14faa169a537517124c54eb74203354";/);
    assert.match(titlePromptSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_214 = "d2e5f72249082f895785303108152e51954389b50b133392e32e284867dd7b5f";/);
    assert.match(titlePromptSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_215 = "3f1d5996fe3af7c2556db7f580b76b4231857a5b20d53e90b2c4135f75a297a3";/);
    assert.match(titlePromptSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_2151 = "fd40688084a6b5a84ce0f0d6b44f142c88929f11ba47a823c4bdf055ac8864b7";/);
    assert.match(titlePromptSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_217 = "a2d7b87f7740aa0b2cfd8412a47feb017961f1ed9a74cc8d5b38df1b939d0b79";/);
    assert.match(titlePromptSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_2181 = "1ed84e6a1d1e51064d80c9f382ab3a519eb2775cb91d552c63064a18cfdf3cf2";/);
    assert.match(titlePromptSource, /SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256/);
    const { OFFICIAL_WINDOWS_2282_SHA256 } = require('../lib/tool-card-archive');
    assert.equal(OFFICIAL_WINDOWS_2282_SHA256, 'a51a80eb1b355dc523dd9a6d7cec098ad450e3c9fb30d6001806cac86814f37b');
    assert.ok(require('../lib/title-prompt').SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(OFFICIAL_WINDOWS_2282_SHA256));
    assert.match(
        titlePromptSource,
        /module\.exports = \{[\s\S]*OFFICIAL_LANGUAGE_SERVER_SHA256_2181,/,
    );

    const {
        OFFICIAL_LANGUAGE_SERVER_SHA256_215,
        OFFICIAL_LANGUAGE_SERVER_SHA256_2151,
        OFFICIAL_LANGUAGE_SERVER_SHA256_217,
        OFFICIAL_LANGUAGE_SERVER_SHA256_2181,
        OFFICIAL_LANGUAGE_SERVER_SHA256_2211,
        OFFICIAL_LANGUAGE_SERVER_SHA256_2220,
        OFFICIAL_LANGUAGE_SERVER_SHA256_2230,
        OFFICIAL_LANGUAGE_SERVER_SHA256_2240,
        OFFICIAL_LANGUAGE_SERVER_SHA256_2290,
        SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256,
        patchConversationTitlePromptBuffer,
        CONVERSATION_TITLE_PROMPT_210,
        LOCALIZED_CONVERSATION_TITLE_PROMPT_210,
    } = require('../lib/title-prompt');
    assert.equal(
        OFFICIAL_LANGUAGE_SERVER_SHA256_215,
        '3f1d5996fe3af7c2556db7f580b76b4231857a5b20d53e90b2c4135f75a297a3',
    );
    assert.equal(
        OFFICIAL_LANGUAGE_SERVER_SHA256_2151,
        'fd40688084a6b5a84ce0f0d6b44f142c88929f11ba47a823c4bdf055ac8864b7',
    );
    assert.equal(
        OFFICIAL_LANGUAGE_SERVER_SHA256_217,
        'a2d7b87f7740aa0b2cfd8412a47feb017961f1ed9a74cc8d5b38df1b939d0b79',
    );
    assert.equal(
        OFFICIAL_LANGUAGE_SERVER_SHA256_2181,
        '1ed84e6a1d1e51064d80c9f382ab3a519eb2775cb91d552c63064a18cfdf3cf2',
    );
    assert.equal(SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(OFFICIAL_LANGUAGE_SERVER_SHA256_215), true);
    assert.equal(SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(OFFICIAL_LANGUAGE_SERVER_SHA256_2151), true);
    assert.equal(SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(OFFICIAL_LANGUAGE_SERVER_SHA256_217), true);
    assert.equal(SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(OFFICIAL_LANGUAGE_SERVER_SHA256_2181), true);
    assert.equal(OFFICIAL_LANGUAGE_SERVER_SHA256_2211, '8e791c3a4f7357605609ba9e60b0b9656f6cb436718e29ebcc0dd4f57eb663c7');
    assert.equal(SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(OFFICIAL_LANGUAGE_SERVER_SHA256_2211), true);
    assert.equal(OFFICIAL_LANGUAGE_SERVER_SHA256_2220, '11ae03b090e9fb548f99d8547aeab030d2a8dba9cc03aff897e23f6a1977956b');
    assert.equal(SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(OFFICIAL_LANGUAGE_SERVER_SHA256_2220), true);
    assert.equal(OFFICIAL_LANGUAGE_SERVER_SHA256_2230, 'ecc463b48ba0a6902fe0975d6ef357d504038a1b818387f0868348d92fcccfbe');
    assert.equal(SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(OFFICIAL_LANGUAGE_SERVER_SHA256_2230), true);
    assert.equal(OFFICIAL_LANGUAGE_SERVER_SHA256_2240, '12ae561f6f070b52d8342056fa28c9e45043f07712bb735868842c0314257dc4');
    assert.equal(SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(OFFICIAL_LANGUAGE_SERVER_SHA256_2240), true);
    assert.equal(OFFICIAL_LANGUAGE_SERVER_SHA256_2290, 'c98e7c331da5bcc37002a550e7d625b4c636f775fa2804f73777c6a500e1c3d5');
    assert.equal(SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(OFFICIAL_LANGUAGE_SERVER_SHA256_2290), true);

    const officialPrompt = Buffer.from(CONVERSATION_TITLE_PROMPT_210, 'utf8');
    const localizedPrompt = Buffer.from(LOCALIZED_CONVERSATION_TITLE_PROMPT_210, 'utf8');
    const fixture2151 = Buffer.concat([
        Buffer.from('ls2151-prefix'),
        officialPrompt,
        Buffer.alloc(64, 0x20),
        Buffer.from('ls2151-suffix'),
    ]);
    const patched2151 = patchConversationTitlePromptBuffer(fixture2151);
    assert.equal(patched2151.changed, true);
    assert.equal(patched2151.buffer.length, fixture2151.length);
    assert.equal(patched2151.buffer.includes(officialPrompt), false);
    assert.equal(patched2151.buffer.includes(localizedPrompt), true);
    assert.equal(patched2151.buffer.includes(Buffer.from('ls2151-prefix')), true);
    assert.equal(patched2151.buffer.includes(Buffer.from('ls2151-suffix')), true);
    assert.match(titlePromptSource, /function patchConversationTitlePrompt\(resourcesDir(?:, options = \{\})?\)/);
    assert.match(engineSource, /return rollbackFailed20\(resourcesDir, '会话标题语言补丁失败', options\)/);
    assert.match(titlePromptSource, /function restoreConversationTitlePrompt\(resourcesDir(?:, options = \{\})?\)/);
    assert.match(engineSource, /const result = restoreConversationTitlePrompt\(resourcesDir/);
    assert.match(titlePromptSource, /language_server\.exe/);
    assert.match(titlePromptSource, /\$\{languageServerPath\}\.bak/);
    assert.match(engineSource, /patchConversationTitlePrompt\(resourcesDir/);
    assert.match(
        engineSource,
        /patchConversationTitlePrompt\(resourcesDir[\s\S]*?resignAppOnMac\(resourcesDir\)/,
        'title patch must run before outer app re-sign on macOS',
    );
});

test('locks a verified macOS language_server hash and re-signs the binary after the equal-length patch', () => {
    const titlePromptSource = fs.readFileSync(require.resolve('../lib/title-prompt.js'), 'utf8');

    assert.match(titlePromptSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_213 = "5aa1a93c49bc0149cab4e3d8ae811223041a1564a1e0fd822e9b6badb443b5aa";/);
    assert.match(titlePromptSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_214 = "978c3352f64c2c6bd627640392539aa29c1123b7f95b1fdde024ded96f30cf31";/);
    assert.match(titlePromptSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_215 = "bc21e4e26f86e8de001a9257750fbc59dcf912fbf2707f73bd050e86eff6502f";/);
    assert.match(titlePromptSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_2151 = "46a296d040163fd311948fbcb3ff0c9fb4ebf153083b4c17a89039e64fe85354";/);
    assert.match(titlePromptSource, /SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256/);
    const {
        OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_215,
        OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_2151,
        OFFICIAL_DARWIN_2290_SHA256,
        OFFICIAL_DARWIN_2291_SHA256,
        OFFICIAL_DARWIN_2312_SHA256,
        SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256,
    } = require('../lib/title-prompt');
    assert.equal(
        OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_215,
        'bc21e4e26f86e8de001a9257750fbc59dcf912fbf2707f73bd050e86eff6502f',
    );
    assert.equal(
        OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_2151,
        '46a296d040163fd311948fbcb3ff0c9fb4ebf153083b4c17a89039e64fe85354',
    );
    assert.equal(
        SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256.has(OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_2151),
        true,
    );
    assert.equal(
        SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256.has(OFFICIAL_DARWIN_2290_SHA256),
        true,
    );
    assert.equal(
        SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256.has(OFFICIAL_DARWIN_2291_SHA256),
        true,
    );
    assert.equal(
        SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256.has(OFFICIAL_DARWIN_2312_SHA256),
        true,
    );
    assert.match(titlePromptSource, /com\.apple\.security\.cs\.allow-jit/);
    assert.match(titlePromptSource, /codesign/);
    assert.match(titlePromptSource, /if \(process\.platform === 'darwin' && options\.resign !== false\)/);
    assert.match(titlePromptSource, /function resignLanguageServerOnMac\(/);
    assert.match(
        titlePromptSource,
        /if \(process\.platform !== 'win32' && process\.platform !== 'darwin'\) return true;/,
    );
    assert.doesNotMatch(
        titlePromptSource,
        /function patchConversationTitlePrompt\(resourcesDir\) \{\s*if \(process\.platform !== 'win32'\) return true;/,
    );
});

test('patches a darwin language_server fixture, stays idempotent, and restores the official backup', () => {
    const {
        CONVERSATION_TITLE_PROMPT_210,
        LOCALIZED_CONVERSATION_TITLE_PROMPT_210,
        patchLanguageServerInPlace,
        restoreLanguageServerFromBackup,
    } = loadConversationTitlePatch();
    const crypto = require('node:crypto');
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-title-darwin-'));
    const binDir = path.join(tmpRoot, 'bin');
    fs.mkdirSync(binDir);
    const languageServerPath = path.join(binDir, 'language_server');
    const originalPrompt = Buffer.from(CONVERSATION_TITLE_PROMPT_210, 'utf8');
    const localizedPrompt = Buffer.from(LOCALIZED_CONVERSATION_TITLE_PROMPT_210, 'utf8');
    // Keep the fixture large enough to satisfy the official-backup size guard.
    const official = Buffer.concat([
        Buffer.from('official-prefix'),
        originalPrompt,
        Buffer.alloc(1024 * 1024, 0x41),
    ]);
    fs.writeFileSync(languageServerPath, official);
    const officialHash = crypto.createHash('sha256').update(official).digest('hex');
    const supported = new Set([officialHash]);

    assert.equal(patchLanguageServerInPlace(languageServerPath, supported, { resign: false }), true);
    const patched = fs.readFileSync(languageServerPath);
    assert.equal(patched.length, official.length);
    assert.equal(patched.includes(originalPrompt), false);
    assert.ok(patched.includes(localizedPrompt));
    assert.ok(fs.existsSync(`${languageServerPath}.bak`));

    assert.equal(patchLanguageServerInPlace(languageServerPath, supported, { resign: false }), true);

    const restore = restoreLanguageServerFromBackup(languageServerPath, supported);
    assert.equal(restore.required, true);
    assert.equal(restore.restored, true);
    assert.equal(fs.existsSync(`${languageServerPath}.bak`), false);
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(languageServerPath)).digest('hex'), officialHash);

    fs.rmSync(tmpRoot, { recursive: true, force: true });
});

function writeLanguageServerFixture(filePath, { includeOfficial = true, includeLocalized = false, padding = 1024 * 1024 } = {}) {
    const {
        CONVERSATION_TITLE_PROMPT_210,
        LOCALIZED_CONVERSATION_TITLE_PROMPT_210,
    } = loadConversationTitlePatch();
    const parts = [Buffer.from('fixture-prefix')];
    if (includeOfficial) parts.push(Buffer.from(CONVERSATION_TITLE_PROMPT_210, 'utf8'));
    if (includeLocalized) parts.push(Buffer.from(LOCALIZED_CONVERSATION_TITLE_PROMPT_210, 'utf8'));
    parts.push(Buffer.alloc(padding, 0x42));
    const buf = Buffer.concat(parts);
    fs.writeFileSync(filePath, buf);
    return buf;
}

test('bootstraps language_server official hash without allowlist and locks sidecar metadata', () => {
    const {
        patchLanguageServerInPlace,
        restoreLanguageServerFromBackup,
        getLanguageServerMetaPath,
    } = loadConversationTitlePatch();
    const crypto = require('node:crypto');
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-title-bootstrap-'));
    const binDir = path.join(tmpRoot, 'bin');
    fs.mkdirSync(binDir);
    const languageServerPath = path.join(binDir, 'language_server');
    const official = writeLanguageServerFixture(languageServerPath);
    const officialHash = crypto.createHash('sha256').update(official).digest('hex');
    const emptyAllowlist = new Set();

    assert.equal(patchLanguageServerInPlace(languageServerPath, emptyAllowlist, { resign: false }), true);
    const metaPath = getLanguageServerMetaPath(languageServerPath);
    assert.ok(fs.existsSync(`${languageServerPath}.bak`));
    assert.ok(fs.existsSync(metaPath));
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    assert.equal(meta.sha256, officialHash);
    assert.equal(meta.source, 'bootstrap');

    // reinstall remains idempotent via bak + meta
    assert.equal(patchLanguageServerInPlace(languageServerPath, emptyAllowlist, { resign: false }), true);

    const restore = restoreLanguageServerFromBackup(languageServerPath, emptyAllowlist, { strictHash: false });
    assert.equal(restore.required, true);
    assert.equal(restore.restored, true);
    assert.equal(fs.existsSync(`${languageServerPath}.bak`), false);
    assert.equal(fs.existsSync(metaPath), false);
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(languageServerPath)).digest('hex'), officialHash);
    fs.rmSync(tmpRoot, { recursive: true, force: true });
});

test('retries language-server restore after backup or metadata cleanup fails and permits a new install', t => {
    const title = loadConversationTitlePatch();
    for (const suffix of ['.bak', '.meta.json']) {
        const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-title-cleanup-'));
        t.after(() => fs.rmSync(root, { recursive: true, force: true }));
        const bin = path.join(root, 'bin'); fs.mkdirSync(bin);
        const target = path.join(bin, process.platform === 'win32' ? 'language_server.exe' : 'language_server');
        const official = writeLanguageServerFixture(target);
        const supported = new Set([require('node:crypto').createHash('sha256').update(official).digest('hex')]);
        assert.equal(title.patchLanguageServerInPlace(target, supported, { resign: false }), true);
        const meta = fs.readFileSync(target + '.meta.json');
        const unlink = fs.unlinkSync; let blocked = true;
        const mock = t.mock.method(fs, 'unlinkSync', file => {
            if (blocked && file === target + suffix) throw new Error('simulated cleanup failure');
            return unlink(file);
        });
        assert.deepEqual(title.restoreLanguageServerFromBackup(target, supported), { required: true, restored: false });
        assert.ok(fs.readFileSync(target).equals(official));
        assert.ok(fs.readFileSync(target + '.bak').equals(official), 'recoverable official backup retained');
        assert.ok(fs.readFileSync(target + '.meta.json').equals(meta), 'hash lock retained');
        blocked = false;
        assert.equal(title.preflightConversationTitlePrompt(root, { restore: true }), true);
        assert.deepEqual(title.restoreLanguageServerFromBackup(target, supported), { required: true, restored: true });
        assert.equal(fs.existsSync(target + '.bak'), false); assert.equal(fs.existsSync(target + '.meta.json'), false);
        assert.equal(title.patchLanguageServerInPlace(target, supported, { resign: false }), true);
        assert.equal(title.restoreLanguageServerFromBackup(target, supported).restored, true);
        mock.mock.restore();
    }
});

test('finishes a previously restored official server with a matching orphan metadata lock', t => {
    const title = loadConversationTitlePatch();
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-title-orphan-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const bin = path.join(root, 'bin'); fs.mkdirSync(bin);
    const target = path.join(bin, process.platform === 'win32' ? 'language_server.exe' : 'language_server');
    const official = writeLanguageServerFixture(target);
    const hash = require('node:crypto').createHash('sha256').update(official).digest('hex');
    const supported = new Set([hash]);
    fs.writeFileSync(target + '.meta.json', JSON.stringify({ sha256: hash }));
    assert.equal(title.preflightConversationTitlePrompt(root, { restore: true }), true);
    assert.deepEqual(title.restoreLanguageServerFromBackup(target, supported, { strictHash: true }), { required: true, restored: true });
    assert.ok(fs.readFileSync(target).equals(official)); assert.equal(fs.existsSync(target + '.meta.json'), false);
    assert.equal(title.patchLanguageServerInPlace(target, supported, { resign: false, strictHash: true }), true);
});

test('rejects damaged or mismatching orphan metadata without cleaning or modifying any files', t => {
    const title = loadConversationTitlePatch();
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-title-orphan-guard-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const bin = path.join(root, 'bin'); fs.mkdirSync(bin);
    const target = path.join(bin, process.platform === 'win32' ? 'language_server.exe' : 'language_server');
    const official = writeLanguageServerFixture(target);
    const hash = require('node:crypto').createHash('sha256').update(official).digest('hex');
    const supported = new Set([hash]);
    for (const meta of ['{', '{}', JSON.stringify({ sha256: 'wrong' }), JSON.stringify({ sha256: hash })]) {
        const content = meta.includes(hash) ? title.patchConversationTitlePromptBuffer(official).buffer : official;
        fs.writeFileSync(target, content); fs.writeFileSync(target + '.meta.json', meta);
        if (process.platform === 'win32' || process.platform === 'darwin') assert.equal(title.preflightConversationTitlePrompt(root, { restore: true }), false);
        assert.deepEqual(title.restoreLanguageServerFromBackup(target, supported), { required: true, restored: false });
        assert.equal(title.patchLanguageServerInPlace(target, supported, { resign: false }), false);
        assert.ok(fs.readFileSync(target).equals(content)); assert.equal(fs.readFileSync(target + '.meta.json', 'utf8'), meta);
        assert.equal(fs.existsSync(target + '.bak'), false);
    }
});

test('fails closed on non-official language_server shapes and honors strict hash mode', () => {
    const {
        patchLanguageServerInPlace,
        evaluateLanguageServerOfficiality,
    } = loadConversationTitlePatch();
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-title-bootstrap-guard-'));
    const binDir = path.join(tmpRoot, 'bin');
    fs.mkdirSync(binDir);
    const emptyAllowlist = new Set();

    const localizedPath = path.join(binDir, 'language_server_localized');
    writeLanguageServerFixture(localizedPath, { includeOfficial: false, includeLocalized: true });
    assert.equal(patchLanguageServerInPlace(localizedPath, emptyAllowlist, { resign: false }), false);

    const tinyPath = path.join(binDir, 'language_server_tiny');
    writeLanguageServerFixture(tinyPath, { padding: 16 });
    assert.equal(patchLanguageServerInPlace(tinyPath, emptyAllowlist, { resign: false }), false);

    const duplicatePath = path.join(binDir, 'language_server_dup');
    const { CONVERSATION_TITLE_PROMPT_210 } = loadConversationTitlePatch();
    const prompt = Buffer.from(CONVERSATION_TITLE_PROMPT_210, 'utf8');
    fs.writeFileSync(duplicatePath, Buffer.concat([
        Buffer.from('a'),
        prompt,
        Buffer.from('b'),
        prompt,
        Buffer.alloc(1024 * 1024, 0x43),
    ]));
    assert.equal(patchLanguageServerInPlace(duplicatePath, emptyAllowlist, { resign: false }), false);

    const unknownPath = path.join(binDir, 'language_server_unknown');
    const unknown = writeLanguageServerFixture(unknownPath);
    const unknownHash = require('node:crypto').createHash('sha256').update(unknown).digest('hex');
    const evaluation = evaluateLanguageServerOfficiality(unknown, emptyAllowlist, { strictHash: true });
    assert.equal(evaluation.ok, false);
    assert.equal(evaluation.reason, 'strict-hash-miss');
    assert.equal(patchLanguageServerInPlace(unknownPath, emptyAllowlist, { resign: false, strictHash: true }), false);

    // allowlisted strict mode still accepts
    const allowlistedPath = path.join(binDir, 'language_server_allowlisted');
    const allowlisted = writeLanguageServerFixture(allowlistedPath);
    const allowlistedHash = require('node:crypto').createHash('sha256').update(allowlisted).digest('hex');
    assert.equal(patchLanguageServerInPlace(allowlistedPath, new Set([allowlistedHash]), { resign: false, strictHash: true }), true);

    fs.rmSync(tmpRoot, { recursive: true, force: true });
});

test('parses --strict-language-server-hash and forwards it into install options', () => {
    const { parseCliArgs } = require('../localization_engine');
    const parsed = parseCliArgs(['--install-dir', '/tmp/ag', '--strict-language-server-hash']);
    assert.equal(parsed.strictLanguageServerHash, true);
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');
    const titlePromptSource = fs.readFileSync(require.resolve('../lib/title-prompt.js'), 'utf8');
    assert.match(engineSource, /--strict-language-server-hash/);
    assert.match(engineSource, /patchConversationTitlePrompt\(resourcesDir/);
    assert.match(titlePromptSource, /function evaluateLanguageServerOfficiality/);
    assert.match(titlePromptSource, /getLanguageServerMetaPath/);
    assert.match(titlePromptSource, /strictHash/);
});

test('packs and extracts asar archives offline without npx', () => {
    const asar = require('../lib/asar');
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-asar-'));
    const srcDir = path.join(tmpRoot, 'src');
    const outDir = path.join(tmpRoot, 'out');
    fs.mkdirSync(path.join(srcDir, 'dist', 'nested'), { recursive: true });
    fs.writeFileSync(path.join(srcDir, 'package.json'), '{"name":"demo"}\n');
    fs.writeFileSync(path.join(srcDir, 'dist', 'main.js'), 'console.log(1);\n');
    fs.writeFileSync(path.join(srcDir, 'dist', 'nested', 'a.bin'), Buffer.from([0, 1, 2, 255]));
    const archivePath = path.join(tmpRoot, 'app.asar');

    asar.pack(srcDir, archivePath);
    assert.ok(fs.existsSync(archivePath));
    asar.extractAll(archivePath, outDir);
    assert.equal(fs.readFileSync(path.join(outDir, 'package.json'), 'utf8'), '{"name":"demo"}\n');
    assert.equal(fs.readFileSync(path.join(outDir, 'dist', 'main.js'), 'utf8'), 'console.log(1);\n');
    assert.deepEqual([...fs.readFileSync(path.join(outDir, 'dist', 'nested', 'a.bin'))], [0, 1, 2, 255]);

    // re-pack extracted tree and read again (idempotent format)
    const archivePath2 = path.join(tmpRoot, 'app2.asar');
    asar.pack(outDir, archivePath2);
    const outDir2 = path.join(tmpRoot, 'out2');
    asar.extractAll(archivePath2, outDir2);
    assert.equal(fs.readFileSync(path.join(outDir2, 'dist', 'main.js'), 'utf8'), 'console.log(1);\n');

    // real Antigravity app.asar remains readable by the same extractor when present
    const realAsar = '/Applications/Antigravity.app/Contents/Resources/app.asar';
    if (fs.existsSync(realAsar)) {
        const realOut = path.join(tmpRoot, 'real');
        asar.extractAll(realAsar, realOut);
        assert.ok(fs.existsSync(path.join(realOut, 'package.json')) || fs.existsSync(path.join(realOut, 'dist', 'main.js')));
    }

    fs.rmSync(tmpRoot, { recursive: true, force: true });
});

test('vendors resedit offline packages for Windows integrity updates', () => {
    const vendorResedit = path.join(__dirname, '..', 'vendor', 'node_modules', 'resedit', 'package.json');
    const vendorPe = path.join(__dirname, '..', 'vendor', 'node_modules', 'pe-library', 'package.json');
    assert.ok(fs.existsSync(vendorResedit), 'vendor/resedit missing');
    assert.ok(fs.existsSync(vendorPe), 'vendor/pe-library missing');
    const resedit = JSON.parse(fs.readFileSync(vendorResedit, 'utf8'));
    const pe = JSON.parse(fs.readFileSync(vendorPe, 'utf8'));
    assert.equal(resedit.name, 'resedit');
    assert.equal(pe.name, 'pe-library');
});

test('governance, README, and skill markdown files contain zero broken relative file links', () => {
    const repoRoot = path.join(__dirname, '..');
    const mdFiles = [
        'AGENTS.md',
        'README.md',
        '.agents/skills/antigravity-localization/SKILL.md',
        '.agents/skills/antigravity-localization/references/repository-map.md',
        '.agents/skills/antigravity-localization/references/upgrade-checklist.md',
        '.agents/skills/antigravity-localization/references/dynamic-acceptance.md',
    ];
    const linkPattern = /\[([^\]]+)\]\(([^)]+)\)/g;
    for (const relFile of mdFiles) {
        const absFile = path.join(repoRoot, relFile);
        assert.ok(fs.existsSync(absFile), `Expected markdown file to exist: ${relFile}`);
        const content = fs.readFileSync(absFile, 'utf8');
        for (const match of content.matchAll(linkPattern)) {
            const rawTarget = match[2].trim();
            if (/^(?:https?:|mailto:|conversation:|#)/i.test(rawTarget)) continue;
            const [relTarget] = rawTarget.split('#');
            if (!relTarget) continue;
            const resolved = path.resolve(path.dirname(absFile), relTarget);
            assert.ok(
                fs.existsSync(resolved),
                `Broken relative link in ${relFile}: "${rawTarget}" -> ${resolved}`,
            );
        }
    }
});
