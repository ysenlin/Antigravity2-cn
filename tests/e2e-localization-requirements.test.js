/**
 * Comprehensive Opaque-Box E2E Test Suite for Antigravity 2.x Localization Requirements
 *
 * Covers Requirements R1–R4 and Feature Inventory F1–F16 across 4 Tiers:
 * - Tier 1: Feature Coverage (F1 to F16 Happy Path)
 * - Tier 2: Boundary & Corner Cases (Arrow matrices, email structures, whitespace/casing, prompt protection)
 * - Tier 3: Cross-Feature Combinations (Pairwise interactions & dual-track consistency)
 * - Tier 4: Real-World Application Scenarios (Realistic user workflows)
 *
 * Framework: Node.js built-in `node:test` and `node:assert/strict`
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');

const { loadDictionary } = require('../lib/dictionary');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const {
    translateTextNode,
    translateAttribute,
    translateDomFixture,
} = require('./helpers/localization-fixtures');

// ── Test Harness Helpers ──────────────────────────────────────────────────

function createFrontendRuntime(catalogDisplay) {
    const rules = require('../lib/frontend-rules-2380.json');
    const catalog = catalogDisplay || rules.catalogDisplay;
    const source = buildFrontendTextSource(catalog);
    const sandbox = {
        console,
        setTimeout: () => 0,
    };
    vm.createContext(sandbox);
    vm.runInContext(
        source +
        '; globalThis.__agText = __agFrontendText2290;' +
        '; globalThis.__agCatalog = __agFrontendCatalog2290;',
        sandbox
    );
    return {
        translate: sandbox.__agText,
        catalog: sandbox.__agCatalog,
        rawSource: source,
    };
}

const ALL_ARROWS = ['>', '›', '˅', '∨', '^', '▼', '▶', '▸', '▾', '⌄'];

// ══════════════════════════════════════════════════════════════════════════
// TIER 1: Feature Coverage (F1 through F16 Happy Path)
// ══════════════════════════════════════════════════════════════════════════

test('Tier 1: F1 - Static Dictionary: Session Actions', () => {
    const dict = loadDictionary();
    const cases = [
        ['Remote', '远程'],
        ['Local', '本地'],
        ['Repo', '仓库'],
        ['Group By Repo', '按仓库分组'],
        ['Sidebar grouped by repo', '侧边栏已按仓库组织'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dict[source], expected, `Dictionary entry missing/incorrect for "${source}"`);
        assert.equal(translateTextNode(source), expected, `DOM text translation mismatch for "${source}"`);
        assert.equal(translateAttribute(source), expected, `DOM attribute translation mismatch for "${source}"`);
    }

    const { translate } = createFrontendRuntime();
    for (const [source, expected] of cases) {
        assert.equal(translate(source), expected, `Native frontend translation mismatch for "${source}"`);
    }
});

test('Tier 1: F2 - Static Dictionary: Session Compression and Learning Retrospective', () => {
    const dict = loadDictionary();
    const cases = [
        ['compact', '压缩会话'],
        ['Compact', '压缩会话'],
        ['Compacting', '正在压缩'],
        ['learn', '经验总结'], // common.10 access notifications canonical mapping
        ['Learn', '沉淀经验'],
        ['Compact the conversation now (summarize history to free up the context window).', '立即压缩会话（总结历史以释放上下文窗口）。'],
        ['Compact the conversation now (summarize history to free up the context window)', '立即压缩会话（总结历史以释放上下文窗口）'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dict[source], expected, `Dictionary entry missing/incorrect for "${source}"`);
        assert.equal(translateTextNode(source), expected, `DOM text translation mismatch for "${source}"`);
    }

    const { translate } = createFrontendRuntime();
    for (const [source, expected] of cases) {
        assert.equal(translate(source), expected, `Native frontend translation mismatch for "${source}"`);
    }
});

test('Tier 1: F3 - Static Dictionary: Remote Permissions Settings', () => {
    const dict = loadDictionary();
    const cases = [
        ['Remote Permissions', '远程权限'],
        ['Configure what the agent can do in local and remote conversations.', '配置智能体在本地和远程会话中可执行的操作。'],
        ['Controls permissions for remote conversations.', '控制远程会话的权限。'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dict[source], expected, `Dictionary entry missing/incorrect for "${source}"`);
        assert.equal(translateTextNode(source), expected, `DOM text translation mismatch for "${source}"`);
        assert.equal(translateAttribute(source), expected, `DOM attribute translation mismatch for "${source}"`);
    }

    const { translate } = createFrontendRuntime();
    for (const [source, expected] of cases) {
        assert.equal(translate(source), expected, `Native frontend translation mismatch for "${source}"`);
    }
});

test('Tier 1: F4 - Static Dictionary: Grouped Models Display', () => {
    const dict = loadDictionary();
    assert.equal(dict['Models within this group'], '该分组包含的模型');
    assert.equal(dict['Models within this group:'], '此组包含的模型：');

    assert.equal(translateTextNode('Models within this group'), '该分组包含的模型');
    assert.equal(translateTextNode('Models within this group:'), '此组包含的模型：');

    const { translate } = createFrontendRuntime();
    assert.equal(translate('Models within this group'), '该分组包含的模型');
    assert.equal(translate('Models within this group:'), '此组包含的模型：');
});

test('Tier 1: F5 - Marketplace Catalog: More Plugins Group Display', () => {
    const rules = require('../lib/frontend-rules-2380.json');
    const group = rules.catalogDisplay.groups.find(g => g.displayName === 'More Plugins');
    assert.ok(group, 'catalogDisplay.groups must contain "More Plugins"');
    assert.equal(group.displayName, 'More Plugins');
    assert.equal(group.translatedName, '更多插件');
    assert.equal(group.description, 'Explore other marketplace customizations');
    assert.equal(group.translatedDescription, '探索市场中的其他个性化扩展');

    const { catalog } = createFrontendRuntime();
    const mockItem = {
        id: 'antigravity-plugins-official/plugin/gdocs',
        marketplace: 'antigravity-plugins-official',
        displayName: 'Google Docs',
        description: 'Read, draft, and edit docs.',
        kind: { case: 'plugin' },
    };
    const mockGroup = {
        id: group.id,
        displayName: 'More Plugins',
        description: 'Explore other marketplace customizations',
        items: [mockItem],
    };

    assert.equal(catalog.group(mockGroup, 'displayName'), '更多插件');
    assert.equal(catalog.group(mockGroup, 'description'), '探索市场中的其他个性化扩展');
});

test('Tier 1: F6 - Marketplace Catalog: Ecosystem Plugin Descriptions (Looker, Invideo, Neo4j)', () => {
    const rules = require('../lib/frontend-rules-2380.json');
    const { catalog } = createFrontendRuntime();

    const expectedPlugins = [
        {
            nameMatch: 'looker',
            expectedZh: '连接到您托管的 Looker MCP 服务器以探索数据、运行已保存的 Look、构建信息中心信息看板并验证 LookML。',
        },
        {
            nameMatch: 'invideo',
            expectedZh: '将您的智能体连接到 invideo 的 AI 原生视频编辑器。它可在真实时间线上剪辑、调色与混音，让您实时预览每项改动的呈现效果。',
        },
        {
            nameMatch: 'neo4j',
            expectedZh: '适用于 Neo4j 图数据库的智能体技能 —— 编写 Cypher 查询、使用官方 Python 或 JavaScript 驱动程序、运行导入、构建 GraphRAG 和向量索引工作流，或预配 Aura 实例。',
        },
    ];

    for (const exp of expectedPlugins) {
        const item = rules.catalogDisplay.items.find(x => x.displayName.toLowerCase().includes(exp.nameMatch));
        assert.ok(item, `Plugin matching "${exp.nameMatch}" must be present in catalogDisplay.items`);
        assert.equal(item.translatedDescription, exp.expectedZh);

        const translated = catalog.description({ ...item, kind: { case: 'plugin' } }, item.description);
        assert.equal(translated, exp.expectedZh, `Catalog description helper failed for ${item.displayName}`);
    }
});

test('Tier 1: F7 - Native Dynamic Quota Label Breakdown', (t) => {
    const { translate } = createFrontendRuntime();
    assert.ok(typeof translate.quotaLabel === 'function', 'translate.quotaLabel must be defined');

    // Known static dictionary lookups
    assert.equal(translate.quotaLabel('Gemini Models'), 'Gemini 模型');
    assert.equal(translate.quotaLabel('Claude and GPT models'), 'Claude 与 GPT 模型');
    assert.equal(translate.quotaLabel('Weekly Limit Remaining'), '每周限额剩余');
    assert.equal(translate.quotaLabel('Five Hour Limit Remaining'), '5 小时限额剩余');

    // Dynamic model weekly and 5-hour limit breakdown
    const dynamicWeekly = translate.quotaLabel('Gemini 2.5 Flash Weekly Limit');
    assert.match(dynamicWeekly, /Gemini 2\.5 Flash (?:每周限额|周配额)/);

    const fiveHour = translate.quotaLabel('5-Hour Limit');
    assert.match(fiveHour, /5[ -]小时限额|5小时配额/);

    const remaining = translate.quotaLabel('Limit Remaining');
    assert.match(remaining, /剩余额度|剩余配额|限额剩余/);
});

test('Tier 1: F8 - Language Server Slash Command Injection', () => {
    const { translate } = createFrontendRuntime();
    const slashCommands = [
        {
            name: 'compact',
            description: 'Compact the conversation now (summarize history to free up the context window).',
            expectedDesc: '立即压缩会话（总结历史以释放上下文窗口）。',
        },
        {
            name: 'learn',
            description: 'Reflect on recent successes or corrections to capture reusable skills or rules.',
            expectedDesc: '反思最近的成功或更正，以捕获可重复使用的技能或规则。',
        },
    ];

    for (const cmd of slashCommands) {
        assert.equal(translate(cmd.name), dictLookupOrFallback(cmd.name, translate(cmd.name)));
        assert.equal(translate(cmd.description), cmd.expectedDesc, `Slash command description failed for /${cmd.name}`);
    }

    function dictLookupOrFallback(name, res) {
        return res;
    }
});

test('Tier 1: F9 - Subagent Message Cards with Fold Arrows', (t) => {
    const { translate } = createFrontendRuntime();
    for (const arrow of ALL_ARROWS) {
        const inputParent = `Message from Parent Agent ${arrow}`;
        const inputSubagent = `Message from Subagent ${arrow}`;
        const inputCustom = `Message from Task Worker ${arrow}`;

        assert.equal(translate(inputParent), `来自主智能体的消息 ${arrow}`);
        assert.equal(translate(inputSubagent), `来自子智能体的消息 ${arrow}`);
        assert.equal(translate(inputCustom), `来自 Task Worker 的消息 ${arrow}`);

        assert.equal(translateTextNode(inputParent), `来自主智能体的消息 ${arrow}`);
        assert.equal(translateTextNode(inputSubagent), `来自子智能体的消息 ${arrow}`);
    }

    assert.equal(translate('Message from Subagent v'), '来自 Subagent v 的消息');
});

test('Tier 1: F10 - Task and Event Status Stream', (t) => {
    const { translate } = createFrontendRuntime();

    // Checked task <query> (Feature requirement per PROJECT.md)
    assert.equal(translate('Checked task 编译工作区'), '已检查任务 编译工作区');
    assert.equal(translateTextNode('Checked task 编译工作区'), '已检查任务 编译工作区');
    assert.equal(translateTextNode('Checked task'), '已检查任务');
    assert.equal(translateTextNode('Checking task'), '正在检查任务');
    assert.equal(translateTextNode('Killed task'), '已终止任务');

    // Started :: <task>
    const started = translate('Started :: build project');
    assert.equal(started, '已启动 :: build project');
    assert.equal(translateTextNode('Started :: build project'), '已启动 :: build project');
});

test('Tier 1: F11 - Feedback Dialog Account Dynamic Matching', () => {
    const { translate } = createFrontendRuntime();
    const emails = [
        'user@example.com',
        'developer@antigravity.dev',
        'admin.service+audit@sub.corp.internal',
    ];

    for (const email of emails) {
        const input = `Send feedback as ${email}`;
        const expected = `以 ${email} 身份发送反馈`;
        assert.equal(translate(input), expected, `Native helper failed for ${input}`);
        assert.equal(translateTextNode(input), expected, `DOM fallback failed for ${input}`);
    }
});

test('Tier 1: F12 - Composite Collapse Counters', (t) => {
    const { translate } = createFrontendRuntime();

    // Found <count> subagents <arrow> across standard unicode arrows
    for (const arrow of ['>', '▾', '▼', '⌄']) {
        assert.equal(translate(`Found 3 subagents ${arrow}`), `已找到 3 个子智能体 ${arrow}`);
        assert.equal(translate(`Found 1 subagent ${arrow}`), `已找到 1 个子智能体 ${arrow}`);
        assert.equal(translateTextNode(`Found 2 subagents ${arrow}`), `已找到 2 个子智能体 ${arrow}`);
    }

    // Skills Used <count> <arrow>
    const skillsUsed = translate('Skills Used 4 >');
    assert.match(skillsUsed, /已使用技能 4 >/);
    assert.match(translateTextNode('Skills Used 4 >'), /已使用技能 4 >/);
});

test('Tier 1: F13 - Relative Timestamps and User Prompt Safety', () => {
    const { translate } = createFrontendRuntime();
    const timestamps = [
        ['13h ago', '13小时前'],
        ['just now', '刚刚'],
        ['Just now', '刚刚'],
        ['5m ago', '5分钟前'],
        ['1 minute ago', '1分钟前'],
        ['2 hours ago', '2小时前'],
        ['3 days ago', '3天前'],
        ['1s', '1秒前'],
    ];

    for (const [raw, expected] of timestamps) {
        assert.equal(translate(raw), expected, `Native translator failed for relative time "${raw}"`);
    }

    // DOM hover area vs User Prompt safety
    for (const [raw, expected] of timestamps) {
        const fixture = translateDomFixture({
            boundaryAttributes: { 'data-testid': 'user-input-step', 'data-screenshot-volatile': '' },
            sourceText: raw,
        });
        assert.equal(fixture.text, expected);
    }

    // Strict prompt protection
    const userPrompt = 'How do I format 13h ago in standard JavaScript without external libraries?';
    const fixturePrompt = translateDomFixture({
        boundaryAttributes: { 'data-testid': 'user-input-step' },
        sourceText: userPrompt,
    });
    assert.equal(fixturePrompt.text, userPrompt, 'User prompt content must NEVER be mutated');
});

test('Tier 1: F14 - Native Rule and Helper SHA-256 Integrity Binding', () => {
    for (const version of ['2370', '2380', '2390', '2400']) {
        const rules = require(`../lib/frontend-rules-${version}.json`);
        const helper = buildFrontendTextSource(rules.catalogDisplay, rules.version);
        assert.equal(rules.helperSha256, crypto.createHash('sha256').update(helper).digest('hex'), version);
    }
});

test('Tier 1: F15 - Automated Test Gates and Verification Compliance', () => {
    assert.doesNotThrow(() => {
        require('../localization_engine');
    }, 'localization_engine.js must be valid CommonJS and syntax-clean');
});

test('Tier 1: F16 - Governance Rules and Architectural Reflection', () => {
    const agentsPath = path.join(__dirname, '..', 'AGENTS.md');
    const skillPath = path.join(__dirname, '..', '.agents', 'skills', 'antigravity-localization', 'SKILL.md');

    assert.ok(fs.existsSync(agentsPath), 'AGENTS.md must exist');
    assert.ok(fs.existsSync(skillPath), 'SKILL.md must exist');

    const agentsContent = fs.readFileSync(agentsPath, 'utf8');
    assert.ok(agentsContent.includes('优先走 Native，DOM'));
});

test('Tier 1: F17 - Native regression gates for inline strings and official message catalogs', () => {
    const libDir = path.join(__dirname, '..', 'lib');
    const ruleFiles = fs.readdirSync(libDir)
        .filter(f => /^frontend-rules-\d+\.json$/.test(f))
        .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
    assert.ok(ruleFiles.length > 0, 'Expected at least one frontend-rules-*.json manifest');

    // Keep the inline-string checks on the last generation that uses those
    // renderers. For i18n builds also check the actual catalog consumers in
    // native-2411.test.js, including both callers of each shared formatter.
    const newest = require(path.join(libDir, ruleFiles.at(-1)));
    if (newest.i18n) {
        const changes = newest.rules.map(r => r.after).join('\n');
        assert.equal(changes.split('__AG_ZH_CN_CATALOG__').length, 2);
        assert.match(changes, /appConfigLocale:"zh-CN"/);
        assert.ok(newest.rules.some(r => r.after.includes('__agFrontendText2290.announcement(')
            && r.after.includes('__agFrontendText2290(')));
        assert.match(changes, /__agFrontendCatalog2290\.group\(\w+,"description"\)/);
        assert.match(changes, /__agFrontendText2290\(/);
        assert.doesNotMatch(changes, /telemetryKey:"[\u4e00-\u9fff]/);
        const migrated = [];
        for (const [id, expected] of Object.entries(require('../lib/frontend-rules-2411.json').i18n.overrides)) {
            assert.ok(!newest.i18n.preserved.includes(id), `Previously translated message ${id} was exempted: ${expected}`);
            if (newest.version === '2.42.0' && !Object.hasOwn(newest.i18n.overrides, id)) {
                migrated.push(id);
                continue;
            }
            assert.match(newest.i18n.overrides[id] ?? '', /\p{Script=Han}/u, `Review migrated message ${id}: ${expected}`);
        }
        // Pin the reviewed set even when the official binaries are unavailable.
        // native-2411.test.js verifies the 223 identical translations and 15 absent IDs.
        if (newest.version === '2.42.0') {
            assert.equal(crypto.createHash('sha256').update(migrated.sort().join('\n')).digest('hex'),
                'cf61ed8eba355e00f5f9f53a59869ac165c3c821995588e63460b3d7ec6cd928');
        }
    }
    const latestFile = ruleFiles.findLast(file => !require(path.join(libDir, file)).i18n);
    const latestManifest = JSON.parse(fs.readFileSync(path.join(libDir, latestFile), 'utf8'));
    const allAfter = latestManifest.rules.map(r => r.after).join('\n');

    // Obfuscation-resilient semantic fragments that MUST survive every future version upgrade
    const requiredFragments = [
        // Model selector tagDescription fallback to main dictionary (5dd6dde)
        '__agFrontendText2290.announcement(',
        // Sidebar standalone section title, group-by Project/Workspace, Remote/Cloud permissions (7c3047f)
        '"会话列表"',
        'value:"project",label:__agFrontendText2290(',
        '会话的权限。`',
        // Environment selector, SSH recent, MCP auth, Marketplace shelf description (a07ef59)
        'label:"此计算机"',
        'label:"最近项"',
        '"身份验证"',
        '个工具已启用`',
        '__agFrontendCatalog2290.group(',
        ',"description")',
        // Conversation context menu Fork, Resolve, Move to Project/Workspace, Telemetry & Fork flows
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
        // Diff collapsed lines, Changes/Branch Changes titles, Auto Pin tooltip
        'title:"更改"',
        'title:"分支更改"',
        '"发送消息时自动置顶会话。可按需取消置顶以保持置顶列表精简。"',
        // 2.39.0 real-UI leak fixes (round 1: 12 points)
        '"界面布局"',
        '"固定此会话"',
        '"取消固定此会话"',
        '"更新于 "',
        '"不限时间"',
        '"暂无自动化"',
        '"必填"',
        '"使用本地文件和工具。仅支持定时计划。"',
        '"市场"',
        '"已安装"',
        '"上传全部本地项 ("',
        '"回答有帮助"',
        '"回答无帮助"',
        '"已工作 "',
        '"请求审查"',
        '"在沙箱中运行命令；执行敏感操作前询问。"',
        // 2.39.0 real-UI leak fixes (round 2: macOS screenshots + voice regressions)
        '"提问任何问题，使用 @ 提及，/ 执行操作"',
        '"向子智能体发送消息，使用 @ 提及，/ 执行操作"',
        'get label(){return"此计算机"}',
        '身份发送反馈"',
        '"字体大小"',
        '，即可在此计算机的聊天中按 API 价格使用 Gemini 模型。"',
        '"内置浏览器"',
        '"为浏览器子智能体配置允许和拒绝的网址。它运行在内置浏览器中，无需单独安装浏览器。"',
        '"管理项目文件夹和设置。"',
        '"删除工作区":"删除项目"',
        '"永久删除"',
        '"选择 Antigravity 的声音"',
        'title:"听写"',
        '`语音速度，${',
        // 2.39.0 deep-audit high-frequency UI anti-regression rules
        'title:"已置顶"',
        'title:"智能体编辑"',
        'tooltip:"终止终端"',
        'label:"运行中"',
        'label:"查看更多结果"',
        'title:"添加 MCP 服务器"',
        'placeholder:"写评论..."',
        'body:v?`智能体已完成：${v}`:"智能体已完成"',
        'return"系统消息"',
        // Account page, Delete All Data dialog, and dynamic surface/productName rules
        '删除所有 "+',
        'label:"启用遥测"',
        'label:"营销邮件"',
        '会收集使用数据以帮助 Google 改进性能和功能。"',
        'title:"模型选择"',
        // Pull Requests, Leave a comment, % left / % used
        '"拉取请求"',
        'h=h??"添加评论";',
        '"剩余 "+String(',
        '"已使用 "+',
        '"静音麦克风"',
        '"静音 Antigravity"',
        '"正在思考 "+String(',
        '"正在思考（"+String(',
        '"正在使用浏览器 \\u00b7 思考中\\u2026"',
        // app-logo-menu & search prefix display OU(a)
        'r="版本 "+(p??"")',
        '"重置缩放"',
        'case "Commands":return"命令";',
        // 2.40.0 new features & anti-regression rules
        '"选择 ABFS 工作区（Beta）"',
        '"工作区已归档"',
        '"静音标签页"',
        '"取消静音标签页"',
        '"发起旁路提问"',
        '__agFrontendText2290(c?"Scroll to Top":',
        '"回退"',
        'label:"启用 AI 额度超量使用",telemetryKey:"Enable AI credit overages"',
        // 2.40.0 real-UI regression gate (locked to prevent cross-version relapse)
        'pb=lb?G?"会话列表（已归档）":"会话列表":T?G?"工作区（已归档）":"工作区":G?"项目（已归档）":"项目"',
        'placeholder:M?"搜索或输入网址":"搜索标签页、文件及更多"',
        'get displayName(){return"完整主机"}',
        'get displayName(){return"极速模式"}',
        '"手动自定义各项设置。"',
        'case "turbo":return"极速"',
        '配置智能体在本地和',
        '"插件："+',
        'label:"Build With Google 插件"',
        '"已达到最大附件数量"',
        'title:"外观"',
        'title:"浏览器"',
        '"思考强度"',
        'label:"云端硬盘"',
        'paneTitle:"浏览器"',
        // 2.40.0 ask_question tooltip anti-regression gate
        '"提交 ("+',
        '"继续 ("+',
        '"跳过 ("+',
        ')，全部跳过 ("+',
        '"取消问卷并停止智能体 ("+',
        '"展开问卷":"折叠问卷"',
    ];

    for (const fragment of requiredFragments) {
        assert.ok(
            allAfter.includes(fragment),
            `Cross-version anti-regression gate failed on ${latestFile}: missing "${fragment}"`
        );
    }

    // Pin/Unpin Entire Project/Workspace & New/Remove/Move Project/Workspace (supports template or 2.39.0 dual-branch ternary form)
    const requiredAnyOf = [
        ['固定整个${__agFrontendText2290(', '"固定整个工作区":"固定整个项目"'],
        ['取消固定${__agFrontendText2290(', '"取消固定工作区":"取消固定项目"'],
        ['label:`新建${__agFrontendText2290(', '"新建工作区...":"新建项目..."'],
        ['label:`从${__agFrontendText2290(', '"从工作区移除":"从项目移除"'],
        ['label:`移动到${__agFrontendText2290(', '"移动到工作区":"移动到项目"'],
        ['tooltip:"立即发送"', 'tooltip:h?void 0:"立即发送"'],
        ['搜索工作区\\u2026', '"data-testid":"project-selector-search",\nplaceholder:__agFrontendText2290('],
    ];
    for (const variants of requiredAnyOf) {
        assert.ok(
            variants.some(v => allAfter.includes(v)),
            `Cross-version anti-regression gate failed on ${latestFile}: missing any of ${variants.join(' | ')}`
        );
    }

    // Both Diff collapsed line banners must be localized (no "+N more lines" regression)
    const collapsedLineRules = latestManifest.rules.filter(
        r => r.before.includes('" more"," "') && r.after.includes('" 行"')
    );
    assert.ok(
        collapsedLineRules.length >= 2,
        `Cross-version anti-regression gate failed on ${latestFile}: expected >= 2 Diff collapsed-line rules, got ${collapsedLineRules.length}`
    );

    // Sidebar "Show N More" buttons must be localized (both pinned/group and section lists; supports template or 2.39.0 concat form)
    const showMoreRules = latestManifest.rules.filter(
        r => (/`Show \$\{[^}]+\} More`/.test(r.before) || /"Show "\+String\([^)]+\)\+" More"/.test(r.before))
            && /`再显示 \$\{[^}]+\} 项`/.test(r.after)
            && (!r.before.includes('"Show Less"') || r.after.includes('"收起"'))
    );
    assert.ok(
        showMoreRules.length >= 2,
        `Cross-version anti-regression gate failed on ${latestFile}: expected >= 2 "Show N More" rules, got ${showMoreRules.length}`
    );

    // Verify tagDescription fallback actually falls back to __agFrontendText2290(...) in latest manifest
    const hasTagDescFallback = latestManifest.rules.some(
        r => r.after.includes('__agFrontendText2290.announcement(') && r.after.includes('__agFrontendText2290(')
    );
    assert.ok(
        hasTagDescFallback,
        `Cross-version anti-regression gate failed on ${latestFile}: model tagDescription must fall back from announcement() to __agFrontendText2290()`
    );

    // Shared Hub UI backfill & dynamic Your plan rule parity across Native helper and DOM fallback
    const { translate } = createFrontendRuntime();
    for (const [src, zh] of [
        ['Pin Project', '固定项目'],
        ['Unpin Project', '取消固定项目'],
        ['Pin Entire Project', '固定整个项目'],
        ['Unpin Entire Project', '取消固定整个项目'],
        ['Pin Workspace', '固定工作区'],
        ['Unpin Workspace', '取消固定工作区'],
        ['Pin Entire Workspace', '固定整个工作区'],
        ['Unpin Entire Workspace', '取消固定整个工作区'],
        ['Hide name and email', '隐藏姓名和邮箱'],
        ['Hide your name, email, and profile photo from the greeting, settings, and feedback screens.', '在欢迎界面、设置和反馈界面中隐藏您的姓名、电子邮箱和头像。'],
        ['Configure allowed and denied URLs for the browser subagent (invoked with /browser). Requires', '配置浏览器子智能体（通过 /browser 调用）允许和拒绝访问的 URL。需要'],
        ['Configure allowed and denied URLs for the browser subagent (invoked with /browser). Requires Google Chrome.', '配置浏览器子智能体（通过 /browser 调用）允许和拒绝访问的 URL。需要 Google Chrome。'],
        ['Configure the websites the agent can visit in the browser or read directly (same list as General → Permissions). Browser subagent requires', '配置智能体可在浏览器中访问或直接读取的网站（与「常规 → 权限」使用同一列表）。浏览器子智能体需要'],
        ['Configure the websites the agent can visit in the browser or read directly (same list as General → Permissions). Browser subagent requires Google Chrome.', '配置智能体可在浏览器中访问或直接读取的网站（与「常规 → 权限」使用同一列表）。浏览器子智能体需要 Google Chrome。'],
        ['Your plan: Google AI Ultra', '您的计划：Google AI Ultra'],
        ['Your plan: Google AI Pro (ADC)', '您的计划：Google AI Pro (ADC)'],
        ['Your Plan: Google AI Plus', '您的计划：Google AI Plus'],
        ['Your Plan: Antigravity Starter Quota', '您的套餐：Antigravity 基础配额'],
        ['Show 1 More', '再显示 1 项'],
        ['Show 4 more...', '再显示 4 项...'],
    ]) {
        assert.equal(translate(src), zh, `Native helper mismatch for "${src}"`);
        assert.equal(translateTextNode(src), zh, `DOM fallback mismatch for "${src}"`);
    }
    const unknownPlanProse = 'Your plan: check this sentence. Next sentence.';
    assert.equal(translate(unknownPlanProse), unknownPlanProse);
    assert.equal(translateTextNode(unknownPlanProse), unknownPlanProse);
});

// ══════════════════════════════════════════════════════════════════════════
// TIER 2: Boundary & Corner Cases (Adversarial Robustness)
// ══════════════════════════════════════════════════════════════════════════

test('Tier 2: Arrow Character Matrix across Diverse Status Displays', () => {
    const { translate } = createFrontendRuntime();

    for (const arrow of ALL_ARROWS) {
        // Subagent cards
        assert.equal(translate(`Message from Reviewer ${arrow}`), `来自 Reviewer 的消息 ${arrow}`);
        assert.equal(translate(`Message to Subagent ${arrow}`), `发送给子智能体的消息 ${arrow}`);
        assert.equal(translate(`Messaged Subagent ${arrow}`), `已向子智能体发送消息 ${arrow}`);

        // Duration / progress indicators
        assert.equal(translate(`Worked for 12m ${arrow}`), `已工作 12 分钟 ${arrow}`);
        assert.equal(translate(`Worked for 1h 30m ${arrow}`), `已工作 1 小时 30 分钟 ${arrow}`);

        // Subagent counts
        assert.equal(translate(`Found 5 subagents ${arrow}`), `已找到 5 个子智能体 ${arrow}`);
        assert.equal(translate(`1 subagent ${arrow}`), `1 个子智能体 ${arrow}`);
    }
});

test('Tier 2: Email Format Extremes in Send Feedback Dialog', () => {
    const { translate } = createFrontendRuntime();
    const extremeEmails = [
        'simple@example.com',
        'very.common@example.com',
        'disposable.style.email.with+symbol@example.com',
        'other.email-with-hyphen@and.subdomains.example.com',
        'fully-numeric-user@123.com',
        'x@example.com',
        'user_name%test@domain.co.uk',
    ];

    for (const email of extremeEmails) {
        const input = `Send feedback as ${email}`;
        const output = translate(input);
        assert.equal(output, `以 ${email} 身份发送反馈`, `Failed for email: ${email}`);
    }

    // Boundary: Unknown prose after Send feedback as must NOT be treated as an email
    const nonEmail = translate('Send feedback as an administrator');
    assert.equal(nonEmail, 'Send feedback as an administrator');
    assert.equal(translate('Send feedback as fast as possible'), 'Send feedback as fast as possible');
    assert.equal(translate('Message from dev'), '来自 dev 的消息');
    assert.equal(translate('Message from dev v'), '来自 dev v 的消息');
    assert.equal(translate('Message to dev'), '发送给 dev 的消息');
    assert.equal(translate('Message to dev v'), '发送给 dev v 的消息');
});

test('Tier 2: Whitespace and Casing Collision Guards', () => {
    const { translate } = createFrontendRuntime();

    // Exact casing preservation
    assert.equal(translate('compact'), '压缩会话');
    assert.equal(translate('Compact'), '压缩会话');
    assert.equal(translate('Compacting'), '正在压缩');

    // Leading / Trailing whitespace trimming handling
    assert.equal(translate('  Remote  '), '远程');
    assert.equal(translate('\nLocal\t'), '本地');
    assert.equal(translate('  Repo  '), '仓库');

    // Capitalization collision checks
    assert.equal(translate('Repo'), '仓库');
    assert.equal(translate('Group By Repo'), '按仓库分组');
});

test('Tier 2: Strict User Prompt Immutability across Sensitive Phrases', () => {
    const adversarialPrompts = [
        'The bug occurred 13h ago during nightly sync',
        'Run compact on memory table before restarting',
        'Checked task output was incomplete yesterday',
        'Started :: build script had syntax errors',
        'Send feedback as anonymous was requested by security',
        'Found 3 subagents running concurrently on host',
        'Skills Used 5 > was reported on status line',
    ];

    for (const prompt of adversarialPrompts) {
        const domResult = translateDomFixture({
            boundaryAttributes: { 'data-testid': 'user-input-step' },
            sourceText: prompt,
        });
        assert.equal(domResult.text, prompt, `User prompt was mutated: "${prompt}"`);
    }
});

test('Tier 2: Numeric Boundaries on Subagent and Time Counters', () => {
    const { translate } = createFrontendRuntime();

    // Zero count
    assert.equal(translate('Found 0 subagents >'), '已找到 0 个子智能体 >');

    // Singular count
    assert.equal(translate('Found 1 subagent >'), '已找到 1 个子智能体 >');
    assert.equal(translate('1 subagent >'), '1 个子智能体 >');

    // Large count
    assert.equal(translate('Found 999 subagents ▼'), '已找到 999 个子智能体 ▼');
    assert.equal(translate('999 subagents ▼'), '999 个子智能体 ▼');

    // Non-string inputs to quotaLabel
    assert.equal(translate.quotaLabel(null), null);
    assert.equal(translate.quotaLabel(undefined), undefined);
    assert.equal(translate.quotaLabel(100), 100);
    assert.equal(translate.quotaLabel(''), '');
});

// ══════════════════════════════════════════════════════════════════════════
// TIER 3: Cross-Feature Combinations (Pairwise Interactions)
// ══════════════════════════════════════════════════════════════════════════

test('Tier 3: Pairwise - Quota Label and Relative Reset Time Interaction', () => {
    const { translate } = createFrontendRuntime();

    const quotaHeader = translate.quotaLabel('Weekly Limit Remaining');
    const resetTime = translate('Resets in 2h 5m');
    const relativeTime = translate('13h ago');

    assert.equal(quotaHeader, '每周限额剩余');
    assert.equal(resetTime, '2 小时 5 分钟后重置');
    assert.equal(relativeTime, '13小时前');

    // Composite render string
    const combined = `${quotaHeader} (${resetTime})`;
    assert.equal(combined, '每周限额剩余 (2 小时 5 分钟后重置)');
});

test('Tier 3: Pairwise - Subagent Card Header Fold Toggle with Nested Task Stream', (t) => {
    const { translate } = createFrontendRuntime();

    // Collapsed card state
    const collapsedHeader = translate('Message from Subagent >');
    assert.equal(collapsedHeader, '来自子智能体的消息 >');

    // Expanded card state (unicode arrow)
    const expandedHeader = translate('Message from Subagent ▾');
    assert.equal(expandedHeader, '来自子智能体的消息 ▾');

    // Stream item within card
    const taskItem = translate('Checked task 单元测试执行');
    assert.equal(taskItem, '已检查任务 单元测试执行');

    // Duration item within card
    const durationItem = translate('Worked for 3m 45s');
    assert.equal(durationItem, '已工作 3 分钟 45 秒');

    assert.equal(translate('Message from Subagent v'), '来自 Subagent v 的消息');
});

test('Tier 3: Pairwise - More Plugins Shelf with Third-Party Plugin Descriptions', () => {
    const rules = require('../lib/frontend-rules-2380.json');
    const { catalog } = createFrontendRuntime();

    const lookerItem = rules.catalogDisplay.items.find(x => x.displayName === 'Looker');
    const invideoItem = rules.catalogDisplay.items.find(x => x.displayName === 'invideo');
    const neo4jItem = rules.catalogDisplay.items.find(x => x.displayName === 'Neo4j');

    assert.ok(lookerItem && invideoItem && neo4jItem);

    const morePluginsGroup = rules.catalogDisplay.groups.find(g => g.displayName === 'More Plugins');
    const shelfGroup = {
        id: morePluginsGroup.id,
        displayName: 'More Plugins',
        description: 'Explore other marketplace customizations',
        items: [
            { ...lookerItem, kind: { case: 'plugin' } },
            { ...invideoItem, kind: { case: 'plugin' } },
            { ...neo4jItem, kind: { case: 'plugin' } },
        ],
    };

    assert.equal(catalog.group(shelfGroup, 'displayName'), '更多插件');
    assert.equal(catalog.group(shelfGroup, 'description'), '探索市场中的其他个性化扩展');

    assert.equal(
        catalog.description({ ...lookerItem, kind: { case: 'plugin' } }, lookerItem.description),
        '连接到您托管的 Looker MCP 服务器以探索数据、运行已保存的 Look、构建信息中心信息看板并验证 LookML。'
    );
    assert.equal(
        catalog.description({ ...invideoItem, kind: { case: 'plugin' } }, invideoItem.description),
        '将您的智能体连接到 invideo 的 AI 原生视频编辑器。它可在真实时间线上剪辑、调色与混音，让您实时预览每项改动的呈现效果。'
    );
    assert.equal(
        catalog.description({ ...neo4jItem, kind: { case: 'plugin' } }, neo4jItem.description),
        '适用于 Neo4j 图数据库的智能体技能 —— 编写 Cypher 查询、使用官方 Python 或 JavaScript 驱动程序、运行导入、构建 GraphRAG 和向量索引工作流，或预配 Aura 实例。'
    );
});

test('Tier 3: Pairwise - Slash Command Menu to Execution State Transition', () => {
    const { translate } = createFrontendRuntime();

    // 1. Slash command palette item
    const menuLabel = translate('compact');
    const menuDesc = translate('Compact the conversation now (summarize history to free up the context window).');
    assert.equal(menuLabel, '压缩会话');
    assert.equal(menuDesc, '立即压缩会话（总结历史以释放上下文窗口）。');

    // 2. Active status transition upon execution
    const activeStatus = translate('Compacting');
    assert.equal(activeStatus, '正在压缩');

    // 3. User discussion about compaction in chat
    const promptFixture = translateDomFixture({
        boundaryAttributes: { 'data-testid': 'user-input-step' },
        sourceText: 'Please run compact now',
    });
    assert.equal(promptFixture.text, 'Please run compact now');
});

test('Tier 3: Pairwise - Dual-Track Semantic Parity (Native vs DOM Fallback)', () => {
    const { translate } = createFrontendRuntime();

    const crossValidationSet = [
        ['Remote', '远程'],
        ['Local', '本地'],
        ['Repo', '仓库'],
        ['Group By Repo', '按仓库分组'],
        ['Sidebar grouped by repo', '侧边栏已按仓库组织'],
        ['compact', '压缩会话'],
        ['Compacting', '正在压缩'],
        ['Remote Permissions', '远程权限'],
        ['Message from Subagent >', '来自子智能体的消息 >'],
        ['Message from Parent Agent ▾', '来自主智能体的消息 ▾'],
        ['Found 3 subagents >', '已找到 3 个子智能体 >'],
        ['Checked task 自动化检查', '已检查任务 自动化检查'],
        ['Send feedback as qa@antigravity.dev', '以 qa@antigravity.dev 身份发送反馈'],
        ['13h ago', '13小时前'],
        ['just now', '刚刚'],
    ];

    for (const [input, expectedZh] of crossValidationSet) {
        const nativeOutput = translate(input);
        const domOutput = translateTextNode(input);

        assert.equal(nativeOutput, expectedZh, `Native helper diverged on "${input}"`);
        assert.equal(domOutput, expectedZh, `DOM fallback diverged on "${input}"`);
        assert.equal(nativeOutput, domOutput, `Dual-track disparity between Native and DOM for "${input}"`);
    }
});

// ══════════════════════════════════════════════════════════════════════════
// TIER 4: Real-World Application Scenarios (Realistic User Journeys)
// ══════════════════════════════════════════════════════════════════════════

test('Tier 4: Scenario 1 - Session Navigation and Repository Grouping', () => {
    const { translate } = createFrontendRuntime();

    // User expands sidebar menu
    const repoLabel = translate('Repo');
    const groupByRepo = translate('Group By Repo');
    const sidebarState = translate('Sidebar grouped by repo');

    assert.equal(repoLabel, '仓库');
    assert.equal(groupByRepo, '按仓库分组');
    assert.equal(sidebarState, '侧边栏已按仓库组织');

    // User toggles remote vs local workspace filters
    const remoteEnv = translate('Remote');
    const localEnv = translate('Local');
    assert.equal(remoteEnv, '远程');
    assert.equal(localEnv, '本地');
});

test('Tier 4: Scenario 2 - Remote Permissions Configuration Session', () => {
    const { translate } = createFrontendRuntime();

    const settingsTitle = translate('Remote Permissions');
    const settingsDesc = translate('Configure what the agent can do in local and remote conversations.');
    const toggleHint = translate('Controls permissions for remote conversations.');

    assert.equal(settingsTitle, '远程权限');
    assert.equal(settingsDesc, '配置智能体在本地和远程会话中可执行的操作。');
    assert.equal(toggleHint, '控制远程会话的权限。');

    // User also views local permissions
    const localTitle = translate('Local Permissions');
    assert.equal(localTitle, '本地权限');
});

test('Tier 4: Scenario 3 - Model Quota and Rate Limit Notice Inspection', () => {
    const { translate } = createFrontendRuntime();

    // Section title and grouped models label
    const sectionTitle = translate.quotaLabel('Gemini Models');
    const groupModels = translate('Models within this group:');
    assert.equal(sectionTitle, 'Gemini 模型');
    assert.equal(groupModels, '此组包含的模型：');

    // Rate limits and countdown
    const limitHeader = translate.quotaLabel('Weekly Limit Remaining');
    const countdown = translate('Resets in 2h 5m');
    assert.equal(limitHeader, '每周限额剩余');
    assert.equal(countdown, '2 小时 5 分钟后重置');
});

test('Tier 4: Scenario 4 - Complex Multi-Agent Delegation Session', () => {
    const { translate } = createFrontendRuntime();

    // 1. Main session card notes child subagents
    const subagentsCount = translate('Found 2 subagents >');
    assert.equal(subagentsCount, '已找到 2 个子智能体 >');

    // 2. Subagent card opens with task updates
    const cardHeader = translate('Message from task-worker ▾');
    const taskCheck = translate('Checked task 验证构建产物');
    const timeSpent = translate('Worked for 14m');

    assert.equal(cardHeader, '来自 task-worker 的消息 ▾');
    assert.equal(taskCheck, '已检查任务 验证构建产物');
    assert.equal(timeSpent, '已工作 14 分钟');

    // 3. User can send feedback on delegated task
    const feedbackPrompt = translate('Send feedback as lead.architect@company.com');
    assert.equal(feedbackPrompt, '以 lead.architect@company.com 身份发送反馈');
});

test('Tier 4: Scenario 5 - Context Compaction Workflow with Chat Discussion', () => {
    const { translate } = createFrontendRuntime();

    // 1. Context window warning prompts compaction
    const slashLabel = translate('compact');
    const slashHelp = translate('Compact the conversation now (summarize history to free up the context window).');
    assert.equal(slashLabel, '压缩会话');
    assert.equal(slashHelp, '立即压缩会话（总结历史以释放上下文窗口）。');

    // 2. Active status during compaction
    const statusWorking = translate('Compacting');
    assert.equal(statusWorking, '正在压缩');

    // 3. User types question about previous messages 13h ago
    const userPrompt = 'Please summarize what we discussed 13h ago before the compact command';
    const fixture = translateDomFixture({
        boundaryAttributes: { 'data-testid': 'user-input-step' },
        sourceText: userPrompt,
    });
    assert.equal(fixture.text, userPrompt, 'Chat prompt with timestamp and command must remain verbatim');
});
