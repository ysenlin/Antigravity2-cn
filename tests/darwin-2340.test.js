const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { OFFICIAL_DARWIN_2330_SHA256, OFFICIAL_DARWIN_2340_SHA256, readEmbeddedMainJs } = require('../lib/tool-card-archive');
const { requiredNativeOwnerSha256 } = require('../lib/frontend-assets');
const {
    SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256: darwin,
    SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256: windows,
    evaluateLanguageServerOfficiality,
    inspectLanguageServerForInstall,
    patchConversationTitlePromptBuffer,
} = require('../lib/title-prompt');

const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const binary = process.env.AG_DARWIN_2340_BINARY;

test('macOS 2.34.0 requires its exact official Native owner', () => {
    assert.equal(OFFICIAL_DARWIN_2340_SHA256, 'bf66ad9f32ea50cf47686b3a4265cdd596d7c91a34de362f82264a4f52be4a87');
    assert.equal(requiredNativeOwnerSha256('2.34.0', 'darwin'), OFFICIAL_DARWIN_2340_SHA256);
    assert.equal(requiredNativeOwnerSha256('2.33.0', 'darwin'), OFFICIAL_DARWIN_2330_SHA256);
    assert.equal(requiredNativeOwnerSha256('2.32.0', 'darwin'), undefined);
    assert.equal(requiredNativeOwnerSha256('2.34.0', 'linux'), undefined);
    assert.ok(darwin.has(OFFICIAL_DARWIN_2340_SHA256));
    assert.ok(!windows.has(OFFICIAL_DARWIN_2340_SHA256));
});

test('official macOS 2.34.0 patches four prompts in place and preserves its entire embedded ZIP', { skip: !binary }, () => {
    const official = fs.readFileSync(binary);
    assert.equal(sha(official), OFFICIAL_DARWIN_2340_SHA256);
    const state = evaluateLanguageServerOfficiality(official, darwin, { strictHash: true });
    assert.equal(state.ok, true);
    assert.equal(state.originalCount, 4);
    assert.equal(state.localizedCount, 0);
    assert.throws(() => inspectLanguageServerForInstall(binary, darwin, {
        requiredOfficialSha256: OFFICIAL_DARWIN_2330_SHA256,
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
    assert.equal(sha(zip.main.bytes), 'd52ce739c15044c02a32e1b9df62bfe39dd8164c70a2ab783540e6ed5e070251');
});
