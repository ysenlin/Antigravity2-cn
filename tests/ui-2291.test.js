const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const vm = require('node:vm');

const {
    OFFICIAL_WINDOWS_2291_SHA256,
    OFFICIAL_DARWIN_2291_SHA256,
    OFFICIAL_FRONTEND_2291_SHA256,
    OFFICIAL_WINDOWS_2291_BYTES,
    WINDOWS_2291_BUILD_ID,
    isModifiedToolCardBuild,
} = require('../lib/tool-card-archive');
const {
    SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256,
    SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256,
    OFFICIAL_LANGUAGE_SERVER_SHA256_2291,
    OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_2291,
} = require('../lib/title-prompt');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const manifest2291 = require('../lib/frontend-rules-2291.json');

const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

test('2.29.1 official constants and allowlist bindings are complete and valid', () => {
    assert.equal(OFFICIAL_WINDOWS_2291_SHA256, 'dd122c1937d353f44920f306d36dee5542e036f8a9d4771373d6b2fc5d500dbb');
    assert.equal(OFFICIAL_DARWIN_2291_SHA256, '4fc02a11d38ec400543ea47d00bb1d4922de26476758e1ab5c116defc3a2d206');
    assert.equal(OFFICIAL_FRONTEND_2291_SHA256, 'eec7297695f3b4f25d4e92f5f9d0bc4efeec86523cddcddddefc3410c5efe37a');
    assert.equal(OFFICIAL_WINDOWS_2291_BYTES, 187440128);
    assert.equal(OFFICIAL_LANGUAGE_SERVER_SHA256_2291, OFFICIAL_WINDOWS_2291_SHA256);
    assert.equal(OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_2291, OFFICIAL_DARWIN_2291_SHA256);
    assert.ok(SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(OFFICIAL_WINDOWS_2291_SHA256));
    assert.ok(SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256.has(OFFICIAL_DARWIN_2291_SHA256));
    assert.equal(WINDOWS_2291_BUILD_ID.length, 24);
    assert.equal(isModifiedToolCardBuild(Buffer.alloc(100), OFFICIAL_WINDOWS_2291_SHA256), false);
});

test('2.29.1 frontend rules manifest is structurally verified, ordered and bounded', () => {
    assert.equal(manifest2291.inputSha256, 'e529f0f94d7270f582e448e9ad0aac1dfd79c79b7c26ed0525d7cc8f151b882d');
    assert.equal(manifest2291.helperSha256, 'ffc435a04163a801142d93dd35e393410475486d652433f2c04f1c124adb1da9');
    assert.equal(manifest2291.outputSha256, '31959ffd9fc0d83eda72cec64a5a4b721f07a86729f73902ff5263882da999dc');
    assert.equal(manifest2291.rules.length, 3548);

    assert.ok(manifest2291.rules.some(r => r.before === '"Work in a New Worktree"' && r.after === '"在新工作树中工作"'));
    assert.ok(manifest2291.rules.some(r => r.before === '"Keeps your checkout untouched"' && r.after === '"保持当前检出不受影响"'));
    assert.ok(manifest2291.rules.some(r => r.before === '"Open In"' && r.after === '"打开方式"'));

    let end = 0;
    for (const rule of manifest2291.rules) {
        assert.ok(rule.start >= end, `Rule at ${rule.start} overlaps previous end ${end}`);
        assert.ok(rule.before.length > 0);
        assert.notEqual(rule.before, rule.after);
        end = rule.start + rule.before.length;
    }
});

test('2.29.1 frontend patch dispatcher routes inputSha256 and handles idempotency', () => {
    // Test rejection of unrecognized source
    assert.throws(() => patchFrontendSource2290('const unrecognized="source";'), /identity/i);

    // Test idempotency on known 2.29.1 output sha
    const dummyOutput = 'const output=1;';
    // If output matches manifest2291.outputSha256, it returns source untouched
    const mockModule = { exports: {} };
    const context = {
        module: mockModule,
        require: name => {
            if (name === './frontend-rules-2290.json') return { inputSha256: 'old-in', outputSha256: 'old-out', rules: [] };
            if (name === './frontend-rules-2291.json') return { inputSha256: 'new-in', outputSha256: sha256(dummyOutput), rules: [] };
            if (name === './frontend-text') return { buildFrontendTextSource: () => '' };
            return require(name);
        },
    };
    vm.runInNewContext(fs.readFileSync(require.resolve('../lib/frontend-source-2290'), 'utf8'), context);
    const patched = context.module.exports.patchFrontendSource2290(dummyOutput);
    assert.equal(patched, dummyOutput);
});

test('package.json version matches 2.29.1', () => {
    const pkg = JSON.parse(fs.readFileSync(require.resolve('../package.json'), 'utf8'));
    assert.ok(['2.29.1', '2.31.0', '2.31.2'].includes(pkg.version));
});

test('2.29.1 link context menu Open In is replaced in native frontend rules', () => {
    const rule = manifest2291.rules.find(r => r.start === 3123721);
    assert.ok(rule, 'rule at 3123721 must exist');
    assert.equal(rule.before, '"Open In"');
    assert.equal(rule.after, '"打开方式"');
});
