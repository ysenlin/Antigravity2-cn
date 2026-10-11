const test = require('node:test');
const {
    assert, translateTextNode, translateAttribute, translateNotification, translateDomFixture,
    translateSplitTextNodes, translateSplitDeleteProjectFixture, translateSplitProjectExistsFixture,
} = require('./helpers/localization-fixtures');

function checkSurfaces(input, expected = input) {
    assert.equal(translateTextNode(input), expected, 'text: ' + input);
    assert.equal(translateAttribute(input), expected, 'attribute: ' + input);
    assert.deepEqual(translateNotification(input, input), { title: expected, body: expected }, 'notification: ' + input);
    assert.deepEqual(translateDomFixture({ sourceText: input, sourceTitle: input }), { text: expected, title: expected }, 'DOM: ' + input);
}

test('permission and error templates preserve raw commands, paths, quotes and unknown input', () => {
    const target = '/tmp/My  Project/“Report”.txt';
    for (const [input, expected] of [
        ["Yes, and always allow 'echo a  b' in this project", "是，且在此项目中始终允许运行 'echo a  b'"],
        ["Yes, and always allow 'echo “a  b”' when not in a project", "是，且在非项目内时始终允许运行 'echo “a  b”'"],
        ["Yes, and always allow 'echo a  b'", "是，且始终允许运行 'echo a  b'"],
        [`Allow rerunning ${target}?`, `是否允许重新运行 ${target}？`],
        [`Failed to read file: ${target}`, `读取文件失败: ${target}`],
        [`Unable to load PDF: ${target}`, `无法加载 PDF: ${target}`],
        [`This location cannot be opened in WSL: ${target}`, `无法在 WSL 中打开此位置：${target}`],
        ['Move to Group: My  “Group”', '移动到分组: My  “Group”'],
        ['Select project, current: My  “Project”', '选择项目，当前: My  “Project”'],
    ]) checkSurfaces(input, expected);
    for (const input of ['  Error:  unrecognized   response  ', '  Model unavailable, retrying  eventually  ']) checkSurfaces(input);
});

test('split project dialogs preserve dictionary-shaped names through repeated observation', () => {
    for (const name of ['Plan', 'Review', 'Project', 'folder', 'My  “Project”']) {
        checkSurfaces(`Are you sure you want to delete the project ${name}?`, `确定要删除项目 ${name} 吗？`);
        assert.deepEqual(translateSplitDeleteProjectFixture(name), {
            text: `确定要删除项目 ${name}吗？`, projectName: name, projectNameTag: 'STRONG', childCount: 5,
        });
        const exists = translateSplitProjectExistsFixture(name);
        assert.equal(exists.projectName, name);
        assert.equal(exists.text, `项目 ${name} 已存在于此 文件夹。您想继续使用它还是新建一个？`);
    }
});

test('quota templates keep decimals and units and translate complete recognized sequences only', () => {
    for (const [input, expected] of [
        ['Your baseline quota will refresh in 1.5 hours.', '您的基准配额将在 1.5 小时 后刷新。'],
        ['Your baseline quota will refresh in 1.5 hours. To continue using this model now, enable AI Credit overages.', '您的基准配额将在 1.5 小时 后刷新。若要立即继续使用此模型，请启用 AI 额度超量使用。'],
        ['You have used some of your weekly limit, it will fully refresh in 5m', '您已使用部分每周限额，将在 5 分钟 后完全刷新。'],
        ['You have used some of your 5-hour limit, it will fully refresh in 5m.', '您已使用部分 5 小时限额，将在 5 分钟 后完全刷新。'],
        ['Resets in 2 hours and 30 minutes', '2 小时 和 30 分钟后重置'],
        ['Resets in 1,000 seconds', '1,000 秒后重置'],
    ]) checkSurfaces(input, expected);
    for (const input of [
        '  Your baseline quota will refresh in 2 hours. Contact support for a manual reset.  ',
        'Your baseline quota will refresh on Oct. 12, 2026.',
        'Your baseline quota will refresh in approximately 2 hours.',
        'You have used some of your weekly limit, it will fully refresh in several minutes.',
    ]) checkSurfaces(input);
});

test('duration rules distinguish timeout from elapsed time and reject unknown spans atomically', () => {
    for (const [input, expected] of [
        ['Timed out', '已超时'], ['Timed out after 5 seconds', '5 秒后超时'],
        ['Timed 0.4s', '耗时 0.4 秒'],
        ['Thought for 2 hours and 30 minutes', '已思考 2 小时 和 30 分钟'],
        ['Runs every 2 weeks', '每 2 周 运行一次'],
        ['Worked for 250ms', '已工作 250 毫秒'],
        ['Resets in 1m30s', '1 分钟 30 秒后重置'],
        ['  Timed 0.4s  ', '耗时 0.4 秒'],
    ]) checkSurfaces(input, expected);
    for (const input of [
        'Resets in approximately 2 hours', 'Thought for a daydream',
        'Timed out while connecting', 'Timed someday', 'Timer set for next Tuesday',
        'Runs every business day', 'Next run in a while',
        'Schedule several minutes timer: Timer has expired',
    ]) checkSurfaces(input);
});

test('marketplace descriptions retain complete known capabilities and unknown revisions', () => {
    const prefix = 'Build applications with the Gemini Interactions API and Live API, including ';
    checkSurfaces(prefix + 'text generation, multi-turn chat, streaming, function calling, managed agents, and real-time audio and video.',
        '使用 Gemini Interactions API 和 Live API 构建应用，包括文本生成、多轮对话、流式传输、函数调用、托管智能体及实时音视频。');
    checkSurfaces(prefix + 'video generation only.');
});

test('scheduled-model and stable-prefix rules reject unsupported prose', () => {
    checkSurfaces('All scheduled tasks run as Gemini 4 Pro.', '所有计划任务均以 Gemini 4 Pro 模型运行。');
    for (const input of [
        'All scheduled tasks run as Flash. Model choice may change.',
        'Learn more about upcoming billing changes', 'Cancel all pending operations',
        '3 files changed successfully', '2 lines added after a retry',
    ]) checkSurfaces(input);
    const parts = ['All ', 'Scheduled Task', 's run as Flash. Model choice may change.'];
    assert.deepEqual(translateSplitTextNodes(parts), parts);
    checkSurfaces('Comment (Ctrl+Alt+M)', '添加评论 (Ctrl+Alt+M)');
    checkSurfaces('Skills Used (3)', '已使用技能 (3)');
    checkSurfaces('  2 lines added  ', '已添加 2 行');
});

test('task completion templates use identical target handling across surfaces', () => {
    for (const [input, expected] of [
        ['Wait for subagents: Task finished', '等待子智能体：任务已完成'],
        ['Wait for tasks: Task completed', '等待任务：任务已完成'],
        ['Wait task-12: Task has finished ›', '等待 task-12：任务已完成 ›'],
        ['Wait for My  “Task”: Task completed', '等待 My  “Task”：任务已完成'],
    ]) checkSurfaces(input, expected);
});
