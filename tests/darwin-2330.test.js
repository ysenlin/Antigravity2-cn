const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { OFFICIAL_DARWIN_2330_SHA256, OFFICIAL_WINDOWS_2330_SHA256, readEmbeddedMainJs } = require('../lib/tool-card-archive');
const { requiredNativeOwnerSha256 } = require('../lib/frontend-assets');
const {
    SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256: darwin,
    SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256: windows,
    evaluateLanguageServerOfficiality,
    patchConversationTitlePromptBuffer,
} = require('../lib/title-prompt');
const { inputSha256, outputSha256 } = require('../lib/frontend-rules-2330.json');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');

const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const binary = process.env.AG_DARWIN_2330_BINARY;

test('macOS 2.33.0 binds its own official Native owner and leaves older versions optional', () => {
    assert.equal(OFFICIAL_DARWIN_2330_SHA256, '59f20c05e424a13a04d0a93c342e06ec61155b87fa040a5a280bab240ba8348b');
    assert.equal(requiredNativeOwnerSha256('2.33.0', 'darwin'), OFFICIAL_DARWIN_2330_SHA256);
    assert.equal(requiredNativeOwnerSha256('2.32.0', 'darwin'), undefined);
    assert.equal(requiredNativeOwnerSha256('2.33.0', 'linux'), undefined);
    assert.ok(darwin.has(OFFICIAL_DARWIN_2330_SHA256));
    assert.ok(!windows.has(OFFICIAL_DARWIN_2330_SHA256));
    assert.ok(!darwin.has(OFFICIAL_WINDOWS_2330_SHA256));
});

test('official macOS 2.33.0 reuses the shared renderer and patches only four prompt spans', { skip: !binary }, () => {
    const official = fs.readFileSync(binary);
    assert.equal(sha(official), OFFICIAL_DARWIN_2330_SHA256);
    const state = evaluateLanguageServerOfficiality(official, darwin, { strictHash: true });
    assert.equal(state.ok, true);
    assert.equal(state.originalCount, 4);
    assert.equal(state.localizedCount, 0);
    const patch = patchConversationTitlePromptBuffer(official);
    assert.equal(patch.changed, true);
    assert.equal(patch.buffer.length, official.length);
    const patchedState = evaluateLanguageServerOfficiality(patch.buffer, darwin);
    assert.equal(patchedState.localizedCount, 4);
    assert.equal(patchConversationTitlePromptBuffer(patch.buffer).changed, false);
    const zip = readEmbeddedMainJs(official, false);
    assert.ok(patch.buffer.subarray(zip.base, zip.end + 22).equals(official.subarray(zip.base, zip.end + 22)));
    assert.equal(sha(zip.main.bytes), inputSha256);
    assert.equal(sha(patchFrontendSource2290(zip.main.bytes.toString('utf8'))), outputSha256);
});
