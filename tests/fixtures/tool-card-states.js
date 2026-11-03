// Frozen synthetic inputs from scratch/tool-card-ab-20261102/page/fixture.js.
const command = 'find  "D:\\中文 目录\\Read Me.txt" -name "Running"';
const path = 'D:\\中文 目录\\Read Me.txt';
const output = 'Running\r\nfind  "D:\\中文 目录\\Read Me.txt"\nExited with code -7.\n中文  末尾  ';
const rows = [];
const browser = (tool, running, done, runningZh, doneZh) => {
    for (const [state, en, zh] of [['RUNNING', running, runningZh], ['DONE', done, doneZh]]) {
        rows.push({ tool, state, en, zh, field: 'content', step: {} });
    }
};
rows.push({ tool: 'runCommand', state: 'WAITING', en: 'Run', zh: '运行', field: 'prefix', step: { commandLine: command, stdoutOutput: { full: output } }, cmd: command, output });
rows.push({ tool: 'runCommand', state: 'CANCELED', en: 'Canceled', zh: '已取消', field: 'prefix', step: { commandLine: command, stdoutOutput: { full: output } }, cmd: command, output });
browser('browserMoveMouse', 'Moving Mouse in Browser', 'Moved Mouse in Browser', '正在浏览器中移动鼠标', '已在浏览器中移动鼠标');
browser('browserInput', 'Typing into Browser', 'Typed into Browser', '正在浏览器中输入', '已在浏览器中输入');
browser('browserScroll', 'Scrolling in Browser', 'Scrolled in Browser', '正在浏览器中滚动', '已在浏览器中滚动');
browser('browserScrollDown', 'Scrolling down in Browser', 'Scrolled down in Browser', '正在浏览器中向下滚动', '已在浏览器中向下滚动');
browser('openBrowserUrl', 'Opening URL in Browser', 'Opened URL in Browser', '正在浏览器中打开 URL', '已在浏览器中打开 URL');
browser('browserRefreshPage', 'Refreshing Browser page', 'Refreshed Browser page', '正在刷新浏览器页面', '已刷新浏览器页面');
for (const [state, en, zh] of [['RUNNING', 'Building', '正在构建'], ['DONE', 'Built', '已构建']]) {
    rows.push({ tool: 'blazeBuildTargets', state, en, zh, field: 'prefix', step: { args: { targets: [path] }, reply: { succeeded: true } }, path });
}
for (const [raw, channel, text] of [[path, 'stderrOutput', 'Read'], ['Moving Mouse in Browser', 'stdoutOutput', 'Moving Mouse in Browser'], ['Read the result exactly as supplied', 'combinedOutput', '  {"status":"Running","exitCode":-7}  ']]) {
    rows.push({ tool: 'runCommand', state: 'ERROR', en: 'Errored', zh: '出错', field: 'prefix', step: { commandLine: command, [channel]: { full: text } }, meta: { toolSummary: raw }, summary: raw, cmd: command, output: text });
}
rows.push({ tool: 'runCommand', state: 'DONE', field: null, step: { commandLine: 'find . -name README.md', stdoutOutput: { full: 'Running' } }, cmd: 'find . -name README.md', output: 'Running' });
rows.push({ tool: 'commandStatus', state: 'DONE', field: 'bypass', en: 'Checked command status', zh: '已检查命令状态', step: { waitDurationSeconds: 0 } });
module.exports = rows;
