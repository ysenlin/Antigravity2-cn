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
test('localizes MCP deletion confirmations while preserving emphasized server names', () => {
    const prefix = 'Are you sure you want to delete ';
    const suffix = '? This will remove it from your MCP configuration.';
    for (const serverName of ['MCP_Sql-v2', 'Plan', '数据源', 'MCP  SQL']) {
        const translated = ['确定要删除 MCP 服务器“', serverName, '”吗？这会将其从 MCP 配置中移除。'];
        assert.equal(translateTextNode(prefix + serverName + suffix), translated.join(''));
        assert.deepEqual(translateSplitTextNodes([prefix, serverName, suffix], 1), translated);
        assert.deepEqual(translateSplitTextNodes([prefix, serverName, translated[2]], 1), translated);
        assert.deepEqual(translateSplitTextNodes(translated, 1), translated);
    }
    for (const source of [prefix, suffix, 'Are you sure you want to delete demo? This cannot be undone.']) {
        assert.equal(translateTextNode(source), source);
    }
    const source = prefix + 'MCP_Sql-v2' + suffix;
    for (const boundaryAttributes of [
        { 'data-ag-localization-skip': '' }, { 'data-testid': 'user-input-step' },
    ]) {
        assert.equal(translateDomFixture({ boundaryAttributes, sourceText: source }).text, source);
    }
    assert.equal(translateDomFixture({ targetTag: 'CODE', sourceText: source }).text, source);
});

test('localizes the compact relative timestamp family with the ago suffix', () => {
    for (const [source, expected] of [
        ['1s', '1秒前'], ['5m', '5分钟前'], ['2h', '2小时前'],
        ['3d', '3天前'], ['4w', '4周前'], ['6mo', '6个月前'], ['2yr', '2年前'],
    ]) {
        assert.equal(translateTextNode(source), expected, source);
        assert.equal(translateTextNode(source + ' ago'), expected, source + ' ago');
        assert.equal(translateTextNode(expected), expected);
    }
    assert.equal(translateTextNode('Just now'), '刚刚');
    assert.equal(translateTextNode(' 5m AGO '), '5分钟前');
    assert.equal(translateNotification('Info', '5m ago').body, '5分钟前');
    for (const source of ['5ms ago', '5m later', '5m ago extra', 'timestamp: 5m ago']) {
        assert.equal(translateTextNode(source), source);
    }
    for (const boundaryAttributes of [
        { 'data-ag-localization-skip': '' }, { 'data-testid': 'user-input-step' },
    ]) {
        assert.equal(translateDomFixture({ boundaryAttributes, sourceText: '5m ago' }).text, '5m ago');
    }
    assert.equal(translateDomFixture({ targetTag: 'CODE', sourceText: '5m ago' }).text, '5m ago');
});

test('preserves 2.23 file viewer content across English and translated container labels', () => {
    for (const label of ['File Viewer', '文件查看器', 'Virtual File Viewer', '虚拟文件查看器']) {
        for (const shadow of [false, true]) {
            const result = translateDomFixture({ boundaryAttributes: { 'aria-label': label }, shadow,
                sourceText: 'Running tests', sourceTitle: 'Allow rerunning tests?' });
            assert.equal(result.text, 'Running tests');
            assert.equal(result.title, 'Allow rerunning tests?');
        }
    }
    const toolbar = translateDomFixture({ boundaryAttributes: { 'aria-label': 'File Viewer header' },
        sourceText: 'Add comment', sourceTitle: 'Add comment' });
    assert.equal(toolbar.text, '添加评论');
    assert.equal(toolbar.title, '添加评论');
    const commentButton = translateDomFixture({ boundaryAttributes: { 'aria-label': 'File Viewer' },
        targetTag: 'BUTTON', targetAttributes: { 'data-testid': 'gutter-comment-button' }, sourceText: '', sourceTitle: 'Add inline comment' });
    assert.equal(commentButton.title, '添加行内评论');
    for (const [text, title, expected, expectedTitle] of [
        ['Comment', 'Comment ⌥⌘M', '添加评论', '添加评论 ⌥⌘M'],
        ['Quote', 'Quote ⌘L', '引用', '引用 ⌘L'],
        ['Comment on this code', 'Quote unsupported explanation', 'Comment on this code', 'Quote unsupported explanation'],
    ]) {
        const control = translateDomFixture({ boundaryAttributes: { 'aria-label': 'File Viewer' },
            targetTag: 'BUTTON', targetAttributes: { 'data-testid': 'selection-comment-button' }, sourceText: text, sourceTitle: title });
        assert.equal(control.text, expected);
        assert.equal(control.title, expectedTitle);
        assert.equal(translateDomFixture({ boundaryAttributes: { 'aria-label': 'File Viewer' }, sourceText: text }).text, text);
    }
    const openFileBtn = translateDomFixture({ boundaryAttributes: { 'aria-label': 'File Viewer' },
        targetTag: 'BUTTON', sourceText: 'Open File', sourceTitle: 'Open File' });
    assert.equal(openFileBtn.text, '打开文件');
    assert.equal(openFileBtn.title, '打开文件');
    const userButton = translateDomFixture({ boundaryAttributes: { 'aria-label': 'File Viewer', 'data-testid': 'user-input-step' },
        targetTag: 'BUTTON', sourceText: 'Running tests', sourceTitle: 'Add inline comment' });
    assert.equal(userButton.title, 'Add inline comment');
});

test('translates official 2.23 comment UI while protecting file payload and comment drafts', () => {
    for (const shadow of [false, true]) translateDomFixture({ boundaryAttributes: { 'aria-label': 'File Viewer' }, shadow,
        exercise({ target, FakeElement, dispatch }) {
            const add = (parent, tag, attrs, text) => {
                const element = new FakeElement(tag, attrs);
                element.parentElement = parent; element.parentNode = parent; parent.childNodes.push(element);
                if (text !== undefined) element.childNodes.push({ nodeType: 3, nodeValue: text, parentElement: element, parentNode: element });
                return element;
            };
            const content = add(target, 'DIV', { 'data-testid': 'commentable-content' });
            const line = add(content, 'DIV', { class: 'code-line' });
            const payload = add(line, 'DIV', { class: 'line-content', title: 'Add Comment' }, 'git  status --short');
            const codeButton = add(payload, 'BUTTON', { title: 'Cancel' }, 'Main Agent');
            const box = add(content, 'DIV', { 'data-testid': 'comment-box', 'data-find-ignore': 'true' });
            const placeholder = add(box, 'SPAN', {}, 'Leave a comment');
            const editor = add(box, 'DIV', { contenteditable: 'true', 'aria-label': 'Message input' }, 'Main Agent');
            const cancel = add(box, 'BUTTON', { 'data-testid': 'comment-box-cancel' }, 'Cancel');
            const submit = add(box, 'BUTTON', { 'data-testid': 'comment-box-submit' }, 'Add Comment');
            const mic = add(box, 'BUTTON', { 'aria-label': 'Record voice memo' });
            const card = add(content, 'DIV', { 'data-testid': 'comment-card' });
            const body = add(card, 'DIV', { 'data-testid': 'comment-card-text', title: 'Cancel' }, 'Running tests');
            const edit = add(card, 'BUTTON', { 'data-testid': 'comment-card-edit' }, 'Edit Comment');
            dispatch([{ type: 'childList', target, addedNodes: [content] }]);
            assert.equal(placeholder.textContent, '添加评论');
            assert.equal(cancel.textContent, '取消'); assert.equal(submit.textContent, '添加评论');
            assert.equal(mic.getAttribute('aria-label'), '录制语音备忘');
            assert.equal(editor.getAttribute('aria-label'), '消息输入框'); assert.equal(editor.textContent, 'Main Agent');
            assert.equal(edit.textContent, '编辑评论');
            assert.equal(body.textContent, 'Running tests'); assert.equal(body.getAttribute('title'), 'Cancel');
            assert.equal(payload.childNodes[0].nodeValue, 'git  status --short');
            assert.equal(payload.getAttribute('title'), 'Add Comment'); assert.equal(codeButton.textContent, 'Main Agent');
            editor.childNodes[0].nodeValue = 'Show 3 more...';
            dispatch([{ type: 'characterData', target: editor.childNodes[0] }]);
            assert.equal(editor.textContent, 'Show 3 more...');
            placeholder.childNodes[0].nodeValue = 'Leave a comment';
            dispatch([{ type: 'characterData', target: placeholder.childNodes[0] }]);
            assert.equal(placeholder.textContent, '添加评论');
        } });
});

test('localizes sidebar sorting and read-state actions in text and attributes', () => {
    for (const [source, expected] of [
        ['Sort By', '排序方式'], ['Mark All as Read', '全部标记为已读'],
        ['Sort Projects', '排序项目'], ['Sort Workspaces', '排序工作区'], ['Auto Pin', '自动置顶'],
    ]) {
        assert.equal(translateTextNode(source), expected);
        assert.equal(translateAttribute(source), expected);
        assert.equal(translateDomFixture({ boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: source }).text, source);
    }
});

test('localizes the completed inline-comment count without translating commentary', () => {
    for (const count of ['1', '2', '12']) {
        const source = count + (count === '1' ? ' Comment' : ' Comments');
        assert.equal(translateTextNode(source), count + ' 条评论');
        assert.equal(translateAttribute(source), count + ' 条评论');
        assert.equal(translateDomFixture({ boundaryAttributes: { 'data-testid': 'comment-card-text' }, sourceText: source }).text, source);
    }
    for (const source of ['Comment on this code', '1 Comment extra', 'Comments on 2 files']) assert.equal(translateTextNode(source), source);
});

test('localizes observed subagent controls without changing roles or internal type names', () => {
    for (const [source, expected] of [
        ['Message subagent, @ to mention, / for actions', '向子智能体发送消息，使用 @ 提及，/ 执行操作'],
        ['Open Subagent: 数学核验员 (task-worker)', '打开子智能体：数学核验员 (task-worker)'],
        ['Message from Parent Agent', '来自主智能体的消息'],
        ['Messaged Parent Agent', '已向主智能体发送消息'],
    ]) {
        assert.equal(translateTextNode(source), expected); assert.equal(translateAttribute(source), expected);
    }
    for (const source of ['task-worker', 'Open Subagent unknown', 'From Parent Agent extra']) assert.equal(translateTextNode(source), source);
    assert.deepEqual(translateSplitTextNodes(['Messaged', 'Parent Agent']), ['已发送消息给', '主智能体']);
});

test('preserves raw subagent role whitespace, casing and identifiers in text and attributes', () => {
    for (const [source, expected] of [
        ['Open Subagent: API  Reviewer (task-worker)', '打开子智能体：API  Reviewer (task-worker)'],
        ['  Open Subagent: API  Reviewer   (Task_WORKER.v2)  ', '  打开子智能体：API  Reviewer   (Task_WORKER.v2)  '],
        ['Open Subagent: 数学  核验员 (task-worker)', '打开子智能体：数学  核验员 (task-worker)'],
    ]) {
        assert.equal(translateTextNode(source), expected); assert.equal(translateAttribute(source), expected);
        assert.equal(translateDomFixture({ boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: source }).text, source);
    }
    for (const source of ['Open Subagent: API  Reviewer (task worker)', 'Open Subagent: API  Reviewer (task-worker) extra']) {
        assert.equal(translateTextNode(source), source); assert.equal(translateAttribute(source), source);
    }
});

test('localizes the plugin creation action without changing user content', () => {
    const source = 'Create a Plugin with the Agent';
    assert.equal(translateTextNode(source), '让智能体创建插件');
    assert.equal(translateAttribute(source), '让智能体创建插件');
    assert.equal(translateDomFixture({
        boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: source,
    }).text, source);
});

test('translates the 2.21.1 conversation-search notice without translating unrelated fragments', () => {
    assert.equal(translateTextNode('Search Across Conversations'), '跨会话搜索');
    for (const [sourceText, expected] of [
        ['Search conversations with ', '点击左上角的'],
        [' in the top left.', '搜索会话。'],
        ['View archived in the sidebar (', '在侧边栏（'],
        [' menu).', '菜单）中查看归档会话。'],
    ]) {
        assert.equal(translateDomFixture({
            boundaryAttributes: { role: 'status' }, siblingText: 'Search Across Conversations', sourceText,
        }).text, expected);
    }
    assert.equal(translateDomFixture({ boundaryAttributes: { role: 'status' }, siblingText: 'Another notice', sourceText: ' menu).' }).text, ' menu).');
    assert.equal(translateDomFixture({ siblingText: 'Search Across Conversations', sourceText: ' in the top left.' }).text, ' in the top left.');
    assert.equal(translateDomFixture({ boundaryAttributes: { role: 'status' }, siblingText: 'Search Across Conversations', sourceText: 'Unknown menu).' }).text, 'Unknown menu).');
    assert.equal(translateDomFixture({ boundaryAttributes: { role: 'status', 'data-ag-localization-skip': '' }, siblingText: 'Search Across Conversations', sourceText: ' menu).' }).text, ' menu).');
    assert.equal(translateDomFixture({ boundaryAttributes: { role: 'status', 'data-testid': 'user-input-step' }, siblingText: 'Search Across Conversations', sourceText: ' menu).' }).text, ' menu).');
});

test('translates project selector attributes while preserving project identifiers', () => {
    assert.equal(translateAttribute('Select project, current: clash-route'), '选择项目，当前: clash-route');
    assert.equal(translateAttribute('Select project, current: My Project 4K'), '选择项目，当前: My Project 4K');
    assert.equal(translateAttribute('Select project, current:'), 'Select project, current:');
    assert.equal(translateAttribute('Select project settings for current: sample'), 'Select project settings for current: sample');
    assert.equal(translateAttribute('More actions for antigravity-session'), 'antigravity-session 的更多操作');
    assert.equal(translateAttribute('More actions for My Plugin'), 'My Plugin 的更多操作');
    assert.equal(translateAttribute('More actions for'), 'More actions for');
    assert.equal(translateAttribute('See 14 more plugins'), '再显示 14 个插件');
});
test('translates See N more in complete and split labels without changing prose', () => {
    for (const n of [4, 6, 12]) {
        assert.equal(translateTextNode('See ' + n + ' more'), '再显示 ' + n + ' 项');
        assert.equal(translateAttribute('See ' + n + ' more'), '再显示 ' + n + ' 项');
        assert.deepEqual(translateSplitTextNodes(['See ', String(n), ' more']), ['再显示 ', String(n), ' 项']);
    }
    assert.equal(translateTextNode('See 4 more examples in the documentation.'), 'See 4 more examples in the documentation.');
    assert.deepEqual(translateSplitTextNodes(['See ', '4', ' more examples.']), ['See ', '4', ' more examples.']);
});
test('isolates user messages and explicit localization skip zones across shadow roots', () => {
    assert.deepEqual(
        translateDomFixture({ boundaryAttributes: { 'data-testid': 'user-input-step' } }),
        { text: 'Open Antigravity IDE', title: 'Open Antigravity IDE' },
    );
    assert.deepEqual(
        translateDomFixture({ boundaryAttributes: { 'data-ag-localization-skip': '' } }),
        { text: 'Open Antigravity IDE', title: 'Open Antigravity IDE' },
    );
    assert.deepEqual(
        translateDomFixture({ boundaryAttributes: { 'data-testid': 'user-input-step' }, shadow: true }),
        { text: 'Open Antigravity IDE', title: 'Open Antigravity IDE' },
    );
    assert.equal(
        translateDomFixture({
            boundaryAttributes: { 'data-testid': 'user-input-step' },
            shadow: true,
            directShadowText: true,
        }).text,
        'Open Antigravity IDE',
    );
    assert.deepEqual(
        translateDomFixture(),
        { text: '打开 Antigravity IDE', title: '打开 Antigravity IDE' },
    );
    assert.equal(translateDomFixture({ fastpick: true }).text, '再显示 3 项...');
    assert.deepEqual(
        translateNotification('MCP Error', 'failed to get tools: calling "tools/list": CONFIGURATION_ERROR: Rust MCP request failed'),
        { title: 'MCP 错误', body: '获取工具失败：调用 "tools/list" 时发生 CONFIGURATION_ERROR（配置错误）：Rust MCP 请求失败' },
    );
});

test('preserves file path breadcrumb segments without disabling nearby UI translations', () => {
    assert.deepEqual(
        translateDomFixture({
            boundaryAttributes: { 'aria-label': 'File path breadcrumbs' },
            sourceText: 'Plugins',
            sourceTitle: 'Skills',
        }),
        { text: 'Plugins', title: 'Skills' },
    );
    assert.deepEqual(
        translateDomFixture({
            fileTree: true,
            sourceText: 'agents',
            sourceTitle: 'skills',
        }),
        { text: 'agents', title: 'skills' },
    );
    assert.deepEqual(
        translateDomFixture({
            boundaryAttributes: { role: 'tree' },
            sourceText: 'agents',
            sourceTitle: 'skills',
        }),
        { text: '智能体', title: '技能' },
    );
    assert.equal(translateTextNode('Preview'), '预览');
    assert.equal(translateTextNode('Raw'), '源码');
});

test('keeps picker labels on one line and translates picker search placeholders', () => {
    const fixtures = [
        ['Conversations', '会话列表', 'Search for conversations...', '搜索会话...'],
        ['Projects', '项目列表', 'Search projects...', '搜索项目...'],
        ['Commands', '命令', 'Search for commands...', '搜索命令...'],
        ['Files', '文件', 'Search for files in the project...', '在项目中搜索文件...'],
    ];

    for (const [sourceText, translatedText, sourcePlaceholder, translatedPlaceholder] of fixtures) {
        assert.deepEqual(
            translateDomFixture({
                pickerPlaceholder: sourcePlaceholder,
                sourceText,
                sourceTitle: sourceText,
            }),
            {
                text: translatedText,
                title: translatedText,
                placeholder: translatedPlaceholder,
                whiteSpace: 'nowrap',
            },
        );
    }

    assert.deepEqual(
        translateDomFixture({
            pickerPlaceholder: 'Type to search...',
            sourceText: 'Files',
            sourceTitle: 'Files',
        }),
        {
            text: '文件',
            title: '文件',
            placeholder: '输入以搜索...',
            whiteSpace: undefined,
        },
    );

    const commands = {
        'Next Aux Pane Tab': '下一个辅助面板标签页',
        'Previous Aux Pane Tab': '上一个辅助面板标签页',
        'New Terminal Tab': '新建终端标签页',
    };
    for (const [source, translated] of Object.entries(commands)) {
        assert.equal(dictionary[source], translated, source);
        assert.equal(translateTextNode(source), translated, source);
    }
});

test('translates only the macOS send-message text and preserves platform key symbols', () => {
    for (const suffix of ['', ' ↵', ' ↩']) {
        assert.equal(translateTextNode('Send message' + suffix), '发送消息' + suffix);
        assert.equal(translateAttribute('Send message' + suffix), '发送消息' + suffix);
    }
});

test('translates the skills-used section heading without changing skill names', () => {
    assert.equal(dictionary['Skills Used'], '已使用技能');
    assert.equal(dictionary['Cancel'], '取消');
});

test('translates Antigravity 2.5.0 queued-message controls and tooltips', () => {
    const cases = [
        ['Queue', '排队发送'],
        ['Queue message', '排队发送消息'],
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

    for (const [source, expected] of cases) {
        assert.equal(translateTextNode(source), expected, source);
        assert.equal(translateAttribute(source), expected, source);
    }
    assert.equal(translateTextNode('Queue message (Alt+Enter)'), '排队发送消息 (Alt+Enter)');
    assert.equal(translateAttribute('Queue message (⌥+Enter)'), '排队发送消息 (⌥+Enter)');
    assert.equal(translateTextNode('Queue message later'), 'Queue message later');
});

test('translates attachment-limit media errors', () => {
    const cases = [
        ['Invalid Media', '无效媒体'],
        ['Maximum number of attachments reached', '已达到附件数量上限'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
        assert.equal(translateTextNode(source), expected, source);
    }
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
        ['Unavailable', '不可用'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
    }

    assert.equal(
        translateTextNode('Models within this group: Gemini Flash, Gemini Pro'),
        '此组包含的模型：Gemini Flash, Gemini Pro',
    );
    assert.equal(
        translateAttribute('Models within this group: Claude Opus, Claude Sonnet, GPT-OSS'),
        '此组包含的模型：Claude Opus, Claude Sonnet, GPT-OSS',
    );
    assert.equal(
        translateTextNode('Unavailable'),
        '不可用',
    );
    assert.equal(
        translateAttribute('Unavailable'),
        '不可用',
    );
    assert.equal(
        translateTextNode('Gemini 4 Argon is currently available to Ultra plan subscribers.'),
        'Gemini 4 Argon 目前仅向 Ultra 计划订阅者开放。',
    );
    assert.equal(
        translateAttribute('Gemini 4 Argon is currently available to Ultra plan subscribers.'),
        'Gemini 4 Argon 目前仅向 Ultra 计划订阅者开放。',
    );
    assert.equal(
        translateTextNode('Claude 3.7 Sonnet is currently available to Pro plan subscribers'),
        'Claude 3.7 Sonnet 目前仅向 Pro 计划订阅者开放。',
    );
    assert.equal(
        translateTextNode('This tool is currently available to everyone.'),
        'This tool is currently available to everyone.',
    );
});

test('translates Antigravity 2.12.2 ADC errors and preserves model names', () => {
    const adcError = "GCE metadata token not defined. This usually means Application Default Credentials (ADC) are missing. Please run 'gcloud auth application-default login' on your workstation.";

    assert.equal(
        translateTextNode(adcError),
        "未定义 GCE 元数据令牌。这通常意味着缺少应用默认凭据 (ADC)。请在您的工作站上运行 'gcloud auth application-default login'。",
    );
    assert.equal(translateTextNode('Gemini 3.8 Flash (Low)'), 'Gemini 3.8 Flash (低)');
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
    const rendererSource = generateLocalizationScript();
    const cases = [
        ['Archive / Restore', '归档 / 恢复'],
        ['Archive this conversation', '归档此会话'],
        ['Conversation Archived', '会话已归档'],
        ["Couldn't archive conversation", '无法归档会话'],
        ['This conversation is not on disk. Delete it to remove it from your sidebar.', '此会话未保存在磁盘中。请将其删除，以便从侧边栏中移除。'],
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

    assert.ok(rendererSource.includes('/^No more older messages, showing (\\d+) of (\\d+)$/i'));
    assert.ok(rendererSource.includes('"没有更早的消息，当前显示 " + shown + " / " + total'));
    assert.ok(rendererSource.includes('/^(\\d+) tools? disabled$/i'));
    assert.ok(rendererSource.includes('num + " 个工具已禁用"'));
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

    // 带 MCP 服务名前缀，且无显式大写错误码的直接错误
    assert.equal(
        translateTextNode('lato-erp-data: failed to get tools: calling "tools/list": remote service unavailable'),
        'lato-erp-data: 获取工具失败：调用 "tools/list"：远程服务不可用',
    );
    assert.equal(
        translateTextNode('failed to get tools: calling "tools/list": remote service unavailable'),
        '获取工具失败：调用 "tools/list"：远程服务不可用',
    );
    assert.equal(
        translateAttribute('lato-erp-data: failed to get tools: calling "tools/list": remote service unavailable'),
        'lato-erp-data: 获取工具失败：调用 "tools/list"：远程服务不可用',
    );
    assert.deepEqual(
        translateNotification('MCP Error', 'lato-erp-data: failed to get tools: calling "tools/list": remote service unavailable'),
        { title: 'MCP 错误', body: 'lato-erp-data: 获取工具失败：调用 "tools/list"：远程服务不可用' },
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
        ['Workspace + Worktree', '工作区 + 工作树'],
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
        ['Task not found', '未找到任务'],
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
        ['Failed to create worktree', '创建工作树失败'],
        ['Failed to create workspace.', '创建工作区失败。'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
    }
});

test('translates Antigravity 2.8.1 main process dialogs, updater, and service errors', () => {
    const injectionsSource = fs.readFileSync(require.resolve('../lib/injections.js'), 'utf8');
    const cases = [
        ['Open Antigravity IDE', '打开 Antigravity IDE'],
        ['Stop Execution', '停止执行'],
        ['Skip (esc), Skip All (⌘esc)', '跳过 (esc)，全部跳过 (⌘esc)'],
        ['Enabled', '已启用'],
        ['Update Available', '有可用更新'],
        ['Downloading Update', '正在下载更新'],
        ['Install Update', '安装更新'],
        ['Installing Update', '正在安装更新'],
        ['Update Anyway', '仍然更新'],
        ['Active Tasks & Conversations:', '正在运行的任务和会话：'],
        ['Open in new tab', '在新标签页中打开'],
        ['Background Task Output', '后台任务输出'],
        ['Stop Subagent', '停止子智能体'],
        ['Disabled by organization policy', '已被组织策略禁用'],
        ['Agent response', '智能体回复'],
        ['User message', '用户消息'],
        ['Inherits your General settings when working in this project.', '在此项目中工作时继承常规设置。'],
        ['Confirm Quit', '确认退出'],
        ['Are you sure you want to quit?', '您确定要退出吗？'],
        ['There may be agents or background tasks running.', '可能有正在运行的智能体或后台任务。'],
        ['Quit', '退出'],
        ['OK', '确定'],
        ['Binary not found', '未找到二进制文件'],
        ['Startup failed', '启动失败'],
        ['Language Server process is not running.', '语言服务器进程未在运行。'],
        ['Open workspace', '打开工作区'],
        ['Open workspaces', '打开工作区'],
        ['Too many redirects', '重定向次数过多'],
        ['No .app bundle found in the downloaded archive', '下载的压缩包中未找到 .app 应用程序包'],
        ['Checking for Updates...', '正在检查更新...'],
        ['Downloading Update...', '正在下载更新...'],
        ['Restart to Update', '重启以更新'],
        ['No agents running', '无运行中的智能体'],
        ['Antigravity Icon', 'Antigravity 图标'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
    }

    assert.equal(translateAttribute('Open Antigravity IDE'), '打开 Antigravity IDE');
    assert.equal(translateAttribute('Stop Execution'), '停止执行');
    assert.equal(translateAttribute('Skip (esc), Skip All (⌘esc)'), '跳过 (esc)，全部跳过 (⌘esc)');
    assert.equal(translateTextNode('Enabled'), '已启用');
    assert.equal(
        translateTextNode('Inherits your General settings when working in this project.'),
        '在此项目中工作时继承常规设置。',
    );
    assert.equal(translateAttribute('Rules: 6,541 tokens'), '规则: 6,541 Token');
    assert.equal(translateAttribute('Rules: 1 token'), '规则: 1 Token');
    assert.equal(translateTextNode('Rules: 6,541 tokens'), '规则: 6,541 Token');
    assert.equal(translateTextNode('Rules: 1 token'), '规则: 1 Token');
    assert.equal(translateAttribute('Skills: 3,154 tokens'), '技能: 3,154 Token');
    assert.equal(translateAttribute('Mcp Tools: 11 tokens'), 'MCP 工具: 11 Token');
    assert.equal(
        translateTextNode("You have 3 conversations in progress. Updating will cancel them and you'll need to manually restart them."),
        '您有 3 个正在进行的会话。更新会将其取消，之后需要手动重新启动。',
    );
    assert.equal(
        translateTextNode("You have 1 conversation in progress. Updating will cancel it and you'll need to manually restart it."),
        '您有 1 个正在进行的会话。更新会将其取消，之后需要手动重新启动。',
    );
    assert.match(injectionsSource, /electron\.dialog\.showErrorBox/);
    assert.match(injectionsSource, /patchDialogOptions\('showMessageBox'/);
    assert.match(injectionsSource, /patchDialogOptions\('showMessageBoxSync'/);
    assert.match(injectionsSource, /patchDialogOptions\('showOpenDialog'/);
    assert.match(injectionsSource, /patchDialogOptions\('showOpenDialogSync'/);
    assert.match(injectionsSource, /patchDialogOptions\('showSaveDialog'/);
    assert.match(injectionsSource, /patchDialogOptions\('showSaveDialogSync'/);
});

test('translates Antigravity 2.10 embedded terminal and Git review surfaces', () => {
    const cases = [
        ['Introducing the Terminal', '终端功能介绍'],
        ['Run commands alongside your agent. Click the terminal icon above to open a terminal in this workspace.', '在与智能体协作的同时运行命令。点击上方的终端图标，在此工作区中打开终端。'],
        ['Terminals', '终端'],
        ['No active terminals', '暂无活动终端'],
        ['Standalone Terminals', '独立终端'],
        ['Add Terminal', '添加终端'],
        ['Split Terminal', '拆分终端'],
        ['Delete Terminal', '删除终端'],
        ['Open File', '打开文件'],
        ['New Terminal', '新建终端'],
        ['Uncommitted', '未提交'],
        ['Branch', '分支'],
        ['Push', '推送'],
        ['Table of contents', '目录'],
        ['Review Changes', '审查更改'],
        ['No changes to review', '没有可审查的更改'],
        ['Staged Changes', '已暂存的更改'],
        ['Staged index changes and working tree changes', '暂存区和工作树中的更改'],
        ['Agent Edits', '智能体编辑'],
        ['Files modified by the agent in this conversation', '智能体在此会话中修改的文件'],
        ['Commit', '提交'],
        ['Remove', '移除'],
        ['No file changes', '无文件更改'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(translateTextNode(source), expected, source);
    }
});

test('translates Antigravity 2.10 terminal shortcuts and Git review references without changing identifiers', () => {
    assert.equal(translateAttribute('Add Terminal Ctrl+Shift+`'), '添加终端 Ctrl+Shift+`');
    assert.equal(translateTextNode('Branch dev'), '分支 dev');
    assert.equal(translateTextNode('Branch feature/terminal-ui'), '分支 feature/terminal-ui');
    assert.equal(translateTextNode('All changes since origin/dev'), '自 origin/dev 以来的所有更改');
    assert.equal(translateTextNode('All changes since upstream/main'), '自 upstream/main 以来的所有更改');
    assert.equal(translateAttribute('Push 3 commits to origin/dev'), '将 3 个提交推送到 origin/dev');
    assert.equal(translateAttribute('Push 1 commit to upstream/main'), '将 1 个提交推送到 upstream/main');

    assert.equal(translateTextNode('Push commits to origin/dev'), 'Push commits to origin/dev');
    assert.equal(translateTextNode('All changes before origin/dev'), 'All changes before origin/dev');
});

test('translates Antigravity 2.10 documentation tooltip attributes', () => {
    assert.equal(translateAttribute('Click to open docs'), '点击打开文档');
    assert.equal(translateAttribute('Split Terminal'), '拆分终端');
    assert.equal(translateAttribute('Delete Terminal'), '删除终端');
});

test('translates renderer-cache strings without importing speculative fragments', () => {
    const cases = [
        ['Pinned Conversations', '置顶会话'],
        ['Conversation picker', '会话选择器'],
        ['Parent Conversation', '父级会话'],
        ['Start first conversation', '开始第一个会话'],
        ['Find in conversation', '在会话中查找'],
        ['Artifact Viewer', '交付件查看器'],
        ['Global Artifact Viewer', '全局交付件查看器'],
        ['Browser Subagent Viewer', '浏览器子智能体查看器'],
        ['Creating projects for your conversations', '正在为会话创建项目'],
        ["Now that you've created a project, configure your project's agent settings or start a conversation.", '项目已创建。接下来可配置项目的智能体设置，或开始会话。'],
        ['Select a folder.', '选择文件夹'],
        ['Search extensions...', '搜索扩展...'],
        ['Hook will trigger if any tool is executed.', '执行任意工具时都会触发此钩子。'],
        ['Search past workspaces...', '搜索历史工作区...'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(translateTextNode(source), expected, source);
    }
});


test('translates inline comments, diff folds, and explorer context menu controls', () => {
    // 静态词典验证
    const staticCases = [
        ['Leave a comment', '添加评论'],
        ['Add Comment', '添加评论'],
        ['Add comment', '添加评论'],
        ['Expand Diffs', '展开差异'],
        ['Collapse Diffs', '折叠差异'],
        ['Expand Diff', '展开差异'],
        ['Collapse Diff', '折叠差异'],
        ['Show in File Explorer', '在文件资源管理器中显示'],
        ['Reveal in File Explorer', '在文件资源管理器中显示'],
        ['Show in Finder', '在访达中显示'],
        ['Reveal in Finder', '在访达中显示'],
        ['Show in Files', '在文件管理器中显示'],
        ['Reveal in Files', '在文件管理器中显示'],
        ['Open Containing Folder', '打开所在文件夹'],
    ];

    for (const [source, expected] of staticCases) {
        assert.equal(dictionary[source], expected, source);
    }

    // 动态前缀与快捷键保留（文本节点与属性）
    assert.equal(translateTextNode('Comment (Ctrl+Alt+M)'), '添加评论 (Ctrl+Alt+M)');
    assert.equal(translateTextNode('Comment (⌥⌘M)'), '添加评论 (⌥⌘M)');
    assert.equal(translateAttribute('Comment (Ctrl+Alt+M)'), '添加评论 (Ctrl+Alt+M)');
    assert.equal(translateAttribute('Leave a comment'), '添加评论');
    assert.equal(translateTextNode('Add Comment'), '添加评论');

    // 折叠行动态翻译与回退
    assert.equal(translateTextNode('+148 more lines'), '+148 行');
    assert.equal(translateTextNode('+1 more line'), '+1 行');
    assert.equal(translateTextNode('10 more lines'), '10 更多行');
    assert.equal(translateAttribute('+148 more lines'), '+148 行');
    assert.equal(translateTextNode('something else lines'), 'something else lines');

    // 在 blocked zone (如代码/Diff视图容器) 内的白名单翻译验证
    class FakeElement {
        constructor(tagName, attributes = {}) {
            this.nodeType = 1;
            this.tagName = tagName;
            this.className = '';
            this.childNodes = [];
            this.parentElement = null;
            this.attributes = new Map(Object.entries(attributes));
        }
        getAttribute(name) { return this.attributes.get(name) || null; }
        setAttribute(name, value) { this.attributes.set(name, value); }
    }

    const editorContainer = new FakeElement('DIV');
    editorContainer.className = 'monaco-editor editor-container';

    const foldTextNode = {
        nodeType: 3,
        nodeValue: '+148 more lines',
        parentElement: editorContainer,
    };
    editorContainer.childNodes.push(foldTextNode);

    const body = new FakeElement('BODY');
    body.childNodes.push(editorContainer);
    editorContainer.parentElement = body;

    let notify;
    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        Element: FakeElement,
        MutationObserver: class {
            constructor(cb) { notify = cb; }
            observe() {}
        },
        document: { body, documentElement: body, readyState: 'complete', addEventListener() {} },
        window: { addEventListener() {} },
        console,
        setTimeout: () => 0,
        require,
    });

    assert.equal(foldTextNode.nodeValue, '+148 行');
});


test('translates Show N more... in quick pickers without synthetic id and prevents short key overmatching', () => {
    assert.equal(translateTextNode('Show 4 more...'), '再显示 4 项...');
    assert.equal(translateTextNode('Show 10 more…'), '再显示 10 项...');

    // 验证普通 DOM 节点（无 fastpick-show-more- 前缀 ID）能被正常汉化
    assert.equal(
        translateDomFixture({
            fastpick: false,
            sourceText: 'Show 4 more...',
            sourceTitle: '',
        }).text,
        '再显示 4 项...',
    );

    // 短词严格大小写校验，防止 common.json 被切词后的小写 on 误译为 common.js开启
    assert.equal(translateTextNode('on'), 'on');
    assert.equal(translateTextNode('On'), '开启');
    assert.equal(translateTextNode('off'), 'off');
    assert.equal(translateTextNode('Off'), '关闭');
});

test('isolates physical directory and file names in breadcrumbs-picker and explorer', () => {
    // 1. 面包屑下拉树中的物理文件夹名称（如 skills, docs）必须原样保留
    assert.deepEqual(
        translateDomFixture({
            boundaryAttributes: { class: 'monaco-breadcrumbs-picker' },
            sourceText: 'skills',
            sourceTitle: 'docs',
        }),
        { text: 'skills', title: 'docs' },
    );

    // 2. 带有 folder-icon / file-icon 类名的物理文件夹/文件名必须原样保留
    assert.deepEqual(
        translateDomFixture({
            boundaryAttributes: { class: 'monaco-icon-label folder-icon' },
            sourceText: 'docs',
            sourceTitle: 'skills',
        }),
        { text: 'docs', title: 'skills' },
    );

    // 3. 文件资源管理器树（explorer-folders-view）中的条目必须原样保留
    assert.deepEqual(
        translateDomFixture({
            boundaryAttributes: { class: 'explorer-folders-view' },
            sourceText: 'skills',
            sourceTitle: 'docs',
        }),
        { text: 'skills', title: 'docs' },
    );

    // 4. 带有 data-resource-name 属性的元素原样保留
    assert.deepEqual(
        translateDomFixture({
            boundaryAttributes: { 'data-resource-name': 'skills' },
            sourceText: 'skills',
            sourceTitle: 'skills',
        }),
        { text: 'skills', title: 'skills' },
    );
});

test('covers extended HTML attributes (alt, aria-description, data-tooltip*, button value) and protects text inputs', () => {
    class FakeElement {
        constructor(tagName, attributes = {}) {
            this.nodeType = 1;
            this.tagName = tagName;
            this.className = '';
            this.childNodes = [];
            this.parentElement = null;
            this.parentNode = null;
            this.shadowRoot = null;
            this.attributes = new Map(Object.entries(attributes));
        }
        getAttribute(name) { return this.attributes.get(name) || null; }
        setAttribute(name, value) { this.attributes.set(name, value); }
        getAttributeNames() { return Array.from(this.attributes.keys()); }
    }

    const body = new FakeElement('BODY');
    const img = new FakeElement('IMG', { alt: 'Open Antigravity IDE' });
    const ariaDesc = new FakeElement('DIV', { 'aria-description': 'Stop Execution' });
    const tooltipElem = new FakeElement('BUTTON', { 'data-tooltip': 'Add Terminal', 'data-tooltip-content': 'Split Terminal' });
    const btnInput = new FakeElement('INPUT', { type: 'submit', value: 'Send message' });
    const textInput = new FakeElement('INPUT', { type: 'text', value: 'Send message', placeholder: 'Search extensions...' });

    body.childNodes.push(img, ariaDesc, tooltipElem, btnInput, textInput);
    for (const el of [img, ariaDesc, tooltipElem, btnInput, textInput]) {
        el.parentElement = body;
        el.parentNode = body;
    }

    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        Element: FakeElement,
        MutationObserver: class { observe() {} },
        document: { body, documentElement: body, readyState: 'complete', addEventListener() {} },
        window: { addEventListener() {} },
        console,
        setTimeout: () => 0,
        require,
    });

    assert.equal(img.getAttribute('alt'), '打开 Antigravity IDE');
    assert.equal(ariaDesc.getAttribute('aria-description'), '停止执行');
    assert.equal(tooltipElem.getAttribute('data-tooltip'), '添加终端');
    assert.equal(tooltipElem.getAttribute('data-tooltip-content'), '拆分终端');
    assert.equal(btnInput.getAttribute('value'), '发送消息');
    // text input 的 value 严禁被篡改
    assert.equal(textInput.getAttribute('value'), 'Send message');
    assert.equal(textInput.getAttribute('placeholder'), '搜索扩展...');
});

test('covers notifications with dynamic counts, time, activity status and composite errors', () => {
    // 动态数量与状态通知
    const notif1 = translateNotification('Task status', 'Wait for subagent');
    assert.equal(notif1.body, '等待子智能体');

    const notif2 = translateNotification('Running tests', '1 file changed');
    assert.equal(notif2.title, '正在运行测试');
    assert.equal(notif2.body, '1 个文件已更改');

    // 复合错误通知
    const notif3 = translateNotification('Failed to read file: /tmp/test.txt', 'Permission denied');
    assert.equal(notif3.title, '读取文件失败: /tmp/test.txt');
    assert.equal(notif3.body, '权限不足');
});

test('collects missing translations across text nodes and attributes and supports export helpers', () => {
    class FakeElement {
        constructor(tagName, attributes = {}) {
            this.nodeType = 1;
            this.tagName = tagName;
            this.className = '';
            this.childNodes = [];
            this.parentElement = null;
            this.parentNode = null;
            this.shadowRoot = null;
            this.attributes = new Map(Object.entries(attributes));
        }
        getAttribute(name) { return this.attributes.get(name) || null; }
        setAttribute(name, value) { this.attributes.set(name, value); }
        getAttributeNames() { return Array.from(this.attributes.keys()); }
    }

    const body = new FakeElement('BODY');
    const textNode = {
        nodeType: 3,
        nodeValue: 'Completely unhandled English statement for testing',
        parentElement: body,
        parentNode: body,
    };
    const attrNode = new FakeElement('DIV', { title: 'Unhandled English Tooltip' });
    attrNode.parentElement = body;
    attrNode.parentNode = body;

    body.childNodes.push(textNode, attrNode);

    const events = {};
    const window = { addEventListener(name, callback) { events[name] = callback; } };
    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        Element: FakeElement,
        MutationObserver: class { observe() {} },
        document: { body, documentElement: body, readyState: 'complete', addEventListener() {} },
        window,
        console,
        setTimeout: () => 0,
        require,
    });

    assert.equal(window.__dumpMissingTranslations(false).items.length, 0);
    window.__setLocalizationAuditEnabled(true);
    events.load();

    assert.equal(typeof window.__dumpMissingTranslations, 'function');
    const dumpedJson = window.__dumpMissingTranslations(true);
    const parsed = JSON.parse(dumpedJson);
    assert.ok(parsed.items.some(item => item.text === 'Completely unhandled English statement for testing'));
    assert.ok(parsed.items.some(item => item.text === 'Unhandled English Tooltip'));
});

test('translates 2.23.1 discovered UI leakage across buttons, search and tooltips', () => {
    assert.equal(translateTextNode('No plugins available'), '暂无可用插件');
    assert.equal(translateAttribute('No plugins available'), '暂无可用插件');
    assert.equal(
        translateAttribute('Search tabs, files, plugins, subagents, artifacts, tasks...'),
        '搜索标签页、文件、插件、子智能体、工件、任务...',
    );
    assert.equal(translateTextNode('Customize Sections'), '自定义分栏');
    assert.equal(translateAttribute('Customize Sections'), '自定义分栏');
    assert.equal(translateTextNode('New Tab ⌘T'), '新建标签页 ⌘T');
    assert.equal(translateAttribute('New Tab ⌘T'), '新建标签页 ⌘T');
    assert.equal(translateTextNode('New Tab (Ctrl+T)'), '新建标签页 (Ctrl+T)');
});

test('translates Task not found across text nodes, attributes, and notifications', () => {
    assert.equal(translateTextNode('Task not found'), '未找到任务');
    assert.equal(translateAttribute('Task not found'), '未找到任务');
    assert.equal(translateNotification('Error', 'Task not found').body, '未找到任务');
    assert.equal(
        translateTextNode('failed to get tools: calling "chrome-devtools-mcp": INVALID_PARAMS: Task not found'),
        '获取工具失败：调用 "chrome-devtools-mcp" 时发生 INVALID_PARAMS：未找到任务'
    );
});

test('localizes relative timestamps inside user-input-step hover area while strictly protecting user prompts', () => {
    const timeFixtures = [
        ['13h ago', '13小时前'],
        ['just now', '刚刚'],
        ['Just now', '刚刚'],
        ['5m ago', '5分钟前'],
        ['1 minute ago', '1分钟前'],
        ['2 hours ago', '2小时前'],
        ['3 days ago', '3天前'],
        ['1s', '1秒前'],
    ];

    for (const [source, expected] of timeFixtures) {
        assert.equal(
            translateDomFixture({ boundaryAttributes: { 'data-testid': 'user-input-step', 'data-screenshot-volatile': '' }, sourceText: source }).text,
            expected,
            `Failed inside user-input-step for timestamp: ${source}`
        );
        // data-ag-localization-skip 仍严格保持全局跳过
        assert.equal(
            translateDomFixture({ boundaryAttributes: { 'data-ag-localization-skip': '' }, sourceText: source }).text,
            source,
            `Failed inside data-ag-localization-skip for timestamp: ${source}`
        );
    }

    // 严格保护用户提问正文（即使提问中包含英文单词、time 词汇或 task 描述）
    const userPrompts = [
        'How do I implement relative time 13h ago in React?',
        'Checked task failed in build step',
        'Can you fix this bug just now?',
        'Why did the subagent crash 5m ago?',
        'Please review git status',
    ];

    for (const prompt of userPrompts) {
        assert.equal(
            translateDomFixture({ boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: prompt }).text,
            prompt,
            `User prompt was accidentally mutated: ${prompt}`
        );
    }
});
