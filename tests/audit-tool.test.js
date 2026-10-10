const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { pack, createHeaderBuffer, createSizeBuffer } = require('../lib/asar');
const crypto = require('node:crypto');
const {
    isBlockedPseudoPositive,
    extractCandidatesFromText,
    extractCandidatesFromBuffer,
    auditStringList,
    auditFileOrDir,
} = require('../lib/audit');

test('identifies high-risk pseudo positives to protect search indexes and internal logs', () => {
    // 1. 设置面板搜索倒排索引分词序列（严禁汉化）
    assert.equal(isBlockedPseudoPositive('Permissions;Appearance;Notifications;Models'), true);
    assert.equal(isBlockedPseudoPositive('General;Appearance;Developer;Shortcuts'), true);
    assert.equal(isBlockedPseudoPositive('General;Appearance;Project 4K;Notifications;Models;Customizations;Developer'), true);
    assert.equal(isBlockedPseudoPositive('permissions appearance notifications models'), true);

    // 2. 内核与控制台调试日志
    assert.equal(isBlockedPseudoPositive('[Selection] Selection has collapsed to line 1'), true);
    assert.equal(isBlockedPseudoPositive('[Language Server] trace: initialization completed'), true);
    assert.equal(isBlockedPseudoPositive('console.error("internal buffer overflow")'), true);
    assert.equal(isBlockedPseudoPositive('Uncaught TypeError: cannot read property of null'), true);

    // 3. 语法残片与代码表达式
    assert.equal(isBlockedPseudoPositive('return (${param}) => { return val; }'), true);
    assert.equal(isBlockedPseudoPositive('import { useState } from "react"'), true);
    assert.equal(isBlockedPseudoPositive('const activeInstanceId = null;'), true);

    // 4. 底层技术协议与路径
    assert.equal(isBlockedPseudoPositive('https://antigravity.google/api/v1'), true);
    assert.equal(isBlockedPseudoPositive('tools/list'), true);
    assert.equal(isBlockedPseudoPositive('resources/read'), true);
    assert.equal(isBlockedPseudoPositive('window:show-context-menu'), true);

    // 5. 纯 camelCase 或无空格技术标识
    assert.equal(isBlockedPseudoPositive('shouldKeepOriginalActivityDetails'), true);
    assert.equal(isBlockedPseudoPositive('translateTextNode'), true);

    // 6. 正常 UI 可见英文应当放行通过
    assert.equal(isBlockedPseudoPositive('Open Antigravity IDE'), false);
    assert.equal(isBlockedPseudoPositive('Save File'), false);
    assert.equal(isBlockedPseudoPositive('Running tests'), false);
    assert.equal(isBlockedPseudoPositive('Sonnet 5.5 is now available on paid Pro and Ultra plans.'), false);
    assert.equal(isBlockedPseudoPositive('Failed to load MCP servers'), false);
    assert.equal(isBlockedPseudoPositive("Prototype, build & run modern apps that users love with Firebase's backend, AI, and operational infrastructure."), false);
    assert.equal(isBlockedPseudoPositive('Object.prototype.toString.call(value)'), true);
});

test('extracts long UI messages and classifies untranslated English tails for review', () => {
    const long = 'The selected folder cannot be opened because your current account does not have permission to access this workspace. Please select another folder or contact the administrator.';
    assert.ok(extractCandidatesFromText(JSON.stringify(long)).includes(long));
    assert.ok(extractCandidatesFromBuffer(Buffer.from('Use “Gemini” for this task')).includes('Use “Gemini” for this task'));
    assert.ok(extractCandidatesFromBuffer(Buffer.from("Don't retry this request\0")).includes("Don't retry this request"));
    const result = auditStringList(['Updated completely unlocalized English sentence', 'Updated THIS FUNCTION WILL CHANGE', 'Gemini 3.8 Flash is now available']);
    assert.equal(result.stats.partial, 2);
    assert.equal(result.stats.covered, 1);
    assert.ok(result.details.partial.some(item => item.text === 'Updated completely unlocalized English sentence'));
});

test('binary cache extraction keeps printable records separate from bytecode noise', () => {
    const buffer = Buffer.concat([
        Buffer.from([0xff, 0x00]),
        Buffer.from('"Only Unread\0Archived"\0'),
        Buffer.from([0xc9, 0x90, 0x00]),
        Buffer.from("Don't retry this request\0"),
    ]);
    const candidates = extractCandidatesFromBuffer(buffer);
    assert.ok(candidates.includes('Only Unread'));
    assert.ok(candidates.includes('Archived'));
    assert.ok(candidates.includes("Don't retry this request"));
    assert.ok(candidates.every(text => !/[\x00-\x1f\x7f-\xff]/.test(text)));
});

test('audit coverage requires both text and attributes', () => {
    const auditRequire = require('node:module').createRequire(path.resolve(__dirname, '../lib/audit.js'));
    const sandbox = { module: { exports: {} }, __dirname: path.resolve(__dirname, '../lib'), require: name => name === './renderer' ? { generateJs: () => '(() => { function translateNode(node) { node.nodeValue = "已翻译"; } function translateAttributeValue(value) { return value; } })();' } : auditRequire(name) };
    require('node:vm').runInNewContext(fs.readFileSync(path.resolve(__dirname, '../lib/audit.js'), 'utf8'), sandbox);
    const result = sandbox.module.exports.auditStringList(['Only text translated']);
    assert.equal(result.stats.covered, 0);
    assert.equal(result.stats.partial, 1);
    assert.equal(result.details.partial[0].surfaces.text, 'covered');
    assert.equal(result.details.partial[0].surfaces.attribute, 'missing');
});

test('recurses through bundle directories and reads packed ASAR entries with baseline changes', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-audit-regression-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const bundle = path.join(root, 'bundle');
    fs.mkdirSync(path.join(bundle, 'ideInstall'), { recursive: true });
    fs.writeFileSync(path.join(bundle, 'main.js'), 'const message = "Open Antigravity IDE";');
    fs.writeFileSync(path.join(bundle, 'ideInstall', 'wizardHtml.js'), 'const message = "Brand new wizard message not localized";');
    const result = auditFileOrDir(bundle);
    assert.ok(result.details.missing.some(item => item.text === 'Brand new wizard message not localized'));
    const archive = path.join(root, 'app.asar');
    pack(bundle, archive);
    assert.deepEqual(auditFileOrDir(archive).details, result.details);
    const baseline = path.join(root, 'baseline.json');
    const output = path.join(root, 'report.json');
    fs.writeFileSync(baseline, JSON.stringify(result));
    fs.writeFileSync(path.join(bundle, 'main.js'), 'const message = "New unlocalized workflow label";');
    execFileSync(process.execPath, [path.resolve(__dirname, '../lib/audit.js'), bundle, '--json', '--baseline', baseline, '--output', output]);
    const report = JSON.parse(fs.readFileSync(output, 'utf8'));
    assert.ok(report.changes.added.includes('New unlocalized workflow label'));
    assert.ok(report.changes.removed.includes('Open Antigravity IDE'));
    assert.ok(report.changes.uncovered.includes('Brand new wizard message not localized'));
    const missingOutput = execFileSync(process.execPath, [path.resolve(__dirname, '../lib/audit.js'), bundle, '--missing-only'], { encoding: 'utf8' });
    assert.match(missingOutput, /Brand new wizard message not localized/);
    assert.doesNotMatch(missingOutput, /候选词条总数/);
    assert.throws(() => execFileSync(process.execPath, [path.resolve(__dirname, '../lib/audit.js'), bundle, '--baseline', baseline, '--output', baseline], { stdio: 'pipe' }), /Output cannot overwrite baseline/);
    assert.throws(() => execFileSync(process.execPath, [path.resolve(__dirname, '../lib/audit.js'), bundle, '--output'], { stdio: 'pipe' }), /Missing value/);
    if (process.platform !== 'win32') {
        const alias = path.join(root, 'output-alias.json');
        fs.symlinkSync(path.join(bundle, 'main.js'), alias);
        assert.throws(() => execFileSync(process.execPath, [path.resolve(__dirname, '../lib/audit.js'), path.join(bundle, 'main.js'), '--output', alias], { stdio: 'pipe' }), /Output cannot overwrite audit input/);
    }
});

test('extracts visible candidates from text while ignoring binary hashes and code noise', () => {
    const sampleRawBundleText = `
        var str1 = "Open Antigravity IDE";
        var str2 = "Permissions;Appearance;Notifications";
        var hash = "d41d8cd98f00b204e9800998ecf8427e";
        var str3 = "Running background task";
        var longCode = "function renderHeader() { return (<div className='main-bar'>Header</div>); }";
    `;

    const candidates = extractCandidatesFromText(sampleRawBundleText);
    assert.ok(candidates.includes('Open Antigravity IDE'));
    assert.ok(candidates.includes('Running background task'));
    assert.ok(!candidates.includes('d41d8cd98f00b204e9800998ecf8427e'));
});

test('ASAR audit verifies unpacked sidecars and rejects incomplete or corrupted archives', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-audit-sidecar-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const source = Buffer.from('const label = "Open Antigravity IDE";');
    const sidecar = path.join(root, 'official-unpacked');
    fs.mkdirSync(sidecar);
    const file = path.join(sidecar, 'preload.js');
    fs.writeFileSync(file, source);
    const header = createHeaderBuffer(JSON.stringify({ files: { 'preload.js': { size: source.length, unpacked: true, integrity: { algorithm: 'SHA256', hash: crypto.createHash('sha256').update(source).digest('hex') } } } }));
    const archive = path.join(root, 'app.asar.bak');
    fs.writeFileSync(archive, Buffer.concat([createSizeBuffer(header.length), header]));
    assert.throws(() => auditFileOrDir(archive), /ENOENT/);
    assert.equal(auditFileOrDir(archive, { unpackedDir: sidecar }).stats.covered, 1);
    fs.writeFileSync(file, source.toString().replace('Open', 'Shut'));
    assert.throws(() => auditFileOrDir(archive, { unpackedDir: sidecar }), /hash mismatch/);
    fs.writeFileSync(archive, Buffer.from([4, 0, 0, 0, 255, 255, 255, 127]));
    assert.throws(() => auditFileOrDir(archive), /header size/);
});

test('accepts runtime exports as audit input without treating metadata or blocked contexts as covered', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-runtime-export-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const file = path.join(root, 'runtime.json');
    fs.writeFileSync(file, JSON.stringify({ version: 1, enabled: true, limit: 1000, truncated: true, items: [
        { text: 'Unknown runtime message', category: 'unmatched', sources: ['notification.body'], count: 1 },
        { text: 'Open Antigravity IDE', category: 'blocked', sources: ['title'], count: 1 },
    ] }));
    const report = auditFileOrDir(file);
    assert.equal(report.stats.total, 2);
    assert.equal(report.stats.blocked, 1);
    assert.equal(report.stats.missing, 1);
    assert.equal(report.stats.covered, 0);
    assert.equal(report.runtime.truncated, true);
    assert.ok(report.sources['Unknown runtime message'].includes('notification.body'));
});

test('audits candidate list using real generator sandbox to distinguish covered vs missing', () => {
    const candidates = [
        // 静态词典已覆盖
        'Open Antigravity IDE',
        'Save File',
        // 动态规则已覆盖
        'Running tests',
        '1 file changed',
        'Sonnet 5.5 is now available on paid Pro and Ultra plans.',
        'Failed to read file: /path/to/test.txt',
        // 高危伪阳性（应当被排除）
        'Permissions;Appearance;Notifications',
        '[Language Server] trace log',
        // 真实未汉化缺口
        'Some completely brand new unlocalized feature message',
    ];

    const result = auditStringList(candidates);

    assert.equal(result.stats.total, candidates.length);
    assert.equal(result.stats.excluded, 2);
    assert.equal(result.stats.covered, 6);
    assert.equal(result.stats.missing, 1);

    const missingItem = result.details.missing[0];
    assert.equal(missingItem.text, 'Some completely brand new unlocalized feature message');

    const coveredTexts = result.details.covered.map(c => c.text);
    assert.ok(coveredTexts.includes('Open Antigravity IDE'));
    assert.ok(coveredTexts.includes('Running tests'));
    assert.ok(coveredTexts.includes('1 file changed'));
    assert.ok(coveredTexts.includes('Sonnet 5.5 is now available on paid Pro and Ultra plans.'));
});
