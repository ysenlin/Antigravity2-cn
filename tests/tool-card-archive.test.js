const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const { createRequire } = require('node:module');
const test = require('node:test');
const { patchWindowsToolCardArchiveBuffer, readEmbeddedMainJs, replaceEmbeddedMainJs, isModifiedToolCardBuild, OFFICIAL_WINDOWS_2290_SHA256 } = require('../lib/tool-card-archive');
const title = require('../lib/title-prompt');

const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const source = '// Run in a verified UI field.\n'.repeat(4000) + 'globalThis.title = "Run";';
const transform = value => value.replace('title = "Run"', 'title = "执行"');
const crcTable = Array.from({ length: 256 }, (_, value) => {
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    return value >>> 0;
});
const fixtureCrc32 = bytes => (bytes.reduce((crc, byte) => crcTable[(crc ^ byte) & 255] ^ (crc >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;

function zipFixture(prefix = Buffer.from('synthetic PE prefix'), entries = [
    ['index.html', '<script src="/main.js"></script>'],
    ['main.js', source],
    ['prism_bundle.js', 'globalThis.otherAsset = "unchanged";'],
], level = 1) {
    const locals = [], centrals = [];
    let offset = 0;
    for (const [name, value] of entries) {
        const bytes = Buffer.from(value);
        const compressed = zlib.deflateRawSync(bytes, { level });
        const filename = Buffer.from(name);
        const local = Buffer.alloc(30);
        local.writeUInt32LE(0x04034b50, 0);
        local.writeUInt16LE(20, 4);
        local.writeUInt16LE(8, 8);
        local.writeUInt32LE(fixtureCrc32(bytes), 14);
        local.writeUInt32LE(compressed.length, 18);
        local.writeUInt32LE(bytes.length, 22);
        local.writeUInt16LE(filename.length, 26);
        const central = Buffer.alloc(46);
        central.writeUInt32LE(0x02014b50, 0);
        central.writeUInt16LE(20, 4);
        central.writeUInt16LE(20, 6);
        central.writeUInt16LE(8, 10);
        central.writeUInt32LE(fixtureCrc32(bytes), 16);
        central.writeUInt32LE(compressed.length, 20);
        central.writeUInt32LE(bytes.length, 24);
        central.writeUInt16LE(filename.length, 28);
        central.writeUInt32LE(offset, 42);
        locals.push(local, filename, compressed);
        centrals.push(central, filename);
        offset += local.length + filename.length + compressed.length;
    }
    const directory = Buffer.concat(centrals);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(entries.length, 8);
    end.writeUInt16LE(entries.length, 10);
    end.writeUInt32LE(directory.length, 12);
    end.writeUInt32LE(offset, 16);
    return Buffer.concat([prefix, ...locals, directory, end, Buffer.from('unrelated PE suffix')]);
}

function loadTitleWithArchive(patchWindowsToolCardArchiveBuffer, platform = 'win32', adapters = {}) {
    const filename = require.resolve('../lib/title-prompt');
    const localRequire = createRequire(filename);
    const module = { exports: {} };
    const logs = [];
    vm.runInNewContext(fs.readFileSync(filename, 'utf8'), {
        require: id => id === './tool-card-archive' ? { ...localRequire(id), patchWindowsToolCardArchiveBuffer, ...adapters } : localRequire(id),
        module, Buffer, process: { platform, pid: process.pid }, console: { log(...values) { logs.push(values.join(' ')); }, error() {} },
    }, { filename });
    return { ...module.exports, testLogs: logs };
}

test('replaces only main.js bytes and its two size/CRC records without moving ZIP or PE bytes', () => {
    assert.equal(fixtureCrc32(Buffer.from('123456789')), 0xcbf43926);
    const original = zipFixture();
    const snapshot = Buffer.from(original);
    const before = readEmbeddedMainJs(original);
    const patched = replaceEmbeddedMainJs(original, sha256(Buffer.from(source)), transform);
    const after = readEmbeddedMainJs(patched);
    assert.equal(patched.length, original.length);
    assert.deepEqual(original, snapshot);
    assert.equal(after.main.bytes.toString(), transform(source));
    assert.deepEqual(after.entries.map(entry => [entry.name, entry.local, entry.central]), before.entries.map(entry => [entry.name, entry.local, entry.central]));
    const outside = Buffer.from(patched);
    for (const [start, end] of [[before.main.dataStart, before.main.dataEnd], [before.main.local + 14, before.main.local + 26], [before.main.central + 16, before.main.central + 28]]) {
        original.copy(outside, start, start, end);
    }
    assert.deepEqual(outside, original);
    assert(patched.subarray(after.main.dataEnd, before.main.dataEnd).every(byte => byte === 0));
    assert.equal(patchWindowsToolCardArchiveBuffer(original), original, 'unknown binary retains its official frontend');
});

test('rejects drift, duplicate archives/members, corruption, unsupported layouts, and insufficient room atomically', () => {
    const original = zipFixture();
    const main = readEmbeddedMainJs(original).main;
    const variants = [
        bytes => { bytes[main.dataStart + 1] ^= 1; },
        bytes => { bytes.writeUInt32LE(0, main.central + 16); },
        bytes => { bytes.writeUInt16LE(8, main.local + 6); bytes.writeUInt16LE(8, main.central + 8); },
        bytes => { bytes.writeUInt16LE(99, main.local + 8); bytes.writeUInt16LE(99, main.central + 10); },
        bytes => { bytes.writeUInt32LE(0xffffffff, main.central + 24); bytes.writeUInt32LE(0xffffffff, main.local + 22); },
        bytes => { bytes.writeUInt32LE(0, main.central + 42); },
        bytes => { const size = main.dataEnd - main.dataStart + 1; bytes.writeUInt32LE(size, main.local + 18); bytes.writeUInt32LE(size, main.central + 20); },
    ];
    for (const corrupt of variants) {
        const bytes = Buffer.from(original);
        corrupt(bytes);
        const snapshot = Buffer.from(bytes);
        assert.throws(() => replaceEmbeddedMainJs(bytes, sha256(Buffer.from(source)), transform));
        assert.deepEqual(bytes, snapshot);
    }
    for (const bytes of [Buffer.concat([original, original]), zipFixture(Buffer.alloc(0), [['main.js', source], ['main.js', source]]), original.subarray(0, main.dataEnd)]) {
        assert.throws(() => readEmbeddedMainJs(bytes));
    }
    assert.throws(() => replaceEmbeddedMainJs(original, '0'.repeat(64), transform), /source hash/);
    assert.throws(() => replaceEmbeddedMainJs(original, sha256(Buffer.from(source)), () => crypto.randomBytes(100000).toString('hex')), /byte budget/);
    assert.throws(() => replaceEmbeddedMainJs(original, sha256(Buffer.from(source)), value => value), /no change/);
    assert.deepEqual(original, zipFixture());
});

test('upgrades the exact prompt-only file, repeats idempotently, and restores the original binary and lock pair', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-tool-card-install-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const filename = path.join(root, 'language_server.exe');
    const official = zipFixture(Buffer.concat([Buffer.from(title.CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS), Buffer.alloc(1024 * 1024)]));
    const allowed = new Set([sha256(official)]);
    fs.writeFileSync(filename, official);
    assert.equal(title.patchLanguageServerInPlace(filename, allowed), true);
    const promptOnly = fs.readFileSync(filename);
    const meta = fs.readFileSync(filename + '.meta.json');
    const upgraded = loadTitleWithArchive(bytes => replaceEmbeddedMainJs(bytes, sha256(Buffer.from(source)), transform));
    assert.equal(upgraded.patchLanguageServerInPlace(filename, allowed), true);
    const combined = fs.readFileSync(filename);
    assert.notDeepEqual(combined, promptOnly);
    assert.equal(readEmbeddedMainJs(combined).main.bytes.toString(), transform(source));
    assert.deepEqual(fs.readFileSync(filename + '.bak'), official);
    assert.deepEqual(fs.readFileSync(filename + '.meta.json'), meta);
    assert.equal(upgraded.patchLanguageServerInPlace(filename, allowed), true);
    assert.deepEqual(fs.readFileSync(filename), combined);
    const corrupt = Buffer.from(combined);
    corrupt[0] ^= 1;
    fs.writeFileSync(filename, corrupt);
    assert.throws(() => upgraded.inspectLanguageServerForInstall(filename, allowed));
    assert.deepEqual(fs.readFileSync(filename), corrupt);
    const restored = upgraded.restoreLanguageServerFromBackup(filename, allowed);
    assert.equal(restored.restored, true);
    assert.deepEqual(fs.readFileSync(filename), official);
    assert.equal(fs.existsSync(filename + '.bak'), false);
    assert.equal(fs.existsSync(filename + '.meta.json'), false);
});

test('archive failure occurs during read-only inspection before backups or target writes; macOS keeps its path', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-tool-card-failure-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const filename = path.join(root, 'language_server.exe');
    const official = Buffer.concat([Buffer.from(title.CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS), Buffer.alloc(1024 * 1024)]);
    fs.writeFileSync(filename, official);
    const failure = loadTitleWithArchive(() => { throw new Error('synthetic archive failure'); });
    assert.equal(failure.patchLanguageServerInPlace(filename, new Set([sha256(official)])), false);
    assert.deepEqual(fs.readFileSync(filename), official);
    assert.deepEqual(fs.readdirSync(root), ['language_server.exe']);
    const mac = loadTitleWithArchive(() => { throw new Error('Windows archive hook must not run'); }, 'darwin', {
        isModifiedToolCardBuild() { throw new Error('Windows archive detection must not run'); },
    });
    assert.equal(mac.inspectLanguageServerForInstall(filename, new Set([sha256(official)]), { resign: false }).alreadyPatched, false);
});

test('an archive-only Windows translation cannot bootstrap as an official backup with English prompts', () => {
    const { TOOL_CARD_SOURCE_MARKER } = require('../lib/tool-card-source');
    const fixture = zipFixture(Buffer.from(title.CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS), [
        ['main.js', source + '\n//' + TOOL_CARD_SOURCE_MARKER],
    ]);
    const modified = Buffer.concat([fixture, Buffer.alloc(182867968 - fixture.length)]);
    const win = loadTitleWithArchive(patchWindowsToolCardArchiveBuffer);
    const evaluation = win.evaluateLanguageServerOfficiality(modified, new Set());
    assert.equal(evaluation.ok, false);
    assert.equal(evaluation.reason, 'not-structural-official');
});

test('a known Windows build with changed archive bytes never becomes an official backup', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-known-build-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const filename = path.join(root, 'language_server.exe');
    const identity = Buffer.from('52534453e37614f2e82e96cb4c4c44205044422e01000000', 'hex');
    const base = zipFixture(Buffer.concat([identity, Buffer.from(title.CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS), Buffer.alloc(1024 * 1024)]));
    const changed = Buffer.from(base);
    changed[readEmbeddedMainJs(base).main.central + 16] ^= 1;
    const win = loadTitleWithArchive(patchWindowsToolCardArchiveBuffer);
    for (const input of [Buffer.concat([base, Buffer.from([1])]), changed]) {
        fs.writeFileSync(filename, input);
        assert.equal(win.patchLanguageServerInPlace(filename, new Set()), false);
        assert.deepEqual(fs.readFileSync(filename), input);
        assert.deepEqual(fs.readdirSync(root), ['language_server.exe']);
    }
});

test('only the approved previous frontend can upgrade over the same official backup', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-history-upgrade-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const filename = path.join(root, 'language_server.exe');
    const official = zipFixture(Buffer.concat([Buffer.from(title.CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS), Buffer.alloc(1024 * 1024)]));
    const allowed = new Set([sha256(official)]);
    const installVersion = (suffix, adapters) => loadTitleWithArchive(bytes =>
        replaceEmbeddedMainJs(bytes, sha256(Buffer.from(source)), value => transform(value) + suffix), 'win32', adapters);
    fs.writeFileSync(filename, official);
    assert(installVersion('').patchLanguageServerInPlace(filename, allowed));
    const previous = fs.readFileSync(filename);
    const version2290 = installVersion('// next', {
        OFFICIAL_WINDOWS_2290_SHA256: sha256(official),
        PREVIOUS_TOOL_CARD_FRONTEND_HASHES: new Set([sha256(Buffer.from(transform(source)))]),
    });
    assert.equal(version2290.patchLanguageServerInPlace(filename, allowed), false, '2.29.0 must not inherit 2.28.2 predecessor hashes');
    assert.deepEqual(fs.readFileSync(filename), previous);
    assert.equal(installVersion('// next').patchLanguageServerInPlace(filename, allowed), false);
    const next = installVersion('// next', {PREVIOUS_TOOL_CARD_FRONTEND_HASHES:new Set([sha256(Buffer.from(transform(source)))])});
    const damaged = Buffer.from(previous);
    damaged[damaged.length - 1] ^= 1;
    fs.writeFileSync(filename, damaged);
    assert.equal(next.patchLanguageServerInPlace(filename, allowed), false);
    assert.deepEqual(fs.readFileSync(filename), damaged);
    fs.writeFileSync(filename, previous);
    assert(next.patchLanguageServerInPlace(filename, allowed));
    assert.equal(readEmbeddedMainJs(fs.readFileSync(filename)).main.bytes.toString(), transform(source) + '// next');
    assert.deepEqual(fs.readFileSync(filename + '.bak'), official);
});

test('equivalent deflate encodings repeat and upgrade prompts without accepting changed padding or other binary bytes', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-tool-card-deflate-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const filename = path.join(root, 'language_server.exe');
    const official = zipFixture(Buffer.concat([Buffer.from(title.CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS), Buffer.alloc(1024 * 1024)]), undefined, 0);
    const allowed = new Set([sha256(official)]);
    const installer = loadTitleWithArchive(bytes => replaceEmbeddedMainJs(bytes, sha256(Buffer.from(source)), transform));
    fs.writeFileSync(filename, official);
    assert.equal(installer.patchLanguageServerInPlace(filename, allowed), true);
    const expected = fs.readFileSync(filename);
    const main = readEmbeddedMainJs(expected).main;
    const budget = readEmbeddedMainJs(official).main;
    const packed = zlib.deflateRawSync(main.bytes, { level: 1 });
    assert(packed.length <= budget.dataEnd - budget.dataStart);
    const alternative = Buffer.from(expected);
    alternative.fill(0, budget.dataStart, budget.dataEnd);
    packed.copy(alternative, budget.dataStart);
    alternative.writeUInt32LE(packed.length, main.local + 18);
    alternative.writeUInt32LE(packed.length, main.central + 20);
    assert.notDeepEqual(alternative, expected);
    fs.writeFileSync(filename, alternative);
    assert.equal(installer.inspectLanguageServerForInstall(filename, allowed).alreadyPatched, true);
    assert.equal(installer.patchLanguageServerInPlace(filename, allowed), true);
    assert.deepEqual(fs.readFileSync(filename), alternative);
    const oldPrompts = Buffer.from(alternative);
    Buffer.from(title.CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS).copy(oldPrompts);
    fs.writeFileSync(filename, oldPrompts);
    assert.equal(installer.patchLanguageServerInPlace(filename, allowed), true);
    assert.deepEqual(fs.readFileSync(filename), alternative);
    for (const offset of [budget.dataEnd - 1, alternative.length - 1]) {
        const corrupt = Buffer.from(alternative);
        corrupt[offset] ^= 1;
        fs.writeFileSync(filename, corrupt);
        assert.throws(() => installer.inspectLanguageServerForInstall(filename, allowed));
        assert.deepEqual(fs.readFileSync(filename), corrupt);
    }
    assert.equal(installer.restoreLanguageServerFromBackup(filename, allowed).restored, true);
    assert.deepEqual(fs.readFileSync(filename), official);
});

test('unknown Windows binaries report DOM fallback explicitly', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-tool-card-fallback-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const filename = path.join(root, 'language_server.exe');
    const official = Buffer.concat([Buffer.from(title.CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS), Buffer.alloc(1024 * 1024)]);
    fs.writeFileSync(filename, official);
    const installer = loadTitleWithArchive(patchWindowsToolCardArchiveBuffer);
    assert.equal(installer.patchLanguageServerInPlace(filename, new Set([sha256(official)])), true);
    assert(installer.testLogs.some(line => line.includes('保留 DOM 回退，未启用卡片前端补丁')));
});

test('recognized 2.29.0 builds with changed outer bytes cannot bootstrap as official', () => {
    const buildId = Buffer.from('52534453e0dca51134ad162b4c4c44205044422e01000000', 'hex');
    const changed = Buffer.concat([buildId, Buffer.from(title.CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS), Buffer.alloc(1024 * 1024)]);
    assert.equal(isModifiedToolCardBuild(changed, sha256(changed)), true);
    assert.equal(isModifiedToolCardBuild(changed, OFFICIAL_WINDOWS_2290_SHA256), false);
    const win = loadTitleWithArchive(patchWindowsToolCardArchiveBuffer);
    const evaluation = win.evaluateLanguageServerOfficiality(changed, new Set());
    assert.equal(evaluation.ok, false);
    assert.equal(evaluation.reason, 'not-structural-official');
    assert.equal(patchWindowsToolCardArchiveBuffer(changed), changed, 'partial hash matches never enable the archive patch');
});
