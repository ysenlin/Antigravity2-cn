const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

const dictionary = {
    ...require('../dicts/common.json'),
    ...require('../dicts/page_settings.json'),
};

test('translates only the macOS send-message text and preserves platform key symbols', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');

    assert.equal(dictionary['Send message'], '发送消息');
    assert.equal(dictionary['Send message ↵'], '发送消息 ↵');
    assert.equal(dictionary['Send message ↩'], '发送消息 ↩');
    assert.ok(engineSource.includes('/^(Send message|Skills Used|Cancel)\\\\b/i'));
});

test('translates the skills-used section heading without changing skill names', () => {
    assert.equal(dictionary['Skills Used'], '已使用技能');
    assert.equal(dictionary['Cancel'], '取消');
});

test('translates Antigravity 2.5.0 queued-message controls and tooltips', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');
    const cases = [
        ['Queue', '排队发送'],
        ['Sends immediately', '立即发送'],
        ['↩ Sends immediately', '↩ 立即发送'],
        ['Queues after the turn', '本轮结束后排队发送'],
        ['⌥↩ Queues after the turn', '⌥↩ 本轮结束后排队发送'],
        ['On empty prompt, sends next in queue', '输入为空时，发送队列中的下一条消息'],
        ['⌥↩ On empty prompt, sends next in queue', '⌥↩ 输入为空时，发送队列中的下一条消息'],
        ['Queue until after the current turn.', '排队至当前轮次结束后发送。'],
        ['Interrupt the agent and send immediately.', '中断智能体并立即发送。'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
    }

    assert.ok(engineSource.includes("[/Sends immediately$/i, 'Sends immediately']"));
    assert.ok(engineSource.includes("return str.replace(pattern, translated)"));
});

test('translates Antigravity 2.5.0 model, feedback, error, and archive text', () => {
    const cases = [
        ['Models within this group:', '此组包含的模型：'],
        ['Claude and GPT models', 'Claude 与 GPT 模型'],
        ['Low', '低'],
        ['Medium', '中'],
        ['High', '高'],
        ['Attaching logs requires an email address', '附加日志需要填写电子邮箱地址'],
        ['Missing Folder', '文件夹不存在'],
        ['does not exist.', '不存在。'],
        ['View archived conversations in', '前往'],
        ['Updated', '更新于'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
    }
});

test('translates Antigravity 2.6.0 quota, app, MCP, and project controls', () => {
    const cases = [
        ['Weekly Limit Remaining', '每周限额剩余'],
        ['Five Hour Limit Remaining', '5 小时限额剩余'],
        ['Refresh quota and credits data', '刷新配额和额度数据'],
        ['Open MCP Config', '打开 MCP 配置'],
        ['Delete server', '删除服务器'],
        ['Keep the app accessible from the menu bar and running in the background when all windows are closed.', '所有窗口关闭后，仍可从系统菜单栏访问应用并使其在后台运行。'],
        ['Automatically prompt you to restart the app when a new update is available. When disabled, you can check for updates manually from the app menu.', '有新版本可用时自动提示您重启应用。禁用后，您可以从应用菜单手动检查更新。'],
        ['Restore', '恢复'],
        ['Copy project', '复制项目'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
    }
});

test('translates Antigravity 2.6.0 archive notifications and exhausted history state', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');
    const cases = [
        ['Archive / Restore', '归档 / 恢复'],
        ['Archive this conversation', '归档此会话'],
        ['Conversation Archived', '会话已归档'],
        ['Failed to archive project', '归档项目失败'],
        ['Failed to archive workspace', '归档工作区失败'],
        ['Failed to unarchive project: project management feature not available', '取消归档项目失败：项目管理功能不可用'],
        ['Project archived', '项目已归档'],
        ['Workspace archived successfully', '工作区已成功归档'],
        ['This chat is archived.', '此会话已归档。'],
        ['View archived conversations in [history](notification://history).', '在[历史记录](notification://history)中查看已归档会话。'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
    }

    assert.ok(engineSource.includes('/^No more older messages, showing (\\\\d+) of (\\\\d+)$/i'));
    assert.ok(engineSource.includes('"没有更早的消息，当前显示 " + shown + " / " + total'));
    assert.ok(engineSource.includes('/^(\\\\d+) tools? disabled$/i'));
    assert.ok(engineSource.includes('num + " 个工具已禁用"'));
});

test('fails closed on macOS signing errors and verifies Windows ASAR integrity resources', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');

    assert.ok(engineSource.includes("['-dr', 'com.apple.quarantine', targetApp]"));
    assert.ok(engineSource.includes("['--verify', '--deep', '--strict', '--verbose=2', targetApp]"));
    assert.ok(engineSource.includes('Windows ELECTRONASAR resource verification failed'));
    assert.ok(engineSource.includes('Get-AuthenticodeSignature'));
});

test('hardens the Windows installer lifecycle and command execution', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');
    const installBat = fs.readFileSync(require.resolve('../双击安装中文汉化.bat'), 'utf8');
    const restoreBat = fs.readFileSync(require.resolve('../双击卸载还原官方英文.bat'), 'utf8');

    assert.match(engineSource, /function ensureWindowsExecutableBackup\(resourcesDir\)/);
    assert.match(engineSource, /function restoreWindowsExecutable\(resourcesDir\)/);
    assert.match(engineSource, /function runNpxCommand\(args\)/);
    assert.match(engineSource, /runNpxCommand\(\['-y', '@electron\/asar', 'extract'/);
    assert.match(engineSource, /runNpxCommand\(\['-y', '@electron\/asar', 'pack'/);
    assert.doesNotMatch(engineSource, /runCommandSync\(`npx -y @electron\/asar/);
    assert.match(engineSource, /Atomics\.wait/);
    assert.match(installBat, /^chcp 65001 >nul$/m);
    assert.match(restoreBat, /^chcp 65001 >nul$/m);
});
