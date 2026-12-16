const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

const SCRIPT = path.resolve(__dirname, '../.agents/skills/antigravity-localization/scripts/check-upgrade-regression.js');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const sha256 = v => crypto.createHash('sha256').update(v).digest('hex');

function makeManifest(source, rules) {
    const helper = buildFrontendTextSource();
    const chunks = [helper];
    let cursor = 0;
    for (const r of rules) {
        chunks.push(source.slice(cursor, r.start), r.after);
        cursor = r.start + r.before.length;
    }
    chunks.push(source.slice(cursor));
    return {
        inputSha256: sha256(source),
        helperSha256: sha256(helper),
        outputSha256: sha256(chunks.join('')),
        rules,
    };
}

test('upgrade regression script detects vanished rules at start and new residue at end', t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-upgrade-script-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

    const oldSrc = 'const a="Zoom In",b=`Version ${v}`;';
    const oldRules = makeManifest(oldSrc, [
        { start: oldSrc.indexOf('"Zoom In"'), before: '"Zoom In"', after: '"放大"' },
        { start: oldSrc.indexOf('`Version ${v}`'), before: '`Version ${v}`', after: '`版本 ${v}`' },
    ]);

    // 新版源码新增了第二个 "Zoom In" 且没被规则覆盖，同时 `Version ${v}` 改成了拼接写法
    const newSrc = 'const a="Zoom In",c="Zoom In",b="Version "+v;';
    const leakyNewRules = makeManifest(newSrc, [
        { start: newSrc.indexOf('"Zoom In"'), before: '"Zoom In"', after: '"放大"' },
    ]);
    const fixedNewRules = makeManifest(newSrc, [
        { start: newSrc.indexOf('"Zoom In"'), before: '"Zoom In"', after: '"放大"' },
        { start: newSrc.lastIndexOf('"Zoom In"'), before: '"Zoom In"', after: '"放大"' },
        { start: newSrc.indexOf('"Version "+v'), before: '"Version "+v', after: '"版本 "+v' },
    ]);

    const oldPath = path.join(dir, 'old.js');
    const newPath = path.join(dir, 'new.js');
    const oldRulesPath = path.join(dir, 'old-rules.json');
    const leakyPath = path.join(dir, 'new-leaky.json');
    const fixedPath = path.join(dir, 'new-fixed.json');

    fs.writeFileSync(oldPath, oldSrc);
    fs.writeFileSync(newPath, newSrc);
    fs.writeFileSync(oldRulesPath, JSON.stringify(oldRules));
    fs.writeFileSync(leakyPath, JSON.stringify(leakyNewRules));
    fs.writeFileSync(fixedPath, JSON.stringify(fixedNewRules));

    const startOut = execFileSync(process.execPath, [
        SCRIPT, '--phase', 'start',
        '--old', oldPath, '--new', newPath,
        '--old-rules', oldRulesPath, '--new-rules', leakyPath,
        '--json',
    ], { encoding: 'utf8' });
    const startReport = JSON.parse(startOut);
    assert.equal(startReport.vanishedCount, 1);
    assert.equal(startReport.vanished[0].before, '`Version ${v}`');
    assert.equal(startReport.expandedCount, 1);
    assert.equal(startReport.expanded[0].before, '"Zoom In"');

    // 漏改时 --phase end 必须返回非零退出码并报告 "Zoom In" 新残余
    let failedCode = 0;
    let failedOut = '';
    try {
        execFileSync(process.execPath, [
            SCRIPT, '--phase', 'end',
            '--old', oldPath, '--new', newPath,
            '--old-rules', oldRulesPath, '--new-rules', leakyPath,
            '--json',
        ], { encoding: 'utf8' });
    } catch (err) {
        failedCode = err.status;
        failedOut = err.stdout;
    }
    assert.equal(failedCode, 1);
    const endLeakReport = JSON.parse(failedOut);
    assert.equal(endLeakReport.regressionCount, 2);
    assert.equal(endLeakReport.regressions[0].before, '"Zoom In"');
    assert.equal(endLeakReport.regressions[0].oldResidue, 0);
    assert.equal(endLeakReport.regressions[0].newResidue, 1);
    assert.ok(endLeakReport.regressions.some(r => r.before === '"Version "' && r.source === 'template-phrase'));

    // 补全规则后 --phase end 退出码为 0
    const passOut = execFileSync(process.execPath, [
        SCRIPT, '--phase', 'end',
        '--old', oldPath, '--new', newPath,
        '--old-rules', oldRulesPath, '--new-rules', fixedPath,
        '--json',
    ], { encoding: 'utf8' });
    const passReport = JSON.parse(passOut);
    assert.equal(passReport.regressionCount, 0);
});

test('upgrade regression script detects embedded translated phrases when minified identifiers change', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-upg-emb-'));
    const oldSrc = 'function eK(){return"Turbo mode"}';
    const newSrc = 'function gK(){return"Turbo mode"}';
    const oldPath = path.join(tmp, 'old.js');
    const newPath = path.join(tmp, 'new.js');
    const oldRulesPath = path.join(tmp, 'old.json');
    const newRulesPath = path.join(tmp, 'new.json');
    fs.writeFileSync(oldPath, oldSrc);
    fs.writeFileSync(newPath, newSrc);
    fs.writeFileSync(oldRulesPath, JSON.stringify(makeManifest(oldSrc, [
        { start: 0, before: 'function eK(){return"Turbo mode"}', after: 'function eK(){return"极速模式"}' },
    ])));
    fs.writeFileSync(newRulesPath, JSON.stringify(makeManifest(newSrc, [])));

    let code = 0;
    let out = '';
    try {
        execFileSync(process.execPath, [
            SCRIPT, '--phase', 'end',
            '--old', oldPath, '--new', newPath,
            '--old-rules', oldRulesPath, '--new-rules', newRulesPath,
            '--json',
        ], { encoding: 'utf8' });
    } catch (err) {
        code = err.status;
        out = err.stdout;
    }
    assert.equal(code, 1);
    const report = JSON.parse(out);
    assert.ok(report.regressions.some(r => r.before === '"Turbo mode"' && r.source === 'embedded-phrase'));
});
