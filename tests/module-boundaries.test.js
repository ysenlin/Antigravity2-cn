const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const { execFileSync } = require('node:child_process');
const test = require('node:test');

const enginePath = require.resolve('../localization_engine');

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
    assert.equal(output.split('new MutationObserver(').length - 1, 1);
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
function transaction({ failStage, throws = false } = {}) {
    const calls = [];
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
        existsSync: () => true,
        readFileSync: () => Buffer.from('official package'),
        rmSync: () => calls.push('cleanup'),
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
            copyFileWithRetry: () => calls.push('restore-asar'),
            retryFileOperation: operation => operation(),
            runNpxCommand: args => ({ success: stage(args[2]) }),
        },
        './lib/integrity': {
            ensureWindowsWriteAccess: () => true,
            ensureWindowsExecutableBackup: () => true,
            isValidOfficialAsarBackup: () => true,
            restoreWindowsExecutable: () => {
                calls.push('restore-exe');
                return { required: true, restored: true };
            },
            updateElectronAsarIntegrity: () => stage('integrity'),
            resignAppOnMac: () => stage('sign'),
        },
        './lib/title-prompt': {
            patchWindowsConversationTitlePrompt: () => stage('title'),
            restoreWindowsConversationTitlePrompt: () => {
                calls.push('restore-title');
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
        Buffer,
        console: Object.fromEntries(['log', 'warn', 'error'].map(name => [name, message => logs.push(message)])),
    }, { filename: enginePath });
    const resources = path.join(os.tmpdir(), 'simulated-antigravity', 'resources');
    const result = module.exports.install20(resources, { isolatedCopy: true, manualDir: resources });
    return { calls, result, logs };
}

test('keeps injection, pack, integrity, signing and title patch in transaction order', () => {
    const { calls, result } = transaction();
    assert.equal(result, true);
    assert.deepEqual(calls, ['skip-processes', 'cleanup', 'extract', 'inject', 'pack', 'cleanup', 'integrity', 'sign', 'title']);
});

test('stops before packing when an extracted bundle rejects injection', () => {
    const { calls, result } = transaction({ failStage: 'inject' });
    assert.equal(result, false);
    assert.deepEqual(calls, ['skip-processes', 'cleanup', 'extract', 'inject']);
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
