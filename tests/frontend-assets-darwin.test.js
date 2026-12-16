const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { createRequire } = require('node:module');
const vm = require('node:vm');

const {
    OFFICIAL_DARWIN_2290_SHA256,
    OFFICIAL_DARWIN_2291_SHA256,
    OFFICIAL_DARWIN_2312_SHA256,
    OFFICIAL_FRONTEND_2290_SHA256,
    patchWindowsToolCardArchiveBuffer,
} = require('../lib/tool-card-archive');
const title = require('../lib/title-prompt');
const { prepareNativeFrontend } = require('../lib/frontend-assets');

const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

const crcTable = Array.from({ length: 256 }, (_, value) => {
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    return value >>> 0;
});
const fixtureCrc32 = bytes => (bytes.reduce((crc, byte) => crcTable[(crc ^ byte) & 255] ^ (crc >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;

function zipFixture(prefix = Buffer.from('synthetic Mach-O prefix'), entries = [
    ['index.html', '<script src="/main.js"></script>'],
    ['main.js', 'const title = "Run";'],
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
    return Buffer.concat([prefix, ...locals, directory, end, Buffer.from('unrelated Mach-O suffix')]);
}

function loadScopedFrontendAssets(platform = 'darwin', adapters = {}) {
    const filename = require.resolve('../lib/frontend-assets');
    const localRequire = createRequire(filename);
    const module = { exports: {} };
    const logs = [];
    vm.runInNewContext(fs.readFileSync(filename, 'utf8'), {
        require: id => {
            if (id === './tool-card-archive') return { ...localRequire(id), ...adapters.toolCardArchive };
            if (id === './title-prompt') return { ...localRequire(id), ...adapters.titlePrompt };
            if (id === './frontend-source-2290' && adapters.frontendSource) return adapters.frontendSource;
            return localRequire(id);
        },
        module,
        Buffer,
        process: { platform, pid: process.pid },
        console: { log(...values) { logs.push(values.join(' ')); }, error() {} },
        __dirname: path.dirname(filename),
    }, { filename });
    return { ...module.exports, testLogs: logs };
}

test('registers and exports macOS 2.29.0 language_server SHA-256 in official support sets', () => {
    assert.equal(OFFICIAL_DARWIN_2290_SHA256, 'fb6e0fc3a1e091e773a3e91ce3e5a4dc93a5f0d30bf305a1ddd70008a2a26a74');
    assert.ok(title.SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256.has(OFFICIAL_DARWIN_2290_SHA256));
    assert.equal(title.OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_2290, OFFICIAL_DARWIN_2290_SHA256);
});

test('registers and exports macOS 2.29.1 language_server SHA-256 in official support sets', () => {
    assert.equal(OFFICIAL_DARWIN_2291_SHA256, '4fc02a11d38ec400543ea47d00bb1d4922de26476758e1ab5c116defc3a2d206');
    assert.ok(title.SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256.has(OFFICIAL_DARWIN_2291_SHA256));
    assert.equal(title.OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_2291, OFFICIAL_DARWIN_2291_SHA256);
});

test('registers and exports macOS 2.31.2 language_server SHA-256 in official support sets', () => {
    assert.equal(OFFICIAL_DARWIN_2312_SHA256, 'a0b891ef2415ca59442f088cd80aabc0469bcad26f2cbe31bdc4c895cbed98ad');
    assert.ok(title.SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256.has(OFFICIAL_DARWIN_2312_SHA256));
    assert.equal(title.OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_2312, OFFICIAL_DARWIN_2312_SHA256);
});

test('prepareNativeFrontend creates delivery assets and injects hooks on macOS', t => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-darwin-frontend-'));
    t.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));

    const tempDir = path.join(tempRoot, 'app');
    const resourcesDir = path.join(tempRoot, 'resources');
    const distDir = path.join(tempDir, 'dist');
    const binDir = path.join(resourcesDir, 'bin');
    fs.mkdirSync(distDir, { recursive: true });
    fs.mkdirSync(binDir, { recursive: true });

    fs.writeFileSync(path.join(tempDir, 'package.json'), JSON.stringify({ version: '2.29.0' }), 'utf8');

    const hostFiles = {
        'main.js': 'function init() {\n(0, customScheme_1.registerCustomSchemeHandlers)();\n}\n',
        'utils.js': 'function setup() {\nregisterWindowWebContents(win, hubContents);\n}\n',
        'customScheme.js': 'electron_1.protocol.registerSchemesAsPrivileged([\n{ scheme: "ag" }\n]);\n',
    };
    for (const [file, content] of Object.entries(hostFiles)) {
        fs.writeFileSync(path.join(distDir, file), content, 'utf8');
    }

    const fakeMainSource = '/* official frontend source */\nconst x = 1;\n';
    const serverBinary = zipFixture(
        Buffer.concat([
            Buffer.from(title.CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS),
            Buffer.alloc(1024 * 1024),
        ]),
        [['main.js', fakeMainSource]],
    );
    const serverPath = path.join(binDir, 'language_server');
    fs.writeFileSync(serverPath, serverBinary);

    const binaryHash = sha256(serverBinary);
    const scopedTitle = {
        SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256: new Set([binaryHash]),
        inspectLanguageServerForInstall: () => ({
            official: serverBinary,
            expectedPatched: serverBinary,
        }),
    };
    const scopedArchive = {
        OFFICIAL_DARWIN_2290_SHA256: binaryHash,
        readEmbeddedMainJs: () => ({ main: { bytes: Buffer.from('const official = true;\n') }, entries: [] }),
    };

    const darwinAssets = loadScopedFrontendAssets('darwin', {
        titlePrompt: scopedTitle,
        toolCardArchive: scopedArchive,
        frontendSource: { patchFrontendSource2290: source => '/* patched frontend source */\nconst x = 1;\n' },
    });

    const manifest = darwinAssets.prepareNativeFrontend(tempDir, resourcesDir, { resign: false });
    assert.ok(manifest);
    assert.equal(manifest.version, '2.29.0');
    assert.match(manifest.sourceSha256, /^[a-f0-9]{64}$/);
    assert.match(manifest.ownerSha256, /^[a-f0-9]{64}$/);

    const agCnDir = path.join(distDir, 'ag-cn');
    assert.ok(fs.existsSync(path.join(agCnDir, 'main.js')));
    assert.ok(fs.existsSync(path.join(agCnDir, 'manifest.json')));
    assert.ok(fs.existsSync(path.join(agCnDir, 'delivery.js')));

    const generatedMain = fs.readFileSync(path.join(agCnDir, 'main.js'), 'utf8');
    assert.ok(generatedMain.includes('data-ag-cn-native-frontend'));

    for (const file of Object.keys(hostFiles)) {
        const injected = fs.readFileSync(path.join(distDir, file), 'utf8');
        assert.ok(injected.includes('/* --- NATIVE FRONTEND'));
        assert.ok(injected.includes('END --- */'));
    }

    // Idempotency: second run produces identical result without duplicate hooks
    const secondManifest = darwinAssets.prepareNativeFrontend(tempDir, resourcesDir, { resign: false });
    assert.deepEqual(secondManifest, manifest);
    for (const file of Object.keys(hostFiles)) {
        const injected = fs.readFileSync(path.join(distDir, file), 'utf8');
        const count = token => injected.split(token).length - 1;
        assert.equal(count('START --- */'), 1);
        assert.equal(count('END --- */'), 1);
    }
});

test('prepareNativeFrontend enforces platform, version, and binary guards', t => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-darwin-guards-'));
    t.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));

    const tempDir = path.join(tempRoot, 'app');
    const resourcesDir = path.join(tempRoot, 'resources');
    fs.mkdirSync(path.join(tempDir, 'dist'), { recursive: true });
    fs.mkdirSync(path.join(resourcesDir, 'bin'), { recursive: true });

    fs.writeFileSync(path.join(tempDir, 'package.json'), JSON.stringify({ version: '2.29.0' }), 'utf8');

    // Linux platform should return null
    const linuxAssets = loadScopedFrontendAssets('linux');
    assert.equal(linuxAssets.prepareNativeFrontend(tempDir, resourcesDir), null);

    // Mismatched version should return null
    fs.writeFileSync(path.join(tempDir, 'package.json'), JSON.stringify({ version: '2.28.2' }), 'utf8');
    const darwinAssets = loadScopedFrontendAssets('darwin');
    assert.equal(darwinAssets.prepareNativeFrontend(tempDir, resourcesDir), null);

    // Missing language_server binary should return null
    fs.writeFileSync(path.join(tempDir, 'package.json'), JSON.stringify({ version: '2.29.0' }), 'utf8');
    assert.equal(darwinAssets.prepareNativeFrontend(tempDir, resourcesDir), null);

    // Mismatched binary hash should return null
    const fakeBinary = Buffer.alloc(1024, 0x5a);
    fs.writeFileSync(path.join(resourcesDir, 'bin', 'language_server'), fakeBinary);
    assert.equal(darwinAssets.prepareNativeFrontend(tempDir, resourcesDir), null);
});

test('inspectLanguageServerForInstall on macOS upgrades a prompt-only signed predecessor to tool cards', t => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-darwin-macho-predecessor-'));
    t.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));

    const filename = path.join(tempRoot, 'language_server');
    const prefix = Buffer.concat([
        Buffer.alloc(2048),
        Buffer.alloc(1024 * 1024),
    ]);
    prefix.writeUInt32LE(0xfeedfacf, 0);
    Buffer.from(title.CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS).copy(prefix, 16);

    const source = '// Run in a verified UI field.\n'.repeat(4000) + 'globalThis.title = "Run";';
    const official = zipFixture(prefix, [
        ['index.html', '<script src="/main.js"></script>'],
        ['main.js', source],
        ['prism_bundle.js', 'globalThis.otherAsset = "unchanged";'],
    ]);
    fs.writeFileSync(filename + '.bak', official);

    const promptOnly = title.patchConversationTitlePromptBuffer(official).buffer;

    const mockRunCommand = (cmd, args) => {
        if (args.includes('--sign')) {
            const target = args[args.length - 1];
            const content = fs.readFileSync(target);
            if (!content.includes(Buffer.from('MOCK_ADHOC_SIG'))) {
                fs.appendFileSync(target, Buffer.from('MOCK_ADHOC_SIG'));
            }
        }
        return { success: true, stderr: '' };
    };

    const current = Buffer.concat([promptOnly, Buffer.from('MOCK_ADHOC_SIG')]);
    fs.writeFileSync(filename, current);

    const allowed = new Set([sha256(official)]);

    const titleFilename = require.resolve('../lib/title-prompt');
    const localRequire = createRequire(titleFilename);
    const titleModule = { exports: {} };
    const transform = value => value.replace('title = "Run"', 'title = "执行"');
    vm.runInNewContext(fs.readFileSync(titleFilename, 'utf8'), {
        require: id => id === './tool-card-archive'
            ? {
                ...localRequire(id),
                OFFICIAL_DARWIN_2290_SHA256: sha256(official),
                patchWindowsToolCardArchiveBuffer: bytes => patchWindowsToolCardArchiveBuffer(bytes) === bytes
                    ? require('../lib/tool-card-archive').replaceEmbeddedMainJs(bytes, sha256(Buffer.from(source)), transform)
                    : bytes,
            }
            : localRequire(id),
        module: titleModule,
        Buffer,
        process: { platform: 'darwin', pid: process.pid },
        console: { log() {}, error() {} },
    }, { filename: titleFilename });
    const scopedTitle = titleModule.exports;

    const inspected = scopedTitle.inspectLanguageServerForInstall(filename, allowed, {
        runCommandFileSync: mockRunCommand,
        strictHash: false,
    });

    assert.equal(inspected.alreadyPatched, false);
    assert.equal(inspected.toolCardsPatched, true);

    // Tampered binary must fail closed
    const corrupt = Buffer.from(current);
    corrupt[official.length - 10] ^= 0x33;
    fs.writeFileSync(filename, corrupt);
    assert.throws(() => scopedTitle.inspectLanguageServerForInstall(filename, allowed, {
        runCommandFileSync: mockRunCommand,
        strictHash: false,
    }), /differs outside the expected prompts\/signature/);
});

test('prepareNativeFrontend records signed Mach-O ownerSha256 on macOS instead of unsigned hash', t => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-darwin-frontend-signed-'));
    t.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));

    const tempDir = path.join(tempRoot, 'app');
    const resourcesDir = path.join(tempRoot, 'resources');
    const distDir = path.join(tempDir, 'dist');
    const binDir = path.join(resourcesDir, 'bin');
    fs.mkdirSync(distDir, { recursive: true });
    fs.mkdirSync(binDir, { recursive: true });

    fs.writeFileSync(path.join(tempDir, 'package.json'), JSON.stringify({ version: '2.29.0' }), 'utf8');

    const hostFiles = {
        'main.js': 'function init() {\n(0, customScheme_1.registerCustomSchemeHandlers)();\n}\n',
        'utils.js': 'function setup() {\nregisterWindowWebContents(win, hubContents);\n}\n',
        'customScheme.js': 'electron_1.protocol.registerSchemesAsPrivileged([\n{ scheme: "ag" }\n]);\n',
    };
    for (const [file, content] of Object.entries(hostFiles)) {
        fs.writeFileSync(path.join(distDir, file), content, 'utf8');
    }

    const fakeMainSource = '/* official frontend source */\nconst x = 1;\n';
    const prefix = Buffer.concat([
        Buffer.alloc(2048),
        Buffer.alloc(1024 * 1024),
    ]);
    prefix.writeUInt32LE(0xfeedfacf, 0);
    Buffer.from(title.CONVERSATION_TITLE_PROMPT_WITH_ATTACHMENTS).copy(prefix, 16);

    const serverBinary = zipFixture(prefix, [['main.js', fakeMainSource]]);
    const serverPath = path.join(binDir, 'language_server');
    fs.writeFileSync(serverPath, serverBinary);

    const binaryHash = sha256(serverBinary);
    const mockRunCommand = (cmd, args) => {
        if (args.includes('--sign')) {
            const target = args[args.length - 1];
            const content = fs.readFileSync(target);
            if (!content.includes(Buffer.from('MOCK_ADHOC_SIG'))) {
                fs.appendFileSync(target, Buffer.from('MOCK_ADHOC_SIG'));
            }
        }
        return { success: true, stderr: '' };
    };

    const expectedPatchedBinary = Buffer.concat([serverBinary, Buffer.from('/* patched */')]);
    const expectedSignedBinary = Buffer.concat([expectedPatchedBinary, Buffer.from('MOCK_ADHOC_SIG')]);
    const expectedPatchedHash = sha256(expectedPatchedBinary);
    const expectedSignedHash = sha256(expectedSignedBinary);

    const scopedTitle = {
        SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256: new Set([binaryHash]),
        inspectLanguageServerForInstall: () => ({
            official: serverBinary,
            expectedPatched: expectedPatchedBinary,
        }),
        resignLanguageServerOnMac: (targetPath, options = {}) => {
            const runner = options.runCommandFileSync || mockRunCommand;
            return runner('/usr/bin/codesign', ['--sign', '-', targetPath]).success;
        },
    };
    const scopedArchive = {
        OFFICIAL_DARWIN_2290_SHA256: binaryHash,
        readEmbeddedMainJs: () => ({ main: { bytes: Buffer.from('const official = true;\n') }, entries: [] }),
    };

    const darwinAssets = loadScopedFrontendAssets('darwin', {
        titlePrompt: scopedTitle,
        toolCardArchive: scopedArchive,
        frontendSource: { patchFrontendSource2290: () => '/* patched frontend source */\nconst x = 1;\n' },
    });

    // 默认执行重签时：manifest.ownerSha256 必须等于签名后的二进制哈希，而非未签名的哈希
    const manifest = darwinAssets.prepareNativeFrontend(tempDir, resourcesDir, {
        runCommandFileSync: mockRunCommand,
    });
    assert.ok(manifest);
    assert.equal(manifest.version, '2.29.0');
    assert.equal(manifest.ownerSha256, expectedSignedHash);
    assert.notEqual(manifest.ownerSha256, expectedPatchedHash);

    const savedManifest = JSON.parse(fs.readFileSync(path.join(distDir, 'ag-cn', 'manifest.json'), 'utf8'));
    assert.equal(savedManifest.ownerSha256, expectedSignedHash);
    assert.notEqual(savedManifest.ownerSha256, expectedPatchedHash);

    // 显式指定 resign: false 时，保持回退至未签名哈希
    const unsignedManifest = darwinAssets.prepareNativeFrontend(tempDir, resourcesDir, {
        resign: false,
        runCommandFileSync: mockRunCommand,
    });
    assert.equal(unsignedManifest.ownerSha256, expectedPatchedHash);
});
