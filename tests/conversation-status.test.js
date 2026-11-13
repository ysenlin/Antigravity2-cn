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
    translateSplitProjectExistsFixture,
} = require('./helpers/localization-fixtures');
test('covers 2.14 audit gaps for plural titles, activity fallback, and error prefixes', () => {
    // Search X 前缀保留技术形态；UI 按钮走整句字典
    assert.equal(translateTextNode('Search Conversations'), '搜索会话');
    assert.equal(translateTextNode('Search Recents'), '搜索最近项目');
    assert.equal(translateTextNode('Search Projects'), '搜索项目');
    assert.equal(translateTextNode('Search GB/T 14885 asset classification'), '搜索 GB/T 14885 asset classification');

    // 活动动词详情未命中词典时整句回退
    assert.equal(translateTextNode('Running this command outside the sandbox is not allowed'), 'Running this command outside the sandbox is not allowed');
    assert.equal(translateTextNode('Creating or removing a listener requires one of the known fields'), 'Creating or removing a listener requires one of the known fields');
    assert.equal(translateTextNode('Fetching data'), 'Fetching data');
    assert.equal(translateTextNode('Running tests'), '正在运行测试');
    assert.equal(translateTextNode('Checking tools'), '正在检查 工具');
    assert.equal(translateTextNode('Checking git status >'), '正在检查 Git 状态 >');

    // Side Questions 标题与括号计数
    assert.equal(translateTextNode('Side Questions'), '附加提问');
    assert.equal(translateTextNode('Side Questions (3)'), '附加提问 (3)');
    assert.equal(translateTextNode('3 Side Questions'), '3 个附加提问');

    // See all (N) 动态计数
    assert.equal(translateTextNode('See all (244)'), '显示全部 (244)');
    assert.equal(translateTextNode('See all (7)'), '显示全部 (7)');
    // 属性路径（title/aria-label）
    assert.equal(translateAttribute('See all (26)'), '显示全部 (26)');
    assert.equal(translateAttribute('See all (1)'), '显示全部 (1)');
    // React 将 See all ({count}) 拆成多个文本节点时仍须命中
    assert.deepEqual(
        translateSplitTextNodes(['See all', ' (26)']),
        ['显示全部', ' (26)'],
    );
    assert.deepEqual(
        translateSplitTextNodes(['See all (', '26', ')']),
        ['显示全部 (', '26', ')'],
    );
    assert.deepEqual(
        translateSplitTextNodes(['See all ', '(26)']),
        ['显示全部 ', '(26)'],
    );
    // 2.25.0 概览列表展开按钮与选择器中的独立 See all
    assert.equal(translateTextNode('See all'), '显示全部');
    assert.deepEqual(translateSplitTextNodes(['See all']), ['显示全部']);

    // Failed to 读写/导出
    assert.equal(translateTextNode('Failed to read file: /tmp/a'), '读取文件失败: /tmp/a');
    assert.equal(translateTextNode('Failed to read file /path/to/file.js'), '读取文件失败: /path/to/file.js');
    assert.equal(translateTextNode('Failed to export file: report.pdf'), '导出文件失败: report.pdf');
    assert.equal(translateTextNode('Failed to export file:'), '导出文件失败');

    // 完成态仍要求箭头，避免与裸状态词冲突
    assert.equal(translateTextNode('Checked tools >'), '已检查 工具 >');
    assert.equal(translateTextNode('Checked status'), 'Checked status');
    assert.equal(translateTextNode('Checked something unknown here >'), 'Checked something unknown here >');

    // P1 静态漏译
    assert.equal(translateTextNode('Review pending conversations'), '审查待处理会话');
    assert.equal(translateTextNode('Review permissions'), '审查权限');
    assert.equal(translateTextNode('Confirm Window Reload'), '确认窗口重新加载');
    assert.equal(translateTextNode("Folder doesn't exist"), '文件夹不存在');
    assert.equal(translateTextNode('Selected model does not support this media type'), '所选模型不支持此媒体类型');
    assert.equal(translateTextNode('Type validation failed'), '类型校验失败');
    assert.equal(translateTextNode('There was an error with your authentication. To log in, click here'), '身份验证时出错。要登录，请点击此处');
    assert.equal(translateAttribute('Search Conversations'), '搜索会话');
    assert.equal(translateAttribute('Review permissions'), '审查权限');

    // 伪阳性保护
    assert.equal(translateTextNode('Permissions;Appearance;Notifications;Models;Customizations;Browser'), 'Permissions;Appearance;Notifications;Models;Customizations;Browser');
});

test('translates action counts in exploration summaries and separate count nodes', () => {
    const source = 'Exploring 3 files, 2 folders, 2 actions, running 1 command';
    const expected = '正在探索 3 个文件, 2 个文件夹, 2 个操作, 正在运行 1 个命令';
    assert.equal(translateTextNode(source), expected);
    assert.equal(translateTextNode(source + ' ˅'), expected + ' ˅');
    assert.equal(translateTextNode('Explored 1 file, 1 action >'), '已探索 1 个文件, 1 个操作 >');
    assert.equal(translateTextNode('1 action'), '1 个操作');
    assert.equal(translateTextNode('2 actions >'), '2 个操作 >');
    assert.equal(translateTextNode('2 actions, 1 command'), '2 个操作, 1 个命令');
    assert.equal(translateTextNode('Ran 2 actions'), '已运行 2 个操作');
    assert.deepEqual(
        translateSplitTextNodes(['Exploring ', '3 files', ', ', '2 folders', ', ', '2 actions', ', ', 'running 1 command']),
        ['正在探索', '3 个文件', ', ', '2 个文件夹', ', ', '2 个操作', ', ', '正在运行 1 个命令'],
    );
    for (const unknown of ['2 actionItems', '2 actions pending review', 'Exploring unfamiliar activity details for review']) {
        assert.equal(translateTextNode(unknown), unknown);
    }
});

test('translates conversation progress step fold headers, plural nouns, compound counts, and thinking durations', () => {
    // 1. 纯名词加箭头折叠头（单复数）
    assert.equal(translateTextNode('commands >'), '命令 >');
    assert.equal(translateTextNode('command >'), '命令 >');
    assert.equal(translateTextNode('commands ›'), '命令 ›');
    assert.equal(translateTextNode('searches >'), '搜索 >');
    assert.equal(translateTextNode('search >'), '搜索 >');
    assert.equal(translateTextNode('files >'), '文件 >');
    assert.equal(translateTextNode('file >'), '文件 >');
    assert.equal(translateTextNode('folders >'), '文件夹 >');
    assert.equal(translateTextNode('tasks >'), '任务 >');
    assert.equal(translateTextNode('tools >'), '工具 >');

    // 2. 单项与复合数量详情（带/不带箭头）
    assert.equal(translateTextNode('1 command >'), '1 个命令 >');
    assert.equal(translateTextNode('2 commands >'), '2 个命令 >');
    assert.equal(translateTextNode('1 command'), '1 个命令');
    assert.equal(translateTextNode('5 commands'), '5 个命令');
    assert.equal(translateTextNode('13 files, 4 searches >'), '13 个文件, 4 次搜索 >');
    assert.equal(translateTextNode('13 files, 4 searches'), '13 个文件, 4 次搜索');
    assert.equal(translateTextNode('1 file, 2 searches >'), '1 个文件, 2 次搜索 >');
    assert.equal(translateTextNode('2 commands, 1 search >'), '2 个命令, 1 次搜索 >');
    assert.equal(translateTextNode('Explored 13 files, 4 searches >'), '已探索 13 个文件, 4 次搜索 >');
    assert.equal(translateTextNode('Exploring 4 files, running 11 commands >'), '正在探索 4 个文件, 正在运行 11 个命令 >');
    assert.equal(translateTextNode('Explored 4 files, running 11 commands >'), '已探索 4 个文件, 正在运行 11 个命令 >');
    assert.equal(translateTextNode('Explored 3 files, ran 16 commands >'), '已探索 3 个文件, 已运行 16 个命令 >');
    assert.equal(translateTextNode('Explored 3 files and ran 16 commands'), '已探索 3 个文件 并 已运行 16 个命令');
    assert.equal(translateTextNode('Ran 14 commands >'), '已运行 14 个命令 >');
    assert.equal(translateTextNode('Ran 14 commands'), '已运行 14 个命令');
    assert.equal(translateTextNode('Canceled 14 commands >'), '已取消 14 个命令 >');
    assert.equal(translateTextNode('Ran npm install'), '已运行 npm install');
    assert.equal(translateTextNode('Canceled npm install'), '已取消 npm install');

    // 3. 正在思考与耗时时长标签
    assert.equal(translateTextNode('Thinking for 4s'), '正在思考 4 秒');
    assert.equal(translateTextNode('Thinking for 4s >'), '正在思考 4 秒 >');
    assert.equal(translateTextNode('Thinking for 10 seconds'), '正在思考 10 秒');
    assert.equal(translateTextNode('Thinking for 1 minute 20 seconds'), '正在思考 1 分钟 20 秒');
    assert.equal(translateTextNode('Thought for 4s'), '已思考 4 秒');
    assert.equal(translateTextNode('Thought for 10 seconds >'), '已思考 10 秒 >');
    assert.equal(translateTextNode('Working for 4s'), '正在工作 4 秒');

    // 4. 独立时间跨度文本节点（如耗时右侧分离的节点）
    assert.equal(translateTextNode('10 seconds >'), '10 秒 >');
    assert.equal(translateTextNode('10 seconds'), '10 秒');
    assert.equal(translateTextNode('1 second >'), '1 秒 >');
    assert.equal(translateTextNode('1 second'), '1 秒');
    assert.equal(translateTextNode('4s >'), '4 秒 >');
    assert.equal(translateTextNode('2 minutes 15 seconds >'), '2 分钟 15 秒 >');
    assert.equal(translateTextNode('1 min 30 secs'), '1 分钟 30 秒');
    assert.equal(translateTextNode('Timed 10 seconds >'), '耗时 10 秒 >');
    assert.equal(translateTextNode('Timed 1 second'), '耗时 1 秒');

    // 5. 静态字典单复数与属性支持
    assert.equal(translateTextNode('Searches'), '搜索');
    assert.equal(translateTextNode('Commands'), '命令');
    assert.equal(translateAttribute('commands >'), '命令 >');
    assert.equal(translateTextNode('Scratch Files'), '临时文件');
    assert.equal(translateTextNode('Scratch File'), '临时文件');
    assert.equal(translateTextNode('Scratch Files 1'), '临时文件 1');
    assert.equal(translateTextNode('Scratch Files 1 v'), 'Scratch Files 1 v');
    assert.equal(translateTextNode('Scratch Files 1 ˅'), '临时文件 1 ˅');
    assert.equal(translateTextNode('Scratch Files v'), 'Scratch Files v');
    assert.equal(translateTextNode('Artifacts 1 v'), 'Artifacts 1 v');
    assert.equal(translateTextNode('1 scratch file'), '1 个临时文件');
    assert.equal(translateTextNode('2 scratch files'), '2 个临时文件');
    assert.equal(translateAttribute('Scratch Files 1 v'), 'Scratch Files 1 v');

    // 6. 定时器与等待通知事件
    assert.equal(translateTextNode('Wait frontend build: Timer has expired ›'), '等待 frontend build：定时器已到期 ›');
    assert.equal(translateTextNode('Wait frontend build: Timer has expired >'), '等待 frontend build：定时器已到期 >');
    assert.equal(translateTextNode('Wait task-503: Timer has expired'), '等待 task-503：定时器已到期');
    assert.equal(translateTextNode('Wait native:frontend:build finalize: Timer has expired ›'), '等待 native:frontend:build finalize：定时器已到期 ›');
    assert.equal(translateTextNode('Schedule wake-up timer: Timer has expired ˅'), '设置唤醒定时器：定时器已到期 ˅');
    assert.equal(translateTextNode('Schedule 15s timer: Timer has expired ›'), '设置 15 秒定时器：定时器已到期 ›');
    assert.equal(translateTextNode('Schedule 60s timer for tests: Timer has expired ›'), '为测试设置 60 秒定时器：定时器已到期 ›');
    assert.equal(translateTextNode('Schedule 30s timer for final tests: Timer has expired ›'), '为最终测试设置 30 秒定时器：定时器已到期 ›');
    assert.equal(translateAttribute('Schedule timer for python tests: Timer has expired >'), '为 Python 测试设置定时器：定时器已到期 >');
    assert.equal(translateTextNode('Schedule 15s timer for task-686: Timer has expired'), '为 task-686 设置 15 秒定时器：定时器已到期');
    assert.equal(translateTextNode('Timer has expired'), '定时器已到期');
    assert.equal(translateTextNode('Timer has expired.'), '定时器已到期。');
    assert.equal(translateTextNode('Schedule wake-up timer: Timer is active'), 'Schedule wake-up timer: Timer is active');
    assert.equal(
        translateTextNode('I am waiting for the test suite to finish running. I will review the results as soon as it completes.'),
        'I am waiting for the test suite to finish running. I will review the results as soon as it completes.',
    );

    // 7. 安全回退（代码标识不误伤）
    assert.equal(translateTextNode('commands.execute()'), 'commands.execute()');
    assert.equal(translateTextNode('file_search_v2'), 'file_search_v2');
});

test('covers screenshot activity summaries, questions, and narrow tool description templates', () => {
    const cases = [
        ['Explored files, ran commands', '已探索 文件, 已运行 命令'],
        ['Exploring files, running commands', '正在探索 文件, 正在运行 命令'],
        ['Explored files and ran 2 commands', '已探索 文件 并 已运行 2 个命令'],
        ['Asked 1 question', '已询问 1 个问题'],
        ['Asked 3 questions', '已询问 3 个问题'],
        ['Command may require input', '命令可能需要输入'],
        ['Find skills, agents, and more in the Marketplace.', '在市场中查找技能、智能体及更多扩展。'],
        ['Browse the Marketplace', '浏览市场'],
        ['List workspace skills', '列出工作区技能'],
        ['Find skill directories', '查找技能目录'],
        ['Inspect skill directory contents', '检查技能目录内容'],
        ['Check git status for missing or modified files', '检查 Git 状态中的缺失或修改文件'],
        ['List builtin skills', '列出内置技能'],
        ['List scripts in tan-executive-cockpit', '列出 tan-executive-cockpit 中的脚本'],
        ['List scripts in dws', '列出 dws 中的脚本'],
        ['Check dws CLI', '检查 dws 命令行工具'],
        ['Listed plugin accounts', '已列出插件账户'],
        ['Locate dws executable', '定位 dws 可执行文件'],
        ['Print PATH', '输出 PATH'],
        ['Checked task Locate dws executable', '已检查任务 定位 dws 可执行文件'],
        ['Locate dws executable finished', '定位 dws 可执行文件 已完成'],
        ['Checked task 执行 Get-Volume 获取卷信息 >', '已检查任务 执行 Get-Volume 获取卷信息 >'],
        ['执行 Get-Volume 获取卷信息 finished >', '执行 Get-Volume 获取卷信息 已完成 >'],
        ['已运行 扫描 C 盘与 D 盘占用情况 · Exited with code 1 >', '已运行 扫描 C 盘与 D 盘占用情况 · 退出代码 1 >'],
        ['Running 运行全盘大目录只读扫描脚本 >', '正在运行 运行全盘大目录只读扫描脚本 >'],
        ['Explored, ran commands, edited file ˅', '已探索, 已运行 命令, 已编辑 文件 ˅'],
        ['5s timer: Timer has expired >', '5 秒定时器：定时器已到期 >'],
        ['Timed 5s >', '耗时 5 秒 >'],
        ['Start dws device login: Command may require input', '启动 dws 设备登录：命令可能需要输入'],
        ['Checkout main branch', '切换到 main 分支'],
        ['Checkout dev branch', '切换到 dev 分支'],
        ['Merge dev to main with no-ff', '使用 no-ff 将 dev 合并到 main'],
        ['Force-create tag v2.19.1 on new main commit', '在新的 main 提交上强制创建标签 v2.19.1'],
        ['Check git graph on main', '检查 main 分支的 Git 提交图'],
        ['Atomic push with lease dev main v2.19.1', '使用租约保护原子推送 dev main v2.19.1'],
        ['Check remote tag hash via ls-remote', '通过 ls-remote 检查远端标签哈希'],
        ['Atomic push with exact tag lease', '使用精确标签租约原子推送'],
        ['Atomic push with exact tag lease finished', '使用精确标签租约原子推送 已完成'],
        ['Verify commit hashes after tag migration', '核验标签迁移后的提交哈希'],
        ['Check dev does not contain main release commit', '检查 dev 未包含 main 的发布提交'],
        ['Check git status on dev', '检查 dev 分支的 Git 状态'],
    ];
    for (const [source, expected] of cases) assert.equal(translateTextNode(source), expected, source);
    for (const [source, expected] of cases.filter(([source]) => !/^Explor/.test(source))) {
        assert.equal(translateAttribute(source), expected, source);
    }
    assert.deepEqual(translateSplitTextNodes(['Asked ', '1', ' question']), ['已询问 ', '1', ' 个问题']);
    assert.deepEqual(translateSplitTextNodes(['Asked ', '3', ' questions']), ['已询问 ', '3', ' 个问题']);
    assert.deepEqual(translateSplitTextNodes(['Listed ', 'plugin accounts']), ['已列出', '插件账户']);
    assert.equal(translateTextNode('Checkout feature/Case-Sensitive branch >'), '切换到 feature/Case-Sensitive 分支 >');
    for (const source of [
        'Asked several questions', 'Asked 1 question about code', 'question',
        'Explored unfamiliar files during a long review', 'List arbitrary confidential content',
        'Checkout main branch and delete files', 'Merge dev to main with squash',
        'Check git status outside the sandbox is not allowed', 'files.execute()',
    ]) assert.equal(translateTextNode(source), source, source);
    assert.deepEqual(translateSplitTextNodes(['Asked ', 'a colleague', ' questions']), ['Asked ', 'a colleague', ' questions']);
    assert.deepEqual(translateDomFixture({ boundaryAttributes: { 'data-ag-localization-skip': '' }, sourceText: 'Checkout main branch', sourceTitle: 'Checkout main branch' }), {
        text: 'Checkout main branch', title: 'Checkout main branch',
    });
});

test('translates comprehensive singular-plural nouns, fold headers, and process phrases', () => {
    // 1. 核心实体名词单复数对等支持
    const entityPairs = [
        ['Skill', 'Skills', '技能'],
        ['Tool', 'Tools', '工具'],
        ['Subagent', 'Subagents', '子智能体'],
        ['Hook', 'Hooks', '钩子'],
        ['Sidecar', 'Sidecars', 'Sidecar 进程'],
        ['Instruction', 'Instructions', '指令'],
        ['Parameter', 'Parameters', '参数'],
        ['Variable', 'Variables', '变量'],
        ['Prompt', 'Prompts', '提示词'],
        ['Folder', 'Folders', '文件夹'],
        ['Directory', 'Directories', '目录'],
        ['Document', 'Documents', '文档'],
        ['Artifact', 'Artifacts', '交付件'],
        ['Snippet', 'Snippets', '代码片段'],
        ['Template', 'Templates', '模板'],
        ['Change', 'Changes', '更改'],
        ['Upload', 'Uploads', '上传文件'],
        ['Message', 'Messages', '消息'],
        ['Thread', 'Threads', '讨论串'],
        ['Session', 'Sessions', '会话'],
        ['Process', 'Processes', '进程'],
        ['Server', 'Servers', '服务器'],
        ['Result', 'Results', '结果'],
        ['Warning', 'Warnings', '警告'],
        ['Error', 'Errors', '错误'],
        ['Credit', 'Credits', '额度'],
        ['Account', 'Accounts', '账户'],
        ['Option', 'Options', '选项'],
        ['Detail', 'Details', '详情'],
        ['Log', 'Logs', '日志'],
        ['Item', 'Items', '项'],
        ['Category', 'Categories', '分类'],
        ['Checkpoint', 'Checkpoints', '检查点'],
    ];

    for (const [singular, plural, expectedZh] of entityPairs) {
        assert.equal(translateTextNode(singular), expectedZh, `Singular: ${singular}`);
        assert.equal(translateTextNode(plural), expectedZh, `Plural: ${plural}`);
    }

    // 2. 扩展折叠项头部（带箭头）
    assert.equal(translateTextNode('messages >'), '消息 >');
    assert.equal(translateTextNode('message >'), '消息 >');
    assert.equal(translateTextNode('details >'), '详情 >');
    assert.equal(translateTextNode('options >'), '选项 >');
    assert.equal(translateTextNode('warnings >'), '警告 >');
    assert.equal(translateTextNode('errors >'), '错误 >');
    assert.equal(translateTextNode('changes >'), '更改 >');
    assert.equal(translateTextNode('checkpoints >'), '检查点 >');
    assert.equal(translateTextNode('items >'), '项 >');

    // 3. 会话过程与状态短语
    assert.equal(translateTextNode('Waiting for subagent-1'), '正在等待 subagent-1');
    assert.equal(translateTextNode('Waiting on build task'), '正在等待 build task');
    assert.equal(translateTextNode('Compacting conversation...'), '正在压缩会话...');
    assert.equal(translateTextNode('Compacting'), '正在压缩');
    assert.equal(translateTextNode('Compacting...'), '正在压缩...');
    assert.equal(translateTextNode('Compacted conversation'), '已压缩会话');
    assert.equal(translateTextNode('Retrying...'), '正在重试...');
    assert.equal(translateTextNode('Retrying tool call'), '正在重试 tool call');
    assert.equal(translateTextNode('Reconnecting...'), '正在重新连接...');
    assert.equal(translateTextNode('Reconnected'), '已重新连接');
    assert.equal(translateTextNode('Indexing workspace...'), '正在建立工作区索引...');
    assert.equal(translateTextNode('Stopping...'), '正在停止...');
    assert.equal(translateTextNode('Stopped'), '已停止');
    assert.equal(translateTextNode('Paused'), '已暂停');
    assert.equal(translateTextNode('Resumed'), '已恢复');

    // 4. 定时器与计划任务扩展短语
    assert.equal(translateTextNode('Timer set for 5 minutes'), '定时器已设置为 5 分钟');
    assert.equal(translateTextNode('Timer set for 10s'), '定时器已设置为 10 秒');
    assert.equal(translateTextNode('Wait task-12: Task has finished ›'), '等待 task-12：任务已完成 ›');
    assert.equal(translateTextNode('Recurring schedule active'), '周期计划已激活');
    assert.equal(translateTextNode('One-time timer active'), '一次性定时器已激活');
});

test('translates advanced conversation lifecycle states, diff stats, and execution controls', () => {
    // 1. 变更应用与撤销
    assert.equal(translateTextNode('Applying changes...'), '正在应用更改...');
    assert.equal(translateTextNode('Changes applied'), '已应用更改');
    assert.equal(translateTextNode('Applied changes'), '已应用更改');
    assert.equal(translateTextNode('Failed to apply changes'), '应用更改失败');
    assert.equal(translateTextNode('Reverting changes...'), '正在撤销更改...');
    assert.equal(translateTextNode('Changes reverted'), '已撤销更改');
    assert.equal(translateTextNode('Applying edit...'), '正在应用编辑...');
    assert.equal(translateTextNode('Edit applied'), '已应用编辑');
    assert.equal(translateTextNode('Failed to apply edit'), '应用编辑失败');

    // 2. 差异统计与行数
    assert.equal(translateTextNode('1 line changed'), '1 行已更改');
    assert.equal(translateTextNode('42 lines changed'), '42 行已更改');
    assert.equal(translateTextNode('12 lines added'), '已添加 12 行');
    assert.equal(translateTextNode('5 lines deleted'), '已删除 5 行');
    assert.equal(translateTextNode('5 lines removed'), '已删除 5 行');

    // 3. 子智能体与审查生命周期
    assert.equal(translateTextNode('Starting subagent...'), '正在启动子智能体...');
    assert.equal(translateTextNode('Subagent started'), '子智能体已启动');
    assert.equal(translateTextNode('Subagent completed'), '子智能体已完成');
    assert.equal(translateTextNode('Stopping subagent...'), '正在停止子智能体...');
    assert.equal(translateTextNode('Subagent stopped'), '子智能体已停止');
    assert.equal(translateTextNode('Waiting for approval...'), '正在等待批准...');
    assert.equal(translateTextNode('Waiting for user input...'), '正在等待用户输入...');
    assert.equal(translateTextNode('Approval granted'), '已批准');
    assert.equal(translateTextNode('Approval denied'), '已拒绝批准');
    assert.equal(translateTextNode('User rejected tool execution'), '用户拒绝了工具执行');
    assert.equal(translateTextNode('User approved tool execution'), '用户批准了工具执行');

    // 4. 定时任务周期与剩余时间
    assert.equal(translateTextNode('Runs every 5 minutes'), '每 5 分钟 运行一次');
    assert.equal(translateTextNode('Runs every 1 hour'), '每 1 小时 运行一次');
    assert.equal(translateTextNode('Next run in 10 minutes'), '下次运行将在 10 分钟 后');
    assert.equal(translateTextNode('5 minutes remaining'), '剩余 5 分钟');
    assert.equal(translateTextNode('30 seconds remaining'), '剩余 30 秒');

    // 5. 检查点与会话控制
    assert.equal(translateTextNode('Context window limit reached'), '已达到上下文窗口上限');
    assert.equal(translateTextNode('Context window full'), '上下文窗口已满');
    assert.equal(translateTextNode('Checkpoint created'), '已创建检查点');
    assert.equal(translateTextNode('Restored from checkpoint'), '已从检查点恢复');
    assert.equal(translateTextNode('Message queued'), '消息已排队');
    assert.equal(translateTextNode('Message sent'), '消息已发送');
    assert.equal(translateTextNode('Message failed to send'), '消息发送失败');
});

test('translates conversation thinking durations, floating timestamps, and dynamic time range filters', () => {
    // 1. Thinking / Thought 各种形态及带省略号/浮点时长
    assert.equal(translateTextNode('Thinking for 5s'), '正在思考 5 秒');
    assert.equal(translateTextNode('Thinking for 5s...'), '正在思考 5 秒...');
    assert.equal(translateTextNode('Thinking for 5.2s'), '正在思考 5.2 秒');
    assert.equal(translateTextNode('Thinking for 5 seconds'), '正在思考 5 秒');
    assert.equal(translateTextNode('Thinking for 5s ›'), '正在思考 5 秒 ›');
    assert.equal(translateTextNode('Thought for 5s'), '已思考 5 秒');
    assert.equal(translateTextNode('Thought for 5s...'), '已思考 5 秒...');
    assert.equal(translateTextNode('Thought for 5.2s'), '已思考 5.2 秒');
    assert.equal(translateTextNode('Thought for 12 seconds ›'), '已思考 12 秒 ›');
    assert.equal(translateTextNode('Working for 2.5s'), '正在工作 2.5 秒');
    assert.equal(translateTextNode('Worked for 1.8s ›'), '已工作 1.8 秒 ›');
    assert.equal(translateTextNode('Worked for 1m'), '已工作 1 分钟');
    assert.equal(translateTextNode('Timed 0.4s'), '耗时 0.4 秒');

    // 2. 日期与时间跨度下拉筛选
    assert.equal(translateTextNode('Last 7 days'), '最近 7 天');
    assert.equal(translateTextNode('Last 14 days'), '最近 14 天');
    assert.equal(translateTextNode('Last 30 days'), '最近 30 天');
    assert.equal(translateTextNode('Last 90 days'), '最近 90 天');
    assert.equal(translateTextNode('Last 24 hours'), '最近 24 小时');
    assert.equal(translateTextNode('Last 1 hour'), '最近 1 小时');
    assert.equal(translateTextNode('Past 7 days'), '过去 7 天');
    assert.equal(translateTextNode('Past 30 days'), '过去 30 天');
    assert.equal(translateTextNode('Past 24 hours'), '过去 24 小时');
    assert.equal(translateTextNode('Today'), '今天');
    assert.equal(translateTextNode('Yesterday'), '昨天');
    assert.equal(translateTextNode('This week'), '本周');
    assert.equal(translateTextNode('Last week'), '上周');
    assert.equal(translateTextNode('This month'), '本月');
    assert.equal(translateTextNode('Last month'), '上月');
    assert.equal(translateTextNode('All time'), '所有时间');
    assert.equal(translateTextNode('All tasks'), '所有任务');
    assert.equal(translateTextNode('All sessions'), '所有会话');
    assert.equal(translateTextNode('Active sessions'), '活动会话');
    assert.equal(translateTextNode('Archived sessions'), '已归档会话');
});

test('translates split thinking prefixes without treating durations as timestamps', () => {
    assert.equal(translateTextNode('Thinking for '), '正在思考 ');
    assert.equal(translateTextNode('Thinking for'), '正在思考');
    assert.equal(translateTextNode('Thinking for\u00a0'), '正在思考\u00a0');
    assert.equal(translateTextNode('Thought for '), '已思考 ');
    assert.equal(translateTextNode('Thought for\u00a0'), '已思考\u00a0');

    assert.deepEqual(
        translateSplitThinkingFixture(),
        { prefix: '正在思考 ', duration: '5 秒', childCount: 2 },
    );
    assert.deepEqual(
        translateSplitThinkingFixture({ separator: '\u00a0' }),
        { prefix: '正在思考\u00a0', duration: '5 秒', childCount: 2 },
    );
    assert.deepEqual(
        translateSplitThinkingFixture({ completed: true }),
        { prefix: '已思考 ', duration: '5 秒', childCount: 2 },
    );
    assert.deepEqual(
        translateSplitThinkingFixture({ separateComponent: true }),
        { prefix: '正在思考 ', duration: '5秒前', childCount: 2 },
    );
    assert.deepEqual(
        translateSplitThinkingFixture({ duration: 'unknown duration' }),
        { prefix: '正在思考 ', duration: 'unknown duration', childCount: 2 },
    );

    assert.equal(translateTextNode('5s'), '5秒前');
});

test('translates split delete-project confirmations while preserving the emphasized project name', () => {
    assert.deepEqual(
        translateSplitDeleteProjectFixture(),
        {
            text: '确定要删除项目 月报审查吗？',
            projectName: '月报审查',
            projectNameTag: 'STRONG',
            childCount: 5,
        },
    );
    assert.equal(translateTextNode('?'), '?');
    assert.equal(
        translateTextNode('Are you sure you want to delete the project 月报审查?'),
        '确定要删除项目 月报审查 吗？',
    );
});

test('translates split project-already-exists dialog confirmations and options while preserving project name', () => {
    assert.deepEqual(
        translateSplitProjectExistsFixture('blender'),
        {
            text: '项目 blender 已存在于此 文件夹。您想继续使用它还是新建一个？',
            projectName: 'blender',
            projectNameTag: 'STRONG',
            childCount: 5,
        },
    );
    assert.equal(
        translateTextNode('Project blender already exists for this folder. Would you like to continue using it or make a new one?'),
        '项目 blender 已存在于此 文件夹。您想继续使用它还是新建一个？',
    );
    assert.equal(translateTextNode('Project already exists'), '项目已存在');
    assert.equal(translateTextNode('Create New'), '新建');
    assert.equal(translateTextNode('Use Existing'), '使用现有');

    // 安全回退：无上下文的不完整片段或不相关文本保持原样
    assert.equal(
        translateTextNode('Would you like to continue using it or make a new one?'),
        'Would you like to continue using it or make a new one?',
    );
    assert.equal(
        translateTextNode('Project does not exist for this repository.'),
        'Project does not exist for this repository.',
    );
});


test('translates Antigravity 2.11 tool output labels', () => {
    assert.equal(translateTextNode('Tool Output'), '工具输出');
    assert.equal(translateTextNode('Full output written to'), '完整输出已写入');
});

test('translates Antigravity 2.11 task activity labels while preserving generated content', () => {
    assert.equal(
        translateTextNode('Checked task Scan all 82 catalog templates in single process'),
        '已检查任务 Scan all 82 catalog templates in single process',
    );
    assert.equal(
        translateTextNode('Killed task Find mcp files in AppData'),
        '已终止任务 Find mcp files in AppData',
    );
    assert.equal(
        translateTextNode('Run $allResults = @()'),
        '运行 $allResults = @()',
    );
    assert.equal(
        translateTextNode('Search GB/T 14885 asset classification'),
        '搜索 GB/T 14885 asset classification',
    );
    assert.equal(
        translateTextNode('Search GB/T 14885-2010 categories'),
        '搜索 GB/T 14885-2010 categories',
    );
    assert.equal(translateTextNode('Task Log'), '任务日志');

    const splitRun = translateSplitThinkingFixture({
        prefixOverride: 'Run ',
        duration: '$allResults = @()',
        separateComponent: true,
    });
    assert.equal(splitRun.prefix, '运行 ');
    assert.equal(splitRun.duration, '$allResults = @()');

    const splitSearch = translateSplitThinkingFixture({
        prefixOverride: 'Search ',
        duration: 'GB/T 14885 asset classification',
        separateComponent: true,
    });
    assert.equal(splitSearch.prefix, '搜索 ');
    assert.equal(splitSearch.duration, 'GB/T 14885 asset classification');

    const splitRunNoSpace = translateSplitThinkingFixture({
        prefixOverride: 'Run',
        duration: 'go test -run "TestBidDesktop" ./...',
        separateComponent: true,
    });
    assert.equal(splitRunNoSpace.prefix, '运行 ');
    assert.equal(splitRunNoSpace.duration, 'go test -run "TestBidDesktop" ./...');

    assert.equal(
        translateTextNode('Run go test -run "TestBidDesktop" ./... ↻ v'),
        '运行 go test -run "TestBidDesktop" ./... ↻ v',
    );

    assert.equal(translateTextNode('Run'), 'Run');
    assert.equal(translateTextNode('Search'), '搜索');
    assert.equal(translateTextNode('Killed process language_server.exe'), 'Killed process language_server.exe');
    assert.equal(translateTextNode('Checked status'), 'Checked status');
});

test('translates subagents running status indicators and fold arrows', () => {
    assert.equal(translateTextNode('2 subagents running'), '2 个子智能体正在运行');
    assert.equal(translateTextNode('2 subagents running ˅'), '2 个子智能体正在运行 ˅');
    assert.equal(translateTextNode('2 subagents running v'), '2 个子智能体正在运行 v');
    assert.equal(translateTextNode('1 subagent running'), '1 个子智能体正在运行');
    assert.equal(translateTextNode('1 subagent running >'), '1 个子智能体正在运行 >');
    assert.equal(translateTextNode('2 background subagents running'), '2 个后台子智能体正在运行');
    assert.equal(translateTextNode('1 background subagent running ˅'), '1 个后台子智能体正在运行 ˅');
    assert.equal(translateTextNode('Subagents running'), '子智能体正在运行');
    assert.equal(translateTextNode('Subagent running ˅'), '子智能体正在运行 ˅');
    assert.equal(translateTextNode('2 tasks running ˅'), '2 个任务正在运行 ˅');
    assert.equal(translateTextNode('1 background task running >'), '1 个后台任务正在运行 >');
});

test('translates subagents/tasks composite running/working states, found items, and timer descriptions', () => {
    // 1. 复合与工作状态（对应 image.png, image copy.png 及状态显示）
    assert.equal(translateTextNode('4 subagents/tasks running'), '4 个子智能体/任务正在运行');
    assert.equal(translateTextNode('1 subagent/task running'), '1 个子智能体/任务正在运行');
    assert.equal(translateTextNode('subagents/tasks running'), '子智能体/任务正在运行');
    assert.equal(translateTextNode('subagent/task running'), '子智能体/任务正在运行');
    assert.equal(translateTextNode('4 background subagents/tasks running'), '4 个后台子智能体/任务正在运行');
    assert.equal(translateTextNode('2 subagents working'), '2 个子智能体正在工作');
    assert.equal(translateTextNode('1 subagent working'), '1 个子智能体正在工作');
    assert.equal(translateTextNode('Subagents working'), '子智能体正在工作');
    assert.equal(translateTextNode('Subagent working'), '子智能体正在工作');
    assert.equal(translateTextNode('2 agents working'), '2 个智能体正在工作');
    assert.equal(translateTextNode('1 agent working'), '1 个智能体正在工作');
    assert.equal(translateTextNode('Agents working'), '智能体正在工作');
    assert.equal(translateTextNode('Agent working'), '智能体正在工作');
    assert.equal(translateTextNode('2 agents running'), '2 个智能体正在运行');
    assert.equal(translateTextNode('1 agent running'), '1 个智能体正在运行');
    assert.equal(translateTextNode('Agents running'), '智能体正在运行');
    assert.equal(translateTextNode('Agent running'), '智能体正在运行');
    assert.equal(translateTextNode('4 subagents/tasks working'), '4 个子智能体/任务正在工作');

    // 2. 折叠动作 Found（对应 image copy 2.png, image copy 5.png）
    assert.equal(translateTextNode('Found 2 subagents >'), '已找到 2 个子智能体 >');
    assert.equal(translateTextNode('Found 2 subagents ∨'), '已找到 2 个子智能体 ∨');
    assert.equal(translateTextNode('Found 1 subagent'), '已找到 1 个子智能体');
    assert.equal(translateTextNode('Found 3 tasks >'), '已找到 3 个任务 >');

    // 3. 定时器与等待通知事件（对应 image copy 4.png 修复中英混杂）
    assert.equal(translateTextNode('Wait for subagents: Timer has expired >'), '等待子智能体：定时器已到期 >');
    assert.equal(translateTextNode('Wait for subagent: Timer has expired ›'), '等待子智能体：定时器已到期 ›');
    assert.equal(translateTextNode('Wait for tasks: Timer has expired'), '等待任务：定时器已到期');
    assert.equal(translateTextNode('Wait for task-503: Timer has expired'), '等待 task-503：定时器已到期');

    // 4. 监控与步骤状态（对应 image copy 3.png）
    assert.equal(translateTextNode('Continue monitoring subagents resolution'), '继续监控子智能体完成情况');
});

test('translates status displays, task activity completion, and screenshot states', () => {
    // 1. 截图中的半中半英与漏译修复
    assert.equal(translateTextNode('Run native:overlay:check finished >'), '运行 native:overlay:check 已完成 >');
    assert.equal(translateTextNode('Run shadow-compare finished >'), '运行 shadow-compare 已完成 >');
    assert.equal(translateTextNode('Test go get wails in composed finished ∨'), '测试 go get wails in composed 已完成 ∨');
    assert.equal(translateTextNode('Testing go get wails in composed finished ∨'), '测试 go get wails in composed 已完成 ∨');
    assert.equal(translateTextNode('Building frontend finished'), '构建前端 已完成');
    assert.equal(translateTextNode('Testing frontend finished'), '测试前端 已完成');
    assert.equal(translateTextNode('Test frontend build finished'), '测试前端构建 已完成');
    assert.equal(translateTextNode('Run npm test finished'), '运行 npm test 已完成');
    assert.equal(translateTextNode('Wait for TestBidDesktop'), '等待 TestBidDesktop');
    assert.equal(translateTextNode('Pending'), '等待中');
    assert.equal(translateTextNode('In Progress'), '处理中');
    assert.equal(translateTextNode('Queued'), '已排队');
    assert.equal(translateTextNode('Blocked'), '已受阻');

    // 2. 工具调用实时动作状态（不带省略号与带省略号）
    assert.equal(translateTextNode('Running command'), '正在运行命令');
    assert.equal(translateTextNode('Running command...'), '正在运行命令...');
    assert.equal(translateTextNode('Viewing file'), '正在查看文件');
    assert.equal(translateTextNode('Viewing file...'), '正在查看文件...');
    assert.equal(translateTextNode('Editing file'), '正在编辑文件');
    assert.equal(translateTextNode('Editing file...'), '正在编辑文件...');
    assert.equal(translateTextNode('Analyzing directory'), '正在分析目录');
    assert.equal(translateTextNode('Analyzing directory...'), '正在分析目录...');
    assert.equal(translateTextNode('Searching the web'), '正在搜索网络');
    assert.equal(translateTextNode('Searching the web...'), '正在搜索网页...');
    assert.equal(translateTextNode('Semantic searching'), '语义搜索中');
    assert.equal(translateTextNode('Semantic searching...'), '正在进行语义搜索...');
    assert.equal(translateTextNode('Reading file'), '正在读取文件');
    assert.equal(translateTextNode('Reading file...'), '正在读取文件...');
    assert.equal(translateTextNode('Writing file'), '正在写入文件');
    assert.equal(translateTextNode('Writing file...'), '正在写入文件...');
    assert.equal(translateTextNode('Listing directory'), '正在列出目录');
    assert.equal(translateTextNode('Listing directory...'), '正在列出目录...');
    assert.equal(translateTextNode('Listing directory…'), '正在列出目录…');

    // 3. 等待与交互阻塞状态
    assert.equal(translateTextNode('Waiting for user input'), '正在等待用户输入');
    assert.equal(translateTextNode('Waiting for user response'), '正在等待用户响应');
    assert.equal(translateTextNode('Waiting for user feedback'), '正在等待用户反馈');
    assert.equal(translateTextNode('Waiting for user confirmation'), '正在等待用户确认');
    assert.equal(translateTextNode('Waiting for confirmation'), '正在等待确认');
    assert.equal(translateTextNode('Waiting for input'), '正在等待输入');
    assert.equal(translateTextNode('Waiting on user'), '正在等待用户');
    assert.equal(translateTextNode('Wait on user'), '等待用户');
    assert.equal(translateTextNode('Awaiting user input'), '等待用户输入');
    assert.equal(translateTextNode('Awaiting user confirmation'), '等待用户确认');
    assert.equal(translateTextNode('Awaiting approval'), '等待批准');
    assert.equal(translateTextNode('Awaiting user approval'), '等待用户批准');

    // 4. 工具与步骤执行终态
    assert.equal(translateTextNode('Tool completed'), '工具已完成');
    assert.equal(translateTextNode('Tool failed'), '工具执行失败');
    assert.equal(translateTextNode('Tool timed out'), '工具执行超时');
    assert.equal(translateTextNode('All subagents completed'), '所有子智能体已完成');
    assert.equal(translateTextNode('All tasks finished'), '所有任务已完成');
    assert.equal(translateTextNode('All subagents finished'), '所有子智能体已完成');
    assert.equal(translateTextNode('Subagent timed out'), '子智能体已超时');
    assert.equal(translateTextNode('Subagent cancelled'), '子智能体已取消');
    assert.equal(translateTextNode('Step completed'), '步骤已完成');
    assert.equal(translateTextNode('Step failed'), '步骤失败');
    assert.equal(translateTextNode('Step timed out'), '步骤已超时');
    assert.equal(translateTextNode('Task timed out'), '任务已超时');
    assert.equal(translateTextNode('Task cancelled'), '任务已取消');
    assert.equal(translateTextNode('Action completed'), '操作已完成');
    assert.equal(translateTextNode('Action failed'), '操作失败');
    assert.equal(translateTextNode('Execution paused'), '执行已暂停');
    assert.equal(translateTextNode('Execution resumed'), '执行已恢复');
    assert.equal(translateTextNode('Execution cancelled'), '执行已取消');
    assert.equal(translateTextNode('Checks completed'), '检查已完成');
    assert.equal(translateTextNode('Check failed'), '检查失败');

    // 5. 时间线折叠栏动态动作（扩展进行时与过去时）
    assert.equal(translateTextNode('Checking git status >'), '正在检查 Git 状态 >');
    assert.equal(translateTextNode('Testing changes >'), '正在测试 更改 >');
    assert.equal(translateTextNode('Building workspace >'), '正在构建 工作区 >');
    assert.equal(translateTextNode('Fetching URL >'), '正在获取 URL >');
    assert.equal(translateTextNode('Checked git status >'), '已检查 Git 状态 >');
    assert.equal(translateTextNode('Tested changes >'), '已测试 更改 >');
    assert.equal(translateTextNode('Built workspace >'), '已构建 工作区 >');
    assert.equal(translateTextNode('Timer set for subagents: Timer expired >'), '为子智能体设置的定时器：定时器已到期 >');
    assert.equal(translateTextNode('Running tests >'), '正在运行 测试 >');
    assert.equal(translateTextNode('Running check'), '正在运行 检查');
    assert.equal(translateTextNode('Installing packages'), '正在安装软件包');
    assert.equal(translateTextNode('Installing plugin'), '正在安装 插件');
    assert.equal(translateTextNode('Installed packages >'), '已安装 软件包 >');
    assert.equal(translateTextNode('Installed dependencies ∨'), '已安装 依赖 ∨');

    // 6. 多智能体/后台活跃与空闲态
    assert.equal(translateTextNode('No active subagents'), '无活跃的子智能体');
    assert.equal(translateTextNode('No active agents'), '无活跃的智能体');
    assert.equal(translateTextNode('No running tasks'), '没有正在运行的任务');
    assert.equal(translateTextNode('No running subagents'), '没有正在运行的子智能体');
    assert.equal(translateTextNode('All agents idle'), '所有智能体均空闲');
    assert.equal(translateTextNode('All tasks idle'), '所有任务均空闲');
    assert.equal(translateTextNode('1 task active'), '1 个任务处于活跃状态');
    assert.equal(translateTextNode('2 tasks active'), '2 个任务处于活跃状态');
    assert.equal(translateTextNode('1 task idle'), '1 个任务处于空闲状态');
    assert.equal(translateTextNode('2 tasks idle'), '2 个任务处于空闲状态');
    assert.equal(translateTextNode('1 agent active'), '1 个智能体处于活跃状态');
    assert.equal(translateTextNode('2 agents active'), '2 个智能体处于活跃状态');
    assert.equal(translateTextNode('1 subagent active'), '1 个子智能体处于活跃状态');
    assert.equal(translateTextNode('2 subagents active'), '2 个子智能体处于活跃状态');
    assert.equal(translateTextNode('1 subagent idle'), '1 个子智能体处于空闲状态');
    assert.equal(translateTextNode('2 subagents idle'), '2 个子智能体处于空闲状态');

    // 7. 模型深度思考与流式生成
    assert.equal(translateTextNode('Deep thinking...'), '深度思考中...');
    assert.equal(translateTextNode('Deep thinking'), '深度思考');
    assert.equal(translateTextNode('Generating response'), '正在生成响应');
    assert.equal(translateTextNode('Streaming response...'), '正在流式传输响应...');
    assert.equal(translateTextNode('Streaming response'), '正在流式传输响应');
    assert.equal(translateTextNode('Synthesizing response...'), '正在综合响应...');
    assert.equal(translateTextNode('Synthesizing response'), '正在综合响应');
    assert.equal(translateTextNode('Agent is thinking...'), '智能体正在思考...');
    assert.equal(translateTextNode('Agent is thinking'), '智能体正在思考');
    assert.equal(translateTextNode('Agent is typing...'), '智能体正在输入...');
    assert.equal(translateTextNode('Agent is typing'), '智能体正在输入');
    assert.equal(translateTextNode('Model is thinking...'), '模型正在思考...');
    assert.equal(translateTextNode('Planning mode'), '规划模式');
    assert.equal(translateTextNode('Executing plan'), '正在执行计划');
});

test('translates subagent lifecycle states, execution verbs, progress ratios, and status key-value indicators', () => {
    // 1. 子智能体/任务执行状态动词全谱（文本与属性）
    assert.equal(translateTextNode('2 tasks in progress'), '2 个任务处理中');
    assert.equal(translateTextNode('3 subagents completed'), '3 个子智能体已完成');
    assert.equal(translateTextNode('1 task failed'), '1 个任务失败');
    assert.equal(translateTextNode('3 tasks pending'), '3 个任务等待中');
    assert.equal(translateTextNode('2 subagents blocked'), '2 个子智能体已受阻');
    assert.equal(translateTextNode('1 task queued'), '1 个任务已排队');
    assert.equal(translateTextNode('1 task cancelled'), '1 个任务已取消');
    assert.equal(translateTextNode('1 task interrupted'), '1 个任务已中断');
    assert.equal(translateTextNode('subagents running >'), '子智能体正在运行 >');
    assert.equal(translateTextNode('background tasks running >'), '后台任务正在运行 >');
    assert.equal(translateTextNode('2 background tasks in progress'), '2 个后台任务处理中');
    assert.equal(translateTextNode('2 subagents/tasks in progress'), '2 个子智能体/任务处理中');

    // 属性层面同样生效
    assert.equal(translateAttribute('2 tasks in progress'), '2 个任务处理中');
    assert.equal(translateAttribute('3 subagents completed'), '3 个子智能体已完成');
    assert.equal(translateAttribute('background tasks running >'), '后台任务正在运行 >');

    // 2. 进度比例 (Progress ratios)
    assert.equal(translateTextNode('1 of 3 tasks completed'), '1/3 个任务已完成');
    assert.equal(translateTextNode('2 of 4 subagents completed'), '2/4 个子智能体已完成');
    assert.equal(translateTextNode('1 of 2 completed'), '1/2 已完成');
    assert.equal(translateTextNode('0 of 2 tasks running'), '0/2 个任务正在运行');
    assert.equal(translateTextNode('3 of 5 tasks in progress >'), '3/5 个任务处理中 >');
    assert.equal(translateAttribute('1 of 3 tasks completed'), '1/3 个任务已完成');

    // 3. 状态键值对 (Status / State / Priority / Mode)
    assert.equal(translateTextNode('Status: Pending'), '状态: 等待中');
    assert.equal(translateTextNode('状态: Pending'), '状态: 等待中');
    assert.equal(translateTextNode('状态：Pending'), '状态：等待中');
    assert.equal(translateTextNode('Status: In Progress'), '状态: 处理中');
    assert.equal(translateTextNode('状态: In Progress'), '状态: 处理中');
    assert.equal(translateTextNode('Status: Blocked'), '状态: 已受阻');
    assert.equal(translateTextNode('Status: Queued'), '状态: 已排队');
    assert.equal(translateTextNode('Status: Completed'), '状态: 已完成');
    assert.equal(translateTextNode('Status: Running'), '状态: 运行中');
    assert.equal(translateTextNode('Priority: High'), '优先级: 高');
    assert.equal(translateTextNode('Priority: Medium'), '优先级: 中');
    assert.equal(translateTextNode('Priority: Low'), '优先级: 低');
    assert.equal(translateTextNode('Mode: Fast'), '模式: 快速');
    assert.equal(translateTextNode('Mode: Planning'), '模式: 规划');
    assert.equal(translateAttribute('Status: Pending'), '状态: 等待中');

    // 4. 统计与完成折叠行
    assert.equal(translateTextNode('Audit task completed >'), 'Audit task 已完成 >');
    assert.equal(translateTextNode('Found 3 background tasks'), '已找到 3 个后台任务');
    assert.equal(translateTextNode('Redo'), '重做');
    assert.equal(translateTextNode('Cut'), '剪切');
    assert.equal(translateTextNode('Paste'), '粘贴');
});

test('translates agent search query activities cleanly without dangling prepositions or broken version numbers', () => {
    assert.equal(
        translateTextNode('Searching for Xiaomi MiMo v2.6'),
        '正在搜索 Xiaomi MiMo v2.6',
    );
    assert.equal(
        translateTextNode('Searching for MiMo-V2.6 pricing and benchmarks'),
        '正在搜索 MiMo-V2.6 pricing and benchmarks',
    );
    assert.equal(
        translateTextNode('Searching for Chinese coverage of Xiaomi MiMo-V2.6'),
        '正在搜索 Chinese coverage of Xiaomi MiMo-V2.6',
    );
    assert.equal(
        translateTextNode('Searching for Gemini latest model releases'),
        '正在搜索 Gemini latest model releases',
    );
    assert.equal(
        translateTextNode('Searching for Gemini 3.8 details'),
        '正在搜索 Gemini 3.8 details',
    );
    assert.equal(
        translateTextNode('Searching Artificial Analysis benchmark details'),
        '正在搜索 Artificial Analysis benchmark details',
    );
    assert.equal(
        translateTextNode('Searched for Xiaomi MiMo v2.6'),
        '已搜索 Xiaomi MiMo v2.6',
    );
    assert.equal(
        translateTextNode('Searched Artificial Analysis benchmark details'),
        '已搜索 Artificial Analysis benchmark details',
    );
});

test('translates agent message headers with comprehensive arrow set, subagent counts and task states', () => {
    // 1. 智能体消息头加全套折叠箭头
    const arrows = ['>', '›', '˅', '∨', '^', '▼', '▶', '▸', '▾', '⌄'];
    for (const arrow of arrows) {
        assert.equal(translateTextNode(`Message from Parent Agent ${arrow}`), `来自主智能体的消息 ${arrow}`);
        assert.equal(translateTextNode(`Message from 折叠面板与时间漏译分析 (task-worker) ${arrow}`), `来自 折叠面板与时间漏译分析 (task-worker) 的消息 ${arrow}`);
        assert.equal(translateTextNode(`Message to Parent Agent ${arrow}`), `发送给主智能体的消息 ${arrow}`);
        assert.equal(translateTextNode(`Messaged Parent Agent ${arrow}`), `已向主智能体发送消息 ${arrow}`);
        assert.equal(translateTextNode(`Messaged Subagent ${arrow}`), `已向子智能体发送消息 ${arrow}`);
        assert.equal(translateTextNode(`Messaging Subagent ${arrow}`), `正在向子智能体发送消息 ${arrow}`);
    }

    // 1.1 智能体消息头：不带箭头的角色名（防 'v' 截断回归）
    for (const role of ['dev', 'env', 'prev', 'rev', 'Dev', 'Env', 'developer', 'reviewer']) {
        assert.equal(translateTextNode(`Message from ${role}`), `来自 ${role} 的消息`);
        assert.equal(translateTextNode(`Message to ${role}`), `发送给 ${role} 的消息`);
    }
    assert.equal(translateTextNode('Message from Parent Agent'), '来自主智能体的消息');
    assert.equal(translateTextNode('Message from Subagent'), '来自子智能体的消息');

    // 1.2 智能体消息头：末尾含 ASCII 'v' 的角色名与 Unicode 折叠箭头
    assert.equal(translateTextNode('Message from dev v'), '来自 dev v 的消息');
    assert.equal(translateTextNode('Message from dev >'), '来自 dev 的消息 >');
    assert.equal(translateTextNode('Message to dev v'), '发送给 dev v 的消息');
    assert.equal(translateTextNode('Message to dev >'), '发送给 dev 的消息 >');
    assert.equal(translateTextNode('Message from env v'), '来自 env v 的消息');
    assert.equal(translateTextNode('Message from Subagent v'), '来自 Subagent v 的消息');
    assert.equal(translateTextNode('Message from Parent Agent v'), '来自 Parent Agent v 的消息');

    // 2. 子智能体折叠项
    for (const arrow of arrows) {
        assert.equal(translateTextNode(`Found 3 subagents ${arrow}`), `已找到 3 个子智能体 ${arrow}`);
        assert.equal(translateTextNode(`Found 1 subagent ${arrow}`), `已找到 1 个子智能体 ${arrow}`);
        assert.equal(translateTextNode(`3 subagents ${arrow}`), `3 个子智能体 ${arrow}`);
        assert.equal(translateTextNode(`subagents ${arrow}`), `子智能体 ${arrow}`);
    }

    // 3. Checked task、Check task 原形与拆分节点
    assert.equal(translateTextNode('Checked task 搜索...'), '已检查任务 搜索...');
    assert.equal(translateTextNode('Check task 搜索...'), '检查任务 搜索...');
    assert.equal(translateTextNode('Checking task 搜索...'), '正在检查任务 搜索...');
    assert.equal(translateTextNode('Killed task 搜索...'), '已终止任务 搜索...');
    assert.equal(translateTextNode('Kill task 搜索...'), '终止任务 搜索...');
    assert.equal(translateTextNode('Checked task'), '已检查任务');
    assert.equal(translateTextNode('Check task'), '检查任务');
    assert.equal(translateTextNode('Checking task'), '正在检查任务');
    assert.equal(translateTextNode('Killed task'), '已终止任务');
    assert.equal(translateTextNode('Kill task'), '终止任务');
    assert.equal(translateTextNode('Sent input to task'), '已向任务发送输入');
    assert.equal(translateTextNode('Send input to task'), '向任务发送输入');
    for (const arrow of arrows) {
        assert.equal(translateTextNode(`Checked task ${arrow}`), `已检查任务 ${arrow}`);
        assert.equal(translateTextNode(`Check task ${arrow}`), `检查任务 ${arrow}`);
    }

    // 4. 反馈弹窗账号动态匹配与英文散文保护
    assert.equal(translateTextNode('Send feedback as fast as possible'), 'Send feedback as fast as possible');
    assert.equal(translateTextNode('Send feedback as an issue'), 'Send feedback as an issue');
    assert.equal(translateTextNode('Send feedback as user@example.com'), '以 user@example.com 身份发送反馈');
    assert.equal(translateTextNode('Send feedback as admin+alerts@corp.google.com'), '以 admin+alerts@corp.google.com 身份发送反馈');

    // 5. Slash commands 菜单
    assert.equal(translateTextNode('compact'), '压缩会话');
    assert.equal(translateTextNode('Compact the conversation now (summarize history to free up the context window).'), '立即压缩会话（总结历史以释放上下文窗口）。');
    assert.equal(translateTextNode('Compact the conversation now (summarize history to free up the context window)'), '立即压缩会话（总结历史以释放上下文窗口）');

    // 6. 任务事件状态流与复合折叠计数项
    assert.equal(translateTextNode('Started :: build project'), '已启动 :: build project');
    assert.equal(translateTextNode('Started :: <task>'), '已启动 :: <task>');
    assert.equal(translateTextNode('Starting :: run unit tests'), '正在启动 :: run unit tests');
    assert.equal(translateTextNode('Checked task <query>'), '已检查任务 <query>');
    assert.equal(translateTextNode('Started :: compile workspace >'), '已启动 :: compile workspace >');
    assert.equal(translateTextNode('Skills Used 4 >'), '已使用技能 4 >');
    assert.equal(translateTextNode('Skills Used 12 v'), 'Skills Used 12 v');
    assert.equal(translateTextNode('Skills Used >'), '已使用技能 >');
    assert.equal(translateTextNode('Skills Used'), '已使用技能');
});
