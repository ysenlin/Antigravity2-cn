const test = require('node:test');
const {
    assert, translateTextNode, translateAttribute, translateDomFixture,
} = require('./helpers/localization-fixtures');

const ARCHIVED_AND_WARNING_CASES = [
    // 1. 归档模式标题与侧边栏分组 (截图 1)
    ['Projects (Archived)', '项目列表（已归档）'],
    ['Conversations (Archived)', '会话列表（已归档）'],
    ['Workspaces (Archived)', '工作区列表（已归档）'],

    // 2. 多应用打开警告与 dismiss 按钮 (截图 2)
    [
        'This conversation is also open in another app. Sending messages from both may cause conflicts.',
        '此会话已在另一个应用中打开。同时在两处发送消息可能会导致冲突。',
    ],
    ['Dismiss conversation open elsewhere warning', '忽略会话已在别处打开的警告'],
];

const CUSTOMIZATIONS_CASES = [
    // 3. 个性化界面 (Customizations / MCP / Skills / Hooks)
    ['Customizations views', '个性化视图'],
    ['Clear search', '清除搜索'],
    ['Create a Plugin with the Agent', '让智能体创建插件'],
    ['Enable Recommended Skills', '启用推荐技能'],
    ['Failed to load your customizations. Please try again.', '加载您的自定义设置失败，请重试。'],
    ['Your administrator has disabled MCP servers for this workspace.', '你的管理员已为此工作区禁用了 MCP 服务器。'],
    ['No MCP servers yet. Use Add to browse the store.', '暂无 MCP 服务器。点击添加从市场中浏览。'],
    ['No customizations match your search.', '未找到符合搜索条件的自定义项。'],
    ['Custom Agent Error:', '自定义智能体错误:'],
    ['No custom agents yet.', '暂无自定义智能体。'],
    ['Copy config path', '复制配置文件路径'],
    ['Delete MCP Server', '删除 MCP 服务器'],
    ['Delete Skill', '删除技能'],
    ['? This removes it from your config directory.', '？这将从您的配置目录中移除该技能。'],
    ['This skill came from the marketplace, so you can add it again whenever you need it.', '此技能来自插件市场，您可以随时重新添加。'],
    ['No MCP servers installed', '未安装任何 MCP 服务器'],
    ['Use Add MCP to browse the store, or add a custom server with your MCP config file.', '使用“添加 MCP”浏览商店，或通过 MCP 配置文件添加自定义服务器。'],
    ['Use Add MCP to browse the store.', '使用“添加 MCP”浏览商店。'],
    ['Organization MCP Allowlist (read only)', '组织 MCP 允许列表（只读）'],
    ['Blocked by organization policy', '被组织策略拦截'],
    ['Click to disable tool', '点击以禁用工具'],
    ['Click to enable tool', '点击以启用工具'],
    ['Delete server', '删除服务器'],
    ['Manage hooks', '管理钩子'],
    ['When enabled, agents include default customizations, including default skills.', '启用后，智能体将包含默认自定义项，包括默认技能。'],
    ['Configure hooks that run on agent lifecycle events.', '配置在智能体生命周期事件发生时运行的钩子。'],
    ['Pre tool use', '工具使用前'],
    ['Post tool use', '工具使用后'],
    ['Pre model call', '模型调用前'],
    ['Post model call', '模型调用后'],
    ['Triggered before a tool step executes.', '在工具步骤执行之前触发。'],
    ['Triggered after a tool step completes.', '在工具步骤执行完成之后触发。'],
    ['Triggered before calling the model.', '在调用模型之前触发。'],
    ['Triggered after all tool calls complete.', '在所有工具调用完成之后触发。'],
    ['Triggered when the execution loop terminates.', '在执行循环终止时触发。'],
    ['Delete Hook', '删除钩子'],
    ['Delete Handler', '删除处理程序'],
    ['Add Handler', '添加处理程序'],
    ['New Hook Name', '新钩子名称'],
    ['Add Hook', '添加钩子'],
    ['Are you sure you want to log out of this server?', '确定要退出此服务器的登录吗？'],
    ['Log out', '退出登录'],
];

const MARKETPLACE_CASES = [
    // 4. 插件市场分类货架 Shelves
    [
        'Connect to Google Workspace, including Docs, Sheets, Slides, Drive, and Calendar.',
        '连接到 Google Workspace，包括 Docs、Sheets、Slides、Drive 和 Calendar。',
    ],
    ['Build with Google', '使用 Google 平台开发'],
    [
        'Build on Google\'s developer platforms, including Android, Chrome, Gemini, and Google Cloud.',
        '基于 Google 开发者平台（包括 Android、Chrome、Gemini 和 Google Cloud）进行构建。',
    ],
    ['Design, Creative & Media', '设计、创意与媒体'],
    ['Design, creative, and media tools.', '设计、创意与媒体工具。'],
    ['Productivity & Project Management', '效率与项目管理'],
    ['Plan work, track issues, sign documents, and manage your notes and files.', '规划工作、跟踪议题、签署文档，并管理您的笔记和文件。'],
    ['Cloud Hosting & Deployment', '云托管与部署'],
    ['Deploy and host your apps, sites, and their backends.', '部署与托管您的应用程序、站点及其后端。'],
    ['Developer Tools', '开发者工具'],
    ['APIs, services, and tools to build, test, secure, and run your apps.', '用于构建、测试、保护和运行应用的 API、服务及工具。'],
    ['Business', '商业与业务'],
    ['Payments, CRM, accounting, data, identity, customer support, marketing, and workflow automation.', '支付、CRM、会计、数据、身份认证、客户支持、营销和工作流自动化。'],

    // 5. 插件市场状态与操作
    ['Featured', '精选'],
    ['No description available.', '暂无描述。'],
    ['No plugin loads from this folder.', '此文件夹未加载任何插件。'],
    ['Disabled. Open the plugin page to finish setup.', '已禁用。打开插件页面以完成设置。'],
    ['Sign in to finish setting up this plugin.', '登录以完成此插件的配置。'],
    ['No plugins available in this pack.', '此插件集暂无包含插件。'],
    ['Curated packs for common workflows and roles.', '针对常见工作流和角色的精选插件集。'],
    ['See less in pack', '在插件集中收起'],
    ['See more in pack', '在插件集中查看更多'],
    ['See more results', '查看更多结果'],
    ['No plugins available in Marketplace.', '插件市场中暂无可用插件。'],
    ['No apps connected yet. Connect apps from Marketplace.', '尚未连接任何应用。请从插件市场连接应用。'],
    ['Loading apps...', '正在加载应用...'],
    ['Apps connected to your account', '已连接到您账户的应用'],
    ['Built with Google Official Tools', '使用 Google 官方工具构建'],
    ['Search Marketplace', '在插件市场中搜索'],
    ['Browse Marketplace', '浏览插件市场'],
    ['Discover skills, agents, and more in Marketplace.', '在插件市场中发现技能、智能体及更多内容。'],
    ['More plugins', '更多插件'],
    ['Explore other Marketplace customizations', '探索其他插件市场自定义项'],

    // 6. 代表性插件精选描述
    [
        'Core tools and knowledge required to develop for Android.',
        '开发 Android 应用所需的核心工具和知识。',
    ],
    [
        'Search and retrieve official documentation across Google Cloud, Gemini, Android, Firebase, Flutter, and Web. Requires Google Cloud credentials (ADC) or an API key.',
        '搜索和获取 Google Cloud、Gemini、Android、Firebase、Flutter 和 Web 领域的官方文档。需要 Google Cloud 凭据（ADC）或 API 密钥。',
    ],
    [
        'Accept payments and grow your business. Stripe\'s official MCP server enables AI agents to manage customers, products, prices, payment links, invoices, subscriptions, and refunds, as well as search Stripe documentation.',
        '接受付款，拓展业务。Stripe 官方 MCP 服务器可让 AI 智能体管理客户、产品、价格、付款链接、发票、订阅和退款，并搜索 Stripe 文档。',
    ],
    [
        'Add Auth0 authentication to any app: login, MFA, SSO, Organizations, RBAC, custom domains, and branding. Debug auth errors and migrate from other providers.',
        '为任意应用添加 Auth0 身份验证：登录、MFA、SSO、组织、RBAC、自定义域名和品牌设置。调试身份验证错误，并从其他提供商迁移。',
    ],
    [
        'Manage your Bigin CRM from Antigravity: review pipelines, find contacts and deals, log calls, plan follow-ups, and email customers.',
        '在 Antigravity 中管理 Bigin CRM：查看销售管道、查找联系人和交易、记录通话、规划后续跟进并向客户发送邮件。',
    ],
    [
        'Build Wix apps and headless sites, and manage Wix stores, bookings, CMS and more, with Wix CLI skills and the official Wix MCP server.',
        '借助 Wix CLI 技能和官方 Wix MCP 服务器，构建 Wix 应用与无头网站，并管理 Wix 商店、预约、CMS 等。',
    ],
    [
        'Connect 9,000+ apps to your AI workflow. Discover, enable, and execute Zapier actions and workflows directly from your client.',
        '将 9,000 多个应用连接到您的 AI 工作流。直接在客户端中发现、启用和执行 Zapier 操作与工作流。',
    ],
];

test('covers archived project labels and multi-app conflict warnings', () => {
    for (const [source, expected] of ARCHIVED_AND_WARNING_CASES) {
        assert.equal(
            translateTextNode(source),
            expected,
            `Text node should match: "${source}" -> "${expected}"`
        );
        assert.equal(
            translateAttribute(source),
            expected,
            `Attribute should match: "${source}" -> "${expected}"`
        );
    }
});

test('covers customizations UI, MCP and hooks management copy', () => {
    for (const [source, expected] of CUSTOMIZATIONS_CASES) {
        assert.equal(
            translateTextNode(source),
            expected,
            `Text node should match: "${source}" -> "${expected}"`
        );
        assert.equal(
            translateAttribute(source),
            expected,
            `Attribute should match: "${source}" -> "${expected}"`
        );
    }
});

test('covers marketplace shelves, plugin descriptions and actions', () => {
    for (const [source, expected] of MARKETPLACE_CASES) {
        assert.equal(
            translateTextNode(source),
            expected,
            `Text node should match: "${source}" -> "${expected}"`
        );
        assert.equal(
            translateAttribute(source),
            expected,
            `Attribute should match: "${source}" -> "${expected}"`
        );
    }
});

test('translates DOM warning fixture with dismiss button cleanly', () => {
    const warningText = 'This conversation is also open in another app. Sending messages from both may cause conflicts.';
    const dismissLabel = 'Dismiss conversation open elsewhere warning';
    const textResult = translateDomFixture({
        sourceText: warningText,
    });
    assert.equal(textResult.text, '此会话已在另一个应用中打开。同时在两处发送消息可能会导致冲突。');

    const attrResult = translateDomFixture({
        sourceText: '×',
        targetAttributes: { 'aria-label': dismissLabel },
        exercise: ({ target }) => {
            target.setAttribute('aria-label', translateAttribute(dismissLabel));
        },
    });
    assert.equal(translateAttribute(dismissLabel), '忽略会话已在别处打开的警告');
});

test('translates DOM archived header fixture cleanly', () => {
    const headerResult = translateDomFixture({
        sourceText: 'Projects (Archived)',
        sourceTitle: 'Projects (Archived)',
    });
    assert.equal(headerResult.text, '项目列表（已归档）');
    assert.equal(headerResult.title, '项目列表（已归档）');
});
