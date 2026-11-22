const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const { requiredNativeOwnerSha256 } = require('../lib/frontend-assets');
const {
    OFFICIAL_WINDOWS_2340_SHA256, OFFICIAL_WINDOWS_2340_BYTES, WINDOWS_2340_BUILD_ID,
    isModifiedToolCardBuild, readEmbeddedMainJs,
} = require('../lib/tool-card-archive');
const {
    SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256: windows,
    SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256: mac,
    evaluateLanguageServerOfficiality, patchConversationTitlePromptBuffer,
} = require('../lib/title-prompt');
const manifest = require('../lib/frontend-rules-2340.json');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

test('Windows 2.34.0 binds its own Native owner and refuses a modified known build', () => {
    assert.match(OFFICIAL_WINDOWS_2340_SHA256, /^[a-f0-9]{64}$/);
    assert.equal(requiredNativeOwnerSha256('2.34.0', 'win32'), OFFICIAL_WINDOWS_2340_SHA256);
    assert.ok(windows.has(OFFICIAL_WINDOWS_2340_SHA256));
    assert.ok(!mac.has(OFFICIAL_WINDOWS_2340_SHA256));
    assert.ok(isModifiedToolCardBuild(Buffer.concat([Buffer.from('altered'), WINDOWS_2340_BUILD_ID]), 'unknown'));
});

const binary = process.env.AG_WINDOWS_2340_BINARY;
test('official Windows 2.34.0 preserves the embedded frontend when localizing the four prompts',
    { skip: !binary }, () => {
        const official = fs.readFileSync(binary);
        assert.equal(sha(official), OFFICIAL_WINDOWS_2340_SHA256);
        assert.equal(official.length, OFFICIAL_WINDOWS_2340_BYTES);
        assert.ok(official.includes(WINDOWS_2340_BUILD_ID));
        const state = evaluateLanguageServerOfficiality(official, windows, { strictHash: true });
        assert.equal(state.ok, true);
        assert.equal(state.originalCount, 4);
        const zip = readEmbeddedMainJs(official, false);
        assert.equal(sha(zip.main.bytes), manifest.inputSha256);
        const patch = patchConversationTitlePromptBuffer(official);
        assert.ok(patch.changed);
        assert.equal(patch.buffer.length, official.length);
        assert.ok(patch.buffer.subarray(zip.base, zip.end + 22).equals(official.subarray(zip.base, zip.end + 22)));
        assert.equal(evaluateLanguageServerOfficiality(patch.buffer, windows).localizedCount, 4);
        assert.equal(patchConversationTitlePromptBuffer(patch.buffer).changed, false);
    });
