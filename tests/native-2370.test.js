const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const crypto = require('node:crypto');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { translateTextNode, translateAttribute } = require('./helpers/localization-fixtures');
const { inject2xBundles } = require('../lib/injections');
const { requiredNativeOwnerSha256 } = require('../lib/frontend-assets');
const {
    readEmbeddedMainJs, isModifiedToolCardBuild,
    OFFICIAL_DARWIN_2370_SHA256, OFFICIAL_WINDOWS_2370_SHA256, WINDOWS_2370_BUILD_ID,
} = require('../lib/tool-card-archive');
const {
    patchConversationTitlePromptBuffer, evaluateLanguageServerOfficiality,
    SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256, SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256,
} = require('../lib/title-prompt');
let manifest2360 = null;
try { manifest2360 = require('../lib/frontend-rules-2360.json'); } catch {}
const manifest2370 = require('../lib/frontend-rules-2370.json');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');

const platforms = [
    ['darwin', OFFICIAL_DARWIN_2370_SHA256, SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256, process.env.AG_DARWIN_2370_BINARY],
    ['win32', OFFICIAL_WINDOWS_2370_SHA256, SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256, process.env.AG_WINDOWS_2370_BINARY],
];

test('2.37.0 requires platform-specific official Native owners', () => {
    for (const [platform, hash, allowlist] of platforms) {
        assert.match(hash, /^[a-f0-9]{64}$/);
        assert.equal(requiredNativeOwnerSha256('2.37.0', platform), hash);
        assert.ok(allowlist.has(hash));
    }
    assert.notEqual(OFFICIAL_DARWIN_2370_SHA256, OFFICIAL_WINDOWS_2370_SHA256);
    assert.equal(requiredNativeOwnerSha256('2.37.0', 'linux'), undefined);
    assert.equal(isModifiedToolCardBuild(WINDOWS_2370_BUILD_ID, OFFICIAL_WINDOWS_2370_SHA256), false);
    assert.equal(isModifiedToolCardBuild(WINDOWS_2370_BUILD_ID, 'different'), true);
});

test('2.37.0 cross-version anti-regression gate preserves 2.36.0 localized rules and critical hooks', () => {
    assert.equal(manifest2370.version, '2.37.0');
    assert.equal(manifest2370.helperSha256, sha(buildFrontendTextSource(manifest2370.catalogDisplay, manifest2370.version)));

    // 1. Rules are strictly ordered and non-overlapping
    let cursor = 0;
    for (const rule of manifest2370.rules) {
        assert.ok(Number.isSafeInteger(rule.start) && rule.start >= cursor, `rule out of order at ${rule.start}`);
        assert.ok(typeof rule.before === 'string' && rule.before.length > 0);
        assert.ok(typeof rule.after === 'string');
        cursor = rule.start + rule.before.length;
    }

    // 2. High-retention check against 2.36.0 static string rules when 2.36.0 manifest is present
    const nextAllAfter = manifest2370.rules.map(r => r.after).join('\n');
    if (manifest2360) {
        const isPlainQuotedLiteral = s => /^"[^"\n\\]{3,}"$/.test(s);
        const prevStatic = new Set(manifest2360.rules.map(r => r.before).filter(isPlainQuotedLiteral));
        const nextAllBefore = new Set(manifest2370.rules.map(r => r.before));
        const missingStatic = [...prevStatic].filter(k => !nextAllBefore.has(k));
        const retention = (prevStatic.size - missingStatic.length) / prevStatic.size;
        assert.ok(retention >= 0.99, `2.37.0 static rule retention dropped to ${(retention * 100).toFixed(2)}%, missing: ${missingStatic.slice(0, 15).join(', ')}`);
    }

    // 3. Critical localized regressions & dynamic hooks must never be dropped
    for (const mustHaveAfter of [
        'placeholder:"搜索仓库…"',
        '"新建远程项目"',
        'tooltipText:"在此计算机或远程创建项目。"',
        'label:"此计算机"',
        'placeholder:"输入网址（例如 http://localhost:8080）"',
        'placeholder:"搜索文件内容..."',
        'placeholder:"筛选文件...","aria-label":"筛选文件"',
        'placeholder:"筛选行...","aria-label":"筛选行"',
        'placeholder:"筛选资源..."',
        'placeholder:"搜索筛选条件…"',
        'placeholder:"搜索分支"',
        'placeholder:"搜索连接器","aria-label":"搜索连接器"',
        'placeholder:"粘贴授权码"',
        'heading:"切换到"',
        'heading:"远程控制实例"',
        'heading:"此会话的环境已暂停"',
        '"您的远程设置":"您的此计算机设置"',
        'confirmLabel:"保存"',
        '正在启动',
        '个子智能体',
        '__agShortcutLabels2320',
        '__agFrontendCatalog2290.group(',
        '__agFrontendCatalog2290.description(',
        '__agFrontendModelBadgeLabels2290',
        '__agFrontendText2290.scheduleClock(',
        '正在思考',
        '在聊天中编辑',
        '在聊天中设置',
        '添加并应用',
        '启用并应用',
        'tagTitle:"来自设置"',
    ]) {
        assert.ok(nextAllAfter.includes(mustHaveAfter), `anti-regression gate failed: missing ${mustHaveAfter}`);
    }

    // 4. Enum module identifiers introduced in `after` must stay consistent with `before` (prevents minified symbol drift like K vs L)
    for (const enumName of ['CortexStepStatus', 'SlashCommandType']) {
        const re = new RegExp(`\\b([A-Za-z_$][A-Za-z0-9_$]*)\\.${enumName}\\b`, 'g');
        const beforeOwners = new Set();
        const afterOwners = new Set();
        for (const rule of manifest2370.rules) {
            for (const m of rule.before.matchAll(re)) beforeOwners.add(m[1]);
            for (const m of rule.after.matchAll(re)) afterOwners.add(m[1]);
        }
        assert.equal(afterOwners.size, 1, `inconsistent ${enumName} module owners in 2.37.0 rules: ${[...afterOwners].join(', ')}`);
        if (beforeOwners.size > 0) {
            assert.deepEqual([...afterOwners], [...beforeOwners], `${enumName} module owner mismatch between before and after`);
        }
    }
});

for (const [platform, hash, allowlist, binary] of platforms) {
    test(`2.37.0 ${platform} localizes the official embedded frontend and preserves its ZIP`, { skip: !binary }, () => {
        const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
        const official = fs.readFileSync(binary);
        assert.equal(sha(official), hash);
        if (platform === 'win32') {
            assert.ok(official.includes(WINDOWS_2370_BUILD_ID));
            assert.equal(isModifiedToolCardBuild(official, hash), false);
        }
        const original = evaluateLanguageServerOfficiality(official, allowlist, { strictHash: true });
        assert.equal(original.ok, true);
        assert.equal(original.originalCount, 7);
        const { changed, buffer } = patchConversationTitlePromptBuffer(official);
        assert.equal(changed, true);
        assert.equal(buffer.length, official.length);
        assert.equal(patchConversationTitlePromptBuffer(buffer).changed, false);
        assert.equal(evaluateLanguageServerOfficiality(buffer, allowlist).localizedCount, 7);
        const zip = readEmbeddedMainJs(official, false);
        assert.ok(official.subarray(zip.base, zip.end + 22).equals(buffer.subarray(zip.base, zip.end + 22)));
        assert.equal(sha(zip.main.bytes), manifest2370.inputSha256);
        const officialJs = zip.main.bytes.toString();
        for (const rule of manifest2370.rules) {
            const prev = officialJs[rule.start - 1] || '';
            const next = officialJs[rule.start + rule.before.length] || '';
            const first = rule.after[0] || '';
            const last = rule.after[rule.after.length - 1] || '';
            assert.ok(!(/[A-Za-z0-9_$]/.test(prev) && /[A-Za-z0-9_$]/.test(first)), `left identifier glue at ${rule.start}`);
            assert.ok(!(/[A-Za-z0-9_$]/.test(next) && /[A-Za-z0-9_$]/.test(last)), `right identifier glue at ${rule.start}`);
        }
        const localized = patchFrontendSource2290(officialJs);
        assert.equal(sha(localized), manifest2370.outputSha256);
        assert.equal(patchFrontendSource2290(localized), localized);
    });
}

test('2.37.0 DOM fallback aligns with new 2.36.0/2.37.0 copy and dynamic rules without changing Native helper hash', () => {
    const cases = [
        ['Search Repositories…', '搜索仓库…'],
        ['Create a project on this computer or remotely.', '在此计算机或远程创建项目。'],
        ['Enter a URL (e.g. http://localhost:8080)', '输入网址（例如 http://localhost:8080）'],
        ['Filter files...', '筛选文件...'],
        ['Switch To', '切换到'],
        ['Remote Control Instances', '远程控制实例'],
        ["This chat's environment is paused", '此会话的环境已暂停'],
        ['Started 2 subagents', '已启动 2 个子智能体'],
        ['Starting 1 subagent', '正在启动 1 个子智能体'],
        ['Thinking for 12s…', '正在思考 12 秒…'],
        ['Thinking…', '正在思考…'],
        ['React with 👍', '用 👍 回应'],
        ['Add & apply', '添加并应用'],
        ['Enable & apply', '启用并应用'],
        ['From settings', '来自设置'],
        ['Edit in chat', '在聊天中编辑'],
        ['Set up in chat', '在聊天中设置'],
        ['Starter Quota', '初始配额'],
        ['Higher limits on AI Ultra', '升级 AI Ultra 获取更高限额'],
        ['Started unknown task', 'Started unknown task'],
    ];
    for (const [raw, expected] of cases) {
        assert.equal(translateTextNode(raw), expected, `DOM text mismatch for ${raw}`);
        assert.equal(translateAttribute(raw), expected, `DOM attr mismatch for ${raw}`);
    }
});

test('2.37.0 loadingOverlay.js localizes window control button labels idempotently', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-loading-2370-'));
    try {
        const distDir = path.join(tempDir, 'dist');
        fs.mkdirSync(distDir, { recursive: true });
        fs.writeFileSync(path.join(distDir, 'main.js'), 'const gotTheLock = electron_1.app.requestSingleInstanceLock();\n', 'utf8');
        fs.writeFileSync(path.join(distDir, 'preload.js'), '', 'utf8');
        const loadingPath = path.join(distDir, 'loadingOverlay.js');
        const original = [
            'const LABELS = {',
            "    minimize: 'Minimize',",
            "    maximize: 'Maximize',",
            "    close: 'Close',",
            '};',
            'const css = "@keyframes logo-pulse { 0% { opacity: 0.25; } }";',
        ].join('\n');
        fs.writeFileSync(loadingPath, original, 'utf8');
        assert.equal(inject2xBundles(tempDir, { nativeFrontend: null }), true);
        const first = fs.readFileSync(loadingPath, 'utf8');
        assert.ok(first.includes("minimize: '最小化'"));
        assert.ok(first.includes("maximize: '最大化'"));
        assert.ok(first.includes("close: '关闭'"));
        assert.equal(inject2xBundles(tempDir, { nativeFrontend: null }), true);
        assert.equal(fs.readFileSync(loadingPath, 'utf8'), first);
    } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
    }
});
