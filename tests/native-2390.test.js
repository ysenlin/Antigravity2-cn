const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const { inject2xBundles } = require('../lib/injections');
const { requiredNativeOwnerSha256 } = require('../lib/frontend-assets');
const {
    readEmbeddedMainJs, isModifiedToolCardBuild,
    OFFICIAL_DARWIN_2390_SHA256, OFFICIAL_WINDOWS_2390_SHA256, WINDOWS_2390_BUILD_ID,
} = require('../lib/tool-card-archive');
const {
    patchConversationTitlePromptBuffer,
    SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256, SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256,
} = require('../lib/title-prompt');
const manifest2380 = require('../lib/frontend-rules-2380.json');
const manifest2390 = require('../lib/frontend-rules-2390.json');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');

const platforms = [
    ['darwin', OFFICIAL_DARWIN_2390_SHA256, SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256, process.env.AG_DARWIN_2390_BINARY],
    ['win32', OFFICIAL_WINDOWS_2390_SHA256, SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256, process.env.AG_WINDOWS_2390_BINARY],
];

test('2.39.0 requires platform-specific official Native owners', () => {
    for (const [platform, hash, allowlist] of platforms) {
        assert.match(hash, /^[a-f0-9]{64}$/);
        assert.equal(requiredNativeOwnerSha256('2.39.0', platform), hash);
        assert.ok(allowlist.has(hash));
    }
    assert.notEqual(OFFICIAL_DARWIN_2390_SHA256, OFFICIAL_WINDOWS_2390_SHA256);
    assert.equal(requiredNativeOwnerSha256('2.39.0', 'linux'), undefined);
    assert.equal(isModifiedToolCardBuild(WINDOWS_2390_BUILD_ID, OFFICIAL_WINDOWS_2390_SHA256), false);
    assert.equal(isModifiedToolCardBuild(WINDOWS_2390_BUILD_ID, 'different'), true);
});

test('2.39.0 cross-version anti-regression gate preserves 2.38.0 localized rules, hooks, and enum owners', () => {
    assert.equal(manifest2390.version, '2.39.0');
    assert.equal(manifest2390.helperSha256, sha(buildFrontendTextSource(manifest2390.catalogDisplay, manifest2390.version)));

    // 1. Rules are strictly ordered and non-overlapping
    let cursor = 0;
    for (const rule of manifest2390.rules) {
        assert.ok(Number.isSafeInteger(rule.start) && rule.start >= cursor, `rule out of order at ${rule.start}`);
        assert.ok(typeof rule.before === 'string' && rule.before.length > 0);
        assert.ok(typeof rule.after === 'string');
        cursor = rule.start + rule.before.length;
    }

    // 2. High-retention check against 2.38.0 static string rules
    const isPlainQuotedLiteral = s => /^"[^"\n\\]{3,}"$/.test(s);
    const prevStatic = new Set(manifest2380.rules.map(r => r.before).filter(isPlainQuotedLiteral));
    const nextAllBefore = new Set(manifest2390.rules.map(r => r.before));
    const nextAllBeforeJoined = manifest2390.rules.map(r => r.before).join('\n');
    const nextAllAfter = manifest2390.rules.map(r => r.after).join('\n');
    const missingStatic = [...prevStatic].filter(k => !nextAllBefore.has(k) && !nextAllBeforeJoined.includes(k));
    const retention = (prevStatic.size - missingStatic.length) / prevStatic.size;
    assert.ok(retention >= 0.96, `2.39.0 static rule retention dropped to ${(retention * 100).toFixed(2)}%, missing: ${missingStatic.slice(0, 15).join(', ')}`);

    // 3. Critical localized regressions & dynamic hooks must never be dropped
    for (const mustHaveAfter of [
        'placeholder:"搜索仓库…"',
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
        'confirmLabel:"保存"',
        '正在启动',
        '个子智能体',
        '__agShortcutLabels2320',
        '__agFrontendCatalog2290.group(',
        '__agFrontendCatalog2290.group(Va,"description")',
        '__agFrontendCatalog2290.description(',
        '__agFrontendModelBadgeLabels2290',
        '__agFrontendText2290.scheduleClock(',
        '__agFrontendText2290.announcement(',
        '__agFrontendText2290.quota(',
        '__agFrontendText2290.quotaLabel(',
        '__agFrontendText2290.modelLabel(',
        '正在思考',
        '在聊天中编辑',
        '在聊天中设置',
        'tagTitle:"来自设置"',
        '"从 Chrome 导入"',
        '"敏感操作确认"',
        '"实时浏览器"',
        '"储备重置次数"',
        '"上下文窗口"',
        '"工作区信任已关闭"',
        '"会话列表"',
        'value:"project",label:__agFrontendText2290(',
        '会话的权限。`',
        'label:"分叉"',
        'title:"分叉"',
        '"在当前工作区中分叉"',
        '"在共享工作区中分叉"',
        '"在新工作区中分叉"',
        '"此步骤记录的工作区快照副本。"',
        '"正在为派生会话创建工作树..."',
        '"正在为派生会话创建工作区..."',
        '"分叉警告"',
        '"分叉会话失败"',
        ':"标记为已处理"',
        '"请先在设置中启用遥测，然后再更改单个会话的遥测设置。"',
        '"会话遥测"',
        'title:"更改"',
        'title:"分支更改"',
        '"发送消息时自动置顶会话。可按需取消置顶以保持置顶列表精简。"',
        '此会话的环境已暂停',
        '新建项目...',
        '移动到项目',
        '取消固定项目',
        '固定项目',
        '手动排序',
        '自定义顺序',
        '个工具已启用',
        '"身份验证"',
        '"最近项"',
        // 2.39.0 new features anti-regression gate
        '"新建协调器"',
        '"协调器设置"',
        '"分叉自"',
        '"打开并排视图"',
        '"关闭分屏视图"',
        '"向上滚动轮次"',
        '"向下滚动轮次"',
        '"区分大小写"',
        '"全字匹配"',
        '"使用正则表达式"',
        '"正在等待您的输入"',
        '"智能体有问题需要您回答："',
        '"立即唤醒"',
    ]) {
        assert.ok(nextAllAfter.includes(mustHaveAfter), `anti-regression gate failed: missing ${mustHaveAfter}`);
    }

    // 4. Enum module identifiers introduced in `after` must stay consistent with 2.39.0 official owners
    const expectedOwners = { CortexStepStatus: 'M', SlashCommandType: 'I' };
    for (const [enumName, expectedOwner] of Object.entries(expectedOwners)) {
        const re = new RegExp(`\\b([A-Za-z_$][A-Za-z0-9_$]*)\\.${enumName}\\b`, 'g');
        const afterOwners = new Set();
        for (const rule of manifest2390.rules) {
            for (const m of rule.after.matchAll(re)) afterOwners.add(m[1]);
        }
        assert.deepEqual([...afterOwners], [expectedOwner], `unexpected ${enumName} module owners in 2.39.0 rules`);
    }

    // 5. Helper identifier spelling gate (prevent accidental var-remapping typos like __agFrontendTeAt2290)
    const validFrontendHelpers = new Set(['__agFrontendText2290', '__agFrontendCatalog2290', '__agFrontendModelBadgeLabels2290']);
    for (const rule of manifest2390.rules) {
        for (const hm of rule.after.matchAll(/__agFrontend[A-Za-z0-9_]*/g)) {
            assert.ok(validFrontendHelpers.has(hm[0]), `corrupted helper identifier ${hm[0]} at rule ${rule.start}`);
        }
    }
});

test('2.39.0 tray.js formatRunningAgentsLabel(count) localizes cleanly and idempotently', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-tray-2390-'));
    try {
        const dist = path.join(tmp, 'dist');
        fs.mkdirSync(path.join(dist, 'ideInstall'), { recursive: true });
        fs.writeFileSync(path.join(dist, 'main.js'), "const electron_1 = require('electron');\nconst gotTheLock = electron_1.app.requestSingleInstanceLock();\n", 'utf8');
        fs.writeFileSync(path.join(dist, 'preload.js'), "// preload\n", 'utf8');
        fs.writeFileSync(path.join(dist, 'ipcHandlers.js'), "function buildContextMenuTemplate(items, onSelect) {\n    return items.map(item => item.submenu ? { label: item.label ?? '', submenu: buildContextMenuTemplate(item.submenu, onSelect) } : { label: item.label ?? '' });\n}\n", 'utf8');
        fs.writeFileSync(path.join(dist, 'menu.js'), "function build() {\n    electron_1.Menu.setApplicationMenu(menu);\n}\n", 'utf8');
        fs.writeFileSync(path.join(dist, 'tray.js'), `function formatRunningAgentsLabel(count) {
    return ((count > 0 ? \`\${count}\` : 'No') +
        ' agent' +
        (count === 1 ? '' : 's') +
        ' running');
}
function createTray(actions, onClick) {
    const contextMenu = electron_1.Menu.buildFromTemplate(actions);
    const item = new electron_1.MenuItem(options);
    return { contextMenu, item };
}
`, 'utf8');
        fs.writeFileSync(path.join(dist, 'updater.js'), "exports.updateActions = {\n    'Check for Updates': () => {},\n};\nitem.label = step;\n", 'utf8');
        fs.writeFileSync(path.join(dist, 'loadingOverlay.js'), '<div class="logo-pulse"></div>', 'utf8');
        fs.writeFileSync(path.join(dist, 'ideInstall', 'wizardHtml.js'), '<html lang="en"><title>Welcome to Antigravity</title></html>', 'utf8');

        assert.equal(inject2xBundles(tmp, { nativeFrontendId: 'test-2390', nativeOnly: true }), true);
        const once = fs.readFileSync(path.join(dist, 'tray.js'), 'utf8');
        assert.ok(once.includes("return count > 0 ? `${count} 个智能体运行中` : '无运行中的智能体';"));
        assert.ok(!once.includes("' running'"));

        assert.equal(inject2xBundles(tmp, { nativeFrontendId: 'test-2390', nativeOnly: true }), true);
        const twice = fs.readFileSync(path.join(dist, 'tray.js'), 'utf8');
        assert.equal(twice, once, '2.39.0 tray injection must be idempotent');

        // Fail-closed negative case: unknown tray count shape must abort injection
        fs.writeFileSync(path.join(dist, 'tray.js'), `function formatRunningAgentsLabel(count) { return 'unknown'; }\nfunction createTray(actions, onClick) {\n    const contextMenu = electron_1.Menu.buildFromTemplate(actions);\n    const item = new electron_1.MenuItem(options);\n    return { contextMenu, item };\n}\n`, 'utf8');
        assert.equal(inject2xBundles(tmp, { nativeFrontendId: 'test-2390', nativeOnly: true }), false, 'unmatched tray count shape must fail closed');
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});

for (const [platform, officialHash, , binaryPath] of platforms) {
    test(`2.39.0 ${platform} localizes the official embedded frontend and patches all 8 language_server prompts`, { skip: !binaryPath }, () => {
        const buffer = fs.readFileSync(binaryPath);
        assert.equal(sha(buffer), officialHash);
        const { main } = readEmbeddedMainJs(buffer, false);
        const source = main.bytes.toString('utf8');
        assert.equal(sha(source), manifest2390.inputSha256);

        const patched = patchFrontendSource2290(source);
        assert.equal(sha(patched), manifest2390.outputSha256);
        assert.doesNotThrow(() => new vm.Script(patched, { filename: `main-2390-${platform}.js` }));

        // Verify zero boundary identifier concatenation (e.g. return__agFrontendText2290) and zero switch-case mislocalization
        for (const rule of manifest2390.rules) {
            const prevCh = rule.start > 0 ? source[rule.start - 1] : '';
            const nextCh = source[rule.start + rule.before.length] || '';
            assert.ok(
                !(/[A-Za-z0-9_$]/.test(prevCh) && /^[A-Za-z0-9_$]/.test(rule.after)),
                `left boundary identifier concatenation at ${rule.start}: ${prevCh} + ${rule.after.slice(0, 30)}`
            );
            assert.ok(
                !(/[A-Za-z0-9_$]/.test(nextCh) && /[A-Za-z0-9_$]$/.test(rule.after)),
                `right boundary identifier concatenation at ${rule.start}: ${rule.after.slice(-30)} + ${nextCh}`
            );
            const beforeCtx = source.slice(Math.max(0, rule.start - 8), rule.start);
            assert.ok(
                !(/case\s+$/.test(beforeCtx) && /^"[^"]+"$/.test(rule.before) && rule.after !== rule.before),
                `switch-case literal mislocalized at ${rule.start}: ${beforeCtx}${rule.before} => ${rule.after}`
            );
        }

        const promptResult = patchConversationTitlePromptBuffer(Buffer.from(buffer));
        assert.equal(promptResult.changed, true);
    });
}
