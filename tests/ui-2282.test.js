const test = require('node:test');
const {
    assert, translateTextNode, translateAttribute, translateDomFixture,
} = require('./helpers/localization-fixtures');

const UI_2282_CASES = [
    // 1. 用户截图发现的 Model 菜单与 Usage 用量浮层
    ['Usage', '用量'],
    ['Gemini Models', 'Gemini 模型'],
    ['Weekly limit', '每周限额'],
    ['Weekly Limit', '每周限额'],
    ['5h limit', '5 小时限额'],
    ['5h Limit', '5 小时限额'],
    ['5-hour limit', '5 小时限额'],
    ['5h limit remaining', '5 小时限额剩余'],
    ['5-hour limit remaining', '5 小时限额剩余'],
    ['Claude and GPT models', 'Claude 与 GPT 模型'],
    ['Gemini 4 Argon Weekly Limit', 'Gemini 4 Argon 每周限额'],
    ['View Usage', '查看用量'],
    ['Model', '模型'],
    ['Notice', '通知'],

    // 2. 动态百分比剩余 (Percentage Left)
    ['64% left', '剩余 64%'],
    ['65% left', '剩余 65%'],
    ['49% left', '剩余 49%'],
    ['100% left', '剩余 100%'],
    ['0% left', '剩余 0%'],
    ['99.5% left', '剩余 99.5%'],

    // 3. 动态重置时间与动态小时限额
    ['Resets in 18h 10m', '18 小时 10 分钟后重置'],
    ['Resets in 6m', '6 分钟后重置'],
    ['Resets in 4d 18h', '4 天 18 小时后重置'],
    ['1h limit', '1 小时限额'],
    ['24h limit', '24 小时限额'],
    ['1-hour limit', '1 小时限额'],

    // 4. 模型标签与推理强度组合
    ['Gemini 4 Argon Medium', 'Gemini 4 Argon 中'],
    ['Gemini 3.8 Flash Medium', 'Gemini 3.8 Flash 中'],
    ['Claude Opus 5.5 Medium', 'Claude Opus 5.5 中'],
    ['Claude Sonnet 5.5 Medium', 'Claude Sonnet 5.5 中'],
    ['GPT-OSS 120B (Medium)', 'GPT-OSS 120B (中)'],

    // 5. 缓存深度审计挖掘补充 (Cache Audit Additions)
    ['Select model, current: Gemini 3.8 Flash', '选择模型，当前: Gemini 3.8 Flash'],
    ['Select project, current: Default', '选择项目，当前: Default'],
    ['Workspace Creation', '创建工作区'],
    ['Workspace CL Status', '工作区 CL 状态'],
    ['Basic auth', '基本身份验证'],
    ['Failed to load plugins', '加载插件失败'],
    [
        'Cannot start best-of-N mode: background tasks are still running.',
        '仍有后台任务在运行，无法启动 N 选优模式。',
    ],
    ['Setup Jetski Chat', '设置 Jetski Chat'],
    [
        'Configure a chat bot so you can use Jetski directly from Google Chat.',
        '配置聊天机器人，以便直接在 Google Chat 中使用 Jetski。',
    ],
    [
        'Jetski Chat configuration is not available in the current environment.',
        '当前环境下 Jetski Chat 配置不可用。',
    ],
    ['In addition to the custom skills folder,', '除自定义技能文件夹外，'],
    [
        'will search the following paths in order to find skills for the agent.',
        '还会按顺序在以下路径中查找智能体技能。',
    ],

    // 6. 个性化市场插件与分类 (Marketplace Plugins & Categories)
    ['Design, Creative & Media', '设计、创意与媒体'],
    ['Design, creative, and media tools.', '设计、创意与媒体工具。'],
    ['Productivity & Project Management', '效率与项目管理'],
    [
        'Plan work, track issues, sign documents, and manage your notes and files.',
        '规划工作、跟踪议题、签署文档，并管理您的笔记和文件。',
    ],
    ['Cloud Hosting & Deployment', '云托管与部署'],
    [
        'Deploy and host your apps, sites, and their backends.',
        '部署与托管您的应用程序、站点及其后端。',
    ],
    ['Developer Tools', '开发者工具'],
    [
        'APIs, services, and tools to build, test, secure, and run your apps.',
        '用于构建、测试、保护和运行应用的 API、服务及工具。',
    ],
    ['Business', '商业与业务'],
    [
        'Payments, CRM, accounting, data, identity, customer support, marketing, and workflow automation.',
        '支付、CRM、会计、数据、身份认证、客户支持、营销和工作流自动化。',
    ],
    ['Google Workspace', 'Google Workspace'],
    [
        'Connect to Google Workspace, including Docs, Sheets, Slides, Drive, and Calendar.',
        '连接到 Google Workspace，包括 Docs、Sheets、Slides、Drive 和 Calendar。',
    ],
    [
        "Build on Google's developer platforms, including Android, Chrome, Gemini, and Google Cloud.",
        '基于 Google 开发者平台（包括 Android、Chrome、Gemini 和 Google Cloud）进行构建。',
    ],
    [
        'Create, edit, review, resize, and brand-check C...',
        '使用 Canva MCP 服务器创建、编辑、审查、调整尺寸并进行品牌检查……',
    ],
    [
        'Turn Figma designs into production code, map ...',
        '将 Figma 设计转换为生产代码，通过 Code Connect 映射组件……',
    ],
    [
        'Give your AI agent 600,000+ real app screens, ...',
        '为您的 AI 智能体提供超过 60 万个真实应用界面及使用技能……',
    ],
    [
        "Teamwork Graph CLI is Atlassian's agent-first i...",
        "Teamwork Graph CLI 是 Atlassian 专为智能体打造的完整工作上下文接口……",
    ],
    [
        'Connect Antigravity to Dropbox to search, insp...',
        '将 Antigravity 连接到 Dropbox 以搜索、检查、总结及整理文件……',
    ],
    [
        'The product development system for teams an...',
        '面向团队与智能体的产品研发管理系统……',
    ],
    [
        'Plan and track work in monday.com from Antig...',
        '在 Antigravity 中规划和跟踪 monday.com 的工作任务……',
    ],
    [
        'Connect Antigravity to your Notion workspace ...',
        '将 Antigravity 连接到您的 Notion 工作区以搜索、读取和更新页面……',
    ],
    [
        'Create and send proposals, quotes, and contra...',
        '在 Antigravity 中创建并发送商业提案、报价单和合同……',
    ],
    [
        'Build and deploy on Netlify: functions, edge fu...',
        '在 Netlify 上构建与部署：云函数、Edge Functions、Blobs 及数据库等……',
    ],
    [
        'Deploy, configure, monitor, and troubleshoot a...',
        '在 Railway 上部署、配置、监控和排查应用与数据库……',
    ],
    [
        'Build and deploy web apps and AI agents on V...',
        '在 Vercel 上构建和部署 Web 应用与 AI 智能体……',
    ],
    [
        'Build Wix apps and headless sites, and manag...',
        '构建 Wix 应用和 Headless 站点，并通过 Wix API 管理业务工作流……',
    ],
    [
        'Build, publish, and manage WordPress.com an...',
        '构建、发布并管理 WordPress.com 及自托管 WordPress 站点……',
    ],
    [
        'Add Auth0 authentication to any app: login, MF...',
        '为任意应用添加 Auth0 身份验证：登录、MFA、SSO 与组织管理……',
    ],
    [
        'Build and deploy Base44 full-stack apps: CLI p...',
        '构建和部署 Base44 全栈应用：CLI 项目管理、SDK 开发与排错……',
    ],
    [
        'Give your agent a real browser: navigate, cli...',
        '为您的智能体提供真实的浏览器环境：导航、点击、输入、截图与数据提取……',
    ],
    [
        'AI-powered code review for pull requests and m...',
        '面向 Pull Request 与 Merge Request 的 AI 驱动代码审查……',
    ],
    [
        'Up-to-date documentation lookup. Pull version...',
        '实时文档检索。将特定版本的官方文档提取到上下文中……',
    ],
    [
        'Use the official CrowdStrike-hosted MCP serve...',
        '使用官方 CrowdStrike 托管的 MCP 服务器查询安全遥测并调查安全事件……',
    ],
    [
        'Manage your Bigin CRM from Antigravity: revie...',
        '在 Antigravity 中管理您的 Bigin CRM：查看销售漏斗、联系人与商机……',
    ],
    [
        'Databricks skills for the CLI, Apps, Lakebase, ...',
        '面向 CLI、Apps、Lakebase 及模型服务的 Databricks 技能……',
    ],
    [
        'Search Intercom conversations, contacts, and ...',
        '搜索 Intercom 会话、联系人与公司，洞察支持趋势……',
    ],
    [
        'SEO workflows on live Semrush data: keyword ...',
        '基于 Semrush 实时数据的 SEO 工作流：关键词研究、网站审计……',
    ],
    [
        'Accept payments and grow your business. Stri...',
        '接收付款并拓展业务。用于订阅、计费、发票与提现的 Stripe API……',
    ],
    [
        'Search and read your Wispr Flow meeting note...',
        '搜索并查阅您的 Wispr Flow 会议纪要、总结、待办事项与转录记录……',
    ],
    [
        'Google does not control the availability or functionality of third party developer tools.',
        'Google 不控制第三方开发者工具的可用性或功能。',
    ],
];

test('covers 2.28.2 UI labels and quota usage popup copy across text and attributes', () => {
    for (const [source, expected] of UI_2282_CASES) {
        assert.equal(
            translateTextNode(source),
            expected,
            `Text node localization failed for: ${source}`,
        );
        assert.equal(
            translateAttribute(source),
            expected,
            `Attribute localization failed for: ${source}`,
        );
    }
});

test('handles 2.28.2 quota usage and model selector DOM fixtures cleanly', () => {
    translateDomFixture({ exercise({ target, FakeElement, dispatch }) {
        function append(parent, child) {
            child.parentElement = child.parentNode = parent;
            parent.childNodes.push(child);
            return child;
        }

        // Usage 浮层卡片结构模拟
        const usageModal = append(target, new FakeElement('DIV', { class: 'usage-popup p-4' }));
        const title = append(usageModal, new FakeElement('DIV', { class: 'font-semibold text-base' }));
        append(title, { nodeType: 3, nodeValue: 'Usage' });

        const groupHeader = append(usageModal, new FakeElement('DIV', { class: 'text-sm font-medium mt-2' }));
        append(groupHeader, { nodeType: 3, nodeValue: 'Gemini Models' });

        const quotaRow = append(usageModal, new FakeElement('DIV', { class: 'flex justify-between items-center' }));
        const limitLabel = append(quotaRow, new FakeElement('SPAN', {}));
        append(limitLabel, { nodeType: 3, nodeValue: '5h limit' });

        const percentLabel = append(quotaRow, new FakeElement('SPAN', {}));
        append(percentLabel, { nodeType: 3, nodeValue: '65% left' });

        const resetLabel = append(usageModal, new FakeElement('DIV', {}));
        append(resetLabel, { nodeType: 3, nodeValue: 'Resets in 6m' });

        dispatch([
            { type: 'childList', target, addedNodes: [usageModal], removedNodes: [] },
        ]);

        assert.equal(title.childNodes[0].nodeValue, '用量');
        assert.equal(groupHeader.childNodes[0].nodeValue, 'Gemini 模型');
        assert.equal(limitLabel.childNodes[0].nodeValue, '5 小时限额');
        assert.equal(percentLabel.childNodes[0].nodeValue, '剩余 65%');
        assert.equal(resetLabel.childNodes[0].nodeValue, '6 分钟后重置');
    } });
});

test('ensures unknown English quota tails and non-matching copy remain untouched', () => {
    const unknownCases = [
        '64% left extra unknown words',
        'Resets in indefinite time unknown',
        'unknown limit format here',
        '5h limit extra description',
    ];
    for (const unknown of unknownCases) {
        assert.equal(translateTextNode(unknown), unknown);
        assert.equal(translateAttribute(unknown), unknown);
    }
});
