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
