const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { buildFrontendTextSource } = require('../lib/frontend-text');

const script = path.resolve(__dirname, '../.agents/skills/antigravity-localization/scripts/check-upgrade-regression.js');
const hash = value => crypto.createHash('sha256').update(value).digest('hex');

function fixture(t, old, next, options = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-upgrade-gate-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const write = (name, value) => {
        const file = path.join(dir, name);
        fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value));
        return file;
    };
    const manifest = (source, pairs) => ({
        inputSha256: hash(source),
        helperSha256: hash(buildFrontendTextSource()),
        rules: pairs.map(([before, after]) => ({ start: source.indexOf(before), before, after })),
    });
    const oldManifest = manifest(old.source, old.rules);
    if (options.oldI18n) oldManifest.i18n = { localeSha256: hash(JSON.stringify(options.oldZh ?? {})), ...options.oldI18n };
    const newManifest = manifest(next.source, next.rules);
    const args = ['--old', write('old.js', old.source), '--new', write('new.js', next.source),
        '--old-rules', write('old.json', oldManifest)];
    if (options.oldEn) args.push('--old-locale-en', write('old-en.json', options.oldEn));
    if (options.oldZh) args.push('--old-locale-zh', write('old-zh-CN.json', options.oldZh));
    if (options.en) args.push('--new-locale-en', write('en.json', options.en));
    if (options.zh) args.push('--new-locale-zh', write('zh-CN.json', options.zh));
    if (options.i18n) newManifest.i18n = { localeSha256: hash(JSON.stringify(options.zh)), ...options.i18n };
    if (options.expectedBody) newManifest.outputSha256 = hash(buildFrontendTextSource() + options.expectedBody);
    args.push('--new-rules', write('new.json', newManifest));
    return (phase, ...flags) => {
        const result = spawnSync(process.execPath, [script, '--phase', phase, ...args, '--json', ...flags], {
            encoding: 'utf8',
        });
        assert.ok(result.stdout, result.stderr);
        return { status: result.status, report: JSON.parse(result.stdout) };
    };
}

test('a new untranslated display consumer fails even if a metadata occurrence disappears and quote style changes', t => {
    const run = fixture(t, {
        source: 'const old={label:"Settings",telemetryKey:"Settings"};',
        rules: [['label:"Settings"', 'label:"设置"']],
    }, {
        source: "const next={label:'Settings',title:'Settings'};",
        rules: [["label:'Settings'", 'label:"设置"']],
    });
    const { status, report } = run('end');
    assert.equal(status, 1);
    assert.ok(report.regressions.some(row => row.newDisplayResidue === 1 && row.oldDisplayResidue === 0));
    assert.ok(report.regressions.some(row => row.samples.some(sample => sample.snippet.includes("title:'Settings'"))));
});

test('an actual helper translation is covered and a helper that returns the English argument still fails', t => {
    const old = { source: 'const label="Settings";', rules: [['"Settings"', '"设置"']] };
    const next = { source: 'const label="Settings";', rules: [['"Settings"', '__agFrontendText2290 ( "Settings" )']] };
    assert.equal(fixture(t, old, next)('end').status, 0);
    next.rules[0][1] = '__agFrontendText2290.quota("Settings")';
    const { status, report } = fixture(t, old, next)('end');
    assert.equal(status, 1);
    assert.equal(report.regressions[0].newResidue, 1);
});

test('JSON reports all start diagnostics unless an explicit bound is supplied', t => {
    const values = Array.from({ length: 40 }, (_, i) => `"Migrating message ${i}"`);
    const run = fixture(t, {
        source: `const labels=[${values.join(',')}];`,
        rules: values.map(value => [value, '"设置"']),
    }, { source: 'const labels=[];', rules: [] });
    const { report } = run('start');
    assert.equal(report.vanishedCount, 40);
    assert.equal(report.vanished.length, 40);
    assert.equal(report.truncated, false);
    const limited = run('start', '--top', '3').report;
    assert.equal(limited.vanished.length, 3);
    assert.equal(limited.truncated, true);
});

test('start identifies a vanished display message moved to the official locale table', t => {
    const { status, report } = fixture(t, {
        source: 'const label="Toggle Terminal";',
        rules: [['"Toggle Terminal"', '"切换终端"']],
    }, {
        source: 'const label=chrome.i18n.getMessage("1234");',
        rules: [],
    }, {
        en: { 1234: { message: 'Toggle Terminal' } },
        zh: { 1234: { message: '切换终端' } },
    })('start');
    assert.equal(status, 0);
    assert.equal(report.vanished[0].before, '"Toggle Terminal"');
    assert.deepEqual(report.locale.moved[0], {
        before: '"Toggle Terminal"', message: 'Toggle Terminal', ids: ['1234'],
    });
});

test('end reports every uncovered locale ID, missing direct call and changed replacement signature', t => {
    const en = {
        123: { message: 'Ask $MODEL$ for help', placeholders: { MODEL: { content: '$1' } } },
        124: { message: 'Keep English' },
        125: { message: 'Empty translation' },
        126: { message: '{COUNT, plural, =1 {# item for {USER}} other {# items for {USER}}}' },
        127: { message: 'Open $NAME$', placeholders: { NAME: { content: '$1' } } },
        128: { message: 'User {USER}' },
    };
    const zh = structuredClone(en);
    zh[127] = { message: '打开 $NAME$', placeholders: { NAME: { content: '$2' } } };
    zh[128].message = '用户';
    const run = fixture(t, { source: 'const none=0;', rules: [] }, {
        source: 'const fallback=__AG_ZH_CN_CATALOG__;chrome.i18n.getMessage("123");chrome.i18n.getMessage("777");',
        rules: [['__AG_ZH_CN_CATALOG__', '__AG_ZH_CN_CATALOG__']],
    }, { en, zh, i18n: { preserved: ['124'], overrides: { 123: '向 $OWNER$ 求助', 126: '{COUNT, plural, =1 {# 项} other {# 项}}' } } });
    const { status, report } = run('end');
    assert.equal(status, 1);
    assert.deepEqual(report.locale.issues.map(({ id, issue }) => [id, issue]).sort(), [
        ['123', 'placeholder-mismatch'],
        ['125', 'unclassified'],
        ['126', 'placeholder-mismatch'],
        ['127', 'placeholder-metadata-mismatch'],
        ['128', 'placeholder-mismatch'],
        ['777', 'missing-key'],
    ]);
    assert.equal(report.replayChecked, false);
});

test('end validates a localized ICU branch and replays the actual materialized catalog against the output hash', t => {
    const en = {
        123: { message: 'Ask $MODEL$ for help', placeholders: { MODEL: { content: '$1' } } },
        124: { message: '{COUNT, plural, =1 {# item for {USER}} other {# items for {USER}}}' },
        125: { message: 'Settings' },
    };
    const overrides = {
        123: '向 $MODEL$ 求助',
        124: '{COUNT, plural, =1 {{USER}有 # 项} other {{USER}有 # 项}}',
    };
    const zh = structuredClone(en);
    const expectedCatalog = {
        ...zh, 123: { ...zh[123], message: overrides[123] }, 124: { message: overrides[124] },
    };
    const source = 'const fallback=null;chrome.i18n.getMessage("123");';
    const { status, report } = fixture(t, { source: 'const label="Settings";', rules: [['"Settings"', '"设置"']] }, {
        source, rules: [['null', '__AG_ZH_CN_CATALOG__']],
    }, {
        en, zh, i18n: { preserved: ['125'], overrides },
        expectedBody: source.replace('null', JSON.stringify(expectedCatalog)),
    })('end');
    assert.equal(status, 0);
    assert.equal(report.replayChecked, true);
    assert.equal(report.locale.issueCount, 0);
    assert.equal(report.regressionCount, 0);
});

test('start classifies old i18n.overrides into retirable, custom revisions, still untranslated, removed, and newly untranslated IDs', t => {
    const oldEn = {
        101: { message: 'Sign Out' },
        102: { message: 'Remote Control' },
        103: { message: '{COUNT} tokens used' },
        104: { message: 'Experimental Flag' },
        105: { message: 'Removed Feature' },
        106: { message: 'MCP' },
    };
    const oldZh = {
        101: { message: 'Sign Out' },
        102: { message: 'Remote Control' },
        103: { message: '已使用 {COUNT} 个令牌' },
        104: { message: 'Experimental Flag' },
        105: { message: 'Removed Feature' },
        106: { message: 'MCP' },
    };
    const newEn = {
        101: { message: 'Sign Out' },
        102: { message: 'Remote Control' },
        103: { message: '{COUNT} tokens used' },
        104: { message: 'Experimental Flag' },
        106: { message: 'MCP' },
        107: { message: 'Brand New Untranslated Entry' },
    };
    const newZh = {
        101: { message: '退出登录' },
        102: { message: '远程控制中心' },
        103: { message: '已使用 {COUNT} 个令牌' },
        104: { message: 'Experimental Flag' },
        106: { message: 'MCP' },
        107: { message: 'Brand New Untranslated Entry' },
    };

    const { status, report } = fixture(
        t,
        { source: 'const a=1;', rules: [] },
        { source: 'const a=2;', rules: [] },
        {
            oldEn,
            oldZh,
            oldI18n: {
                preserved: ['106'],
                overrides: {
                    101: '退出登录',
                    102: '远程控制',
                    103: '已使用 {COUNT} 个 token',
                    104: '实验性开关',
                    105: '已移除功能',
                },
            },
            en: newEn,
            zh: newZh,
        },
    )('start');

    assert.equal(status, 0);
    const audit = report.locale.overrideAudit;
    assert.ok(audit);
    assert.equal(audit.previousOverrideCount, 5);
    assert.equal(audit.retirableToOfficialCount, 2);
    assert.equal(audit.retirableExactMatchCount, 1);
    assert.deepEqual(
        audit.retirableToOfficial.map(x => [x.id, x.exactMatch]),
        [['101', true], ['102', false]],
    );
    assert.deepEqual(audit.customRevisions.map(x => [x.id, x.officialChanged]), [['103', false]]);
    assert.deepEqual(audit.stillUntranslated.map(x => x.id), ['104']);
    assert.deepEqual(audit.removedIds.map(x => x.id), ['105']);
    assert.deepEqual(audit.newUntranslated.map(x => x.id), ['107']);
});
