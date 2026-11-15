const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { OFFICIAL_WINDOWS_2320_SHA256, OFFICIAL_WINDOWS_2320_BYTES, WINDOWS_2320_BUILD_ID, OFFICIAL_DARWIN_2320_SHA256, isModifiedToolCardBuild, readEmbeddedMainJs } = require('../lib/tool-card-archive');
const { SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256: windows, SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256: darwin, patchConversationTitlePromptBuffer, evaluateLanguageServerOfficiality } = require('../lib/title-prompt');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
test('Windows 2.32.0 owner admission is platform-specific', () => {
    assert.equal(OFFICIAL_WINDOWS_2320_SHA256, '9cb6c3a32159aa98d822b615ced73ea3d390d3e5a7b44b359d286b4d0de00533');
    assert.ok(windows.has(OFFICIAL_WINDOWS_2320_SHA256));
    assert.equal(windows.has(OFFICIAL_DARWIN_2320_SHA256), false);
    assert.equal(darwin.has(OFFICIAL_WINDOWS_2320_SHA256), false);
    assert.equal(windows.has(undefined), false);
    assert.ok(isModifiedToolCardBuild(Buffer.concat([Buffer.from('altered'), WINDOWS_2320_BUILD_ID]), 'unknown'));
});
test('Windows 2.32.0 official binary preserves embedded frontend and bounded prompts', {skip: !process.env.AG_WINDOWS_2320_BINARY}, () => {
    const original = fs.readFileSync(process.env.AG_WINDOWS_2320_BINARY);
    assert.equal(sha(original), OFFICIAL_WINDOWS_2320_SHA256);
    assert.equal(original.length, OFFICIAL_WINDOWS_2320_BYTES);
    assert.equal(isModifiedToolCardBuild(original, sha(original)), false);
    assert.ok(original.includes(WINDOWS_2320_BUILD_ID));
    const main = readEmbeddedMainJs(original, false).main.bytes;
    assert.equal(sha(main), '4c0a1ff5659e7dd92e6ad249a386c0dbce2c8e94b88522a2f366ff20b397081e');
    const altered = Buffer.from(original);
    altered[0x100] ^= 1;
    assert.equal(evaluateLanguageServerOfficiality(altered, windows, { strictHash: true }).ok, false);
    if (process.platform === 'win32') {
        assert.equal(evaluateLanguageServerOfficiality(altered, windows).reason, 'not-structural-official');
    }
    const patched = patchConversationTitlePromptBuffer(original);
    assert.ok(patched.changed);
    assert.equal(patched.buffer.length, original.length);
    assert.deepEqual(readEmbeddedMainJs(patched.buffer, false).main.bytes, main);
    assert.equal(patchConversationTitlePromptBuffer(patched.buffer).changed, false);
});

