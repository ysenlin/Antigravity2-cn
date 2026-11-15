const assert = require('node:assert/strict');
const test = require('node:test');
const { OFFICIAL_DARWIN_2320_SHA256 } = require('../lib/tool-card-archive');
const {
    SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256,
    SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256,
} = require('../lib/title-prompt');

test('strict language server allowlist recognizes the verified macOS 2.32.0 build', () => {
    assert.equal(OFFICIAL_DARWIN_2320_SHA256, '5084a59982e1ff3b6dc4cf2ca35680c72c23435450080c2921cd8996c8440aae');
    assert.ok(SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256.has(OFFICIAL_DARWIN_2320_SHA256));
    assert.equal(SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(OFFICIAL_DARWIN_2320_SHA256), false);
});
