const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const test = require('node:test');
const { pack } = require('../lib/asar');
const { getAsarIntegrity } = require('../lib/integrity');

const integrityModule = require.resolve('../lib/integrity');
const reseditModule = require.resolve('../vendor/node_modules/resedit/dist/index.js');

function windowsIntegrity() {
    const module = { exports: {} };
    const localRequire = createRequire(integrityModule);
    vm.runInNewContext(fs.readFileSync(integrityModule, 'utf8'), {
        module, Buffer, __dirname: path.dirname(integrityModule),
        process: { platform: 'win32', pid: process.pid, execPath: process.execPath, env: {} },
        console: { log() {}, warn() {}, error() {} },
        require: id => id === './io' ? {
            ...localRequire(id),
            runCommandFileSync(command, args) {
                if (command !== process.execPath) return { success: true, stdout: 'NotSigned' };
                const result = spawnSync(command, args, { encoding: 'utf8' });
                return { success: result.status === 0, stdout: result.stdout, stderr: result.stderr };
            },
        } : localRequire(id),
    });
    return module.exports;
}

async function fixture(t) {
    const { NtExecutable, NtExecutableResource } = await import(pathToFileURL(reseditModule));
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-windows-integrity-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const resources = path.join(root, 'resources');
    const input = path.join(root, 'input');
    fs.mkdirSync(resources);
    fs.mkdirSync(input);
    const asar = path.join(resources, 'app.asar');
    const exe = path.join(root, 'Antigravity.exe');
    const archive = version => {
        fs.writeFileSync(path.join(input, 'package.json'), JSON.stringify({ version }));
        pack(input, asar);
        return getAsarIntegrity(asar).hash;
    };
    const makeExecutable = (payload, { duplicateResource = false } = {}) => {
        const binary = NtExecutable.createEmpty(false, false);
        binary.setExtraData(Buffer.alloc(1024 * 1024));
        const resources = NtExecutableResource.from(binary);
        const entry = { type: 'INTEGRITY', id: 'ELECTRONASAR', lang: 1033, codepage: 65001, bin: new TextEncoder().encode(payload).buffer };
        resources.entries.push(entry);
        if (duplicateResource) resources.entries.push({ ...entry, lang: 1041 });
        resources.outputResource(binary);
        return Buffer.from(binary.generate());
    };
    const readEntries = () => {
        const binary = NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true });
        return NtExecutableResource.from(binary).entries;
    };
    return { resources, asar, exe, archive, makeExecutable, readEntries, integrity: windowsIntegrity() };
}

test('Windows integrity synchronizes only the app.asar hash and preserves sibling bytes and resource attributes', async t => {
    const { resources, exe, archive, makeExecutable, readEntries, integrity } = await fixture(t);
    const originalHash = archive('2.34.0');
    const localizedHash = archive('2.34.0-cn');
    const siblings = [
        '  { "file": "resources\\\\default_app.asar", "alg": "SHA256", "value": "' + originalHash + '" }',
        '  { "file": "resources/other.asar", "alg": "SHA256", "value": "' + originalHash + '" }',
    ];
    const record = hash => '  {"file":"Resources\\\\APP.ASAR","alg":"sha256","value":"' + hash + '"}';
    const payload = hash => '[\r\n' + [siblings[0], record(hash), siblings[1]].join(',\r\n') + '\r\n]\r\n';
    fs.writeFileSync(exe, makeExecutable(payload(originalHash)));
    assert.equal(integrity.updateElectronAsarIntegrity(resources), true);
    const [entry] = readEntries();
    assert.equal(Buffer.from(entry.bin).toString('utf8'), payload(localizedHash));
    assert.equal(entry.lang, 1033);
    assert.equal(entry.codepage, 65001);
    const installed = fs.readFileSync(exe);
    assert.equal(integrity.updateElectronAsarIntegrity(resources), true);
    assert.deepEqual(fs.readFileSync(exe), installed);
});

test('Windows preflight and integrity write reject malformed or ambiguous resources before modifying the EXE', async t => {
    const { resources, exe, archive, makeExecutable, integrity } = await fixture(t);
    const hash = archive('2.34.0');
    const app = { file: 'resources/app.asar', alg: 'SHA256', value: hash };
    for (const [payload, options] of [
        ['[{]', {}],
        [JSON.stringify([{ ...app, file: 'resources/default_app.asar' }]), {}],
        [JSON.stringify([app, { ...app, file: 'RESOURCES\\APP.ASAR' }]), {}],
        [JSON.stringify([app]).replace('"alg"', '"file":"resources/app.asar","alg"'), {}],
        [JSON.stringify([app]), { duplicateResource: true }],
    ]) {
        const bytes = makeExecutable(payload, options);
        fs.writeFileSync(exe, bytes);
        assert.equal(integrity.preflightWindowsExecutable(resources), false);
        assert.equal(integrity.updateElectronAsarIntegrity(resources), false);
        assert.deepEqual(fs.readFileSync(exe), bytes);
        assert.equal(fs.existsSync(exe + '.bak'), false);
    }
});

test('Windows reinstall recovers sibling records from paired official backups and restores the original EXE', async t => {
    const { resources, asar, exe, archive, makeExecutable, readEntries, integrity } = await fixture(t);
    const officialHash = archive('2.34.0');
    const officialApp = { file: 'resources\\app.asar', alg: 'SHA256', value: officialHash };
    const sibling = { file: 'resources\\default_app.asar', alg: 'SHA256', value: 'b'.repeat(64) };
    const official = makeExecutable(JSON.stringify([officialApp, sibling]));
    fs.writeFileSync(exe + '.bak', official);
    fs.copyFileSync(asar, asar + '.bak');
    const previousHash = archive('2.34.0-old-cn');
    fs.writeFileSync(exe, makeExecutable(JSON.stringify([{ ...officialApp, file: 'resources/app.asar', value: previousHash }])));
    assert.equal(integrity.preflightWindowsExecutable(resources), true);
    const newHash = archive('2.34.0-cn');
    assert.equal(integrity.updateElectronAsarIntegrity(resources), true);
    assert.deepEqual(JSON.parse(Buffer.from(readEntries()[0].bin).toString('utf8')), [{ ...officialApp, value: newHash }, sibling]);
    assert.deepEqual(fs.readFileSync(exe + '.bak'), official);
    assert.equal(integrity.preflightWindowsExecutable(resources, { restore: true }), true);
    fs.copyFileSync(asar + '.bak', asar);
    assert.equal(integrity.restoreWindowsExecutable(resources).restored, true);
    assert.deepEqual(fs.readFileSync(exe), official);
});

test('Windows preflight rejects mismatched official backup pairs and divergent sibling hashes', async t => {
    const { resources, asar, exe, archive, makeExecutable, integrity } = await fixture(t);
    const app = value => ({ file: 'resources/app.asar', alg: 'SHA256', value });
    const sibling = { file: 'resources/default_app.asar', alg: 'SHA256', value: 'a'.repeat(64) };
    const payload = (value, other = sibling) => JSON.stringify([app(value), other]);
    archive('2.34.0-old');
    fs.copyFileSync(asar, asar + '.bak');
    const currentHash = archive('2.34.0');
    const current = makeExecutable(payload(currentHash));
    fs.writeFileSync(exe, current);
    assert.equal(integrity.preflightWindowsExecutable(resources), false);
    assert.equal(integrity.updateElectronAsarIntegrity(resources), false);
    assert.deepEqual(fs.readFileSync(exe), current);

    fs.writeFileSync(exe + '.bak', current);
    assert.equal(integrity.preflightWindowsExecutable(resources), false);
    assert.equal(integrity.preflightWindowsExecutable(resources, { restore: true }), false);
    fs.copyFileSync(asar, asar + '.bak');
    const divergent = makeExecutable(payload(currentHash, { ...sibling, value: 'b'.repeat(64) }));
    fs.writeFileSync(exe, divergent);
    assert.equal(integrity.preflightWindowsExecutable(resources), false);
    assert.equal(integrity.updateElectronAsarIntegrity(resources), false);
    assert.deepEqual(fs.readFileSync(exe), divergent);
    assert.equal(integrity.preflightWindowsExecutable(resources, { restore: true }), true);
});
