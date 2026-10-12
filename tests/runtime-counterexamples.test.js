const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const vm = require('node:vm');
const { translateTextNode, translateAttribute, translateNotification, translateSplitTextNodes, translateDomFixture } = require('./helpers/localization-fixtures');

test('repository sync screenshot summaries translate completely across text, attributes and browser notifications', () => {
    const cases = [
        ['Check git status', '检查 Git 状态'],
        ['Check Gitea commit SHAs', '检查 Gitea 提交 SHA'],
        ['Get latest commit details', '获取最新提交详情'],
        ['Shallow fetch and reset', '浅层拉取并重置'],
        ['Check git log and status', '检查 Git 日志和状态'],
        ['Run tests on updated code', '运行更新后代码的测试'],
    ];
    for (const [source, expected] of cases) {
        for (const [input, output] of [[source, expected], [source + ' >', expected + ' >'],
            [source + ' finished', expected + ' 已完成'], [source + ' completed ›', expected + ' 已完成 ›']]) {
            assert.equal(translateTextNode(input), output, 'text: ' + input);
            assert.equal(translateAttribute(input), output, 'attribute: ' + input);
            assert.deepEqual(translateNotification(input, input), { title: output, body: output });
        }
        assert.equal(translateDomFixture({ boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: source }).text, source);
        assert.equal(translateDomFixture({ targetTag: 'CODE', sourceText: source }).text, source);
    }
});

test('split repository summaries translate their description and survive reused-node updates without changing icons', () => {
    assert.deepEqual(translateSplitTextNodes(['Check ', 'Gitea commit SHAs', ' finished'], 1), ['检查 ', 'Gitea 提交 SHA', ' 已完成']);
    assert.deepEqual(translateSplitTextNodes(['Run ', 'tests on updated code']), ['运行 ', '更新后代码的测试']);
    assert.deepEqual(translateSplitTextNodes(['Get ', 'latest commit details']), ['获取 ', '最新提交详情']);
    assert.deepEqual(translateSplitTextNodes(['Check', 'git status']), ['检查 ', 'Git 状态']);
    assert.equal(translateDomFixture({ targetTag: 'BUTTON', siblingText: 'Check', sourceText: 'Run tests on updated code' }).text,
        '运行更新后代码的测试', 'a neighboring button must not become a split prefix');
    translateDomFixture({ exercise({ target, textNode, FakeElement, dispatch }) {
        const details = { nodeType: 3, nodeValue: 'tests on updated code', parentElement: target, parentNode: target };
        const icon = new FakeElement('SVG');
        icon.parentElement = icon.parentNode = target;
        textNode.nodeValue = 'Run ';
        target.childNodes.push(details, icon);
        dispatch([{ type: 'childList', target, addedNodes: [textNode, details, icon] }]);
        assert.equal(target.textContent, '运行 更新后代码的测试');
        details.nodeValue = 'proprietary ReportsAPI checks';
        dispatch([{ type: 'characterData', target: details }]);
        assert.equal(target.textContent, 'Run proprietary ReportsAPI checks');
        let repeatWrites = 0;
        for (const fragment of [textNode, details]) {
            let stored = fragment.nodeValue;
            Object.defineProperty(fragment, 'nodeValue', {
                get() { return stored; },
                set(value) { repeatWrites++; stored = value; },
            });
        }
        for (let replay = 0; replay < 2; replay++) dispatch([{ type: 'characterData', target: details }]);
        assert.equal(repeatWrites, 0, 'replaying an unknown label must not create a MutationObserver write loop');
        textNode.nodeValue = 'Check ';
        details.nodeValue = 'Gitea commit SHAs';
        dispatch([{ type: 'characterData', target: textNode }, { type: 'characterData', target: details }]);
        assert.equal(target.textContent, '检查 Gitea 提交 SHA');
        details.nodeValue = 'git log and status';
        dispatch([{ type: 'characterData', target: details }]);
        assert.equal(target.textContent, '检查 Git 日志和状态');
        textNode.nodeValue = 'Check ';
        dispatch([{ type: 'characterData', target: textNode }]);
        assert.equal(target.textContent, '检查 Git 日志和状态');
        assert.equal(target.childNodes.at(-1), icon);
    } });
    translateDomFixture({ exercise({ target, textNode, FakeElement, dispatch }) {
        const code = new FakeElement('CODE');
        const content = { nodeType: 3, nodeValue: 'tests on updated code', parentElement: code, parentNode: code };
        code.parentElement = code.parentNode = target;
        code.childNodes.push(content);
        textNode.nodeValue = 'Run ';
        target.childNodes.push(code);
        dispatch([{ type: 'childList', target, addedNodes: [textNode, code] }]);
        assert.equal(content.nodeValue, 'tests on updated code', 'a neighboring code block is not a UI summary');
        assert.equal(textNode.nodeValue, 'Run ');
    } });
});

test('unrecognized prose stays whole while explicit commands and queries retain their original spelling and spacing', () => {
    assert.equal(translateTextNode('Running commands'), '正在运行 命令');
    assert.equal(translateAttribute('Running commands'), '正在运行 命令');
    assert.equal(translateTextNode('Running node --test'), '正在运行 node --test');
    assert.equal(translateAttribute('Running node --test'), '正在运行 node --test');
    assert.equal(translateTextNode('Running node --test completed'), '运行 node --test 已完成');
    assert.equal(translateTextNode('Running files completed'), '运行 文件 已完成');
    for (const source of ['Run proprietary ReportsAPI checks', 'Search confidential catalog entries',
        'Check Gitea commit SHAs outside the sandbox is not allowed', 'Run unfamiliar tests on updated code']) {
        for (const input of [source, source + ' >', source + ' finished', source + ' completed ›']) {
            assert.equal(translateTextNode(input), input);
            assert.equal(translateAttribute(input), input);
        }
        const parts = source.split(/ (.*)/s).filter(Boolean);
        parts[0] += ' ';
        assert.deepEqual(translateSplitTextNodes(parts), parts);
    }
    for (const [source, expected] of [
        ['Run node -e "console.log(\'a  b\')"', '运行 node -e "console.log(\'a  b\')"'],
        ['Run npm  test -- --grep "CaseSensitive"', '运行 npm  test -- --grep "CaseSensitive"'],
        ['Search GB/T 14885 asset classification', '搜索 GB/T 14885 asset classification'],
        ['Run native:overlay:check', '运行 native:overlay:check'],
    ]) {
        assert.equal(translateTextNode(source), expected);
        assert.equal(translateAttribute(source), expected);
        assert.equal(translateTextNode(source + ' finished'), expected + ' 已完成');
        assert.equal(translateAttribute(source + ' finished'), expected + ' 已完成');
        const inputParts = source.match(/^(\S+\s+)(.+)$/s);
        const outputParts = expected.match(/^(\S+\s+)(.+)$/s);
        assert.deepEqual(translateSplitTextNodes([inputParts[1], inputParts[2]], 1), [outputParts[1], outputParts[2]]);
    }
});

test('completed questionnaire counts translate only inside the actual result header', () => {
    const header = { class: 'flex items-center gap-1.5 border-b border-border px-2 py-1.5 text-xs text-secondary-foreground' };
    for (const [source, expected] of [['1 question', '1 个问题'], ['2 questions', '2 个问题'], ['12 questions', '12 个问题']]) {
        assert.equal(translateDomFixture({ boundaryAttributes: header, targetTag: 'SPAN', sourceText: source }).text, expected);
        assert.equal(translateTextNode(source), source);
        for (const boundary of [{ 'data-testid': 'user-input-step' }, { 'data-ag-localization-skip': '' }, { class: 'code-view' }]) {
            assert.equal(translateDomFixture({ boundaryAttributes: { ...header, ...boundary }, targetTag: 'SPAN', sourceText: source }).text, source);
        }
    }
    assert.equal(translateDomFixture({ boundaryAttributes: header, targetTag: 'SPAN', sourceText: '2 questions about code' }).text, '2 questions about code');
    translateDomFixture({ boundaryAttributes: header, targetTag: 'SPAN', sourceText: '2', exercise({ target, textNode, dispatch }) {
        const word = { nodeType: 3, nodeValue: ' question', parentNode: target, parentElement: target };
        const suffix = { nodeType: 3, nodeValue: 's', parentNode: target, parentElement: target };
        target.childNodes.push(word, suffix);
        dispatch([{ type: 'childList', target, addedNodes: [word, suffix] }]);
        assert.equal(target.textContent, '2 个问题');
        assert.equal(textNode.nodeValue, '2');
        textNode.nodeValue = '1';
        dispatch([{ type: 'characterData', target: textNode }]);
        assert.equal(target.textContent, '1 个问题');
        word.nodeValue = ' question';
        suffix.nodeValue = 's';
        dispatch([{ type: 'characterData', target: word }, { type: 'characterData', target: suffix }]);
        assert.equal(target.textContent, '1 个问题');
    } });
});

test('application version labels preserve numeric versions and unknown descriptions', () => {
    for (const version of ['2.22.0', '2.23.1', '2.22.0.0', '2.23.0-beta.1+BuildABC']) {
        const source = 'Version ' + version;
        assert.equal(translateTextNode(source), '版本 ' + version);
        assert.equal(translateAttribute(source), '版本 ' + version);
        assert.equal(translateDomFixture({ boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: source }).text, source);
        assert.equal(translateDomFixture({ targetTag: 'CODE', sourceText: source }).text, source);
    }
    for (const source of ['Version GPT-OSS', 'Version 2.22.0 is installed', 'Version /tmp/2.22.0', 'Version 2.22']) {
        assert.equal(translateTextNode(source), source);
    }
});

test('live questionnaire labels translate whole and split asking and asked states', () => {
    for (const [source, expected] of [
        ['Asking 1 question', '正在询问 1 个问题'],
        ['Asking 3 questions', '正在询问 3 个问题'],
        ['Asked 1 question', '已询问 1 个问题'],
        ['Asked 3 questions', '已询问 3 个问题'],
        ['Other (write your answer)', '其他（请填写答案）'],
        ['Cancel questionnaire', '取消问卷'],
        ['Continue', '继续'],
        ['Continue ↵', '继续 ↵'],
        ['User cancelled agent execution', '用户已取消智能体执行'],
    ]) {
        assert.equal(translateTextNode(source), expected);
        assert.equal(translateAttribute(source), expected);
        assert.deepEqual(translateNotification(source, source), { title: expected, body: expected });
        assert.equal(translateDomFixture({ boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: source }).text, source);
    }
    assert.deepEqual(translateSplitTextNodes(['Continue', ' ↵']), ['继续', ' ↵']);
    for (const [prefix, translated] of [['Asking', '正在询问'], ['Asked', '已询问']]) {
        assert.deepEqual(translateSplitTextNodes([prefix, '1 question']), [translated, '1 个问题']);
        assert.deepEqual(translateSplitTextNodes([prefix, '3 questions'], 1), [translated, '3 个问题']);
        assert.deepEqual(translateSplitTextNodes([prefix + ' ', '3', ' questions']), [translated + ' ', '3', ' 个问题']);
        assert.deepEqual(translateSplitTextNodes([prefix, '1 question about code']), [prefix, '1 question about code']);
    }
    for (const source of ['Asking', 'Asked', '1 question', 'Asking several questions', 'Asking 1 question about code']) {
        assert.equal(translateTextNode(source), source);
    }
    translateDomFixture({ targetTag: 'TEXTAREA', sourceText: 'Other (write your answer)', exercise({ target, dispatch, textNode }) {
        target.setAttribute('placeholder', 'Other (write your answer)');
        dispatch([{ type: 'attributes', target, attributeName: 'placeholder' }]);
        assert.equal(target.getAttribute('placeholder'), '其他（请填写答案）');
        assert.equal(textNode.nodeValue, 'Other (write your answer)', 'do not translate the answer itself');
    } });
});

test('questionnaire progress translates only a complete split numeric counter', () => {
    assert.deepEqual(translateSplitTextNodes(['1', ' of ', '2']), ['1', ' / ', '2']);
    assert.deepEqual(translateSplitTextNodes(['2', ' of ', '12'], 2), ['2', ' / ', '12']);
    assert.deepEqual(translateSplitTextNodes(['part', ' of ', 'a question']), ['part', ' of ', 'a question']);
    assert.deepEqual(translateSplitTextNodes(['1', ' of ', '2.md']), ['1', ' of ', '2.md']);
});

test('split questionnaire labels survive count updates and transitions on reused nodes', () => {
    translateDomFixture({ exercise({ target, textNode, dispatch }) {
        const count = { nodeType: 3, nodeValue: '1 question', parentNode: target, parentElement: target };
        textNode.nodeValue = 'Asking';
        target.childNodes.push(count);
        dispatch([{ type: 'childList', target, addedNodes: [textNode, count] }]);
        assert.equal(target.textContent, '正在询问1 个问题');
        for (const [prefix, amount, expected] of [
            ['Asked', '1 question', '已询问1 个问题'],
            ['Asking', '2 questions', '正在询问2 个问题'],
            ['Asked', '2 questions', '已询问2 个问题'],
        ]) {
            textNode.nodeValue = prefix;
            dispatch([{ type: 'characterData', target: textNode }]);
            count.nodeValue = amount;
            dispatch([{ type: 'characterData', target: count }]);
            assert.equal(target.textContent, expected);
        }
    } });
});

test('counted activities preserve quantities and support complete noun forms across surfaces', () => {
    const cases = [
        ['Edited 2 files', '已编辑 2 个文件'],
        ['Explored 2 files, read 3 files', '已探索 2 个文件, 已读取 3 个文件'],
        ['Read 1 directory', '已读取 1 个目录'], ['Read 2 directories', '已读取 2 个目录'],
        ['Read 1 search', '已读取 1 次搜索'], ['Read 2 searches', '已读取 2 次搜索'],
        ['Checked 2 commands', '已检查 2 个命令'], ['Installed 2 packages', '已安装 2 个软件包'],
        ['Ran tests', '已运行 测试'], ['Ran 2 tests', '已运行 2 次测试'],
        ['Cancelled 2 commands', '已取消 2 个命令'], ['2 tools enabled', '2 个工具已启用'],
        ['1 file changed', '1 个文件已更改'], ['Worked for 2 seconds', '已工作 2 秒'],
        ['Asked 1 question ▼', '已询问 1 个问题 ▼'],
    ];
    for (const [input, expected] of cases) {
        assert.equal(translateTextNode(input), expected, 'text: ' + input);
        assert.equal(translateAttribute(input), expected, 'attribute: ' + input);
        assert.deepEqual(translateNotification(input, input), { title: expected, body: expected }, 'browser: ' + input);
    }
    assert.equal(translateTextNode('Edited feature branch'), '已编辑 feature branch');
    for (const input of ['Explored 2 filesystems', 'Found 2 file_search_v2', 'Read 1 directory_service', 'Checked status', 'Checked something unknown here >']) {
        assert.equal(translateTextNode(input), input, input);
        assert.equal(translateAttribute(input), input, input);
    }
});

test('known tool descriptions cover past and present forms without changing technical targets', () => {
    for (const [input, expected] of [['List scripts in dws', '列出 dws 中的脚本'], ['Listed scripts in dws', '已列出 dws 中的脚本'], ['Listing scripts in dws', '正在列出 dws 中的脚本']]) {
        assert.equal(translateTextNode(input), expected);
        assert.equal(translateAttribute(input), expected);
    }
    assert.equal(translateAttribute('List scripts in C:\\My  Projects'), '列出 C:\\My  Projects 中的脚本');
    const input = 'Message queued. 1 message in queue. Sends after agent finishes working. Actions available: Send Now, Edit, Delete.';
    const expected = '消息已排队。队列中有 1 条消息。将在智能体完成工作后发送。可用操作：立即发送、编辑、删除。';
    assert.equal(translateTextNode(input), expected);
    assert.equal(translateAttribute(input), expected);
});

test('split labels translate connectors and history counts with scoped plural suffixes', () => {
    assert.deepEqual(translateSplitTextNodes(['Explored ', 'files', ', ran ', 'commands']), ['已探索', '文件', ', 已运行 ', '命令']);
    assert.deepEqual(translateSplitTextNodes(['Load older messages, showing ', '10', ' of ', '20']), ['加载更早的消息，当前显示 ', '10', ' / ', '20']);
    assert.deepEqual(translateSplitTextNodes(['No more older messages, showing ', '10', ' of ', '20']), ['没有更早的消息，当前显示 ', '10', ' / ', '20']);
    assert.deepEqual(translateSplitTextNodes(['1 ', 'file', 's']), ['1 ', '个文件', '']);
    assert.deepEqual(translateSplitTextNodes(['some ', 'file', 's']), ['some ', '文件', 's']);
    assert.deepEqual(translateSplitTextNodes(['Load older messages, showing ', 'many', ' of ', 'all']), ['Load older messages, showing ', 'many', ' of ', 'all']);
});

test('preexisting open ShadowRoots are traversed and observed while user content stays untouched', () => {
    const result = translateDomFixture({ shadow: true, inspectObservation: true, sourceText: 'Browse the Marketplace', sourceTitle: 'Browse the Marketplace' });
    assert.deepEqual(result, { text: '浏览市场', title: '浏览市场', initialText: '浏览市场', initialTitle: '浏览市场', shadowObserved: true });
    const direct = translateDomFixture({ shadow: true, directShadowText: true, inspectObservation: true });
    assert.equal(direct.initialText, '打开 Antigravity IDE');
    assert.equal(direct.shadowObserved, true);
    const blocked = translateDomFixture({ shadow: true, directShadowText: true, boundaryAttributes: { 'data-testid': 'user-input-step' }, inspectObservation: true });
    assert.equal(blocked.initialText, 'Open Antigravity IDE');
    assert.equal(blocked.text, 'Open Antigravity IDE');
});

test('native Notification and dialogs use the injected shared counted-label translator', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-native-labels-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    fs.mkdirSync(path.join(root, 'dist'));
    fs.writeFileSync(path.join(root, 'dist/main.js'), 'const gotTheLock = electron_1.app.requestSingleInstanceLock();');
    fs.writeFileSync(path.join(root, 'dist/preload.js'), '');
    assert.equal(require('../lib/injections').inject2xBundles(root), true);
    const main = fs.readFileSync(path.join(root, 'dist/main.js'), 'utf8');
    const start = main.indexOf('/* --- MAIN TRANSLATION START --- */');
    const end = main.indexOf('/* --- MAIN TRANSLATION END --- */') + '/* --- MAIN TRANSLATION END --- */'.length;
    class Notification {
        constructor(options) { this.options = options; Object.assign(this, options); }
        show() { return this; }
    }
    const electron = { Notification, dialog: { showMessageBox: options => options } };
    vm.runInNewContext(main.slice(start, end), { require: () => electron });
    for (const [input, expected] of [['Read 2 files', '已读取 2 个文件'], ['1 file changed', '1 个文件已更改'], ['Asked 2 questions', '已询问 2 个问题'], ['Worked for 2 seconds', '已工作 2 秒'], ['Invoked subagent: DeepCoder', '已调用子智能体：DeepCoder'], ['Defining WorkSpace_Inspector.v2 subagent ∨', '正在定义子智能体 WorkSpace_Inspector.v2 ∨'], ['Defined workspace-inspector subagent', '已定义子智能体 workspace-inspector'], ['Searched web: "a  b"', '已搜索网页："a  b"']]) {
        const notice = new electron.Notification({ title: input, body: input, silent: true }).show();
        assert.equal(notice.title, expected);
        assert.equal(notice.body, expected);
        assert.equal(notice.options.silent, true);
        const dialog = electron.dialog.showMessageBox({ message: input, detail: input, buttons: ['Cancel'] });
        assert.equal(dialog.message, expected);
        assert.equal(dialog.detail, expected);
    }
    assert.equal(new electron.Notification({ body: 'Found 2 file_search_v2' }).show().body, 'Found 2 file_search_v2');
    for (const [input, expected] of [
        ['Unable to load PDF: /tmp/My  “Project”/report.pdf', '无法加载 PDF: /tmp/My  “Project”/report.pdf'],
        ['This location cannot be opened in WSL: C:\\My  Project\\src', '无法在 WSL 中打开此位置：C:\\My  Project\\src'],
        ['svc: failed to get tools: calling "tools/list": INTERNAL_ERROR: unexpected  “payload”', 'svc: 获取工具失败：调用 "tools/list" 时发生 INTERNAL_ERROR（内部错误）：unexpected  “payload”'],
    ]) {
        assert.equal(new electron.Notification({ body: input }).show().body, expected);
        assert.equal(electron.dialog.showMessageBox({ detail: input }).detail, expected);
    }
});

test('confirmed current-cache labels and full messages translate in text and attributes', () => {
    const cases = [
        ['Bundled With the App', '随应用附带'], ['Listed in Your Config', '来自您的配置'],
        ['Found in This Workspace', '在此工作区中找到'], ['By phase', '按阶段'], ['By step type', '按步骤类型'],
        ['Search in document...', '在文档中搜索...'], ['Search Recent Workspaces', '搜索最近的工作区'],
        ['All changes since the branch point', '自分支创建点以来的全部更改'],
        ['Cannot start best-of-N mode: some subagents are still running.', '仍有部分子智能体在运行，无法启动 N 选优模式。'],
        ['Cannot start best-of-N mode: some background tasks are still running.', '仍有部分后台任务在运行，无法启动 N 选优模式。'],
        ['Sending transcribed message...', '正在发送转录消息...'],
        ['Describe your Remote Control issue...', '请描述您的远程控制问题...'],
        ['A permanent Chief of Staff conversation in the sidebar that manages your other conversations: delegate tasks, check status, and read results from one place.', '在侧边栏保留一个参谋长会话，统一管理其他会话：委派任务、查看状态和读取结果。'],
        ['Adds an Autonomous Mode switch to the modes dropdown below the input box. Turns sent with it on run non-interactively: the agent does not ask questions or request new permissions.', '在输入框下方的模式下拉菜单中添加自主模式开关。开启后发送的轮次将以非交互方式运行：智能体不会提问或请求新权限。'],
        ['Agent never asks for review. This maximizes the autonomy of the Agent, but also has the highest risk of the Agent operating over unsafe or injected Artifact content.', '智能体从不请求审查。这能最大化智能体的自主性，但处理不安全或被注入内容的交付件时风险也最高。'],
        ['No models are available for your current project or account. Please check your project settings and IAM permissions.', '当前项目或账户没有可用模型。请检查项目设置和 IAM 权限。'],
        ['Proceed Anyway', '仍然继续'], ['Not now', '暂不'], ['Got it', '知道了'],
        ['Tool Calls', '工具调用'], ['Terminal input', '终端输入'], ['Subagent Conversation', '子智能体会话'],
        ['Manifest Changes', '清单更改'], ['Context Menus', '右键菜单'], ['In review', '审查中'],
        ['Already exists', '已存在'], ['Not found', '未找到'],
    ];
    for (const [source, expected] of cases) {
        assert.equal(translateTextNode(source), expected, 'text: ' + source);
        assert.equal(translateAttribute(source), expected, 'attribute: ' + source);
    }
    for (const source of ['in_review', 'battle_manifest', 'file_search_v2', 'Codebase_Researcher']) {
        assert.equal(translateTextNode(source), source);
        assert.equal(translateAttribute(source), source);
    }
});

test('current frontend activity templates preserve subagent identifiers, paths, URLs and queries', () => {
    const cases = [
        ['Invoked subagent: DeepCoder', '已调用子智能体：DeepCoder'],
        ['Read URL: https://Example.test/A?s=1', '已读取 URL：https://Example.test/A?s=1'],
        ['Opened browser: https://Example.test', '已打开浏览器：https://Example.test'],
        ['Searched web: "2 filesystems"', '已搜索网页："2 filesystems"'],
        ['Searched for files: src/Items*.ts', '已搜索文件：src/Items*.ts'],
        ['Code search: "DirectoryService"', '代码搜索："DirectoryService"'],
        ['Internal search: "FooBar"', '内部搜索："FooBar"'],
        ['Browser task: "Check Example.test"', '浏览器任务："Check Example.test"'],
        ['Listed directory C:\\Repo\\Modules', '已列出目录 C:\\Repo\\Modules'],
        ['Listed directory C:\\My  Projects\\Modules', '已列出目录 C:\\My  Projects\\Modules'],
        ['Searched web: "a  b"', '已搜索网页："a  b"'],
    ];
    for (const [input, expected] of cases) {
        assert.equal(translateTextNode(input), expected, 'text: ' + input);
        assert.equal(translateAttribute(input), expected, 'attribute: ' + input);
        assert.deepEqual(translateNotification(input, input), { title: expected, body: expected });
    }
    for (const input of ['Invoked subagent-like service', 'Read URLConnection', 'Browser tasks are unavailable here', 'Unknown message\nwith more context']) {
        assert.equal(translateTextNode(input), input);
        assert.equal(translateAttribute(input), input);
        assert.deepEqual(translateNotification(input, input), { title: input, body: input });
    }
});

test('subagent definition states preserve internal identifiers and collapse suffixes', () => {
    const cases = [
        ['Defined workspace-inspector subagent', '已定义子智能体 workspace-inspector'],
        ['Defining workspace-inspector subagent', '正在定义子智能体 workspace-inspector'],
        ['Defining WorkSpace_Inspector.v2 subagent ∨', '正在定义子智能体 WorkSpace_Inspector.v2 ∨'],
        ['Defined WorkSpace_Inspector.v2 subagent >', '已定义子智能体 WorkSpace_Inspector.v2 >'],
    ];
    for (const [input, expected] of cases) {
        assert.equal(translateTextNode(input), expected, 'text: ' + input);
        assert.equal(translateAttribute(input), expected, 'attribute: ' + input);
        assert.deepEqual(translateNotification(input, input), { title: expected, body: expected });
    }
    for (const input of ['workspace-inspector', 'Defined workspace-inspector subagent successfully', 'Defining a new subagent in this workspace', 'Defined workspace-inspector subagent-like service']) {
        assert.equal(translateTextNode(input), input);
        assert.equal(translateAttribute(input), input);
        assert.deepEqual(translateNotification(input, input), { title: input, body: input });
    }
    for (const options of [{ targetTag: 'CODE' }, { boundaryAttributes: { 'data-testid': 'user-input-step' } }]) {
        assert.equal(translateDomFixture({ ...options, sourceText: cases[0][0] }).text, cases[0][0]);
    }
    assert.deepEqual(translateSplitTextNodes(['Defined', 'workspace-inspector subagent']), ['已定义子智能体 ', 'workspace-inspector']);
    assert.deepEqual(translateSplitTextNodes(['Defining ', 'WorkSpace_Inspector.v2 subagent', ' ∨']), ['正在定义子智能体 ', 'WorkSpace_Inspector.v2', ' ∨']);
    assert.deepEqual(translateSplitTextNodes(['已定义子智能体 ', 'workspace-inspector subagent'], 1), ['已定义子智能体 ', 'workspace-inspector']);
    assert.deepEqual(translateSplitTextNodes(['Defined', 'workspace-inspector']), ['Defined', 'workspace-inspector']);
    assert.deepEqual(translateSplitTextNodes(['Defined', 'workspace-inspector subagent successfully']), ['Defined', 'workspace-inspector subagent successfully']);
});

test('known tool summaries translate exactly and unknown completed titles retain their full task name', () => {
    const cases = [
        ['Git status check', 'Git 状态检查'],
        ['Web search query', '网页搜索查询'],
        ['Localization engine check', '本地化引擎检查'],
        ['Conversation status tests', '会话状态测试'],
        ['Renderer rule order and counterexample tests', '渲染器规则顺序与反例测试'],
        ['Audit and installer governance tests', '审计与安装器治理测试'],
        ['Git diff check', 'Git diff 检查'],
        ['Terminal command check', '终端命令检查'],
        ['Clean verification file', '清理验证文件'],
    ];
    for (const [input, expected] of cases) {
        assert.equal(translateTextNode(input), expected, 'text: ' + input);
        assert.equal(translateAttribute(input), expected, 'attribute: ' + input);
    }
    assert.equal(translateTextNode('Conversation status tests completed'), '会话状态测试 已完成');
    assert.equal(translateAttribute('Conversation status tests completed'), '会话状态测试 已完成');
    assert.equal(translateTextNode('Conversation status tests finished >'), '会话状态测试 已完成 >');
    assert.equal(translateTextNode('Inspect proprietary ReportsAPI tests'), 'Inspect proprietary ReportsAPI tests');
    assert.equal(translateTextNode('Conversation status proprietary ReportsAPI tests completed'), 'Conversation status proprietary ReportsAPI tests 已完成');
});
