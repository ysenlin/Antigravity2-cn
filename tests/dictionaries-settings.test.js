const test = require('node:test');
const {
    assert, fs, os, path, vm, dictionary,
    generateLocalizationScript,
    loadConversationTitlePatch,
    loadInstallerCleaners,
    loadGovernanceControls,
    translateTextNode,
    translateSplitTextNodes,
    translateAttribute,
    translateNotification,
    translateDomFixture,
    translateSplitThinkingFixture,
    translateSplitDeleteProjectFixture,
} = require('./helpers/localization-fixtures');
test('translates Antigravity 2.9.1 Customizations, Plugins, Project Switcher, and Error Recovery dialogs', () => {
    const cases = [
        ['Customizations', '个性化'],
        ['Build with Google Plugins', 'Google 官方推荐插件'],
        ['Installed Plugins', '已安装插件'],
        ['Available plugins:', '可用插件：'],
        ['Available skills:', '可用技能：'],
        ['Active Hook Context:', '当前激活的 Hook 上下文：'],
        ['Hooks & Sidecars', '钩子与 Sidecar 进程'],
        ['Install Plugin', '安装插件'],
        ['Uninstall Plugin', '卸载插件'],
        ['Disable Plugin', '禁用插件'],
        ['Enable Plugin', '启用插件'],
        ['Plugin Settings', '插件设置'],
        ['Create Skill', '创建技能'],
        ['Edit Skill', '编辑技能'],
        ['Skill Name', '技能名称'],
        ['Create Rule', '创建规则'],
        ['Edit Rule', '编辑规则'],
        ['Rule Content', '规则内容'],
        ['Describe when the agent should use this skill. Use third-person.', '描述智能体应在何时使用此技能。请使用第三人称。'],
        ['A disabled plugin still appears in the plugin list so you can turn it back on,', '已禁用的插件仍会显示在插件列表中，以便您可以随时重新开启，'],
        ['12,000 characters limit', '12,000 字符上限'],
        ['Switch project...', '切换项目...'],
        ['Recent workspaces', '最近使用的工作区'],
        ['Workspace Approved Data Handling', '工作区已核准的数据处理'],
        ['Workspace Data Eligibility', '工作区数据适用资格'],
        ['Workspace Item ID', '工作区项目 ID'],
        ['Workspace Owned Datastore', '工作区专属数据存储'],
        ['Error Recovery', '错误恢复'],
        ['Recover state', '恢复状态'],
        ['Retry with different approach', '尝试其他方案重试'],
        ['The agent encountered an error while executing the task.', '智能体在执行任务时遇到错误。'],
        ['Would you like to recover from the previous checkpoint?', '是否从上一个检查点进行恢复？'],
        ['Resume Task', '恢复任务'],
        ['Discard Changes', '放弃更改'],
        ['Review pane', '审查面板'],
        ['Drag file to reference', '拖拽文件以引用'],
        ['File header pills', '文件标题胶囊'],
        ['Switching to Gemini 3 Flash for speed and long-context analysis.', '切换至 Gemini 3 Flash 以获得更快的速度与超长上下文分析能力。'],
        ['No active tasks', '无活跃任务'],
        ['All tasks completed', '所有任务均已完成'],
        ['Task in progress', '任务进行中'],
        ['Task paused', '任务已暂停'],
        ['Task cancelled', '任务已取消'],
        ['Task failed', '任务失败'],
        ['No recent workspaces', '暂无最近使用的工作区'],
        ['Open Recent Workspace', '打开最近的工作区'],
        ['Clear Recent Workspaces', '清除最近的工作区记录'],
        ['Browse for folder...', '浏览文件夹...'],
        ['Enable Plugins', '启用插件'],
        ['Disable Plugins', '禁用插件'],
        ['Plugin configuration', '插件配置'],
        ['Confirm Action', '确认操作'],
        ['Are you sure?', '您确定吗？'],
        ['This action cannot be undone.', '此操作无法撤销。'],
        ['Save and Close', '保存并关闭'],
        ['Discard and Close', '放弃并关闭'],
        ['Keep Editing', '继续编辑'],
        ['Connection to language server lost.', '与语言服务器的连接已断开。'],
        ['Attempting to reconnect...', '正在尝试重新连接...'],
        ['Restart Language Server', '重启语言服务器'],
        ['Review Changes', '审查更改'],
        ['File Diff', '文件对比'],
        ['Inline Diff', '行内对比'],
        ['Privacy Control', '隐私控制'],
        ['Privacy and Security', '隐私与安全'],
        ['Conversation Logs', '会话日志'],
        ['System Prompt:', '系统提示词：'],
        ['Tool Call Response:', '工具调用响应：'],
        ['Response Consolidation', '响应整合'],
        ['Welcome to Antigravity', '欢迎使用 Antigravity'],
        ['Setting up…', '正在设置…'],
        ['Welcome to the new Antigravity!', '欢迎使用全新的 Antigravity！'],
        ['Download the Antigravity IDE', '下载 Antigravity IDE'],
        ['Explore the new Antigravity', '探索全新的 Antigravity'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
    }
});

test('translates the 2.23 security notice acceptance button in text and attributes', () => {
    assert.equal(translateTextNode('Accept and continue'), '接受并继续');
    assert.equal(translateAttribute('Accept and continue'), '接受并继续');
});

test('translates complete 2.23 cache UI labels and narrowly handles the permission preset selector', () => {
    const expected = {
        'Use Global Settings': '使用全局设置',
        'This project overrides your global permission settings.': '此项目覆盖了您的全局权限设置。',
        'Permission Details': '权限详情',
        'Modify permissions for file and terminal tools.': '修改文件和终端工具的权限。',
        'A shell setup script run before every command the agent executes in this project. Overrides the global script.': '智能体在此项目中执行每个命令前运行的 Shell 初始化脚本。覆盖全局脚本。',
        'Automation credentials expired': '自动化凭据已过期',
        'Automation credentials expiring soon': '自动化凭据即将过期',
        'Add Resource': '添加资源',
        'All Workspaces': '所有工作区',
        'Ask about your code or any topic, get clear answers.': '询问代码或任何主题，获得清晰的解答。',
        'Automatically reproduce bugs, trace causes, test fixes.': '自动复现问题、追查原因并测试修复。',
        'Build new features': '开发新功能',
        'Create Cloud Project': '创建云端项目',
        'Create a project whose conversations run in the cloud.': '创建会话在云端运行的项目。',
        'Custom Order': '自定义顺序',
        'Debug and fix': '调试与修复',
        'Draft documents, emails, and notes that sound like you.': '按您的表达风格起草文档、邮件和笔记。',
        'Drop to add to group': '拖放以添加到分组',
        'Fork conversation in this folder': '在此文件夹中分叉会话',
        'General work': '通用工作',
        'Google3 Configuration': 'Google3 配置',
        'Hand off a feature and come back to working code.': '交付功能需求，稍后获取可运行的代码。',
        'Keeps working in this folder. Nothing is copied.': '继续在此文件夹中工作，不复制任何内容。',
        'Mark This Conversation as Read': '将此会话标记为已读',
        'Mark This Conversation as Unread': '将此会话标记为未读',
        'No pinned conversations': '暂无置顶会话',
        'No resources added yet.': '尚未添加资源。',
        'Research anything': '研究任何主题',
        'Research, writing, and everyday tasks, without code.': '研究、写作和日常任务，无需编写代码。',
        'Rewinds the conversation only. Files in this folder stay as they are now.': '仅回退会话，此文件夹中的文件保持当前状态。',
        'The full developer experience with code and tooling.': '提供完整的代码开发与工具体验。',
        'Write and edit docs': '编写和编辑文档',
        'Zip attachment': 'ZIP 附件',
        'Agent permissions preset selector, current: Turbo': '智能体权限预设选择器，当前：极速',
        'Agent permissions preset selector, current: Default': '智能体权限预设选择器，当前：默认',
        'Agent permissions preset selector, current: Request Review': '智能体权限预设选择器，当前：请求审查',
    };
    for (const [source, target] of Object.entries(expected)) {
        assert.equal(translateTextNode(source), target, source);
        assert.equal(translateAttribute(source), target, source);
    }
    for (const source of ['Agent permissions preset selector, current: Experimental',
        'Agent permissions preset selector, current: Turbo extra explanation',
        'Agent permissions preset selector, current:',
        'Agent permissions preset selector, current:  Unknown  Name']) {
        assert.equal(translateTextNode(source), source);
        assert.equal(translateAttribute(source), source);
    }
});

test('translates baseline quota reached notification and dynamic refresh timestamp', () => {
    assert.equal(dictionary['Baseline model quota reached'], '基准模型配额已用完');
    assert.equal(dictionary['See plans'], '查看计划');
    assert.equal(dictionary['See plans.'], '查看计划。');
    assert.equal(dictionary['See Plans'], '查看计划');
    assert.equal(dictionary['Enable Overages'], '启用超量使用');
    assert.equal(dictionary['Enable overages'], '启用超量使用');

    assert.equal(
        translateTextNode('Baseline model quota reached'),
        '基准模型配额已用完',
    );
    assert.equal(
        translateTextNode("Your plan's baseline quota will refresh on 2026/8/21 13:18:39."),
        '您的计划基准配额将在 2026/8/21 13:18:39 刷新。',
    );
    assert.equal(
        translateTextNode("Your baseline quota will refresh on 2026/8/21 13:18:39."),
        '您的基准配额将在 2026/8/21 13:18:39 刷新。',
    );
    assert.equal(
        translateTextNode("Your plan's baseline quota will refresh in 2 hours."),
        '您的计划基准配额将在 2 小时 后刷新。',
    );
    assert.equal(
        translateTextNode('See plans.'),
        '查看计划。',
    );
    assert.equal(
        translateTextNode('See Plans'),
        '查看计划',
    );
    assert.equal(
        translateTextNode('Enable Overages'),
        '启用超量使用',
    );
    assert.equal(
        translateTextNode('Unknown baseline quota format without pattern'),
        'Unknown baseline quota format without pattern',
    );
});


test('translates Remote Control features, application settings, and onboarding/sign-in flows', () => {
    // 1. 远程控制相关卡片与设置项
    assert.equal(translateTextNode('Try Remote Control'), '尝试远程控制');
    assert.equal(
        translateTextNode('Kick off work on your computer and continue working with your agents from your phone or another device. Turn on Remote Control in app settings.'),
        '在电脑上启动工作，并从手机或其他设备继续与 Agent 协同工作。在应用设置中开启“远程控制”。'
    );
    assert.equal(translateTextNode('Turn on Remote Control in app settings.'), '在应用设置中开启“远程控制”。');
    assert.equal(translateTextNode('Turn on Remote Control in app settings'), '在应用设置中开启“远程控制”');
    assert.equal(translateTextNode('Turn on Remote Control'), '开启远程控制');
    assert.equal(translateTextNode('Remote Control'), '远程控制');
    assert.equal(translateTextNode('Enable Remote Control'), '启用远程控制');
    assert.equal(translateTextNode('Disable Remote Control'), '禁用远程控制');
    assert.equal(translateTextNode('Work with local agents from another device.'), '从其他设备与本地 Agent 协同工作。');
    assert.equal(translateTextNode('Device Name'), '设备名称');
    assert.equal(translateTextNode('Device name'), '设备名称');
    assert.equal(
        translateTextNode('Scan the code to open this device in Remote Control, or copy link.'),
        '扫描二维码以在远程控制中打开此设备，或复制链接。'
    );
    assert.equal(translateTextNode('Scan the code to open this device in Remote Control, or '), '扫描二维码以在远程控制中打开此设备，或');
    assert.equal(translateTextNode('Scan the code to open this device in Remote Control, or'), '扫描二维码以在远程控制中打开此设备，或');
    assert.equal(translateTextNode('Scan the code to open this device in Remote Control'), '扫描二维码以在远程控制中打开此设备');
    assert.equal(translateTextNode('copy link'), '复制链接');
    assert.equal(translateTextNode('Copy link'), '复制链接');
    assert.equal(translateTextNode('Copy Link'), '复制链接');
    assert.equal(translateTextNode('Open in Remote Control'), '在远程控制中打开');
    assert.equal(translateTextNode('Connected Devices'), '已连接设备');
    assert.equal(translateTextNode('No connected devices'), '暂无已连接设备');

    // 2. Application 设置与管理文案
    assert.equal(translateTextNode('Application'), '通用');
    assert.equal(translateTextNode('Manage Antigravity app settings.'), '管理 Antigravity 应用程序设置。');
    assert.equal(translateTextNode('Manage Antigravity settings.'), '管理 Antigravity 设置。');
    assert.equal(translateTextNode('App settings'), '应用设置');

    // 3. 登录与初始化引导文案
    assert.equal(translateTextNode('Sign in with Google'), '使用 Google 账号登录');
    assert.equal(translateTextNode('Sign in to Antigravity'), '登录 Antigravity');
    assert.equal(translateTextNode('Sign in to continue'), '登录以继续');
    assert.equal(translateTextNode('Sign in to get started'), '登录以开始使用');
    assert.equal(translateTextNode('Signed in as'), '已登录为');
    assert.equal(translateTextNode('Signed in successfully'), '登录成功');
    assert.equal(translateTextNode('Sign out'), '退出登录');
    assert.equal(translateTextNode('Signing in...'), '正在登录...');
    assert.equal(translateTextNode('Signing out...'), '正在退出登录...');
    assert.equal(translateTextNode('Get Started'), '开始使用');
    assert.equal(translateTextNode('Get started'), '开始使用');
    assert.equal(translateTextNode('Getting started'), '快速入门');
    assert.equal(translateTextNode('Set up your environment'), '配置您的环境');
    assert.equal(translateTextNode('Set up workspace'), '配置工作区');
    assert.equal(translateTextNode('Choose your workspace'), '选择您的工作区');
    assert.equal(translateTextNode('Select a workspace folder to get started'), '选择工作区文件夹以开始使用');
    assert.equal(translateTextNode('Open a project'), '打开项目');
    assert.equal(translateTextNode('Open Project'), '打开项目');
    assert.equal(translateTextNode('Create a new project'), '创建新项目');
    assert.equal(translateTextNode('Create new project'), '创建新项目');
    assert.equal(translateTextNode('Connect your account'), '连接您的账号');
    assert.equal(translateTextNode('Authentication required'), '需要身份验证');
    assert.equal(translateTextNode('Authentication failed'), '身份验证失败');
    assert.equal(translateTextNode('Please sign in to continue.'), '请登录以继续。');
    assert.equal(translateTextNode('Continue with Google'), '使用 Google 继续');
    assert.equal(translateTextNode('Continue as guest'), '以访客身份继续');
    assert.equal(translateTextNode('Skip for now'), '暂时跳过');
    assert.equal(translateTextNode('Skip setup'), '跳过设置');
    assert.equal(translateTextNode('Finish setup'), '完成设置');
    assert.equal(translateTextNode('Complete setup'), '完成设置');

    // 4. MCP 服务器空状态与配置引导
    assert.equal(translateTextNode('No MCP servers installed'), '未安装任何 MCP 服务器');
    assert.equal(
        translateTextNode('Use Add MCP to browse the store, or add a custom server via the MCP config.'),
        '使用“添加 MCP”浏览商店，或通过 MCP 配置文件添加自定义服务器。'
    );
    assert.equal(translateTextNode('Use Add MCP to browse the store'), '使用“添加 MCP”浏览商店');
    assert.equal(translateTextNode('add a custom server via the MCP config'), '通过 MCP 配置文件添加自定义服务器');
    assert.equal(translateTextNode('Add MCP'), '添加 MCP');

    // 5. 插件目录与扩展设置
    assert.equal(
        translateTextNode('Browse and enable plugins from the Build With Google catalog.'),
        '从 Build With Google 目录中浏览并启用插件。'
    );
    assert.equal(
        translateTextNode('Browse and enable plugins from the Build with Google catalog.'),
        '从 Build With Google 目录中浏览并启用插件。'
    );
    assert.equal(translateTextNode('Build With Google catalog'), 'Build With Google 目录');
});


test('covers confirmed Antigravity 2.11 skills, inspector, and feedback UI additions', () => {
    const expected = {
        'Customizations & Skills': '自定义项与技能',
        'Active Skills': '已启用的技能',
        'Available globally': '全局可用',
        'Also active in': '同时启用于',
        'Agent Market Search Results': '智能体市场搜索结果',
        'Search skills…': '搜索技能…',
        'Search all skills on Agent Market…': '在智能体市场搜索所有技能…',
        'Searching Agent Market...': '正在搜索智能体市场...',
        'Show more results on Agent Market': '在智能体市场显示更多结果',
        'View Installed': '查看已安装项',
        'No skills available': '暂无可用技能',
        'No skills loaded.': '未加载技能。',
        'No recommended skills found in workspace': '工作区中未找到推荐技能',
        'Loading skills…': '正在加载技能…',
        'Scanning skills config file...': '正在扫描技能配置文件...',
        'Refresh skills': '刷新技能',
        'Close skills panel': '关闭技能面板',
        'Search customizations...': '搜索自定义项...',
        'Loading customizations...': '正在加载自定义项...',
        'Refresh customizations': '刷新自定义项',
        'No customizations found outside of plugins.': '插件之外未发现自定义项。',
        'No matching customizations found.': '未找到匹配的自定义项。',
        'This workspace adds no customizations of its own.': '此工作区未添加自己的自定义项。',
        "Search and discover customizations to extend your Agent's capabilities.": '搜索并发现自定义项，以扩展智能体能力。',
        'Describe the plugin you want and let the agent build it': '描述您想要的插件，让智能体为您构建',
        'Dismiss announcement': '关闭公告',
        'Everything Else': '其他所有项',
        'Number of responses': '回复数量',
        'Use full Git clones for Best of N': 'Best of N 使用完整 Git 克隆',
        'Inspector': '检查器',
        'Trajectory': '运行轨迹',
        'Trajectory Debug View': '轨迹调试视图',
        'Timeline': '时间线',
        'Step Details': '步骤详情',
        'Step Preview': '步骤预览',
        'Step Timing': '步骤耗时',
        'Prompt & Tools': '提示词与工具',
        'Trajectory Metadata': '轨迹元数据',
        'Execution ID': '执行 ID',
        'Invocation': '调用',
        'Tool Execution': '工具执行',
        'Time to First Token (TTFT)': '首个令牌耗时 (TTFT)',
        'No trajectory': '暂无运行轨迹',
        'No trajectory metadata available': '暂无可用的轨迹元数据',
        'No step data available': '暂无可用的步骤数据',
        'No steps with timestamps to place on a timeline.': '没有带时间戳的步骤可显示在时间线上。',
        'No execution metadata available for this step.': '此步骤没有可用的执行元数据。',
        'This step is not associated with an invocation.': '此步骤未关联任何调用。',
        'Select a step in the timeline to inspect': '在时间线中选择一个步骤进行检查',
        'Open in Trajectory Dashboard': '在轨迹面板中打开',
        'Copy trajectory ID': '复制轨迹 ID',
        'Go to Latest Invocation': '跳转到最新调用',
        'Go to Next Invocation': '跳转到下一次调用',
        'Code search is not available.': '代码搜索不可用。',
        'No conversations available': '暂无可用会话',
        'Reload Window': '重新加载窗口',
        'Fork Conversation': '派生会话',
        'Creating Fork...': '正在创建派生会话...',
        'What did you like about this response?': '您喜欢此回复的哪些方面？',
        'What did you like? Select any that apply (optional).': '您喜欢哪些方面？请选择所有适用项（可选）。',
        'What was off? Select any that apply (optional).': '哪些方面不理想？请选择所有适用项（可选）。',
        'Tell us anything else here (optional)': '其他反馈（可选）',
        'Attach the trajectory ID to the feedback form': '将轨迹 ID 附加到反馈表单',
    };

    for (const [source, translated] of Object.entries(expected)) {
        assert.equal(dictionary[source], translated, `missing 2.11 dictionary entry: ${source}`);
    }
    assert.equal(translateTextNode('Customizations & Skills'), '自定义项与技能');
    assert.equal(translateTextNode('Trajectory Debug View'), '轨迹调试视图');
    assert.equal(translateTextNode('No execution metadata available for this step.'), '此步骤没有可用的执行元数据。');
});

test('covers confirmed Antigravity 2.12 quote and boost UI additions', () => {
    const expected = {
        Quote: '引用',
        'Invoke the Boost multi-agent orchestrator for complex tasks.': '调用 Boost 多智能体编排器处理复杂任务。',
    };

    for (const [source, translated] of Object.entries(expected)) {
        assert.equal(dictionary[source], translated, `missing 2.12 dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), translated, source);
    }
    assert.equal(translateTextNode('/boost'), '/boost');
});

test('covers the first Antigravity 2.12 screenshot localization batch', () => {
    const expected = {
        'Controls the actions the agent can take.': '控制智能体可执行的操作。',
        'Whether the agent asks you to review its documents.': '控制智能体是否要求您审查其交付件。',
        'Tool Permissions': '工具权限',
        'Modify permissions for file, terminal, and MCP tools.': '修改文件、终端和 MCP 工具的权限。',
        'App version': '应用版本',
        'Browser settings have moved': '浏览器设置已移动',
        'Browser settings have moved to the Browser section of General settings.': '浏览器设置已移至“常规设置”的“浏览器”部分。',
        'Go to General settings': '前往常规设置',
        'Add to Chat/Quote': '添加到会话/引用',
        'Toggle Terminal': '切换终端',
        'Specialized suite of skills for data engineers and database practitioners on Google Cloud': '面向 Google Cloud 数据工程师和数据库从业者的专业技能套件。',
        'Build applications with the Gemini Interactions API and Live API, including text generation, multi-turn chat, streaming, function calling, managed agents, and real-...': '使用 Gemini Interactions API 和 Live API 构建应用，包括文本生成、多轮对话、流式传输、函数调用、托管智能体等……',
    };

    for (const [source, translated] of Object.entries(expected)) {
        assert.equal(dictionary[source], translated, `missing screenshot dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), translated, source);
    }

    assert.deepEqual(
        translateSplitTextNodes([
            'Controls the actions the agent can take. ',
            'Modified in ',
            '2',
            'Projects',
        ]),
        ['控制智能体可执行的操作。', '修改于 ', '2', ' 个项目'],
    );
    assert.deepEqual(
        translateSplitTextNodes([
            'Whether the agent asks you to review its documents. ',
            'Modified in ',
            'LATO-AI',
        ]),
        ['控制智能体是否要求您审查其交付件。', '修改于 ', 'LATO-AI'],
    );
    assert.equal(translateTextNode('Projects'), '项目列表');
    assert.equal(translateTextNode('Modified elsewhere'), 'Modified elsewhere');
});

test('covers the second Antigravity 2.12 runtime screenshot batch', () => {
    const expected = {
        'Maximize Pane': '最大化面板',
        'Stage and commit all changes': '暂存并提交所有更改',
        'No commits to push': '没有可推送的提交',
        'Copy Command': '复制命令',
        'Open Diff': '查看差异',
        'At mention code block': '使用 @ 提及代码块',
        'Run until the specified goal is completely finished.': '持续运行，直到指定的目标完全完成。',
        'Run an instruction on a recurring schedule or as a one-time timer.': '按周期计划或一次性定时器运行指令。',
        'All scheduled tasks run as Flash.': '所有计划任务均以 Flash 模型运行。',
    };

    for (const [source, translated] of Object.entries(expected)) {
        assert.equal(dictionary[source], translated, `missing runtime screenshot dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), translated, source);
    }
    assert.equal(translateAttribute('Maximize Pane'), '最大化面板');
    assert.equal(translateAttribute('Stage and commit all changes'), '暂存并提交所有更改');
    assert.equal(translateAttribute('Copy Command'), '复制命令');
    assert.equal(translateAttribute('Open Diff'), '查看差异');
    assert.equal(translateAttribute('At mention code block'), '使用 @ 提及代码块');
});

test('translates conversation multi-pane split context menu actions', () => {
    const expected = {
        'Split': '拆分',
        'Split Right': '向右拆分',
        'Split Down': '向下拆分',
        'Replace With New': '替换为新建',
    };

    for (const [source, translated] of Object.entries(expected)) {
        assert.equal(dictionary[source], translated, `missing dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), translated, source);
        assert.equal(translateAttribute(source), translated, source);
    }
});

test('covers Antigravity 2.12 comprehensive UI audit batch (split, actions, attachments, settings, feedback)', () => {
    const expected = {
        'Remove From Split': '从分栏中移除',
        'Split Conversation Vertically': '垂直拆分会话',
        'Split Conversation Horizontally': '水平拆分会话',
        'Close Terminal Tab': '关闭终端标签页',
        'Go Back in Pane': '在面板中后退',
        'Go Forward in Pane': '在面板中前进',
        'Open in Preview Pane': '在预览面板中打开',
        'Open with External Browser': '使用外部浏览器打开',
        'Close Sidebar': '关闭侧边栏',
        'Toggle Sidebar, conversations need attention': '切换侧边栏，有会话需要关注',
        'Mark Read': '标记为已读',
        'View Debug': '查看调试信息',
        'Edit title': '编辑标题',
        'Share': '分享',
        'Share Conversation': '分享会话',
        'Fork in current workspace': '在当前工作区创建分支',
        'No conversations found': '未找到会话',
        'New Conversation in Workspace': '在工作区中新建会话',
        'Add Workspace': '添加工作区',
        'Current Workspace': '当前工作区',
        'Proceed with Plan': '按方案继续',
        'Accept Step': '接受步骤',
        'Reject Step': '驳回步骤',
        'Continue Response': '继续生成回复',
        'Cancel All Tasks': '取消所有任务',
        'Stop All Subagents': '停止所有子智能体',
        'Sends on next turn': '在下一轮发送',
        'Sends after agent finishes working': '在智能体完成工作后发送',
        'Select Model to Send Message': '选择模型以发送消息',
        'Autonomous Mode': '自主模式',
        'User cancelled agent execution.': '用户已取消智能体执行。',
        'Quote Selection': '引用所选项',
        'Copied!': '已复制！',
        'Unpin': '取消置顶',
        'Unarchive': '取消归档',
        'File attachment': '文件附件',
        'Image attachment': '图片附件',
        'Video attachment': '视频附件',
        'Audio attachment': '音频附件',
        'PDF attachment': 'PDF 附件',
        'Text attachment': '文本附件',
        'Markdown attachment': 'Markdown 附件',
        'JSON attachment': 'JSON 附件',
        'CSV spreadsheet attachment': 'CSV 表格附件',
        'Drop to add to Agent': '拖拽以添加到智能体',
        'Upload to Agent': '上传至智能体',
        'Add Custom Model': '添加自定义模型',
        'Edit Custom Model': '编辑自定义模型',
        'Model Label': '模型标签',
        'Model URL': '模型 URL',
        'Model URL info': '模型 URL 说明',
        'Max Tokens Until Compaction': '压缩前最大 Token 数',
        'Default Customizations': '默认个性化配置',
        'Personal Customizations': '个人个性化配置',
        'Experimental Features': '实验性功能',
        'UI Extensions': 'UI 扩展',
        'UI Plugins': '界面插件',
        'Pre Tool Use': '工具使用前',
        'Post Tool Use': '工具使用后',
        'Pre Invocation': '模型调用前',
        'Post Invocation': '模型调用后',
        'Fires before a tool step executes.': '在工具步骤执行前触发。',
        'Fires after a tool step completes.': '在工具步骤完成后触发。',
        'Fires before the model is called.': '在调用模型前触发。',
        'Fires after tool calls finish.': '在工具调用完成后触发。',
        'Fires when the execution loop terminates.': '在执行循环终止时触发。',
        'Thanks for your feedback!': '感谢您的反馈！',
        'Did what I wanted': '符合我的预期',
        'Correct code': '代码正确',
        'Exceptional work': '表现出色',
        'Understanding Intent': '理解意图',
        'Grasped nuance': '领会细节',
        'Proactive solution': '方案主动',
        'Used context well': '合理利用上下文',
        'Helpful explanation': '解释清晰',
        'Good questions': '提问得当',
        'Thorough research': '调研详尽',
        'Excellent tool usage': '工具使用出色',
        'Thorough testing': '测试充分',
        'Highly independent': '独立性强',
        'Elegant code': '代码优美',
        'Intent understanding': '意图理解偏差',
        'Forgot context': '遗忘上下文',
        'Bad clarification': '澄清不当',
        'Stale info': '信息过时',
        'Lacked initiative': '缺乏主动性',
        'Collapse': '折叠',
        'Expand': '展开',
    };

    for (const [source, translated] of Object.entries(expected)) {
        assert.equal(dictionary[source], translated, `missing dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), translated, source);
        assert.equal(translateAttribute(source), translated, source);
    }
});

test('covers confirmed Antigravity 2.13 UI additions and browser task activity', () => {
    const expected = {
        'Input required': '需要输入',
        'Waiting for your input': '等待你的输入',
        'Approval': '需要批准',
        'Approve this action': '批准此操作',
        'Open in Code Search': '在代码搜索中打开',
        'Add to Chat': '添加到对话',
        'Terminal: Add to Chat': '终端：添加到对话',
        'Provide feedback': '提供反馈',
        'Copy conversation markdown': '复制会话 Markdown',
        'Conversation Sharing': '会话分享',
        'Custom View': '自定义视图',
        'Select Worktree': '选择工作树',
        'Toggle Environment Selector': '切换环境选择器',
        'Toggle Auxiliary Pane': '切换辅助面板',
        'Toggle Maximize Auxiliary Pane': '切换最大化辅助面板',
        'Maximize Auxiliary Pane': '最大化辅助面板',
        'Equalize Split Panes': '均分分屏窗格',
        'Restore Pane': '还原窗格',
        'View Stacked Diff': '查看堆叠对比',
        'View Split Diff': '查看分栏对比',
        'Reason for opting out': '退出原因',
        '(Optional) Tell us more...': '（可选）告诉我们更多信息…',
        '(Optional) Tell us more or type your reason...': '（可选）告诉我们更多信息或输入原因…',
        "Don't show this for 2 days": '2 天内不再显示',
        'Insert in terminal': '插入到终端',
        'Select branch': '选择分支',
        'Branch Changes': '分支更改',
        'Open a pull request': '发起拉取请求',
        'Push succeeded': '推送成功',
        'Show Whitespace Changes': '显示空白字符变动',
        'Hide Whitespace Changes': '隐藏空白字符变动',
        'Automations': '自动化',
        'Search automations...': '搜索自动化…',
        'Configure the default width of tables.': '配置表格默认宽度。',
        'Include Jetski Default Customizations': '包含 Jetski 默认自定义项',
        'Labs': '实验室',
        'Best of N': 'N 选优模式',
        'Trigger multiple response variants from the same prompt.': '同一提示词触发多个响应变体。',
        'Use full VCS clones for Best of N': '为 Best of N 使用完整的 VCS 克隆',
        'Sandbox Allow Network': '沙箱允许网络访问',
        'Allow sandboxed commands to make network requests.': '允许沙箱命令发起网络请求。',
        'When enabled, sandboxed commands are allowed to make network requests.': '启用后，允许沙箱命令发起网络请求。',
        'Access rules': '访问规则',
        'Permission Preset': '权限预设',
        'Read URLs': '读取 URL',
        'Execute URLs': '执行 URL',
        'Enter URL pattern...': '输入 URL 匹配规则…',
        'Enter file or directory path...': '输入文件或目录路径…',
        'URLs the agent can read or open in this workspace.': '智能体在此工作区中可读取或打开的 URL。',
        'URLs the agent can actuate on in this workspace.': '智能体在此工作区中可执行操作的 URL。',
        'Command Setup Script': '命令环境初始化脚本',
        'A shell setup script run before every command the agent executes.': '智能体执行每个命令前运行的 Shell 初始化脚本。',
        'MCP Install Error:': 'MCP 安装错误：',
        'Your administrator has disabled MCP servers for this workspace.': '你的管理员已为此工作区禁用了 MCP 服务器。',
        'Blocked by organization policy': '被组织策略拦截',
        'Timed out waiting for commit message generation': '等待生成提交信息超时',
        'Typing your corp password here may trigger a Password Alert reset.': '在此处输入公司密码可能会触发密码重置警报。',
        'Voice recording is unavailable while the Concierge mic is on': '当礼宾麦克风开启时语音录制不可用',
        'Sidecar feature is not available.': 'Sidecar 功能不可用。',
        'Failed to decode pending agent message:': '无法解码待处理的智能体消息：',
        'No answer provided': '未提供回答',
        'Enter device name...': '输入设备名称…',
        'Remote Control link': '远程控制链接',
        'Show Remote Control QR code': '显示远程控制二维码',
        'Whether it never connects or is intermittent/flaky': '是完全无法连接还是偶尔断连/不稳定',
        'Did restarting the desktop app help?': '重启桌面应用是否解决了问题？',
        'Pin this conversation': '置顶此会话',
        'Unpin this conversation': '取消置顶此会话',
        'Rename this conversation': '重命名此会话',
        'Remove from Group': '从分组中移除',
        'Group By Workspace': '按工作区分组',
        'Group Actions': '分组操作',
        'Group name': '分组名称',
        'Search workspaces...': '搜索工作区…',
        'Search Workspaces': '搜索工作区',
        'Search Projects': '搜索项目',
        'Select or enter a workspace URI': '选择或输入工作区 URI',
        'Send Now': '立即发送',
        'Open Conversation': '打开会话',
        'Stage change': '暂存更改',
        'Unstage change': '取消暂存更改',
        'Discard unstaged changes': '放弃未暂存的更改',
        'Open Commit Graph': '打开提交图谱',
        'Comment on Selection': '对选中文本添加评论',
        'Open preview in embedded pane': '在嵌入面板中打开预览',
        'Open in Notebook View': '在笔记本视图中打开',
        'Toggle File Viewer': '切换文件查看器',
        'Enter command (e.g., git, blaze)...': '输入命令（例如：git、blaze）…',
        'Type absolute path or navigate folders...': '输入绝对路径或浏览文件夹…',
        'Clear search (Esc)': '清除搜索 (Esc)',
        'All Files': '所有文件',
        'Sign out of this server?': '退出此服务器？',
        'Command is required': '命令为必填项',
        'Configuration saved successfully!': '配置保存成功！',
        'Hook with this name already exists': '已存在同名 Hook',
        'Are you sure you want to delete this handler?': '确定要删除此处理器吗？',
        'Are you sure you want to delete this hook card?': '确定要删除此 Hook 卡片吗？',
        'Delete MCP Server': '删除 MCP 服务器',
        'Delete Skill': '删除技能',
        'Delete Task': '删除任务',
        'Describe a plugin and the agent builds it': '描述一个插件，智能体将为您构建它',
        'Skills & rules settings': '技能与规则设置',
        'This plugin enables the following commands. Type one in the prompt to use it.': '此插件提供以下命令。在输入框中键入命令即可使用。',
        'Delegated to by the model. Not invocable directly.': '由模型委托调用。不可直接手动调用。',
        'Extra tools the model can call.': '模型可以调用的额外工具。',
        'Run automatically on the events they name.': '根据命名的事件自动触发运行。',
        'Configure the default width of markdown artifacts.': '配置 Markdown 交付件的默认宽度。',
        'Display and preserve intermediate thinking steps.': '显示并保留思考过程步骤。',
        'Read Files': '读取文件',
        'Write Files': '写入文件',
        'Issue numbers': 'Issue 编号',
        'Issue actions': 'Issue 操作',
        'Pull request numbers': '拉取请求编号',
        'Pull request actions': '拉取请求操作',
        'Branch names': '分支名称',
        'Branch actions': '分支操作',
        'No workspace restrictions or access requested.': '未请求工作区限制或访问权限。',
        'No special access grants requested.': '未请求特殊访问授权。',
        'The agent auto-executes commands matched by an allow list entry.': '智能体会自动执行与允许列表条目匹配的命令。',
        'The agent asks for permission before executing commands matched by a deny list entry.': '智能体在执行与拒绝列表条目匹配的命令前会请求许可。',
        'Run terminal commands with sandbox restrictions.': '在沙箱限制下运行终端命令。',
        'Refresh gcert credentials': '刷新 gcert 凭据',
        'Continue your work from another device with Remote Control. Scan the QR code or open the link below.': '使用远程控制从其他设备继续工作。请扫描下方二维码或打开链接。',
        'Loading media...': '正在加载媒体...',
        'Loading recommendations...': '正在加载推荐...',
        'Enabling...': '正在启用...',
        'Resolving...': '正在解析...',
        'Loading plugin...': '正在加载插件...',
        'Removing...': '正在移除...',
        'Committing...': '正在提交...',
        'Amending...': '正在修改提交...',
        'Pushing...': '正在推送...',
        'Skipping...': '正在跳过...',
        'Loading plugins...': '正在加载插件...',
        'Submitting...': '正在提交...',
        'Loading licenses...': '正在加载许可证...',
        'Refreshing...': '正在刷新...',
        'Loading hooks...': '正在加载 Hook...',
        'Creating terminal...': '正在创建终端...',
        'Thinking...': '正在思考...',
        'Checking...': '正在检查...',
        'Loading worktrees...': '正在加载工作树...',
        'Creating environment...': '正在创建环境...',
        'Finalizing transcription...': '正在完成转写...',
        'Initializing...': '正在初始化...',
        'Loading logs...': '正在加载日志...',
        'Loading events...': '正在加载事件...',
        'Loading trajectory...': '正在加载轨迹...',
        'Loading instances...': '正在加载实例...',
        'Streaming Generation': '流式生成',
        'Tool Call Generation': '工具调用生成',
        'Queue Wait': '排队等待',
        'Canceled bookmark of': '已取消书签',
        'Canceled edit to': '已取消编辑',
        'Canceled creation of': '已取消创建',
        'Canceled removal of bookmark': '已取消移除书签',
        'Canceled deletion of': '已取消删除',
        'Added to allowlist': '已添加到允许列表',
        'Add to allowlist': '添加到允许列表',
        'Copy prompt': '复制提示词',
        'Copy code': '复制代码',
        'Bookmarked': '已添加书签',
        'Accepted': '已接受',
        'Rejected': '已拒绝',
        'Executing': '正在执行',
        'Executed': '已执行',
        'Recommended Skills': '推荐技能',
        'Multi-select': '多选',
        'Decline': '拒绝',
        'Go to': '前往',
        'Debug Mode': '调试模式',
        'Send Feedback': '发送反馈',
        'Restart Main Language Server': '重启主语言服务',
        'Same Project': '同一项目',
        'Standalone Conversations': '独立会话',
        'No custom agents yet.': '暂无自定义智能体。',
        'True changes vs the parent workspace': '相对于父工作区的真实更改',
        'Tokens:': 'Token 数：',
        'Source:': '来源：',
        'Title:': '标题：',
        'Command:': '命令：',
        'Timeout:': '超时：',
        'ID:': 'ID：',
        'Matcher:': '匹配器：',
        'Failed target:': '失败目标：',
        'No quota information available.': '无可用配额信息。',
        'Are you sure you want to mark 1 conversation as read? This action cannot be undone.': '确定要将 1 个会话标记为已读吗？此操作无法撤销。',
    };

    for (const [source, translated] of Object.entries(expected)) {
        assert.equal(dictionary[source], translated, `missing dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), translated, source);
        assert.equal(translateAttribute(source), translated, source);
    }

    assert.equal(translateTextNode('Are you sure you want to mark all 5 conversations as read? This action cannot be undone.'), '确定要将全部 5 个会话标记为已读吗？此操作无法撤销。');
    assert.equal(translateTextNode('Clicking in Browser'), '正在浏览器中点击');
    assert.equal(translateTextNode('Clicked in Browser'), '已在浏览器中点击');
    assert.equal(translateTextNode('Typing into Browser'), '正在浏览器中输入');
    assert.equal(translateTextNode('Typed into Browser'), '已在浏览器中输入');
    assert.equal(translateTextNode('Scrolling up in Browser'), '正在浏览器中向上滚动');
    assert.equal(translateTextNode('Scrolling down in Browser'), '正在浏览器中向下滚动');
    assert.equal(translateTextNode('Scrolled in Browser'), '已在浏览器中滚动');
    assert.equal(translateTextNode('Clicking element "#login"'), '正在点击元素 "#login"');
    assert.equal(translateTextNode('Clicked element ".submit-btn"'), '已点击元素 ".submit-btn"');
    assert.equal(translateTextNode('Unknown browser operation fallback'), 'Unknown browser operation fallback');
});

test('covers Antigravity 2.13.0 third-party audit findings (Google Drive, Worktree, Sandbox, Wizard, Viewer)', () => {
    const expected = {
        // common.02
        'Checking agent Google Drive access...': '正在检查智能体对 Google 云端硬盘的访问权限...',
        'Connecting to language server...': '正在连接到语言服务器...',
        'Loading token usage...': '正在加载 Token 使用情况...',
        'Loading workspace customizations...': '正在加载工作区自定义项...',
        'Creating Sidecar': '正在创建 Sidecar',
        'Creating Chat Bot': '正在创建聊天机器人',
        'Creating Cloud Project': '正在创建云项目',
        'Creating a Project': '正在创建项目',
        'Installing Chat Bot': '正在安装聊天机器人',
        'Agent finished': '智能体已完成',

        // page_settings.06
        'Google Drive': 'Google 云端硬盘',
        'Google Drive Access': 'Google 云端硬盘访问权限',
        'Grant the agent access to interact with your Google Drive documents.': '授予智能体访问您的 Google 云端硬盘文档的权限。',
        'Configure Google Drive access permissions.': '配置 Google 云端硬盘访问权限。',
        'Manage Google Drive access permissions.': '管理 Google 云端硬盘访问权限。',
        'Login to give your agent access to Google Drive': '登录以授予智能体对 Google 云端硬盘的访问权限',
        'The agent can read and edit your Google Drive documents. The agent will only access documents you grant access to.': '智能体可以读取和编辑您的 Google 云端硬盘文档。智能体只会访问您授予权限的文档。',
        'The agent can read and edit your Google Drive documents. The agent will only access documents that you explicitly grant Permission for.': '智能体可以读取和编辑您的 Google 云端硬盘文档。智能体只会访问您明确授予权限的文档。',
        'The associated worktree will also be deleted.': '关联的工作树也将被删除。',
        'Worktrees are not available for this project': '工作树不适用于此项目',
        'Previous Worktrees': '历史工作树',
        'Search past worktrees...': '搜索历史工作树…',
        'Use the environment selector in the input toolbar to switch between folders and your project worktrees.': '使用输入工具栏中的环境选择器在文件夹与项目工作树之间切换。',

        // page_settings.03
        'Run (unsandboxed)': '运行（非沙箱）',
        'When enabled, terminal commands run with sandbox restrictions.': '启用后，终端命令将在沙箱限制下运行。',
        'Commands the agent can run outside the sandbox.': '智能体可在沙箱外部运行的命令。',
        'Every terminal command requires approval.': '每个终端命令都需要批准。',
        'Agents run in a secure sandbox that restricts access to external resources outside of your trusted folders.': '智能体在安全的沙箱中运行，限制对受信任文件夹外部资源的访问。',
        'Agent asks for permission before executing commands matched by a deny list entry.': '智能体在执行与拒绝列表条目匹配的命令前会请求许可。',
        'Agent auto-executes commands matched by an allow list entry.': '智能体会自动执行与允许列表条目匹配的命令。',
        'Agent will always ask to review in strict mode.': '在严格模式下，智能体将始终要求审查。',
        'Agent cannot modify files outside of the workspace in strict mode.': '严格模式下，智能体无法修改工作区之外的文件。',
        'Terminal commands always require review and the agent cannot access files outside of its given workspaces.': '终端命令始终需要审查，且智能体无法访问其指定工作区之外的文件。',
        'Ask for permission for sensitive operations.': '对敏感操作请求许可。',
        'Agent security mode': '智能体安全模式',
        'Advanced Command Access': '高级命令访问',
        'Advanced File Access': '高级文件访问',
        'Advanced Web Access': '高级网络访问',
        'Paths the agent can modify.': '智能体可以修改的路径。',
        'Paths the agent can read.': '智能体可以读取的路径。',
        'Terminal commands the agent can execute.': '智能体可以执行的终端命令。',
        'URLs the agent can actuate on using the browser.': '智能体可以在浏览器中操作的 URL。',
        'URLs the agent can read or open in the browser.': '智能体可以在浏览器中读取或打开的 URL。',
        "When enabled, Agent will use IDE's shell integration to detect and report terminal command execution.": "启用后，智能体将使用 IDE 的 Shell 集成来检测并上报终端命令执行情况。",
        'When enabled, the agent will include default customizations, including default skills.': '启用后，智能体将包含默认自定义项，包括默认技能。',
        'When enabled, Agent will show browser notifications when user action is needed or execution finishes.': '启用后，当需要用户操作或执行完成时，智能体将显示浏览器通知。',
        'Use my conversation history to tell me which skills and plugins would be helpful for me.': '根据我的会话历史记录推荐对我有所帮助的技能和插件。',
        'Hook will only trigger if the tool name matches run_command or view_file.': '只有当工具名称匹配 run_command 或 view_file 时，Hook 才会触发。',
        'Hook will only trigger if the tool name matches run_command.': '只有当工具名称匹配 run_command 时，Hook 才会触发。',
        'Hook will only trigger if the tool name starts with browser_.': '只有当工具名称以 browser_ 开头时，Hook 才会触发。',

        // common.08
        'Run in a new worktree': '在新工作树中运行',
        'Run in your current workspace': '在当前工作区中运行',
        'Create a Project': '创建项目',
        'Create a new project. You can add folders to it now or later.': '创建新项目。您现在或稍后可以向其添加文件夹。',
        'Create project from scratch': '从头创建项目',
        'Get started by creating your first project.': '从创建您的第一个项目开始。',
        'Getting started with a Project': '开始使用项目',
        'Import AI Studio Project': '导入 AI Studio 项目',
        'New Workspace': '新建工作区',
        'Generate Workspace': '生成工作区',
        'Unknown Project': '未知项目',
        'Unknown Workspace': '未知工作区',
        'Workspace Mismatch': '工作区不匹配',
        'Project Detected': '检测到项目',
        'Project picker': '项目选择器',
        'Command picker': '命令选择器',
        'Enter directory path...': '输入目录路径…',
        'Enter nickname...': '输入昵称…',
        'No project selected': '未选择项目',
        'No project selected or project management not available.': '未选择项目或项目管理不可用。',

        // common.03
        'Close Auxiliary Pane': '关闭辅助面板',
        'Send Queued Message': '发送排队消息',
        'Switch conversation': '切换会话',
        'Merge Strategy:': '合并策略：',
        'Merge with Conflicts': '带冲突合并',
        'Open Setup Window': '打开设置窗口',
        'Open in Hub': '在 Hub 中打开',
        'Clear search': '清除搜索',
        'Clear & concise': '清晰简练',
        'Log in to use the agent': '登录以使用智能体',
        'Paste auth code': '粘贴授权码',
        'Paste code here': '在此处粘贴代码',
        'Reset to preset': '重置为预设',
        'Dismiss side question': '关闭旁支问题',
        'Generate personalized rules': '生成个性化规则',
        'Enable Notifications for Agent': '为智能体启用通知',
        'Manage Hooks': '管理 Hook',
        'Manage Skills': '管理技能',
        'Configure agent hooks': '配置智能体 Hook',
        'Agent Team': '智能体团队',
        'Step Type': '步骤类型',
        'Agent Script': '智能体脚本',
        'No Model Selected': '未选择模型',
        'Prompt too simple': '提示词过于简单',
        'Dismiss error': '忽略错误',
        'Sign in to use': '登录以使用',
        'To use the agent, please login': '要使用智能体，请登录',
        'Send feedback as': '以该身份发送反馈：',

        // common.04
        'Source Control': '源代码管理',
        'Default Branch': '默认分支',
        'Directory Viewer': '目录查看器',
        'File Viewer': '文件查看器',
        'Virtual File Viewer': '虚拟文件查看器',
        'Screen Recording': '屏幕录制',

        // common.06
        'Google Drive integration not available': 'Google 云端硬盘集成不可用',
        "You can't create new projects in Remote Control mode.": '在远程控制模式下无法创建新项目。',
        'You cannot modify Remote Control settings from Remote Control. Please modify these settings on your local application.': '无法通过远程控制修改远程控制设置。请在本地应用中修改这些设置。',
        'Error fetching MCP prompt': '获取 MCP 提示词失败',
        'MCP Servers Disabled': 'MCP 服务器已禁用',
        'Failed to download Firebase skill.': '下载 Firebase 技能失败。',
        'This project uses Firebase. Do you want to download the Firebase skill?': '此项目使用 Firebase。是否要下载 Firebase 技能？',
        'Failed to check auth status': '检查认证状态失败',
        'Failed to resolve folder': '解析文件夹失败',
        'Authorization Required': '需要授权',
        'Avatar URL': '头像 URL',
        'Bot Name': 'Bot 名称',
        'Enter avatar URL (optional)': '输入头像 URL（可选）',
        'Enter bot name (optional)': '输入 Bot 名称（可选）',
        'Screenshot must be under 10 MB': '屏幕截图大小必须小于 10 MB',
        'MB limit': 'MB 限制',
        'Web (desktop, remote control)': 'Web（桌面，远程控制）',
        'Web (mobile, remote control)': 'Web（移动，远程控制）',
        "AI Credits are used when you've exceeded your model quota. Keep track of your current AI Credits in the": '当超出模型配额时将使用 AI 积分。您可以在此处追踪当前的 AI 积分：',
    };

    for (const [source, translated] of Object.entries(expected)) {
        assert.equal(dictionary[source], translated, `missing dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), translated, source);
        assert.equal(translateAttribute(source), translated, source);
    }

    // 动态正则测试
    assert.equal(translateTextNode('Failed to fetch branches for project my-repo'), '获取项目 my-repo 的分支失败');
    assert.equal(translateTextNode('Failed to refetch project my-repo'), '重新获取项目 my-repo 失败');
    assert.equal(translateTextNode('Failed to fetch file: /path/to/file.js'), '获取文件失败: /path/to/file.js');
    assert.equal(translateTextNode('Failed to read file /path/to/file.js'), '读取文件失败: /path/to/file.js');
    assert.equal(translateTextNode('Failed to save project settings: EACCES'), '保存项目设置失败: EACCES');
    assert.equal(translateTextNode('Failed to fetch available MCP servers: timeout'), '获取可用 MCP 服务器失败: timeout');
    assert.equal(translateTextNode('Failed to fetch skills paths: not found'), '获取技能路径失败: not found');
    assert.equal(translateTextNode('Failed to load skills paths: not found'), '加载技能路径失败: not found');
    assert.equal(translateTextNode('Failed to fetch turn diff: network error'), '获取轮次差异失败: network error');
    assert.equal(translateTextNode('Failed to read projects: empty'), '读取项目列表失败: empty');
    assert.equal(translateTextNode('Upload error: file too large'), '上传错误: file too large');
    assert.equal(translateTextNode('Skills Configuration Error: invalid json'), '技能配置错误: invalid json');
    assert.equal(translateTextNode('Total media size exceeds 25 MB limit'), '媒体总大小超过 25 MB 限制');
    assert.equal(translateTextNode('3 options. Agent settings and permissions can be further customized below.'), '3 个选项。智能体设置与权限可在下方进一步自定义。');
    assert.equal(translateTextNode('In addition to the custom skills folder, /custom/skills'), '除自定义技能文件夹之外，/custom/skills');
});

test('covers Antigravity 2.13.0 round2 audit findings (connection, prefixes, subagent, settings)', () => {
    const expected = {
        // common.02
        'Setting up new context...': '正在建立新上下文...',

        // common.06
        'Lost connection to the language server. Agent features may not work.': '与语言服务器断开连接。智能体功能可能无法正常工作。',
        'Lost connection to the remote instance. Please wait a minute or refresh the page.': '与远程实例断开连接。请稍候片刻或刷新页面。',
        'Auto-dismissed due to conversation switching': '因切换会话自动关闭',
        'Setup may take over 5 minutes. Please keep this screen open during setup.': '设置可能需要 5 分钟以上。设置期间请保持此页面处于打开状态。',
        'Cannot send message to subagent.': '无法向子智能体发送消息。',
        "The conversation's workspace does not match the current workspace.": '该会话的工作区与当前工作区不匹配。',
        'Customization token budget exceeded. Large customizations will be truncated.': '超出自定义项 Token 预算。超大自定义项将被截断。',
        'AI Credits Used to Generate Response': '用于生成回复的 AI 积分',
        'Max tokens until compaction info': '压缩前最大 Token 数说明',
        'Web (desktop)': 'Web（桌面）',
        'Web (mobile)': 'Web（移动）',

        // common.03
        'Generate rules': '生成规则',
        'Subagent Overview': '子智能体概览',
        'Sidecar View': 'Sidecar 视图',
        'Safe Merge': '安全合并',
        'Unknown Environment': '未知环境',
        'Unknown Server': '未知服务器',

        // common.08
        'No projects found': '未找到项目',

        // page_settings.01
        'Configure editor-specific behaviors and shortcuts.': '配置特定于编辑器的行为和快捷键。',
        'Configure tab completion, suggestions, and navigation behavior.': '配置 Tab 补全、建议和导航行为。',

        // page_settings.02
        'There are no customizations enabled.': '未启用任何自定义项。',
        'Configure your content sources or your generated CSS will be missing styles.': '配置您的内容源，否则生成的 CSS 将缺失样式。',

        // page_settings.03
        'Agent Security Settings': '智能体安全设置',
        'Agent Host Address': '智能体主机地址',
        'Allows the agent to access files outside of your current workspace.': '允许智能体访问当前工作区外部的文件。',
        'A Gemini-powered security agent decides if commands should be auto-approved.': '由 Gemini 驱动的安全智能体决定命令是否应自动批准。',

        // page_settings.04
        'To configure browser control, please open the machine to enable and configure browser.': '要配置浏览器控制，请打开目标机器以启用并配置浏览器。',

        // page_settings.05
        'Manage your notification preferences.': '管理您的通知偏好设置。',

        // page_settings.08
        'Add an MCP server above or add a custom one via the MCP Config.': '在上方添加 MCP 服务器，或通过 MCP 配置文件添加自定义服务器。',
        'If enabled, you can manage your conversations from the companion website.': '启用后，您可以在配套网站上管理您的会话。',
        'Open SSH connection in setup window. When finished, you will be able to select the workspace in the sidebar.': '在设置窗口中打开 SSH 连接。完成后，您将能够在侧边栏中选择该工作区。',
    };

    for (const [source, translated] of Object.entries(expected)) {
        assert.equal(dictionary[source], translated, `missing dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), translated, source);
        assert.equal(translateAttribute(source), translated, source);
    }

    // 动态错误与连接断开断言
    assert.equal(translateTextNode('Failed to stat file /path/to/stat.txt'), '无法获取文件状态: /path/to/stat.txt');
    assert.equal(translateTextNode('Failed to build code block, falling back to plaintext: markdown error'), '构建代码块失败，回退为纯文本: markdown error');
    assert.equal(translateTextNode('Attachment error: file too large'), '附件错误: file too large');
    assert.equal(translateTextNode('MCP error: connection refused'), 'MCP 错误: connection refused');
    assert.equal(translateTextNode('No MCP servers found for "github"'), '未找到匹配“github”的 MCP 服务器');
    assert.equal(translateTextNode('Successfully imported project: my-ai-project'), '成功导入项目: my-ai-project');
    assert.equal(translateTextNode('Error checking microphone availability: Permission denied'), '检查麦克风可用性时出错: Permission denied');
    assert.equal(translateTextNode('There was an error with your authentication. To log in, click '), '您的身份验证出错。如需登录，请点击 ');
});

test('covers exhausted quota, credits deficit, and rate limit notification findings', () => {
    // 静态词条
    const staticEntries = {
        'Select another model': '选择其他模型',
        'Your AI credits balance is too low to continue.': '您的 AI 额度余额过低，无法继续。',
        'Too many requests, please try again in a bit!': '请求过于频繁，请稍后再试！',
        'Verification required': '需要身份验证',
        'Complete verification': '完成验证',
        'Please verify your account to continue using': '请验证您的账号以继续使用',
        'troubleshooting guide': '排错指南',
    };

    for (const [source, expected] of Object.entries(staticEntries)) {
        assert.equal(dictionary[source], expected, `missing dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), expected, `translateTextNode: ${source}`);
    }

    // 复合配额与额度不足动态长句翻译
    assert.equal(
        translateTextNode("Your plan's baseline quota will refresh on 2026/9/14 15:30:00. To continue using this model now, enable AI Credit overages."),
        '您的计划基准配额将在 2026/9/14 15:30:00 刷新。若要立即继续使用此模型，请启用 AI 额度超量使用。',
    );
    assert.equal(
        translateTextNode("You need at least 50 AI Credits to send messages. To continue using this model now, purchase more AI Credits. Your plan's baseline quota will refresh on 2026/9/14 15:30:00."),
        '您需要至少 50 个 AI 额度才能发送消息。若要立即继续使用此模型，请购买更多 AI 额度。您的计划基准配额将在 2026/9/14 15:30:00 刷新。',
    );
    assert.equal(
        translateTextNode("You need at least 50 AI Credits to send messages. To continue using Claude 3.7 Sonnet now, purchase more AI Credits. Your plan's baseline quota will refresh on 2026/9/14 15:30:00."),
        '您需要至少 50 个 AI 额度才能发送消息。若要立即继续使用 Claude 3.7 Sonnet，请购买更多 AI 额度。您的计划基准配额将在 2026/9/14 15:30:00 刷新。',
    );
    assert.equal(
        translateTextNode("You need more AI Credits to send messages. To continue using this model now, purchase more AI Credits."),
        '您需要更多 AI 额度才能发送消息。若要立即继续使用此模型，请购买更多 AI 额度。',
    );
    assert.equal(
        translateTextNode("Your plan's baseline quota will refresh on 2026/9/14 15:30:00. To continue using this model now, enable AI Credit overages. Upgrade to Pro for more quota."),
        '您的计划基准配额将在 2026/9/14 15:30:00 刷新。若要立即继续使用此模型，请启用 AI 额度超量使用。升级到 Pro 获取更多配额。',
    );
});

test('covers Antigravity 2.14.0 UI additions (groups, permissions, queued messages, side questions, quota countdown, license)', () => {
    // 1. 2.14.0 静态词典检查
    const staticEntries = {
        'Inherit Global': '继承全局设置',
        'Global Permissions': '全局权限',
        'Inherits your Global Permissions when working in this project.': '在此项目中工作时继承您的全局权限。',
        'Automations do not inherit Global Permissions.': '自动化任务不会继承全局权限。',
        'Permission Settings': '权限设置',
        'Move to Group': '移动到分组',
        'New Group': '新建分组',
        'Create Group': '创建分组',
        'Rename Group': '重命名分组',
        'Delete Group': '删除分组',
        'Group Actions': '分组操作',
        'Remove from Group': '从分组中移除',
        'Group name': '分组名称',
        'A group with this name already exists.': '已存在同名的分组。',
        'No groups yet': '暂无分组',
        'Sidebar grouped by workspace': '侧边栏已按工作区组织',
        'Sidebar grouped by project': '侧边栏已按项目组织',
        'Updated sidebar grouping': '已更新侧边栏分组',
        'Select your license': '选择您的许可证',
        'No License Found': '未找到许可证',
        'Verify that these licenses were provided by your administrator and that you trust the project ID before proceeding. Account activity and data may be logged by your organization.': '在继续之前，请确认这些许可证是由您的管理员提供的，并且您信任该项目 ID。您的组织可能会记录账户活动和数据。',
        'No Gemini Enterprise license was found for this project and location.': '在此项目和位置下未找到 Gemini Enterprise 许可证。',
        'Location:': '位置：',
        'Open Preview': '打开预览',
        "Opens in the in-app preview pane. Some sites don't support iframe embedding and may not load.": '在应用内预览面板中打开。部分网站不支持 iframe 嵌入，可能无法加载。',
        'Resize side question panel': '调整附加提问面板大小',
        'Previous side question': '上一个附加提问',
        'Previous question': '上一个问题',
        'Next side question': '下一个附加提问',
        'Next question': '下一个问题',
        'Delete side question': '删除附加提问',
        'Minimize side question': '最小化附加提问',
        'Side question answered.': '附加提问已回答。',
        'Queued message loaded into editor': '排队消息已载入编辑器',
        'Queued message sent': '排队消息已发送',
        'Failed to send queued message': '发送排队消息失败',
        'Queued message deleted': '排队消息已删除',
    };

    for (const [source, expected] of Object.entries(staticEntries)) {
        assert.equal(dictionary[source], expected, `missing dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), expected, `translateTextNode: ${source}`);
        assert.equal(translateAttribute(source), expected, `translateAttribute: ${source}`);
    }

    assert.equal(translateTextNode('Location: '), '位置：');

    // 2. 2.14.0 模型选择器配额紧凑倒计时
    assert.equal(translateTextNode('Resets in <1m'), '< 1 分钟后重置');
    assert.equal(translateTextNode('Resets in 2d'), '2 天后重置');
    assert.equal(translateTextNode('Resets in 3d 5h'), '3 天 5 小时后重置');
    assert.equal(translateTextNode('Resets in 4h 30m'), '4 小时 30 分钟后重置');
    assert.equal(translateTextNode('Resets in 15m'), '15 分钟后重置');

    // 3. 2.14.0 附加提问工具栏数量与失败提示
    assert.equal(translateTextNode('1 Side Question'), '1 个附加提问');
    assert.equal(translateTextNode('2 Side Questions'), '2 个附加提问');
    assert.equal(translateTextNode('View 1 side question'), '查看 1 个附加提问');
    assert.equal(translateTextNode('View 3 side questions'), '查看 3 个附加提问');
    assert.equal(translateTextNode('Side question failed: Context deadline exceeded'), '附加提问失败: Context deadline exceeded');

    // 4. 2.14.0 排队消息朗读与带标签按钮
    assert.equal(
        translateTextNode('Message queued. Sends after agent finishes working. Actions available: Send Now, Edit, Delete.'),
        '消息已排队。将在智能体完成工作后发送。可用操作：立即发送、编辑、删除。',
    );
    assert.equal(
        translateTextNode('Message queued. 3 messages in queue. Sends after agent finishes working. Actions available: Send Now, Edit, Delete.'),
        '消息已排队。队列中有 3 条消息。将在智能体完成工作后发送。可用操作：立即发送、编辑、删除。',
    );
    assert.equal(translateTextNode('Send now: Run tests'), '立即发送: Run tests');
    assert.equal(translateTextNode('Edit: Update docs'), '编辑: Update docs');
    assert.equal(translateTextNode('Delete: Draft message'), '删除: Draft message');
    assert.equal(translateAttribute('Send now: Run tests'), '立即发送: Run tests');

    // 5. 2.14.0 命令面板动态会话分组
    assert.equal(translateTextNode('Move to Group: Backend Tasks'), '移动到分组: Backend Tasks');
    assert.equal(translateAttribute('Move to Group: Backend Tasks'), '移动到分组: Backend Tasks');
});

test('covers Antigravity 2.15.0 screenshot gaps (scheduled Flash footer, Show Less, appearance Contrast/Strong)', () => {
    const staticEntries = {
        'Show Less': '收起',
        'Show less': '收起',
        'Show More': '显示更多',
        'Show more': '显示更多',
        'Contrast': '对比度',
        'Strong': '增强',
        'All scheduled tasks run as Flash.': '所有计划任务均以 Flash 模型运行。',
        'All tasks run as Flash.': '所有任务均以 Flash 模型运行。',
    };
    for (const [source, expected] of Object.entries(staticEntries)) {
        assert.equal(dictionary[source], expected, `missing dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), expected, `translateTextNode: ${source}`);
        assert.equal(translateAttribute(source), expected, `translateAttribute: ${source}`);
    }

    // Model-name family and split-prefix fallbacks (exact Flash key already covered above).
    assert.equal(
        translateTextNode('All scheduled tasks run as Gemini 3 Flash.'),
        '所有计划任务均以 Gemini 3 Flash 模型运行。',
    );
    assert.equal(
        translateTextNode('All tasks run as Gemini Flash.'),
        '所有任务均以 Gemini Flash 模型运行。',
    );
    assert.equal(
        translateTextNode('All scheduled tasks run as '),
        '所有计划任务均以 ',
    );
    assert.equal(
        translateTextNode('All scheduled tasks run as Flash'),
        '所有计划任务均以 Flash 模型运行。',
    );
    assert.equal(translateTextNode('See less'), '收起');
    assert.equal(translateTextNode('Not in Project'), '不在项目中');
    assert.equal(translateTextNode('Default'), '默认');
});

test('covers additional Antigravity 2.15 product UI gaps found in cache/dist audit', () => {
    const staticEntries = {
        'See more': '查看更多',
        'Scheduled Task': '计划任务',
        'Upload error': '上传错误',
        'Project Agent': '项目智能体',
        'Best-of-N': 'N 选优模式',
        'best-of-N': 'N 选优模式',
        'Cannot start best-of-N mode while the agent is running': '智能体运行时无法启动 N 选优模式。',
        'Create CitC Workspace': '创建 CitC 工作区',
        'Select CitC Workspace': '选择 CitC 工作区',
        'Create ABFS Workspace (Alpha)': '创建 ABFS 工作区（Alpha）',
        'Create Cog Workspace': '创建 Cog 工作区',
        'CitC Settings': 'CitC 设置',
        'Google3 projects are being deprecated. Select a CitC workspace instead.': 'Google3 项目正在弃用。请选择 CitC 工作区。',
        'Workspace File Explorer': '工作区文件浏览器',
        'Other Projects': '其他项目',
        'Project Folders': '项目文件夹',
        'Set Project Name': '设置项目名称',
        'Successfully imported project': '项目导入成功',
        'Some subagents are still running.': '仍有部分子智能体在运行。',
        'No update service found': '未找到更新服务',
        'Checking for update': '正在检查更新',
        'Update downloaded': '更新已下载',
        'Failed to check for updates': '检查更新失败',
        'Download updates automatically in the background.': '在后台自动下载更新。',
        'Confirming this undo action will make the following changes': '确认此撤销操作将进行以下更改',
        'Run in a new git worktree': '在新的 git 工作树中运行',
        'New Preview': '新建预览',
        'No models are available for your current project or account. Please check your permissions and try again.': '当前项目或账号没有可用模型。请检查权限后重试。',
    };
    for (const [source, expected] of Object.entries(staticEntries)) {
        assert.equal(dictionary[source], expected, `missing dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), expected, `translateTextNode: ${source}`);
        assert.equal(translateAttribute(source), expected, `translateAttribute: ${source}`);
    }

    // Ensure inverted-index and theme-color noise stays untranslated.
    assert.equal(
        translateTextNode('Permissions;Appearance;Notifications;Models;Customizations;Browser'),
        'Permissions;Appearance;Notifications;Models;Customizations;Browser',
    );
});

test('covers scheduled-task dropdown labels and blocks mixed CJK/English leftovers', () => {
    const staticEntries = {
        'Hourly': '每小时',
        'Weekly': '每周',
        'Daily': '每天',
        'Monthly': '每月',
        'Every hour': '每小时',
        'Every day': '每天',
        'Every week': '每周',
        'Custom': '自定义',
        'Default': '默认',
    };
    for (const [source, expected] of Object.entries(staticEntries)) {
        assert.equal(dictionary[source], expected, `missing dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), expected, `translateTextNode: ${source}`);
    }
    assert.equal(dictionary.Custom !== '自定义 (Custom)', true);
    assert.equal(translateTextNode('Learn more about Custom'), '了解更多关于 自定义 的信息');
    assert.equal(translateTextNode('All scheduled tasks run as Flash.'), '所有计划任务均以 Flash 模型运行。');
    assert.equal(translateTextNode('All 计划任务s run as Flash.'), '所有计划任务均以 Flash 模型运行。');
    assert.equal(translateTextNode('All scheduled task run as Flash.'), '所有计划任务均以 Flash 模型运行。');

    // Attribute path must recover the same mixed leftovers (title/aria-label/placeholder).
    assert.equal(translateAttribute('All scheduled tasks run as Flash.'), '所有计划任务均以 Flash 模型运行。');
    assert.equal(translateAttribute('All 计划任务s run as Flash.'), '所有计划任务均以 Flash 模型运行。');
    assert.equal(translateAttribute('All scheduled tasks run as Gemini 3 Flash.'), '所有计划任务均以 Gemini 3 Flash 模型运行。');
    assert.equal(translateAttribute('All 计划任务s run as Gemini 3 Flash.'), '所有计划任务均以 Gemini 3 Flash 模型运行。');
    assert.equal(translateAttribute('计划任务s run as Flash.'), '所有计划任务均以 Flash 模型运行。');
    assert.equal(translateAttribute('All tasks run as Flash.'), '所有任务均以 Flash 模型运行。');
    assert.equal(translateTextNode('All 计划任务s run as Gemini 3 Flash.'), '所有计划任务均以 Gemini 3 Flash 模型运行。');

    // React 2.19 splits the footer as "All " + label + "s run as Flash." Concatenation must stay natural Chinese.
    const splitScheduled = translateSplitTextNodes(['All ', 'Scheduled Task', 's run as Flash.']);
    assert.equal(splitScheduled.join(''), '所有计划任务均以 Flash 模型运行。', JSON.stringify(splitScheduled));
    const splitTask = translateSplitTextNodes(['All ', 'task', 's run as Flash.']);
    assert.equal(splitTask.join(''), '所有任务均以 Flash 模型运行。', JSON.stringify(splitTask));
    const splitAutomation = translateSplitTextNodes(['All ', 'Automation', 's run as Flash.']);
    assert.equal(splitAutomation.join(''), '所有自动化均以 Flash 模型运行。', JSON.stringify(splitAutomation));
});

test('covers Antigravity 2.19.1 changelog strings (PDF export, conversation-only undo, fork tooltips)', () => {
    const staticEntries = {
        'Export as PDF': '导出为 PDF',
        'Download PDF': '下载 PDF',
        'Saved!': '已保存！',
        'Revert file changes': '还原文件更改',
        'Only the conversation will be rewound; your files will be left as-is.': '仅回退会话；您的文件将保持原样。',
        'Rewinds the conversation only. Files in this workspace stay as they are now.': '仅回退会话。此工作区中的文件保持现状。',
        'Cannot revert this message': '无法撤销此消息',
        'Cannot revert messages with artifact comments': '无法撤销带交付件评论的消息',
        'Create fork in current workspace': '在当前工作区创建分支副本',
        'Create fork in shared workspace': '在共享工作区创建分支副本',
        'Create fork in new workspace': '在新工作区创建分支副本',
        // Conversation & context menu actions
        'Undo To Here': '撤销至此处',
        'Move to New Group': '移动到新分组',
        'Remove from Group': '从分组中移除',
        'Pin This Conversation': '固定此会话',
        'Unpin This Conversation': '取消固定此会话',
        'Rename This Conversation': '重命名此会话',
        'Open Trajectory Debug View': '打开轨迹调试视图',
        'Copy Conversation ID': '复制会话 ID',
        'Copy Trajectory ID': '复制轨迹 ID',
        // Git Commit / Amend dropdown menu
        'Amend': '修改提交',
        'No changes to amend': '无可修改的更改',
        'No commit to amend': '无可修改的提交',
        'Resolve conflicts first': '请先解决冲突',
        'No remote configured': '未配置远程仓库',
        'No commits to push': '没有可推送的提交',
        'Not on a branch': '不在分支上',
        'Amend staged changes into the current commit': '将已暂存的更改合并到当前提交',
        'Stage and amend all changes into the current commit': '暂存所有更改并合并到当前提交',
        'Stage and commit all changes': '暂存并提交所有更改',
        'Amend succeeded': '修改提交成功',
        'Failed to Amend': '修改提交失败',
        'Failed to Commit': '提交失败',
        'Failed to Push': '推送失败',
        'Include unstaged changes': '包含未暂存的更改',
        'Edit comment': '编辑评论',
        'Delete comment': '删除评论',
        'Save Comment': '保存评论',
        // Permission presets and descriptions
        'Run all commands without restrictions.': '无限制地运行所有命令。',
        'Security agent decides if commands run.': '由安全智能体决定是否运行命令。',
        'Automatically decide if commands run.': '自动决定是否运行命令。',
        'Every command requires approval.': '每个命令都需要批准。',
        'Ask before sensitive operations.': '执行敏感操作前询问。',
        'Vetted (Preview)': '受审查 (预览)',
        'Auto (Preview)': '自动 (预览)',
        'Turbo': '极速',
        // PDF navigation, comments, and toolbar
        'Write a comment...': '写评论...',
        'Target text in PDF...': 'PDF 中的目标文本...',
        'Select text in the PDF and click + Add to start commenting.': '在 PDF 中选择文本并点击“+ 添加”开始评论。',
        'No comments yet': '暂无评论',
        'Comments unavailable at this screen size': '当前屏幕尺寸下无法使用评论',
        'Posting...': '正在发布...',
        'Previous Page': '上一页',
        'Next Page': '下一页',
        'Open Search': '打开搜索',
        'Current Page': '当前页',
        'Previous match': '上一处匹配',
        'Next match': '下一处匹配',
        'Clear Search': '清除搜索',
        'Searching…': '正在搜索…',
        '0 results': '0 个结果',
        'Zoom Level': '缩放级别',
        'Zoom Out': '缩小',
        'Zoom In': '放大',
        'Fit to Width': '适应宽度',
        'Fit to Page': '适应页面',
        'Toggle Thumbnails': '切换缩略图',
        'Show Thumbnail Sidebar': '显示缩略图侧边栏',
        'Hide Thumbnail Sidebar': '隐藏缩略图侧边栏',
        'Enter Fullscreen': '进入全屏',
        'Exit Fullscreen': '退出全屏',
        'Switch to Light Mode': '切换到浅色模式',
        'Switch to Dark Mode': '切换到深色模式',
        'Enable Text Selection': '启用文本选择',
        'Disable Text Selection': '禁用文本选择',
        'More toolbar actions': '更多工具栏操作',
        'Scroll position': '滚动位置',
        'Unable to resolve PDF source URL': '无法解析 PDF 来源 URL',
        // Mermaid lightbox toolbar
        'Zoom out (-)': '缩小 (-)',
        'Reset zoom (0)': '重置缩放 (0)',
        'Zoom in (+)': '放大 (+)',
        'Download SVG': '下载 SVG',
        'Close (Esc)': '关闭 (Esc)',
        'Zoom out': '缩小',
        'Reset zoom': '重置缩放',
        'Zoom in': '放大',
        'Enlarged Mermaid diagram': '放大的 Mermaid 图表',
        'Mermaid diagram': 'Mermaid 图表',
        'Failed to render Mermaid diagram': '渲染 Mermaid 图表失败',
        // Scheduled task & automation modals
        'New Scheduled Task': '新建计划任务',
        'New Automation': '新建自动化',
        'Delete Task': '删除任务',
        'Create with Prompt': '使用提示词创建',
        'Prompt to execute on schedule...': '按计划执行的提示词...',
        'Enter a prompt for the agent to run...': '输入供智能体运行的提示词...',
        'Enter scheduled task name...': '输入计划任务名称...',
        'Enter automation name...': '输入自动化名称...',
        'No scheduled tasks matching your search': '未找到匹配搜索的计划任务',
        'No automations matching your search': '未找到匹配搜索的自动化',
        'No scheduled tasks configured.': '未配置计划任务。',
        'No automations configured.': '未配置自动化。',
        'No plugins configured.': '未配置插件。',
        'Search tasks...': '搜索任务...',
        'Search automations...': '搜索自动化…',
        'Search plugins...': '搜索插件...',
        'You don\'t have any projects created. Please create a project first.': '您尚未创建任何项目。请先创建项目。',
        'No projects created': '未创建项目',
    };
    for (const [source, expected] of Object.entries(staticEntries)) {
        assert.equal(dictionary[source], expected, `missing dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), expected, `translateTextNode: ${source}`);
        assert.equal(translateAttribute(source), expected, `translateAttribute: ${source}`);
    }

    // Dynamic error and composite string tests
    assert.equal(translateTextNode('Unable to load PDF: file not found'), '无法加载 PDF: file not found');
    assert.equal(translateAttribute('Unable to load PDF: NetworkError'), '无法加载 PDF: NetworkError');
    assert.equal(translateTextNode('Failed to fetch PDF: 404 Not Found'), '获取 PDF 失败: 404 Not Found');
    assert.equal(translateTextNode('Failed to render Mermaid diagram: Syntax error in graph'), '渲染 Mermaid 图表失败：Syntax error in graph');
    assert.equal(translateTextNode('Page 3 failed to load'), '第 3 页加载失败');
    assert.equal(translateTextNode('Failed to load page 5: corrupt stream'), '加载第 5 页失败: corrupt stream');

    // Git success notification dynamic tests
    assert.equal(translateTextNode('Pushed 2 commits to origin/dev.'), '已将 2 个提交推送到 origin/dev。');
    assert.equal(translateTextNode('Pushed 2 commits to origin/dev'), '已将 2 个提交推送到 origin/dev。');
    assert.equal(translateNotification('Pushed 2 commits to origin/dev.').title, '已将 2 个提交推送到 origin/dev。');
    assert.equal(translateTextNode('Amended commit on feature/demo.'), '已修改 feature/demo 上的提交。');
    assert.equal(translateTextNode('Pushed to origin/main.'), '已推送到 origin/main。');
    assert.equal(translateTextNode('Committed to master.'), '已提交到 master。');
    assert.equal(translateTextNode('Published feature/foo to origin.'), '已将 feature/foo 发布到 origin。');

    // Activity commands ending in 'v' (dev, env, csv) must not be corrupted
    assert.equal(translateTextNode('Run npm run dev'), '运行 npm run dev');
    assert.notEqual(translateTextNode('Run npm run dev'), '运行 npm run de v');
    assert.equal(translateTextNode('Search env'), '搜索 env');
    assert.notEqual(translateTextNode('Search env'), '搜索 en v');
    assert.equal(translateTextNode('Run npm run dev ∨'), '运行 npm run dev ∨');

    // Collapsed diff lines: more lines / +N more lines (both text node and attributes)
    assert.equal(translateTextNode('+12 more lines'), '+12 行');
    assert.equal(translateTextNode('+ 10 more lines'), '+10 行');
    assert.equal(translateAttribute('+ 10 more lines'), '+10 行');
    assert.equal(translateAttribute('+10 more lines'), '+10 行');
    assert.equal(translateAttribute('+ 1 more line'), '+1 行');
    assert.equal(translateTextNode('12 more lines'), '12 更多行');
    assert.deepEqual(translateSplitTextNodes(['+', '15', ' more', ' ', 'lines']), ['+', '15', '', ' ', '行']);

    // Isolation: Sibling buttons with text "more" inside containers with lines info must not be modified
    for (const siblingText of ['12 lines changed', '+12 more lines']) {
        const button = translateDomFixture({
            siblingText,
            targetTag: 'BUTTON',
            sourceText: 'more',
            sourceTitle: 'more',
        });
        assert.deepEqual(button, { text: 'more', title: 'more' }, siblingText);
    }

    // Anti-mix regression tests: Full English sentences must NOT be partially translated into CJK verb + English tail
    assert.equal(translateTextNode('Run all commands without restrictions.'), '无限制地运行所有命令。');
    assert.notEqual(translateTextNode('Run all commands without restrictions.'), '运行 all commands without restrictions.');
    assert.equal(translateTextNode('Search tasks...'), '搜索任务...');
    assert.notEqual(translateTextNode('Search tasks...'), '搜索 tasks...');
});

test('covers business account, account eligibility, and notification preferences localization', () => {
    const staticEntries = {
        'Use business account': '使用企业账号',
        'Sorry, this account is ineligible to use Antigravity': '抱歉，此账号不符合使用 Antigravity 的条件',
        'Your current account is not eligible for Antigravity. To use Antigravity you must be 18 years old or older. If you think you are receiving this message in error, please ensure you have verified your age and try to log in again. Learn more by visiting our FAQ.': '您的当前账号不符合使用 Antigravity 的条件。使用 Antigravity 必须年满 18 周岁。如果您认为这是误判，请确保您已完成年龄验证并尝试重新登录。如需了解更多信息，请访问我们的常见问题解答 (FAQ)。',
        'Your current account is not eligible for Antigravity. To use Antigravity you must be 18 years old or older. If you think you are receiving this message in error, please ensure you have verified your age and try to log in again. Learn more by visiting our': '您的当前账号不符合使用 Antigravity 的条件。使用 Antigravity 必须年满 18 周岁。如果您认为这是误判，请确保您已完成年龄验证并尝试重新登录。如需了解更多信息，请访问我们的',
        'FAQ': '常见问题解答',
        'Notification Preferences': '通知偏好设置',
        'Choose whether to be notified when the agent needs your attention or completes a task.': '选择当智能体需要您的注意或完成任务时是否接收通知。',
        'Open Preferences': '打开偏好设置',
    };
    for (const [source, expected] of Object.entries(staticEntries)) {
        assert.equal(dictionary[source], expected, `missing dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), expected, `translateTextNode: ${source}`);
    }
    // Also verify text node with trailing space normalizes and translates correctly
    assert.equal(
        translateTextNode('Your current account is not eligible for Antigravity. To use Antigravity you must be 18 years old or older. If you think you are receiving this message in error, please ensure you have verified your age and try to log in again. Learn more by visiting our '),
        '您的当前账号不符合使用 Antigravity 的条件。使用 Antigravity 必须年满 18 周岁。如果您认为这是误判，请确保您已完成年龄验证并尝试重新登录。如需了解更多信息，请访问我们的',
    );
});

test('covers account plan eligibility and weekly limit dynamic upgrade prompt', () => {
    // 1. Static entry:
    const staticKey = 'This account is ineligible for higher rate limits through a Google AI plan at this time.';
    const expectedStatic = '此账号目前不符合通过 Google AI 计划获取更高速率限制的条件。';
    assert.equal(dictionary[staticKey], expectedStatic, 'missing dictionary entry: ' + staticKey);
    assert.equal(translateTextNode(staticKey), expectedStatic);

    // 2. Dynamic weekly limit with upgrade tier:
    const dynamicWeekly1 = 'You have hit your weekly limit, it refreshes in 5 days, 21 hours. If on a supported paid plan, you can use AI credits in the interim or upgrade to a higher tier.';
    assert.equal(
        translateTextNode(dynamicWeekly1),
        '您已达到每周限额，将在 5 天 21 小时 后刷新。如果您使用受支持的付费方案，可在此期间使用 AI 额度或升级到更高级别方案。',
    );

    // Variant: different timespan and without trailing dot
    const dynamicWeekly2 = 'You have hit your weekly limit, it refreshes in 2 days, 3 hours. If on a supported paid plan, you can use AI credits in the interim or upgrade to a higher tier';
    assert.equal(
        translateTextNode(dynamicWeekly2),
        '您已达到每周限额，将在 2 天 3 小时 后刷新。如果您使用受支持的付费方案，可在此期间使用 AI 额度或升级到更高级别方案。',
    );

    // Variant without upgrade tier
    const dynamicWeekly3 = 'You have hit your weekly limit, it refreshes in 1 day. If on a supported paid plan, you can use AI credits in the interim.';
    assert.equal(
        translateTextNode(dynamicWeekly3),
        '您已达到每周限额，将在 1 天 后刷新。如果您使用受支持的付费方案，可在此期间使用 AI 额度。',
    );
});

test('covers Antigravity 2.16.0 screenshot gaps (feedback category, permission preset, terminal, display menu)', () => {
    const expected = {
        // 反馈类别（与既有四项同级）
        'Remote Control Issue': '远程控制问题',
        'Bug Report': '缺陷报告',
        'Feature Request': '功能建议',
        'Auth and Billing': '身份验证与计费',
        'General Feedback': '常规反馈',

        // 权限预设下拉：名称与短说明
        'Turbo': '极速',
        'Turbo Mode': '极速模式',
        'Allow the agent to run without restrictions.': '允许智能体无限制运行。',
        'Every terminal command requires approval.': '每个终端命令都需要批准。',
        'Ask for permission for sensitive operations.': '对敏感操作请求许可。',
        'Permission Preset': '权限预设',

        // 进程/终端面板
        'Open Terminal': '打开终端',
        'Open in terminal': '在终端中打开',

        // 会话列表显示子菜单
        'Display': '显示',
        'Display Options': '显示选项',
        'Subtitles': '副标题',
        'Worktree': '工作树',
    };
    for (const [source, target] of Object.entries(expected)) {
        assert.equal(translateTextNode(source), target, 'missing or wrong translation for: ' + source);
    }

    // See all (N) 动态计数；未知输入原样回退
    assert.equal(translateTextNode('See all (244)'), '显示全部 (244)');
    assert.equal(translateTextNode('See all (1)'), '显示全部 (1)');
    assert.equal(translateTextNode('See all'), 'See all');
    assert.equal(translateTextNode('See all (abc)'), 'See all (abc)');
    assert.equal(translateAttribute('See all (26)'), '显示全部 (26)');
    assert.deepEqual(
        translateSplitTextNodes(['See all', ' (26)']),
        ['显示全部', ' (26)'],
    );

    // 2.18 插件市场 / 显示选项 / 个性化 Token 用量
    assert.equal(translateTextNode('Archived Only'), '仅归档');
    assert.equal(translateTextNode('Show Archived Only'), '仅显示归档');
    assert.equal(translateTextNode('Other Customizations'), '其他自定义项');
    assert.equal(
        translateTextNode('The breakdown below shows token usage from customizations like rules, skills, and MCP. If a budget is exceeded, large rules are demoted to path pointers and large customizations are excluded automatically.'),
        '下方细目展示规则、技能、MCP 等自定义项的 Token 用量。若超出预算，过大的规则会降级为路径指针，过大的自定义项会被自动排除。',
    );
    assert.equal(
        translateTextNode('Build applications with the Gemini Interaction...'),
        '使用 Gemini Interactions API 和 Live API 构建应用，包括文本生成、多轮对话、流式传输、函数调用、托管智能体等……',
    );
    assert.equal(
        translateTextNode('Build applications with the Gemini Interactions API and Live API, including text generation, multi-turn chat, streaming, function calling, managed agents, and real-...'),
        '使用 Gemini Interactions API 和 Live API 构建应用，包括文本生成、多轮对话、流式传输、函数调用、托管智能体等……',
    );
    assert.equal(
        translateTextNode('Build applications with the Gemini Interactions API and Live API, including text generation, multi-turn chat, streaming, function calling, managed agents, and real-time audio and video.'),
        '使用 Gemini Interactions API 和 Live API 构建应用，包括文本生成、多轮对话、流式传输、函数调用、托管智能体及实时音视频。',
    );
    assert.equal(translateTextNode('Google Developer Knowledge'), 'Google 开发者知识库');
    assert.equal(translateAttribute('Install Google Developer Knowledge'), '安装 Google Developer Knowledge');
    assert.equal(
        translateTextNode('Search and retrieve official documentation across Google developer products.'),
        '检索覆盖 Google 开发者产品的官方权威文档与代码参考。',
    );
    assert.equal(
        translateTextNode('Search and retrieve official documentation acr...'),
        '检索覆盖 Google 开发者产品的官方权威文档与代码参考……',
    );
    assert.equal(translateTextNode('Google Cloud Developer'), 'Google Cloud 开发者');
    assert.equal(translateAttribute('Install Google Cloud Developer'), '安装 Google Cloud Developer');
    assert.equal(
        translateTextNode('Google Cloud guidance for coding agents: first-project onboarding, authentication and credential selection, and safety-critical validation for gcloud CLI commands.'),
        '面向编码智能体的 Google Cloud 开发指南：首个项目入门、身份认证与凭据选择，以及 gcloud CLI 关键命令安全校验。',
    );
    assert.equal(
        translateTextNode('Google Cloud guidance for coding agents: firs...'),
        '面向编码智能体的 Google Cloud 开发指南：首个项目入门、身份认证与凭据选择……',
    );
    assert.equal(translateTextNode('Try Planning with /plan'), '尝试使用 /plan 进行规划');
    assert.equal(
        translateTextNode('Add /plan to explicitly ask your agent to generate a structured plan before implementation.'),
        '添加 /plan 以明确要求智能体在实施前生成结构化计划。',
    );
    assert.equal(translateTextNode('Plan carefully before executing a task.'), '执行任务前仔细制定计划。');
    assert.equal(
        translateTextNode('Type / and select plan to have the agent generate a plan.'),
        '输入 / 并选择 plan，让智能体生成计划。',
    );
    // 设置里 / 与 plan 是独立 pill，整串键无法命中；拆分后须译英文碎句且保留命令名 plan
    assert.deepEqual(
        translateSplitTextNodes([
            'Type ',
            '/',
            ' and select ',
            'plan',
            ' to have the agent generate a plan.',
        ]),
        ['输入 ', '/', ' 并选择 ', 'plan', '，让智能体生成计划。'],
    );
    assert.deepEqual(
        translateSplitTextNodes([
            'Type',
            ' / ',
            'and select',
            ' plan ',
            'to have the agent generate a plan.',
        ]),
        ['输入 ', ' / ', ' 并选择 ', ' plan ', '，让智能体生成计划。'],
    );
    // pill 间距在 CSS 上、文本节点无空格
    assert.deepEqual(
        translateSplitTextNodes(['Type', '/', 'and select', 'plan', 'to have the agent generate a plan.']),
        ['输入 ', '/', ' 并选择 ', 'plan', '，让智能体生成计划。'],
    );

    // 属性路径同步
    assert.equal(translateAttribute('Open Terminal'), '打开终端');
    assert.equal(translateAttribute('Remote Control Issue'), '远程控制问题');

    // 技术标识保持原样
    assert.equal(translateTextNode('PID 33864'), 'PID 33864');
    assert.equal(translateTextNode('t29-a'), 't29-a');
});

test('covers Antigravity 2.16/2.17 media menus and plan/theme settings labels', () => {
    const expected = {
        'Save Video': '保存视频',
        'Save Image': '保存图片',
        'Copy Image': '复制图片',
        'Toggle Between Light/Dark Themes': '在浅色/深色主题间切换',
        'Plan Review Policy': '计划审查策略',
        'Narrow conversation width': '收窄对话宽度',
    };
    for (const [source, target] of Object.entries(expected)) {
        assert.equal(translateTextNode(source), target, 'missing or wrong translation for: ' + source);
        assert.equal(translateAttribute(source), target, 'attribute missing for: ' + source);
    }

    // 相邻短键不得误伤
    assert.equal(translateTextNode('Save'), '保存');
    assert.equal(translateTextNode('Copy'), '复制');
    assert.equal(translateTextNode('Light Theme'), '浅色主题');
    assert.equal(translateTextNode('Review Policy'), '审查策略');
    assert.equal(translateTextNode('Theme'), '主题');
});

test('covers message toolbar undo tooltip and conversation log label without touching long undo copy', () => {
    assert.equal(translateTextNode('Undo to this point'), '撤销到此处');
    assert.equal(translateTextNode('Redo to this point'), '重做到此处');
    assert.equal(translateAttribute('Undo to this point'), '撤销到此处');
    assert.equal(translateAttribute('Redo to this point'), '重做到此处');
    assert.equal(translateTextNode('Conversation Log'), '会话日志');
    assert.equal(translateAttribute('Conversation Log'), '会话日志');

    // 既有长句与相邻键不得被短键误伤
    assert.equal(translateTextNode('Undo changes up to this point'), '撤销到此处之前的更改');
    assert.equal(
        translateTextNode('Undo restores your entire workspace to its state at this point.'),
        '撤销将把整个工作区恢复到此时的状态。',
    );
    assert.equal(translateTextNode('Undo'), '撤销');
    assert.equal(translateTextNode('Copy'), '复制');
    assert.equal(translateTextNode('Conversation Logs'), '会话日志');
});

test('covers model recommendation tooltip and retry status screenshots without changing model identifiers', () => {
    const comparisonTooltip = 'Use Gemini 3.8 Flash! As a newer model, it delivers more intelligence at 2x the speed for 70% less cost than Gemini 3.1 Pro.';
    const cases = [
        [comparisonTooltip, '试试 Gemini 3.8 Flash！作为更新的模型，它比 Gemini 3.1 Pro 更智能，速度达到 2 倍，成本降低 70%。'],
        ['Start using Gemini 3.8 Flash, our best Flash model.', '开始使用 Gemini 3.8 Flash，我们最出色的 Flash 模型。'],
        ['Start using Gemini 4.0 Flash, our best Flash model.', '开始使用 Gemini 4.0 Flash，我们最出色的 Flash 模型。'],
        ['Leaving Soon', '即将下线'],
        ['Model unavailable, retrying in 1s (attempt 2/9)..', '模型暂不可用，1 秒后重试（第 2/9 次）..'],
        ['Model unavailable, retrying in 2.5s (attempt 3/10)...', '模型暂不可用，2.5 秒后重试（第 3/10 次）...'],
        ['Start using another workflow today.', 'Start using another workflow today.'],
        ['Model unavailable, retrying eventually', 'Model unavailable, retrying eventually'],
        ['Model unavailable, retrying in several seconds', 'Model unavailable, retrying in several seconds'],
    ];
    for (const [input, expected] of cases) {
        assert.equal(translateTextNode(input), expected);
        assert.equal(translateAttribute(input), expected);
    }
    assert.equal(translateDomFixture({
        boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: comparisonTooltip,
    }).text, comparisonTooltip);
});

test('covers fixed UI labels from the fresh Antigravity 2.22.0 frontend cache', () => {
    const cases = {
        'Collapse queued messages': '收起排队消息',
        'Expand queued messages': '展开排队消息',
        'No more older messages': '没有更早的消息',
        'Done': '已完成',
        'Untitled': '未命名',
        'Select an option': '请选择一个选项',
        'Goal Verification': '目标验证',
        'Idle Guard Warning': '空闲保护警告',
        'Fork Environment Notice': '分支副本环境提示',
        'System Message': '系统消息',
        'Model unavailable, retrying': '模型暂不可用，正在重试',
        'This subagent was killed and can no longer be messaged.': '此子智能体已终止，无法再向其发送消息。',
        "You've reached the maximum number of turns for this battle. End battle mode to continue.": '此对战已达到最大轮次。请结束对战模式以继续。',
        'Thanks for helping make Gemini better! This is a critical part of evaluating and improving our models.': '感谢您帮助改进 Gemini！您的反馈对评估和改进我们的模型至关重要。',
        'The agent made no code changes, but other files may still be affected if your workspace changed for other reasons (e.g. a sync) in the meantime.': '智能体未修改代码，但如果您的工作区在此期间因其他原因（例如同步）发生变化，其他文件仍可能受到影响。',
        'The files below were changed by the agent and will be reverted, but other files may also be affected if your workspace changed for other reasons (e.g. a sync) in the meantime.': '以下文件已被智能体修改，将被还原；但如果您的工作区在此期间因其他原因（例如同步）发生变化，其他文件也可能受到影响。',
        'Artifact Comments': '交付件评论',
        'File Comments': '文件评论',
        'File Diff Comments': '文件差异评论',
        'Commented on:': '评论对象：',
        'Clear filter': '清除筛选',
        'Directory not shown': '目录未显示',
        'Open in Browser': '在浏览器中打开',
        'Scroll to Bottom': '滚动到底部',
        'Toggle file diff': '切换文件差异',
        'Merge Conflict': '合并冲突',
        'Discard': '放弃更改',
        'Renamed': '已重命名',
        'Staged': '已暂存',
        'Conflict': '冲突',
        'Sections': '章节',
        'Aux pane': '辅助面板',
        'Diff contents are no longer available.': '差异内容已不可用。',
        'Failed to load diff contents.': '加载差异内容失败。',
        'Failed to load some diffs': '部分差异加载失败',
        'Failed to fetch diffs': '获取差异失败',
        'Failed to render math': '数学公式渲染失败',
        'Included by': '包含来源',
        'Installed in': '安装位置',
        'No description available.': '暂无描述。',
        'Unnamed skill': '未命名技能',
        'image attachments': '图片附件',
        'video attachments': '视频附件',
        'audio attachments': '音频附件',
    };
    for (const [input, expected] of Object.entries(cases)) {
        assert.equal(translateTextNode(input), expected, input);
        assert.equal(translateAttribute(input), expected, input);
    }
    assert.equal(translateDomFixture({
        boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: 'System Message',
    }).text, 'System Message');
});

test('translates media attachment counts and complete or split send-all labels narrowly', () => {
    const cases = [
        ['1 image attachment', '1 个图片附件'],
        ['2 video attachments', '2 个视频附件'],
        ['12 audio attachments', '12 个音频附件'],
        ['1 image attachment, 2 video attachments, and 3 audio attachments', '1 个图片附件、2 个视频附件和3 个音频附件'],
        ['2 image attachments and 1 audio attachment', '2 个图片附件和1 个音频附件'],
        ['Send all (4)', '全部发送 (4)'],
        ['Send all (0)', '全部发送 (0)'],
        ['Send all files to the server', 'Send all files to the server'],
        ['Send all (many)', 'Send all (many)'],
        ['2 document attachments', '2 document attachments'],
        ['2 image attachments from the user', '2 image attachments from the user'],
    ];
    for (const [input, expected] of cases) {
        assert.equal(translateTextNode(input), expected, input);
        assert.equal(translateAttribute(input), expected, input);
    }
    assert.deepEqual(translateSplitTextNodes(['Send all (', '4', ')']), ['全部发送 (', '4', ')']);
    assert.deepEqual(translateSplitTextNodes(['Send all (', 'many', ')']), ['Send all (', 'many', ')']);
    assert.equal(translateDomFixture({
        boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: '2 image attachments',
    }).text, '2 image attachments');
});

test('translates local permissions split fragments, delete project conversation counts, and auxiliary pane shortcuts', () => {
    // 1. 本地权限拆分片段与句点
    assert.equal(translateTextNode('when working in this project'), '中的权限');
    assert.equal(translateTextNode('when working in this project.'), '中的权限。');
    assert.equal(translateTextNode(' when working in this project. '), ' 中的权限。 ');
    assert.equal(translateTextNode(' when working in this project '), ' 中的权限 ');

    // 2. 删除项目对话计数片段
    assert.equal(
        translateTextNode('1 active conversation and 8 archived conversations.'),
        '1 个活跃会话和 8 个归档会话。'
    );
    assert.equal(
        translateTextNode('1 active conversation and 8 archived conversations'),
        '1 个活跃会话和 8 个归档会话'
    );
    assert.equal(
        translateTextNode('2 active conversations and 1 archived conversation.'),
        '2 个活跃会话和 1 个归档会话。'
    );
    assert.equal(
        translateTextNode(', including 1 active conversation and 8 archived conversations.'),
        '，包括 1 个活跃会话和 8 个归档会话。'
    );
    assert.equal(
        translateTextNode('including 1 active conversation and 8 archived conversations.'),
        '包括 1 个活跃会话和 8 个归档会话。'
    );
    assert.equal(
        translateTextNode('1 active conversation.'),
        '1 个活跃会话。'
    );
    assert.equal(
        translateTextNode('8 archived conversations.'),
        '8 个归档会话。'
    );

    // 3. 快捷键
    assert.equal(translateTextNode('Toggle Maximize Auxiliary Pane'), '切换最大化辅助面板');
    assert.equal(translateAttribute('Toggle Maximize Auxiliary Pane'), '切换最大化辅助面板');
});
