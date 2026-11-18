const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const {
    OFFICIAL_WINDOWS_2330_SHA256, OFFICIAL_WINDOWS_2330_BYTES, WINDOWS_2330_BUILD_ID,
    OFFICIAL_DARWIN_2320_SHA256, isModifiedToolCardBuild, readEmbeddedMainJs,
} = require('../lib/tool-card-archive');
const {
    SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256: windows,
    SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256: darwin,
    CONVERSATION_TITLE_PROMPT_2310, LOCALIZED_CONVERSATION_TITLE_PROMPT_2310,
    SUBAGENT_ROLE_DESCRIPTION, LOCALIZED_SUBAGENT_ROLE_DESCRIPTION,
    TOOL_SUMMARY_DESCRIPTION, LOCALIZED_TOOL_SUMMARY_DESCRIPTION,
    COMMAND_TOOL_SUMMARY_DESCRIPTION, LOCALIZED_COMMAND_TOOL_SUMMARY_DESCRIPTION,
    patchConversationTitlePromptBuffer, evaluateLanguageServerOfficiality,
} = require('../lib/title-prompt');
const { requiredNativeOwnerSha256 } = require('../lib/frontend-assets');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const commandSummaryField = 'json:"toolSummary" jsonschema:"required" jsonschema_description:"';

test('Windows 2.33.0 requires the exact Windows Native owner', () => {
    assert.ok(windows.has(OFFICIAL_WINDOWS_2330_SHA256));
    assert.equal(windows.has(OFFICIAL_DARWIN_2320_SHA256), false);
    assert.equal(darwin.has(OFFICIAL_WINDOWS_2330_SHA256), false);
    assert.equal(requiredNativeOwnerSha256('2.33.0'), process.platform === 'win32' ? OFFICIAL_WINDOWS_2330_SHA256 : undefined);
    assert.equal(requiredNativeOwnerSha256('2.32.2'), undefined);
    assert.ok(isModifiedToolCardBuild(Buffer.concat([Buffer.from('altered'), WINDOWS_2330_BUILD_ID]), 'unknown'));
});

test('Windows 2.33.0 official binary localizes all four prompts and preserves the embedded renderer',
    { skip: !process.env.AG_WINDOWS_2330_BINARY }, () => {
        const original = fs.readFileSync(process.env.AG_WINDOWS_2330_BINARY);
        assert.equal(sha(original), OFFICIAL_WINDOWS_2330_SHA256);
        assert.equal(original.length, OFFICIAL_WINDOWS_2330_BYTES);
        assert.ok(original.includes(WINDOWS_2330_BUILD_ID));
        const evaluation = evaluateLanguageServerOfficiality(original, windows, { strictHash: true });
        assert.equal(evaluation.ok, true);
        assert.equal(evaluation.originalCount, 4);
        assert.equal(evaluation.localizedCount, 0);

        const archive = readEmbeddedMainJs(original, false);
        assert.equal(sha(archive.main.bytes), 'f066a497c9c61198394cb3218e42ff61d85b03910d81282589c3ef066905f347');
        const { changed, buffer } = patchConversationTitlePromptBuffer(original);
        assert.equal(changed, true);
        assert.equal(buffer.length, original.length);
        for (const [before, after] of [
            [CONVERSATION_TITLE_PROMPT_2310, LOCALIZED_CONVERSATION_TITLE_PROMPT_2310],
            [SUBAGENT_ROLE_DESCRIPTION, LOCALIZED_SUBAGENT_ROLE_DESCRIPTION],
            [TOOL_SUMMARY_DESCRIPTION, LOCALIZED_TOOL_SUMMARY_DESCRIPTION],
            [commandSummaryField + COMMAND_TOOL_SUMMARY_DESCRIPTION, commandSummaryField + LOCALIZED_COMMAND_TOOL_SUMMARY_DESCRIPTION],
        ]) {
            const offset = original.indexOf(before);
            assert.ok(offset >= 0, before);
            assert.equal(buffer.toString('utf8', offset, offset + Buffer.byteLength(after)), after);
        }
        assert.ok(buffer.subarray(archive.base, archive.end + 22).equals(original.subarray(archive.base, archive.end + 22)));
        assert.equal(patchConversationTitlePromptBuffer(buffer).changed, false);

        original[0x100] ^= 1;
        assert.equal(evaluateLanguageServerOfficiality(original, windows, { strictHash: true }).reason, 'strict-hash-miss');
        if (process.platform === 'win32') {
            assert.equal(evaluateLanguageServerOfficiality(original, windows).reason, 'not-structural-official');
        }
    });
