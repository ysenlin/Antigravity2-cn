const test = require('node:test');
const {
    assert, translateTextNode, translateAttribute, translateSplitTextNodes, translateDomFixture,
} = require('./helpers/localization-fixtures');

// Visible labels and descriptions from the verified Windows 2.29.0 frontend.
const cases = [
    ['Ask a side question without interrupting the main conversation', '提出附加问题，不打断主会话'],
    ['Stop Side Question', '停止附加提问'],
    ['Promote to Conversation', '转为独立会话'],
    ['Cannot promote while side question is running', '附加提问运行时无法转为独立会话'],
    ['Cannot promote during Battle Mode — end the battle first', '对战模式期间无法转为独立会话，请先结束对战'],
    ['Failed to start side question', '无法启动附加提问'],
    ['Failed to send side question', '无法发送附加提问'],
    ['Add a message...', '添加消息...'],
    ['Add an optional message, ⏎ to submit comments', '可选填消息，按 ⏎ 提交评论'],
    ['Expand message', '展开消息'],
    ['Close message', '关闭消息'],
    ['Hide earlier steps', '隐藏更早的步骤'],
    ['Conversation Unarchived', '会话已取消归档'],
    ['Terminal Placement', '终端位置'],
    ['Choose where terminal sessions appear.', '选择终端会话的显示位置。'],
    ['Bottom Panel', '底部面板'],
    ['Screen Reader Mode', '屏幕阅读器模式'],
    ['Optimize the interface and terminal output for screen readers.', '优化界面和终端输出，以便屏幕阅读器使用。'],
    ['Context and Quota Indicator', '上下文与配额指示器'],
    ['Show how full the context window is next to the send button. Click it for a breakdown and to see your model quota.', '在发送按钮旁显示上下文窗口的用量。点击可查看明细和模型配额。'],
    ['New Conversation Button', '新建会话按钮'],
    ['Which workspace the New Conversation button and keyboard shortcut start you in.', '选择通过新建会话按钮和快捷键开始会话时使用的工作区。'],
    ['Enter to Send', '按 Enter 发送'],
    ["Send messages with the keyboard's Enter key instead of starting a new line.", '按键盘上的 Enter 键发送消息，而不是换行。'],
    ['Instructions and tools', '指令与工具'],
    ['Download Location', '下载位置'],
    ['Folder where files downloaded in the built-in browser are saved.', '保存内置浏览器下载文件的文件夹。'],
    ['Browsing History', '浏览记录'],
    ['Clear visited URLs and autocomplete suggestions from the built-in browser.', '清除内置浏览器访问过的网址和自动补全建议。'],
    ['Clear visited URLs and autocomplete suggestions from side panel preview.', '清除侧边预览访问过的网址和自动补全建议。'],
    ['Downloads', '下载'],
    ['Downloads, in progress', '下载，正在进行'],
    ['No recent downloads', '暂无最近的下载'],
    ['Cancel download', '取消下载'],
    ['Close downloads', '关闭下载列表'],
    ['Show in folder', '在文件夹中显示'],
    ['Remove from list', '从列表中移除'],
    ['Remove from history', '从历史记录中移除'],
    ['Remove from history (Shift+Delete)', '从历史记录中移除 (Shift+Delete)'],
    ['Copy Image Address', '复制图片地址'],
    ['Copy Link Address', '复制链接地址'],
    ['Open Image in New Tab', '在新标签页中打开图片'],
    ['Open Link in New Tab', '在新标签页中打开链接'],
    ['Open Link in External Browser', '在外部浏览器中打开链接'],
    ['Add schedule', '添加定时计划'],
    ['Add trigger', '添加触发器'],
    ['Remove trigger', '移除触发器'],
    ['When should it run?', '何时运行？'],
    ['Where should it run?', '在哪里运行？'],
    ['What should it do?', '需要执行什么任务？'],
    ['When it runs', '运行时机'],
    ['On a schedule', '按定时计划'],
    ['When something happens', '发生事件时'],
    ['No upcoming run.', '暂无后续运行计划。'],
    ['Paused. Resume it to schedule the next run.', '已暂停。恢复后将安排下一次运行。'],
    ['Not scheduled', '未安排计划'],
    ['Run Now', '立即运行'],
    ['All runs', '全部运行记录'],
    ['Last run', '上次运行'],
    ['Next run', '下次运行'],
    ['No runs yet', '暂无运行记录'],
    ['No events recorded', '暂无事件记录'],
    ['Recent Events', '最近的事件'],
    ['Only Automations', '仅显示自动化'],
    ['Only Scheduled', '仅显示计划任务'],
    ['Edit schedule and model', '编辑计划与模型'],
    ['Schedule type', '计划类型'],
    ['Repeat every', '重复间隔'],
    ['Repeat unit', '重复单位'],
    ['Day of the week', '星期'],
    ['Day of the month', '每月日期'],
    ['Every weekday', '每个工作日'],
    ['Number of hours', '小时数'],
    ['Creates a local automation that runs on this computer', '创建在此计算机上运行的本地自动化'],
    ['Prompt to run when triggered...', '触发时执行的提示词...'],
    ['What should the agent do on each run?', '智能体每次运行时需要执行什么任务？'],
    ['What should the agent do on each run? For example: summarize new bugs assigned to me and anything that changed overnight.', '智能体每次运行时需要执行什么任务？例如：总结分配给我的新缺陷及夜间发生的变化。'],
    ['For example: every morning, summarize new bugs assigned to me and anything that changed overnight.', '例如：每天早晨总结分配给我的新缺陷及夜间发生的变化。'],
    ['For example: Morning bug summary', '例如：每日缺陷摘要'],
    ['Search triggers…', '搜索触发器…'],
    ['Save & Continue', '保存并继续'],
    ['Resume', '恢复'],
    ['Machine', '计算机'],
    ['Runs as', '运行身份'],
    ['Trigger', '触发器'],
    ['Resources', '资源'],
    ['Connected Google Drive and GitHub resources', '已连接的 Google Drive 和 GitHub 资源'],
    ['Files, folders, and repositories you connect are accessible to your agent in this project, including during background or scheduled runs.', '您连接的文件、文件夹和仓库可供此项目中的智能体访问，包括在后台或按计划运行时。'],
    ['Uploaded project files and in-chat attachments are stored on Google servers and mounted into your cloud sandbox so your agent can read and work with them.', '上传的项目文件和会话附件存储在 Google 服务器上，并挂载到云端沙箱中，供智能体读取和处理。'],
    ['Remove individual uploaded files or connected resources in Project Settings, or delete a project or conversation to remove its stored files.', '在项目设置中移除单个上传文件或已连接资源，也可删除项目或会话以移除其存储的文件。'],
    ['Browse Connectors', '浏览连接器'],
    ['No apps available.', '暂无可用应用。'],
    ['No apps connected yet. Connect one from Marketplace.', '尚未连接任何应用。请从插件市场连接应用。'],
    ['Access grants', '访问授权'],
    ['Commands and files these agents can use.', '这些智能体可使用的命令和文件。'],
    ['Folders these agents can access.', '这些智能体可访问的文件夹。'],
    ['Sort and filter conversations', '排序和筛选会话'],
];

test('covers confirmed 2.29.0 conversation, automation, settings and browser copy', () => {
    for (const [source, expected] of cases) {
        assert.equal(translateTextNode(source), expected, 'text: ' + source);
        assert.equal(translateAttribute(source), expected, 'attribute: ' + source);
    }
});

test('translates complete 2.29.0 counters and rejects unknown suffixes', () => {
    for (const [source, expected] of [
        ['Show submitted (1)', '显示已提交 (1)'], ['Show submitted (12)', '显示已提交 (12)'],
        ['Show more (0)', '显示更多 (0)'], ['Show more (27)', '显示更多 (27)'],
        ['Generation Steps (1)', '生成步骤 (1)'], ['Generation Steps (8)', '生成步骤 (8)'],
        ['Show 1 earlier step', '显示 1 个更早的步骤'], ['Show 12 earlier steps', '显示 12 个更早的步骤'],
        ['Sort and filter conversations (1 active)', '排序和筛选会话（1 项已启用）'],
        ['Sort and filter conversations (3 active)', '排序和筛选会话（3 项已启用）'],
    ]) {
        assert.equal(translateTextNode(source), expected);
        assert.equal(translateAttribute(source), expected);
    }
    for (const source of [
        'Show submitted (many)', 'Show more (7) details', 'Generation Steps (pending)',
        'Show 2 earlier steps failed', 'Sort and filter conversations (3 inactive)',
        'terminalPlacement', 'bottomPanel', 'side_question',
    ]) {
        assert.equal(translateTextNode(source), source);
        assert.equal(translateAttribute(source), source);
    }
});

test('translates actual split 2.29.0 counters and restores the prefix for unknown updates', () => {
    for (const [source, expected] of [
        ['Show submitted (', '显示已提交 ('], ['Show more (', '显示更多 ('], ['Generation Steps (', '生成步骤 ('],
    ]) {
        assert.deepEqual(translateSplitTextNodes([source, '3', ')']), [expected, '3', ')']);
        assert.deepEqual(translateSplitTextNodes([source, 'many', ')']), [source, 'many', ')']);
        translateDomFixture({ sourceText: '', exercise({ target, FakeElement, dispatch }) {
            const label = new FakeElement('SPAN');
            label.parentElement = label.parentNode = target;
            const nodes = [source, '1', ')'].map(value => ({ nodeType: 3, nodeValue: value, parentElement: label, parentNode: label }));
            label.childNodes.push(...nodes);
            target.childNodes.push(label);
            dispatch([{ type: 'childList', target, addedNodes: [label] }]);
            assert.equal(label.textContent, expected + '1)');
            for (const count of ['12', 'many', '4']) {
                nodes[1].nodeValue = count;
                dispatch([{ type: 'characterData', target: nodes[1] }]);
                assert.equal(label.textContent, (count === 'many' ? source : expected) + count + ')');
            }
            nodes[2].nodeValue = ') pending';
            dispatch([{ type: 'characterData', target: nodes[2] }]);
            assert.equal(label.textContent, source + '4) pending');
            nodes[2].nodeValue = ')';
            dispatch([{ type: 'characterData', target: nodes[2] }]);
            assert.equal(label.textContent, expected + '4)');
            nodes[0].nodeValue = source;
            dispatch([{ type: 'characterData', target: nodes[0] }]);
            assert.equal(label.textContent, expected + '4)');
        } });
    }
    for (const boundaryAttributes of [{ 'data-ag-localization-skip': '' }, { 'data-testid': 'user-input-step' }]) {
        const result = translateDomFixture({ sourceText: 'Show submitted (3)', boundaryAttributes });
        assert.equal(result.text, 'Show submitted (3)');
    }
});
