const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { PassThrough } = require('node:stream');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const { getAutoUpdateSettingsPath, disableAutoUpdateChecking, chooseDisableAutoUpdates } = require('../lib/auto-update-settings');
const { parseCliArgs } = require('../localization_engine');

test('updates only the official string setting, preserves other fields and is byte-idempotent', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-update-settings-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const filename = path.join(root, 'app_storage.json');
    const original = { autoCheckForUpdates: 'true', theme: 'dark', nested: { items: ['保留'] } };
    fs.writeFileSync(filename, JSON.stringify(original), { mode: 0o600 });
    assert.equal(disableAutoUpdateChecking(filename), true);
    assert.deepEqual(JSON.parse(fs.readFileSync(filename)), { ...original, autoCheckForUpdates: 'false' });
    if (process.platform !== 'win32') assert.equal(fs.statSync(filename).mode & 0o777, 0o600);
    const once = fs.readFileSync(filename);
    assert.equal(disableAutoUpdateChecking(filename), false);
    assert.deepEqual(fs.readFileSync(filename), once);
    for (const invalid of ['broken JSON', '{"private":"opaque-value",broken}', 'null', '[]', '"text"']) {
        fs.writeFileSync(filename, invalid);
        assert.throws(() => disableAutoUpdateChecking(filename), error => !error.message.includes('opaque-value'));
        assert.equal(fs.readFileSync(filename, 'utf8'), invalid);
    }
    const missing = path.join(root, 'first-run', 'app_storage.json');
    assert.equal(disableAutoUpdateChecking(missing), true);
    assert.deepEqual(JSON.parse(fs.readFileSync(missing)), { autoCheckForUpdates: 'false' });
});

test('resolves standard macOS and Windows user configuration paths', () => {
    assert.equal(getAutoUpdateSettingsPath({ platform: 'darwin', homeDir: '/Users/test' }), '/Users/test/Library/Application Support/Antigravity/app_storage.json');
    assert.equal(getAutoUpdateSettingsPath({ platform: 'win32', homeDir: 'C:\\Users\\test', appData: 'D:\\Roaming' }), 'D:\\Roaming\\Antigravity\\app_storage.json');
    assert.equal(getAutoUpdateSettingsPath({ platform: 'win32', homeDir: 'C:\\Users\\test', appData: '' }), 'C:\\Users\\test\\AppData\\Roaming\\Antigravity\\app_storage.json');
});

test('defaults to Yes, accepts n immediately and defaults after the timeout even at EOF', async () => {
    for (const [answer, expected] of [['', true], ['y', true], ['是', true], ['n', false], ['否', false]]) {
        const input = new PassThrough(), output = new PassThrough();
        let prompt = '';
        output.on('data', value => { prompt += value; });
        const result = chooseDisableAutoUpdates(undefined, { input, output });
        input.write(answer + '\n');
        assert.equal(await result, expected);
        assert.match(prompt, /关闭自动更新.*\[Y\/n\].*10 秒/s);
    }
    for (const eof of [false, true]) {
        const input = new PassThrough(), output = new PassThrough();
        const result = chooseDisableAutoUpdates(undefined, { input, output, timeoutMs: 10 });
        if (eof) input.end();
        assert.equal(await result, true);
    }
    const input = new PassThrough(), output = new PassThrough();
    const result = chooseDisableAutoUpdates(undefined, { input, output });
    input.write('maybe\n');
    input.write('n\n');
    assert.equal(await result, false);
});

test('explicit CLI choices bypass prompting and contradictory or restore-only choices fail', async () => {
    assert.equal(await chooseDisableAutoUpdates(false), false);
    assert.equal(await chooseDisableAutoUpdates(true), true);
    const logger = { error() {} };
    assert.equal(parseCliArgs(['--disable-auto-updates'], logger).disableAutoUpdates, true);
    assert.equal(parseCliArgs(['--keep-auto-updates'], logger).disableAutoUpdates, false);
    assert.equal(parseCliArgs(['--disable-auto-updates', '--keep-auto-updates'], logger), null);
    assert.equal(parseCliArgs(['--huifu', '--disable-auto-updates'], logger), null);
});

test('configuration choice and write happen only after successful real installation', async () => {
    const filename = require.resolve('../localization_engine');
    const localRequire = createRequire(filename);
    for (const { args, success, choice, expected } of [
        { args: [], success: true, choice: true, expected: ['install', 'prompt', 'config'] },
        { args: [], success: true, choice: false, expected: ['install', 'prompt'] },
        { args: [], success: false, expected: ['install', 'exit'] },
        { args: ['--huifu'], success: true, expected: ['restore'] },
        { args: ['--isolated-copy', '--install-dir', '/app', '--disable-auto-updates'], success: true, expected: ['install'] },
        { args: ['--help'], success: true, expected: [] },
    ]) {
        const events = [], module = { exports: {} };
        const fakeProcess = { argv: ['node', filename, ...args], exit() { events.push('exit'); throw new Error('PROCESS_EXIT'); } };
        const context = { module, __dirname: path.dirname(filename), Buffer, process: fakeProcess,
            console: { log() {}, error() {} }, events, success,
            require(id) {
                if (id === 'fs') return { existsSync: () => true };
                if (id === './lib/processes') return { detectInstallationDir: () => '/app' };
                if (id === './lib/auto-update-settings') return {
                    async chooseDisableAutoUpdates() { events.push('prompt'); return choice; },
                    getAutoUpdateSettingsPath: () => '/test/app_storage.json',
                    disableAutoUpdateChecking() { events.push('config'); return true; },
                };
                return localRequire(id);
            } };
        vm.runInNewContext(fs.readFileSync(filename, 'utf8') +
            ';install20=()=>{events.push("install");return success};restore20=()=>{events.push("restore");return success};', context, { filename });
        if (success) await module.exports.runCli();
        else await assert.rejects(module.exports.runCli(), /PROCESS_EXIT/);
        assert.deepEqual(events, expected, args.join(' '));
    }
});

test('failed atomic replacement preserves the original settings and removes its own temporary file', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-update-write-failure-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const target = path.join(root, 'app_storage.json'), original = '{"theme":"dark"}';
    fs.writeFileSync(target, original);
    const filename = require.resolve('../lib/auto-update-settings'), localRequire = createRequire(filename);
    const module = { exports: {} };
    vm.runInNewContext(fs.readFileSync(filename, 'utf8'), {
        module, process,
        require: id => id === 'node:fs' ? { ...fs, renameSync() { throw new Error('synthetic rename failure'); } } : localRequire(id),
    }, { filename });
    assert.throws(() => module.exports.disableAutoUpdateChecking(target), /rename failure/);
    assert.equal(fs.readFileSync(target, 'utf8'), original);
    assert.deepEqual(fs.readdirSync(root), ['app_storage.json']);
});
