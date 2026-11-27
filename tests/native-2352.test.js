const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const crypto = require('node:crypto');
const { requiredNativeOwnerSha256 } = require('../lib/frontend-assets');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const { readEmbeddedMainJs, isModifiedToolCardBuild, OFFICIAL_WINDOWS_2352_SHA256,
    OFFICIAL_DARWIN_2352_SHA256, WINDOWS_2352_BUILD_ID } = require('../lib/tool-card-archive');
const { patchConversationTitlePromptBuffer, evaluateLanguageServerOfficiality,
    SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256, SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256 } = require('../lib/title-prompt');
const manifest = require('../lib/frontend-rules-2352.json');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');

const platforms = [
    ['darwin', OFFICIAL_DARWIN_2352_SHA256, SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256, process.env.AG_DARWIN_2352_BINARY],
    ['win32', OFFICIAL_WINDOWS_2352_SHA256, SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256, process.env.AG_WINDOWS_2352_BINARY],
];
test('2.35.2 selects platform-specific strict Native owners', () => {
    for (const [platform, hash, allowlist] of platforms) {
        assert.equal(requiredNativeOwnerSha256('2.35.2', platform), hash);
        assert.ok(allowlist.has(hash));
    }
    assert.notEqual(OFFICIAL_DARWIN_2352_SHA256, OFFICIAL_WINDOWS_2352_SHA256);
    assert.equal(requiredNativeOwnerSha256('2.35.2', 'linux'), undefined);
    assert.equal(isModifiedToolCardBuild(WINDOWS_2352_BUILD_ID, 'different'), true);
    assert.equal(isModifiedToolCardBuild(WINDOWS_2352_BUILD_ID, OFFICIAL_WINDOWS_2352_SHA256), false);
});

for (const [platform, hash, allowlist, path] of platforms) {
    test(`2.35.2 ${platform} injects the shared Native source from its official language server`, { skip: !path }, () => {
        const official = fs.readFileSync(path);
        assert.equal(sha(official), hash);
        const original = evaluateLanguageServerOfficiality(official, allowlist, { strictHash: true });
        assert.equal(original.ok, true);
        assert.equal(original.originalCount, 4);
        const patch = patchConversationTitlePromptBuffer(official);
        assert.equal(patch.changed, true);
        assert.equal(patch.buffer.length, official.length);
        assert.equal(patchConversationTitlePromptBuffer(patch.buffer).changed, false);
        assert.equal(evaluateLanguageServerOfficiality(patch.buffer, allowlist).localizedCount, 4);
        const zip = readEmbeddedMainJs(official, false);
        assert.ok(official.subarray(zip.base, zip.end + 22).equals(patch.buffer.subarray(zip.base, zip.end + 22)));
        assert.equal(sha(zip.main.bytes), manifest.inputSha256);
        const localized = patchFrontendSource2290(zip.main.bytes.toString());
        assert.equal(sha(localized), manifest.outputSha256);
        assert.equal(patchFrontendSource2290(localized), localized);
    });
}
