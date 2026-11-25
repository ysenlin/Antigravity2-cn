const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { OFFICIAL_DARWIN_2340_SHA256, OFFICIAL_DARWIN_2351_SHA256, readEmbeddedMainJs } = require('../lib/tool-card-archive');
const { requiredNativeOwnerSha256 } = require('../lib/frontend-assets');
const { inject2xBundles } = require('../lib/injections');
const {
    SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256: darwin,
    SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256: windows,
    evaluateLanguageServerOfficiality,
    inspectLanguageServerForInstall,
    patchConversationTitlePromptBuffer,
} = require('../lib/title-prompt');
const manifest = require('../lib/frontend-rules-2351.json');

const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const binary = process.env.AG_DARWIN_2351_BINARY;

test('macOS 2.35.1 requires its exact official Native owner', () => {
    assert.equal(OFFICIAL_DARWIN_2351_SHA256, 'c27cb2c84b7fbd7f9bc0aaf824bf77b5ae35744bf541280d1213bee6ce45c8a6');
    assert.equal(requiredNativeOwnerSha256('2.35.1', 'darwin'), OFFICIAL_DARWIN_2351_SHA256);
    assert.equal(requiredNativeOwnerSha256('2.35.1', 'linux'), undefined);
    assert.ok(darwin.has(OFFICIAL_DARWIN_2351_SHA256));
    assert.ok(!windows.has(OFFICIAL_DARWIN_2351_SHA256));
});

test('macOS 2.35.1 bundle injection skips retired desktop HUD files cleanly', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-inject-2351-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const dist = path.join(root, 'dist');
    const preloadPath = path.join(dist, 'preload.js');
    fs.mkdirSync(dist);
    fs.writeFileSync(preloadPath, '');
    assert.equal(inject2xBundles(root, { version: '2.35.1' }), true);
    assert.match(fs.readFileSync(preloadPath, 'utf8'), /ANTIGRAVITY CHINESE LOCALIZATION START/);
});

test('official macOS 2.35.1 patches four prompts in place and preserves its entire embedded ZIP',
    { skip: !binary }, () => {
        const official = fs.readFileSync(binary);
        assert.equal(sha(official), OFFICIAL_DARWIN_2351_SHA256);
        const state = evaluateLanguageServerOfficiality(official, darwin, { strictHash: true });
        assert.equal(state.ok, true);
        assert.equal(state.originalCount, 4);
        assert.equal(state.localizedCount, 0);
        assert.throws(() => inspectLanguageServerForInstall(binary, darwin, {
            requiredOfficialSha256: OFFICIAL_DARWIN_2340_SHA256,
        }), /Native 前端不匹配/);
        const patch = patchConversationTitlePromptBuffer(official);
        assert.equal(patch.changed, true);
        assert.equal(patch.buffer.length, official.length);
        const patchedState = evaluateLanguageServerOfficiality(patch.buffer, darwin);
        assert.equal(patchedState.originalCount, 0);
        assert.equal(patchedState.localizedCount, 4);
        assert.equal(patchConversationTitlePromptBuffer(patch.buffer).changed, false);
        const zip = readEmbeddedMainJs(official, false);
        assert.ok(patch.buffer.subarray(zip.base, zip.end + 22).equals(official.subarray(zip.base, zip.end + 22)));
        assert.equal(sha(zip.main.bytes), manifest.inputSha256);
    });
