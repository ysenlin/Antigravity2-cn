const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const vm = require('node:vm');

const {
    OFFICIAL_WINDOWS_2312_SHA256,
    OFFICIAL_FRONTEND_2312_SHA256,
    OFFICIAL_WINDOWS_2312_BYTES,
    WINDOWS_2312_BUILD_ID,
    isModifiedToolCardBuild,
} = require('../lib/tool-card-archive');
const {
    SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256,
    OFFICIAL_LANGUAGE_SERVER_SHA256_2312,
    CONVERSATION_TITLE_PROMPT_2310,
    LOCALIZED_CONVERSATION_TITLE_PROMPT_2310,
} = require('../lib/title-prompt');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const manifest2312 = require('../lib/frontend-rules-2312.json');

const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

test('2.31.2 official constants and allowlist bindings are complete and valid', () => {
    assert.equal(OFFICIAL_WINDOWS_2312_SHA256, 'e40f0447109c43ece15e7025ca0864a138e0e16cb8864d4ccf64a00512a99e1a');
    assert.equal(OFFICIAL_FRONTEND_2312_SHA256, '00c7aa77bcd1f0bce710f98a97be1e10c0b0fe91770d79216c94b47f2e591308');
    assert.equal(OFFICIAL_WINDOWS_2312_BYTES, 197992960);
    assert.equal(OFFICIAL_LANGUAGE_SERVER_SHA256_2312, OFFICIAL_WINDOWS_2312_SHA256);
    assert.ok(SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(OFFICIAL_WINDOWS_2312_SHA256));
    assert.equal(WINDOWS_2312_BUILD_ID.length, 24);
    assert.equal(isModifiedToolCardBuild(Buffer.alloc(100), OFFICIAL_WINDOWS_2312_SHA256), false);

    // Verify 624-byte title prompt and localized padding
    assert.equal(CONVERSATION_TITLE_PROMPT_2310.length, 624);
    assert.ok(Buffer.from(LOCALIZED_CONVERSATION_TITLE_PROMPT_2310).length <= 624);
    assert.ok(CONVERSATION_TITLE_PROMPT_2310.includes('Keep abbreviations and acronyms'));
});

test('2.31.2 frontend rules manifest is structurally verified, ordered and bounded', () => {
    assert.equal(manifest2312.inputSha256, OFFICIAL_FRONTEND_2312_SHA256);
    assert.ok(typeof manifest2312.helperSha256 === 'string' && manifest2312.helperSha256.length === 64);
    assert.ok(typeof manifest2312.outputSha256 === 'string' && manifest2312.outputSha256.length === 64);
    assert.ok(manifest2312.rules.length >= 3100);

    let end = 0;
    for (const rule of manifest2312.rules) {
        assert.ok(rule.start >= end, `Rule at ${rule.start} overlaps previous end ${end}`);
        assert.ok(rule.before.length > 0);
        assert.notEqual(rule.before, rule.after);
        end = rule.start + rule.before.length;
    }
});

test('2.31.2 screenshot omissions are covered in frontend rules and catalog', () => {
    // Screenshot 1: No Results
    const dict09 = require('../dicts/common.09-browser-conversations.json');
    assert.equal(dict09['No Results'], '无结果');

    // Screenshot 2: Outside of Project
    assert.ok(manifest2312.rules.some(r => r.before === '{standalone:"Outside of Project"}' && r.after === '{standalone:"项目外部"}'));

    // Screenshot 3: Custom... and Every weekday in Automations
    assert.ok(manifest2312.rules.some(r => r.before.includes('Custom\\u2026') && r.after.includes('自定义…')));
    assert.ok(manifest2312.rules.some(r => r.before.includes('Every weekday') && r.after.includes('每个工作日')));

    // Screenshot 4: Marketplace More Plugins and 6 new plugins in catalogDisplay
    const items = manifest2312.catalogDisplay.items;
    const requiredPluginIds = [
        'antigravity-plugins-official/plugin/gmail',
        'antigravity-plugins-partners/plugin/arize-skills',
        'antigravity-plugins-partners/plugin/granola',
        'antigravity-plugins-partners/plugin/invideo',
        'antigravity-plugins-partners/plugin/neo4j',
        'antigravity-plugins-partners/plugin/spacefast',
    ];
    for (const id of requiredPluginIds) {
        const found = items.find(x => x.id === id);
        assert.ok(found, `Plugin ${id} must exist in catalogDisplay`);
        assert.ok(found.translatedDescription.length > 0);
    }

    // Previous screenshot: Model selector tooltip export (s1 & gnc)
    assert.ok(manifest2312.rules.some(r => r.before.includes('var s1=({option:a') && r.after.includes('__agFrontendText2290(a.tagDescription)')));
    assert.ok(manifest2312.rules.some(r => r.before.includes('var gnc=({modelWarning:a})') && r.after.includes('__agFrontendText2290(a)')));

    // Transitional notices for Gemini 4 Carbon
    const notices = require('../dicts/common.12-transitional-notices.json');
    assert.equal(
        notices['Gemini 4 Carbon is currently available to Ultra plan subscribers.'],
        'Gemini 4 Carbon 目前仅向 Ultra 计划订阅者开放。'
    );
});

test('2.31.2 tool card and activity header replacement rules are bound and verified', () => {
    assert.ok(manifest2312.rules.some(r => r.before === ':"Running command"' && r.after === ':"正在运行命令"'));
    assert.ok(manifest2312.rules.some(r => r.before === ':"Working":"Thinking"' && r.after === ':"正在工作":"正在思考"'));
    assert.ok(manifest2312.rules.some(r => r.before.includes('l=(t?"Rejected":D?"Canceled":C?"Interrupted"') && r.after.includes('l=(t?"已拒绝":D?"已取消":C?"已中断"')));
    assert.ok(manifest2312.rules.some(r => r.before.includes('c===I.CortexStepStatus.DONE?{cascadeId:A,stepIndex:z}') && r.after.includes(' · 退出代码为 $1')));
    assert.ok(manifest2312.rules.some(r => r.before.includes('prefix:k?"Analyzing":"Analyzed"') && r.after.includes('prefix:k?"正在分析":"已分析"')));
    assert.ok(manifest2312.rules.some(r => r.before.includes('return d.length>0?d.join(", "):"Done"') && r.after.includes('__agFrontendText2290(d.join(", "))')));
});

test('2.31.2 frontend patch dispatcher routes inputSha256 and handles idempotency', () => {
    assert.throws(() => patchFrontendSource2290('const unrecognized="source";'), /identity/i);

    const dummyOutput = 'const output=1;';
    const mockModule = { exports: {} };
    const context = {
        module: mockModule,
        require: name => {
            if (name === './frontend-rules-2290.json') return { inputSha256: 'old-in', outputSha256: 'old-out', rules: [] };
            if (name === './frontend-rules-2291.json') return { inputSha256: 'v2291-in', outputSha256: 'v2291-out', rules: [] };
            if (name === './frontend-rules-2310.json') return { inputSha256: 'v2310-in', outputSha256: 'v2310-out', rules: [] };
            if (name === './frontend-rules-2312.json') return { inputSha256: 'new-in', outputSha256: sha256(dummyOutput), rules: [] };
            if (name === './frontend-text') return { buildFrontendTextSource: () => '' };
            return require(name);
        },
    };
    vm.runInNewContext(fs.readFileSync(require.resolve('../lib/frontend-source-2290'), 'utf8'), context);
    const patched = context.module.exports.patchFrontendSource2290(dummyOutput);
    assert.equal(patched, dummyOutput);
});

test('package.json version matches 2.31.2', () => {
    const pkg = JSON.parse(fs.readFileSync(require.resolve('../package.json'), 'utf8'));
    assert.equal(pkg.version, '2.31.2');
});
