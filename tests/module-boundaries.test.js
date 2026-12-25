const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const { execFileSync } = require('node:child_process');
const test = require('node:test');

const enginePath = require.resolve('../localization_engine');

test('macOS restore signs only after removing the in-app backup and preserves it on signing failure', t => {
    const { finalizeMacRestore } = require('../localization_engine');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-restore-signing-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const backup = path.join(root, 'app.asar.bak');
    const official = Buffer.from('official asar fixture');

    fs.writeFileSync(backup, official);
    assert.equal(finalizeMacRestore(root, backup, () => {
        assert.equal(fs.existsSync(backup), false);
        return false;
    }), false);
    assert.deepEqual(fs.readFileSync(backup), official);

    assert.equal(finalizeMacRestore(root, backup, () => {
        assert.equal(fs.existsSync(backup), false);
        return true;
    }), true);
    assert.equal(fs.existsSync(backup), false);
});

function runMainInVm(args, { installDir = null, fs: fsMock, modules = {} } = {}) {
    const calls = [];
    const logs = [];
    const localRequire = createRequire(enginePath);
    const module = { exports: {} };
    const mocks = {
        './lib/processes': {
            closeAntigravityProcesses: () => {
                calls.push('close-processes');
                return true;
            },
            detectInstallationDir: () => {
                calls.push('detect-installation');
                if (installDir) return installDir;
                throw new Error('detectInstallationDir must not run');
            },
        },
        ...modules,
    };
    if (fsMock) mocks.fs = fsMock;
    const fakeProcess = {
        argv: ['node', enginePath, ...args],
        exit(code) {
            calls.push(['exit', code]);
            throw Object.assign(new Error('PROCESS_EXIT'), { code });
        },
    };
    vm.runInNewContext(fs.readFileSync(enginePath, 'utf8'), {
        require: id => Object.hasOwn(mocks, id) ? mocks[id] : localRequire(id),
        module,
        __dirname: path.dirname(enginePath),
        process: fakeProcess,
        Buffer,
        console: {
            log: message => logs.push(['log', message]),
            error: message => logs.push(['error', message]),
        },
    }, { filename: enginePath });

    let thrown;
    try {
        module.exports.main();
    } catch (error) {
        thrown = error;
    }
    return { calls, logs, thrown };
}

test('rejects a non-2.x directory before stopping processes or writing files', () => {
    const installDir = path.join(os.tmpdir(), 'unsupported-antigravity');
    const resourcesDir = path.join(installDir, 'resources');
    const writes = [];
    const fakeFs = {
        existsSync(candidate) {
            return candidate === resourcesDir;
        },
        writeFileSync(...args) {
            writes.push(args);
        },
        mkdirSync(...args) {
            writes.push(args);
        },
    };
    const { calls, logs, thrown } = runMainInVm([], { installDir, fs: fakeFs });
    assert.equal(thrown && thrown.code, 1);
    assert.deepEqual(calls, ['detect-installation', ['exit', 1]]);
    assert.deepEqual(writes, []);
    assert.match(logs.map(([, message]) => message).join('\n'), /必须包含 app\.asar/);
});

test('keeps the 2.x restore path when app.asar is missing but its official backup is valid', () => {
    const installDir = path.join(os.tmpdir(), 'recoverable-antigravity');
    const resourcesDir = path.join(installDir, 'resources');
    const restoreCalls = [];
    const fakeFs = {
        existsSync(candidate) {
            return candidate === resourcesDir || candidate === path.join(resourcesDir, 'app.asar.bak');
        },
        unlinkSync(candidate) {
            restoreCalls.push(['remove-backup', candidate]);
        },
    };
    const modules = {
        './lib/processes': {
            closeAntigravityProcesses(options) {
                restoreCalls.push(['close-processes', options]);
                return true;
            },
            detectInstallationDir: () => {
                restoreCalls.push('detect-installation');
                return installDir;
            },
        },
        './lib/io': {
            copyFileWithRetry: () => restoreCalls.push('restore-asar'),
            retryFileOperation: operation => operation(),
        },
        './lib/integrity': {
            ensureWindowsWriteAccess: () => true,
            ensureWindowsExecutableBackup: () => true,
            isValidOfficialAsarBackup: () => true,
            preflightAsarBackup: () => '2.43.1',
            preflightWindowsExecutable: () => true,
            restoreWindowsExecutable: () => {
                restoreCalls.push('restore-exe');
                return { required: true, restored: true };
            },
            updateElectronAsarIntegrity: () => true,
            resignAppOnMac: () => true,
        },
        './lib/title-prompt': {
            patchConversationTitlePrompt: () => true,
            preflightConversationTitlePrompt: () => true,
            restoreConversationTitlePrompt: () => {
                restoreCalls.push('restore-title');
                return { required: true, restored: true };
            },
        },
    };
    const { calls, logs, thrown } = runMainInVm(
        ['--huifu', '--install-dir', installDir],
        { installDir, fs: fakeFs, modules }
    );
    assert.equal(thrown, undefined);
    assert.deepEqual(calls, []);
    assert.deepEqual(JSON.parse(JSON.stringify(restoreCalls)), [
        'detect-installation',
        ['close-processes', { skipProcessStop: false }],
        'restore-asar',
        'restore-title',
        'restore-exe',
        ['remove-backup', path.join(resourcesDir, 'app.asar.bak')],
    ]);
    assert.match(logs.map(([, message]) => message).join('\n'), /官方 app\.asar 已成功恢复/);
});

test('does not retain the removed Antigravity 1.x engine or fallback symbols', () => {
    const source = fs.readFileSync(enginePath, 'utf8');
    for (const legacySymbol of [
        'OLD_TARGET_FILES',
        'backupFiles10',
        'injectHtml10',
        'updateChecksums10',
        'install10',
        'restore10',
        'ag_agent_hanhua.js',
        'Antigravity 1.0',
    ]) {
        assert(!source.includes(legacySymbol), `legacy symbol remains: ${legacySymbol}`);
    }
});

test('handles --help before probing the installation or starting any operation', () => {
    const { calls, logs, thrown } = runMainInVm(['--help']);
    assert.equal(thrown, undefined);
    assert.deepEqual(calls, []);
    assert.equal(logs[0][0], 'log');
    assert.match(logs.map(([, message]) => message).join('\n'), /用法: node localization_engine\.js/);
});

test('rejects unknown CLI arguments before probing the installation', () => {
    const { calls, logs, thrown } = runMainInVm(['--unexpected']);
    assert.equal(thrown.code, 1);
    assert.deepEqual(calls, [['exit', 1]]);
    assert.match(logs[0][1], /未知参数: --unexpected/);
});

test('rejects a missing --install-dir value before probing the installation', () => {
    for (const args of [
        ['--install-dir'],
        ['--install-dir', ''],
        ['--install-dir', '-h'],
        ['--install-dir', '-x'],
        ['--install-dir', '--huifu'],
    ]) {
        const { calls, logs, thrown } = runMainInVm(args);
        assert.equal(thrown.code, 1, args.join(' '));
        assert.deepEqual(calls, [['exit', 1]], args.join(' '));
        assert.match(logs[0][1], /--install-dir 必须指定路径/, args.join(' '));
    }
});

test('imports the CLI without running installation and resolves renderer sources outside the repository cwd', () => {
    const output = execFileSync(process.execPath, ['-e', `
        const cp = require('node:child_process');
        for (const key of ['execSync', 'execFileSync', 'spawnSync']) {
            cp[key] = () => { throw new Error('Import must not start a process'); };
        }
        process.argv = ['node', ${JSON.stringify(enginePath)}, '--huifu'];
        require(${JSON.stringify(enginePath)});
        const { generateJs } = require(${JSON.stringify(require.resolve('../lib/renderer'))});
        const source = generateJs();
        new (require('node:vm').Script)(source);
        process.stdout.write(source);
    `], { cwd: os.tmpdir(), encoding: 'utf8', windowsHide: true, maxBuffer: 4 * 1024 * 1024 });
    assert.equal(output, require('../lib/renderer').generateJs());
    assert.equal(output.split('/* --- ANTIGRAVITY CHINESE LOCALIZATION START --- */').length - 1, 1);
    assert.equal(output.split('/* --- ANTIGRAVITY CHINESE LOCALIZATION END --- */').length - 1, 1);
    assert.equal(output.split('new MutationObserver(').length - 1, 0);
    assert.doesNotMatch(output, /\b(?:DICT_PLACEHOLDER|REPLACEMENT_ENTRIES_PLACEHOLDER|COMPOSITE_ERROR_TRANSLATOR_PLACEHOLDER)\b/);
});

test('refuses to generate a partial renderer when a browser source is missing', () => {
    const filename = require.resolve('../lib/renderer');
    const module = { exports: {} };
    const localRequire = createRequire(filename);
    vm.runInNewContext(fs.readFileSync(filename, 'utf8'), {
        module,
        __dirname: path.dirname(filename),
        require(id) {
            if (id !== 'fs') return localRequire(id);
            return {
                readFileSync(file, encoding) {
                    if (path.basename(file) === 'task-status.js') {
                        throw Object.assign(new Error('Missing task-status.js'), { code: 'ENOENT' });
                    }
                    return fs.readFileSync(file, encoding);
                },
            };
        },
    }, { filename });
    assert.throws(() => module.exports.generateJs(), { code: 'ENOENT' });
});

// Exercise the real transaction coordinator across module boundaries. All OS,
// ASAR and file operations are replaced locally; no installed application is used.
test('rejects invalid language-server inputs before changing ASAR, integrity or backups', t => {
    const crypto = require('node:crypto');
    const asar = require('../lib/asar');
    const integrity = require('../lib/integrity');
    const title = require('../lib/title-prompt');
    const frontendAssets = require('../lib/frontend-assets');
    const { ISOLATED_COPY_MARKER, REQUIRED_2X_INJECTION_SURFACES } = require('../lib/constants');
    const expectedErrors = {
        'invalid-backup': /language_server 官方文件\/备份校验失败/,
        'strict-hash-miss': /language_server 官方文件\/备份校验失败 \(strict-hash-miss\)/,
        'incompatible-current': /current language_server does not match the official backup or expected patched file/,
        'invalid-meta': /language_server 官方文件\/备份校验失败/,
        'malformed-meta': /language_server 官方文件\/备份校验失败/,
        'version-mismatch': /ASAR 官方备份与当前版本不匹配/,
        'restore-version-mismatch': /ASAR 官方备份与当前版本不匹配/,
        'restore-invalid-backup': /language_server 官方备份无效/,
    };
    const serverName = process.platform === 'win32' ? 'language_server.exe' : 'language_server';
    for (const scenario of Object.keys(expectedErrors)) {
        const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-preflight-'));
        t.after(() => fs.rmSync(root, { recursive: true, force: true }));
        const resources = path.join(root, 'resources'), source = path.join(root, 'source');
        fs.mkdirSync(resources); fs.mkdirSync(source);
        fs.writeFileSync(path.join(resources, ISOLATED_COPY_MARKER), '');
        for (const file of REQUIRED_2X_INJECTION_SURFACES) {
            fs.mkdirSync(path.dirname(path.join(source, file)), { recursive: true });
            fs.writeFileSync(path.join(source, file), 'official fixture');
        }
        fs.writeFileSync(path.join(source, 'package.json'), JSON.stringify({ version: '2.43.1' }));
        const target = path.join(resources, 'app.asar'); asar.pack(source, target);
        fs.copyFileSync(target, target + '.bak');
        if (scenario.endsWith('version-mismatch')) {
            fs.writeFileSync(path.join(source, 'package.json'), JSON.stringify({ version: '2.43.0' }));
            asar.pack(source, target + '.bak');
        }
        const server = path.join(resources, 'bin', serverName); fs.mkdirSync(path.dirname(server));
        const official = Buffer.concat([Buffer.from(title.CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS), Buffer.alloc(1024 * 1024)]);
        const officialSha = crypto.createHash('sha256').update(official).digest('hex');
        fs.writeFileSync(server, official);
        if (scenario !== 'strict-hash-miss') fs.writeFileSync(server + '.bak',
            scenario.includes('invalid-backup') ? Buffer.from('invalid backup') : official);
        if (scenario === 'incompatible-current') {
            const current = title.patchConversationTitlePromptBuffer(official).buffer;
            current[current.length - 1] = 1; fs.writeFileSync(server, current);
        }
        if (scenario === 'invalid-meta') fs.writeFileSync(server + '.meta.json', JSON.stringify({ sha256: 'wrong' }));
        if (scenario === 'malformed-meta') fs.writeFileSync(server + '.meta.json', '{');
        const plist = path.join(root, 'Info.plist'); fs.writeFileSync(plist, 'official integrity');
        const files = [target, target + '.bak', server, server + '.bak', server + '.meta.json', plist];
        const before = files.map(file => fs.existsSync(file) ? fs.readFileSync(file) : null), calls = [], errors = [];
        const localRequire = createRequire(enginePath), module = { exports: {} };
        const mocks = {
            './lib/processes': { closeAntigravityProcesses: () => { calls.push('processes'); return true; } },
            './lib/frontend-assets': {
                ...frontendAssets,
                isSupportedNativeVersion: () => true,
                requiredNativeOwnerSha256: () => scenario === 'strict-hash-miss' ? undefined : officialSha,
            },
            './lib/integrity': { ...integrity, preflightWindowsExecutable: () => true,
                ensureWindowsWriteAccess: () => true, ensureWindowsExecutableBackup: () => true,
                updateElectronAsarIntegrity: () => { calls.push('integrity'); fs.writeFileSync(plist, 'changed'); return true; },
                resignAppOnMac: () => { calls.push('sign'); return true; } },
            './lib/injections': { ...require('../lib/injections'), inject2xBundles: dir => {
                calls.push('inject'); fs.appendFileSync(path.join(dir, 'dist/preload.js'), ' localized'); return true;
            } },
        };
        const origConsoleError = console.error;
        const captureError = (...args) => errors.push(args.map(String).join(' '));
        console.error = captureError;
        let result;
        try {
            vm.runInNewContext(fs.readFileSync(enginePath, 'utf8'), { module, __dirname: root, Buffer, process: { platform: process.platform },
                require: id => Object.hasOwn(mocks, id) ? mocks[id] : localRequire(id),
                console: { log() {}, warn() {}, error: captureError } });
            const options = { isolatedCopy: true, manualDir: root, strictLanguageServerHash: scenario === 'strict-hash-miss' };
            result = scenario.startsWith('restore-')
                ? module.exports.restore20(resources, options) : module.exports.install20(resources, options);
        } finally {
            console.error = origConsoleError;
        }
        assert.equal(result, false, scenario);
        assert.ok(errors.some(line => expectedErrors[scenario].test(line)), `${scenario}: expected ${expectedErrors[scenario]}, got ${JSON.stringify(errors)}`);
        assert.ok(!errors.some(line => line.includes('尚未适配 Native')), `${scenario}: must reach target preflight branch, not version reject`);
        for (let i = 0; i < files.length; i++) assert.deepEqual(fs.existsSync(files[i]) ? fs.readFileSync(files[i]) : null,
            before[i], scenario + ': ' + path.basename(files[i]));
        assert.deepEqual(calls, [], scenario + ': rejected before process stop or target mutation');
    }
});

function transaction({ failStage, throws = false, existingBackup = true, backupCleanupThrows = false,
    restoreOnly = false, restoreTitleFailure = false, platform = 'win32' } = {}) {
    const calls = [];
    let backupExists = existingBackup;
    const attempts = new Map();
    const stage = name => {
        calls.push(name);
        const attempt = (attempts.get(name) || 0) + 1;
        attempts.set(name, attempt);
        if (name === failStage && attempt === 1) {
            if (throws) throw new Error('Simulated ' + name + ' failure');
            return false;
        }
        return true;
    };
    const fakeFs = {
        existsSync: candidate => path.basename(candidate) === 'app.asar.bak' ? backupExists : true,
        readFileSync: () => Buffer.from('official package'),
        rmSync: candidate => {
            if (path.basename(candidate) === 'app.asar.bak') {
                calls.push('remove-new-backup');
                if (backupCleanupThrows) throw new Error('simulated backup cleanup failure');
                backupExists = false;
                return;
            }
            calls.push('cleanup');
        },
        unlinkSync: () => calls.push('remove-backup'),
    };
    const mocks = {
        fs: fakeFs,
        './lib/dictionary': { loadDictionary: () => ({}) },
        './lib/renderer': { generateJs: () => 'renderer' },
        './lib/processes': {
            closeAntigravityProcesses(options) {
                assert.equal(options.skipProcessStop, true);
                calls.push('skip-processes');
                return true;
            },
        },
        './lib/io': {
            copyFileWithRetry: (source, target) => {
                if (path.basename(target) === 'app.asar.bak') {
                    backupExists = true;
                    calls.push('create-backup');
                } else {
                    calls.push('restore-asar');
                }
            },
            retryFileOperation: operation => operation(),
        },
        './lib/asar': {
            extractAll: () => {
                if (!stage('extract')) throw new Error('extract failed');
            },
            pack: () => {
                if (!stage('pack')) throw new Error('pack failed');
            },
        },
        './lib/integrity': {
            ensureWindowsWriteAccess: () => true,
            ensureWindowsExecutableBackup: () => true,
            isValidOfficialAsarBackup: () => true,
            preflightAsarBackup: () => '2.43.1',
            preflightWindowsExecutable: () => true,
            restoreWindowsExecutable: () => {
                calls.push('restore-exe');
                return { required: platform === 'win32', restored: platform === 'win32' };
            },
            updateElectronAsarIntegrity: () => stage('integrity'),
            resignAppOnMac: () => stage('sign'),
        },
        './lib/title-prompt': {
            preflightConversationTitlePrompt: () => true,
            patchConversationTitlePrompt: (resources, options) => options.backupOnly ? stage('prepare-title-backup') : stage('title'),
            restoreConversationTitlePrompt: () => {
                calls.push('restore-title');
                if (restoreTitleFailure && throws) throw new Error('simulated language-server restore failure');
                if (restoreTitleFailure) return { required: true, restored: false };
                return { required: true, restored: true };
            },
        },
        './lib/injections': {
            findMissingRequiredInjectionSurfaces: () => [],
            inject2xBundles: () => stage('inject'),
            abortInjectionBeforePack: () => {
                calls.push('abort-before-pack');
                return false;
            },
        },
    };
    const localRequire = createRequire(enginePath);
    const module = { exports: {} };
    const logs = [];
    vm.runInNewContext(fs.readFileSync(enginePath, 'utf8'), {
        require: id => Object.hasOwn(mocks, id) ? mocks[id] : localRequire(id),
        module,
        __dirname: path.dirname(enginePath),
        process: { platform },
        Buffer,
        console: Object.fromEntries(['log', 'warn', 'error'].map(name => [name, message => logs.push(message)])),
    }, { filename: enginePath });
    const resources = path.join(os.tmpdir(), 'simulated-antigravity', 'resources');
    const result = module.exports[restoreOnly ? 'restore20' : 'install20'](resources, { isolatedCopy: true, manualDir: resources });
    return { calls, result, logs };
}

test('install preflight rejects unlisted versions before stopping processes or creating backups', () => {
    const calls = [];
    const logs = [];
    const resources = path.join(os.tmpdir(), 'simulated-unsupported-version', 'resources');
    const mocks = {
        fs: {
            existsSync: target => target === path.join(resources, 'app.asar') || target === path.join(resources, '.antigravity-localization-isolated-copy'),
            readFileSync: () => Buffer.alloc(0),
            rmSync: () => calls.push('rm'),
        },
        './lib/dictionary': { loadDictionary: () => ({ Settings: '设置' }) },
        './lib/processes': {
            closeAntigravityProcesses: () => { calls.push('close-processes'); return true; },
            detectInstallationDir: () => null,
        },
        './lib/io': { copyFileWithRetry: () => calls.push('backup-asar'), retryFileOperation: op => op() },
        './lib/integrity': {
            ensureWindowsWriteAccess: () => { calls.push('write-access'); return true; },
            ensureWindowsExecutableBackup: () => { calls.push('backup-exe'); return true; },
            isValidOfficialAsarBackup: () => true,
            preflightAsarBackup: () => '2.99.0',
            preflightWindowsExecutable: () => { calls.push('preflight-exe'); return true; },
            restoreWindowsExecutable: () => ({ required: false, restored: false }),
            updateElectronAsarIntegrity: () => true,
            resignAppOnMac: () => true,
        },
        './lib/title-prompt': {
            preflightConversationTitlePrompt: () => { calls.push('preflight-title'); return true; },
            patchConversationTitlePrompt: () => true,
            restoreConversationTitlePrompt: () => ({ required: false, restored: false }),
        },
        './lib/injections': {
            findMissingRequiredInjectionSurfaces: () => [],
            inject2xBundles: () => { calls.push('inject'); return true; },
            abortInjectionBeforePack: () => false,
        },
    };
    const localRequire = createRequire(enginePath);
    const module = { exports: {} };
    vm.runInNewContext(fs.readFileSync(enginePath, 'utf8'), {
        require: id => Object.hasOwn(mocks, id) ? mocks[id] : localRequire(id),
        module,
        __dirname: path.dirname(enginePath),
        process: { platform: 'win32' },
        Buffer,
        console: Object.fromEntries(['log', 'warn', 'error'].map(name => [name, message => logs.push(message)])),
    }, { filename: enginePath });
    const result = module.exports.install20(resources, { isolatedCopy: true, manualDir: resources });
    assert.equal(result, false);
    assert.deepEqual(calls, []);
    assert.ok(logs.some(line => line.includes('2.99.0') && line.includes('尚未适配 Native')));
});

test('keeps injection, pack, integrity, title patch and signing in transaction order', () => {
    const { calls, result } = transaction();
    assert.equal(result, true);
    assert.deepEqual(calls, ['skip-processes', 'cleanup', 'extract', 'inject', 'prepare-title-backup', 'pack', 'cleanup', 'integrity', 'title', 'sign']);
});

test('repairs integrity and attempts signing after a runtime language-server restore failure, keeping ASAR backup', () => {
    for (const throws of [false, true]) {
        const { calls, result, logs } = transaction({ restoreOnly: true, restoreTitleFailure: true, throws, platform: 'darwin' });
        assert.equal(result, false);
        assert.deepEqual(calls, ['skip-processes', 'restore-asar', 'restore-title', 'restore-exe', 'integrity', 'sign']);
        assert(!logs.some(line => line.includes('已成功恢复')));
    }
});

test('stops before packing when an extracted bundle rejects injection', () => {
    const { calls, result } = transaction({ failStage: 'inject' });
    assert.equal(result, false);
    assert.deepEqual(calls, ['skip-processes', 'cleanup', 'extract', 'inject']);
});

test('removes only the backup created by this run when injection fails before packing', () => {
    const { calls, result } = transaction({ failStage: 'inject', existingBackup: false });
    assert.equal(result, false);
    assert.deepEqual(calls, ['skip-processes', 'create-backup', 'cleanup', 'extract', 'inject', 'remove-new-backup']);
    assert(!calls.includes('pack'));
});

test('reports when a newly created backup cannot be removed after a pre-pack failure', () => {
    const { calls, result, logs } = transaction({
        failStage: 'inject',
        existingBackup: false,
        backupCleanupThrows: true,
    });
    assert.equal(result, false);
    assert(calls.includes('remove-new-backup'));
    assert(logs.some(line => line.includes('无法清理本次新建的 app.asar.bak')));
    assert(logs.some(line => line.includes('simulated backup cleanup failure')));
});

test('routes bundle injection exceptions to the abort helper before packing', () => {
    const { calls, result } = transaction({ failStage: 'inject', throws: true });
    assert.equal(result, false);
    assert.deepEqual(calls, ['skip-processes', 'cleanup', 'extract', 'inject', 'abort-before-pack']);
});

for (const failStage of ['pack', 'integrity', 'sign', 'title']) {
    test(`restores official files when ${failStage} fails or throws after modularization`, () => {
        for (const throws of [false, true]) {
            const { calls, result, logs } = transaction({ failStage, throws });
            assert.equal(result, false);
            assert.deepEqual(calls.slice(-6), ['skip-processes', 'restore-asar', 'restore-title', 'restore-exe', 'sign', 'remove-backup']);
            assert.equal(calls.filter(call => call === 'pack').length, 1);
            assert(logs.some(line => line.includes('[回滚] 官方文件已恢复')));
            assert(!logs.some(line => line.includes('汉化部署完成')));
        }
    });
}
