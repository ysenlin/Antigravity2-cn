const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { translateTextNode, translateAttribute } = require('./helpers/localization-fixtures');
const { requiredNativeOwnerSha256 } = require('../lib/frontend-assets');
const { readEmbeddedMainJs, isModifiedToolCardBuild, OFFICIAL_DARWIN_2360_SHA256,
    OFFICIAL_WINDOWS_2360_SHA256, WINDOWS_2360_BUILD_ID } = require('../lib/tool-card-archive');
const { patchConversationTitlePromptBuffer, evaluateLanguageServerOfficiality,
    SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256, SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256 } = require('../lib/title-prompt');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');

test('the unread scroll button translates the count in both rendering paths', () => {
    const nativeText = vm.runInNewContext(buildFrontendTextSource() + '\n__agFrontendText2290');
    for (const [source, expected] of [
        ['Scroll to Bottom (1 unread)', '滚动到底部（1 条未读）'],
        ['Scroll to Bottom (103 unread)', '滚动到底部（103 条未读）'],
        ['Scroll to Bottom (unknown unread)', 'Scroll to Bottom (unknown unread)'],
    ]) {
        for (const translate of [nativeText, translateTextNode, translateAttribute]) {
            assert.equal(translate(source), expected);
        }
    }
});

const officialBinary = process.env.AG_DARWIN_2360_BINARY;
const platforms = [
    ['darwin', OFFICIAL_DARWIN_2360_SHA256, SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256, officialBinary],
    ['win32', OFFICIAL_WINDOWS_2360_SHA256, SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256, process.env.AG_WINDOWS_2360_BINARY],
];

test('2.36.0 requires platform-specific official Native owners', () => {
    for (const [platform, hash, allowlist] of platforms) {
        assert.match(hash, /^[a-f0-9]{64}$/);
        assert.equal(requiredNativeOwnerSha256('2.36.0', platform), hash);
        assert.ok(allowlist.has(hash));
    }
    assert.notEqual(OFFICIAL_DARWIN_2360_SHA256, OFFICIAL_WINDOWS_2360_SHA256);
    assert.equal(requiredNativeOwnerSha256('2.36.0', 'linux'), undefined);
    assert.equal(isModifiedToolCardBuild(WINDOWS_2360_BUILD_ID, OFFICIAL_WINDOWS_2360_SHA256), false);
    assert.equal(isModifiedToolCardBuild(WINDOWS_2360_BUILD_ID, 'different'), true);
});

for (const [platform, hash, allowlist, binary] of platforms) {
    test(`2.36.0 ${platform} localizes the official embedded frontend and preserves its ZIP`, { skip: !binary }, () => {
        const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
        const manifest = require('../lib/frontend-rules-2360.json');
        const official = fs.readFileSync(binary);
        assert.equal(sha(official), hash);
        if (platform === 'win32') {
            assert.ok(official.includes(WINDOWS_2360_BUILD_ID));
            assert.equal(isModifiedToolCardBuild(official, hash), false);
        }
        const original = evaluateLanguageServerOfficiality(official, allowlist, { strictHash: true });
        assert.equal(original.ok, true);
        assert.equal(original.originalCount, 4);
        const { changed, buffer } = patchConversationTitlePromptBuffer(official);
        assert.equal(changed, true);
        assert.equal(buffer.length, official.length);
        assert.equal(patchConversationTitlePromptBuffer(buffer).changed, false);
        assert.equal(evaluateLanguageServerOfficiality(buffer, allowlist).localizedCount, 4);
        const zip = readEmbeddedMainJs(official, false);
        assert.ok(official.subarray(zip.base, zip.end + 22).equals(buffer.subarray(zip.base, zip.end + 22)));
        assert.equal(sha(zip.main.bytes), manifest.inputSha256);
        const localized = patchFrontendSource2290(zip.main.bytes.toString());
        assert.equal(sha(localized), manifest.outputSha256);
        assert.equal(patchFrontendSource2290(localized), localized);
    });
}

test('2.36.0 settings search still matches the English group name', { skip: !officialBinary }, () => {
    const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
    const bundle = readEmbeddedMainJs(fs.readFileSync(officialBinary), false);
    const localized = patchFrontendSource2290(bundle.main.bytes.toString());
    const labels = /function RW\(a,\{renameProjectsToWorkspaces:b=!1\}=\{\}\)\{[^\n]*?(?=;const Q7b=)/.exec(localized);
    const rank = /function Wgc\(a,b\)\{b=b\.toLowerCase\(\)[^\n]*/.exec(localized);
    assert.ok(labels && rank);
    const search = vm.runInNewContext(
        buildFrontendTextSource() + '\nconst P7b=new Map([["Credentials","Environment"]]);\n'
        + labels[0] + '\n' + rank[0] + '\nWgc',
    );
    const row = { label: 'Credential scope', screen: 'Credentials' };
    assert.equal(search([row], 'environment')[0], row);
    assert.equal(search([row], 'unknown').length, 0);
});
