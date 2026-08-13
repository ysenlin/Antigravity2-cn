const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const dictionary = {
    ...require('../dicts/common.json'),
    ...require('../dicts/page_settings.json'),
    ...require('../dicts/page_mcp_knowledge.json'),
};

function generateLocalizationScript() {
    const enginePath = require.resolve('../localization_engine.js');
    const source = fs.readFileSync(enginePath, 'utf8').replace(
        /\nmain\(\);\s*$/,
        '\nmodule.exports = { generateJs };',
    );
    const engineModule = { exports: {} };

    vm.runInNewContext(source, {
        require,
        module: engineModule,
        exports: engineModule.exports,
        process,
        console,
        __dirname: path.dirname(enginePath),
        Buffer,
        SharedArrayBuffer,
        Atomics,
        setTimeout,
        clearTimeout,
    });

    return engineModule.exports.generateJs();
}

function translateTextNode(sourceText) {
    const textNode = {
        nodeType: 3,
        nodeValue: sourceText,
        parentElement: null,
    };
    class FakeElement {
        attachShadow() {
            return { nodeType: 1, childNodes: [] };
        }
    }
    const body = Object.assign(new FakeElement(), {
        nodeType: 1,
        tagName: 'BODY',
        className: '',
        childNodes: [textNode],
        parentElement: null,
        parentNode: null,
        shadowRoot: null,
        getAttribute: () => null,
    });
    textNode.parentElement = body;

    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        Element: FakeElement,
        MutationObserver: class {
            observe() {}
        },
        document: {
            body,
            documentElement: body,
            readyState: 'complete',
            addEventListener() {},
        },
        window: {
            addEventListener() {},
        },
        console,
        setTimeout: () => 0,
        require,
    });

    return textNode.nodeValue;
}

function translateAttribute(sourceText) {
    const attributes = new Map([['title', sourceText]]);
    class FakeElement { attachShadow() { return { nodeType: 1, childNodes: [] }; } }
    const element = Object.assign(new FakeElement(), {
        nodeType: 1, tagName: 'DIV', className: '', childNodes: [], parentElement: null,
        parentNode: null, shadowRoot: null,
        getAttribute: name => attributes.get(name) || null,
        setAttribute: (name, value) => attributes.set(name, value),
    });
    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 }, Element: FakeElement,
        MutationObserver: class { observe() {} },
        document: { body: element, documentElement: element, readyState: 'complete', addEventListener() {} },
        window: { addEventListener() {} }, console, setTimeout: () => 0, require,
    });
    return attributes.get('title');
}

function translateNotification(title, body) {
    let captured;
    class FakeNotification {
        constructor(translatedTitle, options) {
            captured = { title: translatedTitle, body: options.body };
        }
    }
    class FakeElement { attachShadow() { return { nodeType: 1, childNodes: [] }; } }
    const root = Object.assign(new FakeElement(), {
        nodeType: 1, tagName: 'BODY', className: '', childNodes: [], parentElement: null,
        parentNode: null, shadowRoot: null, getAttribute: () => null,
    });
    const window = { Notification: FakeNotification, addEventListener() {} };
    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 }, Element: FakeElement,
        MutationObserver: class { observe() {} },
        document: { body: root, documentElement: root, readyState: 'complete', addEventListener() {} },
        window, console, setTimeout: () => 0, require,
    });
    new window.Notification(title, { body });
    return captured;
}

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
        ['Your Plan:', '您的计划：'],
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

test('translates error recovery controls and usage menu text', () => {
    const cases = [
        ['Agent terminated due to error', '智能体因错误而终止'],
        ['See our', '查看我们的'],
        ['for more help.', '以获取更多帮助。'],
        ['Copy debug info', '复制调试信息'],
        ['Retry', '重试'],
        ['Ignore', '忽略'],
        ['View Usage', '查看用量'],
        ['More options', '更多选项'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
    }
});

test('translates the dynamic MCP configuration error while preserving technical identifiers', () => {
    assert.equal(
        translateTextNode('failed to get tools: calling "tools/list": CONFIGURATION_ERROR: Rust MCP request failed'),
        '获取工具失败：调用 "tools/list" 时发生 CONFIGURATION_ERROR（配置错误）：Rust MCP 请求失败',
    );
    assert.equal(
        translateTextNode('failed to get tools: calling "tools/list": configuration_error: Rust MCP request failed'),
        '获取工具失败：调用 "tools/list" 时发生 configuration_error（配置错误）：Rust MCP 请求失败',
    );
    assert.equal(
        translateAttribute('failed to get tools: calling "tools/list": CONFIGURATION_ERROR: Rust MCP request failed'),
        '获取工具失败：调用 "tools/list" 时发生 CONFIGURATION_ERROR（配置错误）：Rust MCP 请求失败',
    );
    assert.deepEqual(
        translateNotification('MCP Error', 'failed to get tools: calling "tools/list": CONFIGURATION_ERROR: Rust MCP request failed'),
        { title: 'MCP 错误', body: '获取工具失败：调用 "tools/list" 时发生 CONFIGURATION_ERROR（配置错误）：Rust MCP 请求失败' },
    );
});

test('translates dynamic file-size limit errors while preserving measured sizes', () => {
    assert.equal(
        translateTextNode('File exceeds the 20MB display limit (27.4MB).'),
        '文件超过 20 MB 显示上限（27.4 MB）。',
    );
    assert.equal(
        translateTextNode('Recording exceeds 15MB limit (18.2MB).'),
        '录音超过 15 MB 上限（18.2 MB）。',
    );
    assert.equal(
        translateTextNode('File exceeds the 20 MB display limit (27.4 MB).'),
        '文件超过 20 MB 显示上限（27.4 MB）。',
    );
});

test('translates Antigravity 2.7 and 2.8 sidebar, preview, and visible error text', () => {
    const cases = [
        ['Last Prompt', '最后提示时间'],
        ['Pinned Chats Only', '仅固定会话'],
        ['Workspace + Worktree', '工作区 + 工作区树'],
        ['Plugins', '插件'],
        ['Collapse All Folders', '折叠所有文件夹'],
        ['Expand All Folders', '展开所有文件夹'],
        ['Side-by-Side', '并排'],
        ['Side-by-side layout (click to switch to Stacked)', '并排布局（点击切换为堆叠）'],
        ['Stacked layout (click to switch to Side-by-Side)', '堆叠布局（点击切换为并排）'],
        ['Before', '修改前'],
        ['After', '修改后'],
        ['Image preview not available', '图片预览不可用'],
        ['Binary file not shown', '未显示二进制文件'],
        ['Preview unavailable', '预览不可用'],
        ['Not available', '不可用'],
        ['View MCP settings', '查看 MCP 设置'],
        ['Agent encountered an internal error.', '智能体遇到内部错误。'],
        ['Agent execution failed.', '智能体执行失败。'],
        ['An error occurred while submitting your feedback. Please try again.', '提交反馈时出错，请重试。'],
        ['Some non-image binary content was truncated.', '部分非图片二进制内容已被截断。'],
        ['Text file size exceeds 1MB limit', '文本文件大小超过 1 MB 上限'],
        ['PDF file size exceeds 10MB limit', 'PDF 文件大小超过 10 MB 上限'],
        ['The conversation could not be loaded because its data was not found.', '无法加载该会话，因为未找到其数据。'],
        ['The server cleared a prefix of the conversation as it grew too large.', '会话内容过大，服务器已清除前面一部分内容。'],
        ['This tool output was truncated (cut off) because it exceeded the single-step limits. Details are visible in the Inspector.', '该工具输出因超过单步限制而被截断。可在检查器中查看详情。'],
        ['A folder in this project could not be loaded because its location is invalid.', '此项目中的一个文件夹因位置无效而无法加载。'],
        ['Some folders in this project could not be loaded because their locations are invalid.', '此项目中的多个文件夹因位置无效而无法加载。'],
        ['Request timed out', '请求超时'],
        ['Permission denied', '权限不足'],
        ['File not found', '未找到文件'],
        ['Failed to load MCP servers', '加载 MCP 服务器失败'],
        ['Could not determine MCP config file path. Please check your home directory settings.', '无法确定 MCP 配置文件路径。请检查主目录设置。'],
        ['Could not read MCP config file', '无法读取 MCP 配置文件'],
        ['Failed to open MCP config file', '无法打开 MCP 配置文件'],
        ['Failed to write MCP config:', '写入 MCP 配置失败：'],
        ['Error while running MCP tool', '运行 MCP 工具时出错'],
        ['The agent has encountered an internal error.', '智能体遇到内部错误。'],
        ['Error during tool execution', '工具执行时出错'],
        ['Authentication failed', '身份验证失败'],
        ['Conversation unavailable', '会话不可用'],
        ['Could not create project', '无法创建项目'],
        ['Error occurred during import.', '导入时出错。'],
        ['Error loading Browser recording', '加载浏览器录制内容时出错'],
        ['Error Loading Models', '加载模型时出错'],
        ['Error viewing file', '查看文件时出错'],
        ['Failed to delete plugin. Please try again.', '删除插件失败，请重试。'],
        ['Failed to install plugin. Please try again.', '安装插件失败，请重试。'],
        ['Failed to load plugins. Please try again.', '加载插件失败，请重试。'],
        ['Failed to load your customizations. Please try again.', '加载您的自定义设置失败，请重试。'],
        ['Failed to resolve permissions. Please try again.', '解析权限失败，请重试。'],
        ['Failed to submit comment. Please try again.', '提交评论失败，请重试。'],
        ['Failed to update permissions. Please try again.', '更新权限失败，请重试。'],
        ['Folder no longer exists or is unavailable.', '文件夹已不存在或不可用。'],
        ['Preview unavailable due to a notebook parsing error.', '因笔记本解析错误，预览不可用。'],
        ['Setup script failed.', '设置脚本执行失败。'],
        ['Validation failed. Please verify requirements and try again.', '验证失败。请检查要求后重试。'],
        ['Validation timed out.', '验证超时。'],
        ['Unknown error', '未知错误'],
        ['View could not be opened', '无法打开视图'],
        ['Failed to create worktree', '创建工作区树失败'],
        ['Failed to create workspace.', '创建工作区失败。'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
    }
});

test('ships Simplified Chinese localization only', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');

    assert.doesNotMatch(engineSource, /USE_TW|--tw|dicts_tw/);
    for (const removedPath of ['dicts_tw', 'README_TW.md', '双击安装繁体中文.bat', '双击安装繁体中文.command']) {
        assert.equal(fs.existsSync(path.join(__dirname, '..', removedPath)), false, removedPath);
    }
});

test('fails closed on macOS signing errors and verifies Windows ASAR integrity resources', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');

    assert.ok(engineSource.includes("['-dr', 'com.apple.quarantine', targetApp]"));
    assert.ok(engineSource.includes("['--verify', '--deep', '--strict', '--verbose=2', targetApp]"));
    assert.ok(engineSource.includes('Windows ELECTRONASAR resource verification failed'));
    assert.ok(engineSource.includes('Get-AuthenticodeSignature'));
    assert.match(engineSource, /options\.body = dict\[options\.body\] \|\| translateCompositeErrorText\(options\.body\)/);
});

test('hardens the Windows installer lifecycle and command execution', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');
    const installBat = fs.readFileSync(require.resolve('../双击安装中文汉化.bat'), 'utf8');
    const restoreBat = fs.readFileSync(require.resolve('../双击卸载还原官方英文.bat'), 'utf8');

    assert.match(engineSource, /function ensureWindowsExecutableBackup\(resourcesDir\)/);
    assert.match(engineSource, /function restoreWindowsExecutable\(resourcesDir\)/);
    assert.match(engineSource, /return \{ required: true, restored: false \};\s*}\s*\n\s*try \{\s*copyFileWithRetry\(backupPath, exePath\)/);
    assert.match(engineSource, /function rollbackFailed20\(resourcesDir, reason\)/);
    assert.match(engineSource, /return rollbackFailed20\(resourcesDir, 'ASAR 打包失败'\)/);
    assert.match(engineSource, /return rollbackFailed20\(resourcesDir, 'ASAR 完整性同步失败'\)/);
    assert.match(engineSource, /return rollbackFailed20\(resourcesDir, '应用重签名失败'\)/);
    assert.match(engineSource, /catch \(error\) \{\s*console\.error\(`\[\u9519\u8bef\] ASAR 完整性同步异常/);
    assert.match(engineSource, /未找到 Antigravity\.exe，无法同步 Windows ElectronAsar 资源[ -￿]*?return false;/);
    assert.match(engineSource, /function runNpxCommand\(args\)/);
    assert.match(engineSource, /runNpxCommand\(\['-y', '@electron\/asar', 'extract'/);
    assert.match(engineSource, /runNpxCommand\(\['-y', '@electron\/asar', 'pack'/);
    assert.doesNotMatch(engineSource, /runCommandSync\(`npx -y @electron\/asar/);
    assert.match(engineSource, /Atomics\.wait/);
    assert.match(engineSource, /for \(let attempt = 1; attempt <= 20; attempt\+\+\)/);
    assert.match(engineSource, /setTimeout\(resolve, 500\)/);
    assert.match(installBat, /^chcp 65001 >nul$/m);
    assert.match(restoreBat, /^chcp 65001 >nul$/m);
});
