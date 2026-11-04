// Only call with a verified UI field at the identified tool renderer; never scan payloads.
const toolCardLabels = {
    runCommand: { prefix: { Run: '运行', Rejected: '已拒绝', Canceled: '已取消', Errored: '出错' } },
    blazeBuildTargets: { prefix: { Building: '正在构建', 'Failed to build': '构建失败', Built: '已构建' } },
    browserMoveMouse: { content: { 'Moving Mouse in Browser': '正在浏览器中移动鼠标', 'Moved Mouse in Browser': '已在浏览器中移动鼠标' } },
    browserInput: { content: { 'Typing into Browser': '正在浏览器中输入', 'Typed into Browser': '已在浏览器中输入' } },
    browserScroll: { content: { 'Scrolling in Browser': '正在浏览器中滚动', 'Scrolled in Browser': '已在浏览器中滚动' } },
    browserScrollDown: { content: { 'Scrolling down in Browser': '正在浏览器中向下滚动', 'Scrolled down in Browser': '已在浏览器中向下滚动' } },
    openBrowserUrl: { content: { 'Opening URL in Browser': '正在浏览器中打开 URL', 'Opened URL in Browser': '已在浏览器中打开 URL' } },
    browserRefreshPage: { content: { 'Refreshing Browser page': '正在刷新浏览器页面', 'Refreshed Browser page': '已刷新浏览器页面' } },
    // statusLabel names the verified visible bypass label, not a protocol/status enum.
    commandStatus: { statusLabel: { 'Checked command status': '已检查命令状态' } },
};

const genericToolLabels = {
    run_command: {
        DONE: { Ran: '已运行' },
        RUNNING: { Running: '正在运行' },
    },
    read_file: {
        DONE: { Analyzed: '已分析' },
        RUNNING: { Analyzing: '正在分析' },
    },
    edit_file: {
        DONE: { Edited: '已编辑' },
        RUNNING: { Editing: '正在编辑' },
    },
    write_file: {
        DONE: { Created: '已创建', Edited: '已编辑' },
        RUNNING: { Writing: '正在写入' },
    },
    manage_task: {
        DONE: {
            'Checked task': '已检查任务',
            'Killed task': '已终止任务',
            'Sent input to task': '已向任务发送输入',
            Listed: '已列出',
        },
        RUNNING: {
            'Checking task': '正在检查任务',
            'Killing task': '正在终止任务',
            'Sending input to task': '正在向任务发送输入',
            Listing: '正在列出',
        },
    },
    schedule: {
        DONE: { Timed: '耗时' },
        WAITING: { Waiting: '正在等待' },
        CANCELED: { Timed: '耗时' },
    },
    send_message: {
        DONE: { Messaged: '已向此目标发送消息：' },
        RUNNING: { Messaging: '正在向此目标发送消息：' },
    },
    common: {
        Canceled: '已取消',
        Rejected: '已拒绝',
        Interrupted: '已中断',
        exitCodeSuffix: ' · 退出代码 ',
    },
};

const systemNotificationLabels = {
    task: {
        timerExpired: '定时器已到期',
        timerCancelled: '定时器已取消',
        finished: '已完成',
        wasCanceled: '已取消',
    },
    subagent: {
        finished: '已完成',
        'sent a message': '发送了一条消息',
        'was canceled': '已取消',
    },
};

const messageHeaderLabels = {
    'Message from Parent Agent': '来自主智能体的消息',
    'Message from Subagent': '来自子智能体的消息',
    'Message to Parent Agent': '发送给主智能体的消息',
    'Message to Subagent': '发送给子智能体的消息',
    'Messaged Parent Agent': '已向主智能体发送消息',
    'Messaged Subagent': '已向子智能体发送消息',
};

function translateToolCardLabel(tool, field, value) {
    if (typeof value !== 'string' || !Object.hasOwn(toolCardLabels, tool)) return value;
    const fields = toolCardLabels[tool];
    if (!Object.hasOwn(fields, field)) return value;
    const labels = fields[field];
    return Object.hasOwn(labels, value) ? labels[value] : value;
}

module.exports = {
    translateToolCardLabel,
    toolCardLabels,
    genericToolLabels,
    systemNotificationLabels,
    messageHeaderLabels,
};
