const test = require('node:test');
const {
    assert, fs, path, translateTextNode, translateAttribute, translateDomFixture,
} = require('./helpers/localization-fixtures');

const UI_2260_CASES = [
    // 1. 用户截图发现的露点
    // 截图 1：Gemini 4 Argon 订阅者公告（整段及第二句分句）
    [
        "Gemini 4 Argon is now available to paid Pro plan subscribers. As part of Pro, we've rolled out a separate weekly-only Argon quota on top of your existing Gemini quota for 3.8 Flash.",
        'Gemini 4 Argon 现已向付费 Pro 计划订阅者开放。作为 Pro 计划的一部分，我们在您现有的 Gemini 3.8 Flash 配额之上，推出了独立的每周专属 Argon 配额。',
    ],
    [
        "As part of Pro, we've rolled out a separate weekly-only Argon quota on top of your existing Gemini quota for 3.8 Flash.",
        '作为 Pro 计划的一部分，我们在您现有的 Gemini 3.8 Flash 配额之上，推出了独立的每周专属 Argon 配额。',
    ],
    // 截图 2 与 3：用量浮层、二/三级子菜单与说明
    ['Gemini 4 Argon Weekly Limit', 'Gemini 4 Argon 每周限额'],
    ['Gemini 4 Argon Weekly Limit Remaining', 'Gemini 4 Argon 每周限额剩余'],
    [
        'For paid Pro plans, Argon quota is separate. Higher Argon quota (included as part of the larger Gemini quota bucket) is available on Ultra plans.',
        '对于付费 Pro 计划，Argon 配额是独立的。更高额度的 Argon 配额（包含在更大的 Gemini 总体配额中）仅在 Ultra 计划中提供。',
    ],
    ['Expensive', '高消耗'],
    ['Extra', '超高'],
    ['Max', '最高'],
    ['Low · Context window', '低 · 上下文窗口'],
    ['Medium · Context window', '中 · 上下文窗口'],
    ['High · Context window', '高 · 上下文窗口'],
    ['Extra · Context window', '超高 · 上下文窗口'],
    ['Max · Context window', '最高 · 上下文窗口'],
    // 截图 4：设置侧边栏与标题
    ['Give Feedback', '提供反馈'],
    // 截图 5：搜索与快捷跳转（上游将 plugins 改为了 extensions）
    [
        'Search tabs, files, extensions, subagents, artifacts, tasks...',
        '搜索标签页、文件、扩展、子智能体、工件、任务...',
    ],

    // 2. 模型、计费与思考 (Models, Quota & Thinking)
    ['Add Model', '添加模型'],
    ['Best of N Models', 'Best-of-N 模型'],
    ['Billing model', '计费模型'],
    ['Select Billing Model', '选择计费模型'],
    ['Select a model in the model selector', '在模型选择器中选择模型'],
    ['Model selector loading', '模型选择器加载中'],
    ['Model Summarization Failed', '模型总结失败'],
    ['New models have been enabled for you!', '已为您启用新模型！'],
    [
        'Non-model response token counts are estimations. The model API does not return per-message token counts.',
        '非模型响应的 Token 计数均为估算值。模型 API 不会返回单条消息的 Token 计数。',
    ],
    ['Copy thinking', '复制思考过程'],
    [
        'Time spent by the language model generating and streaming the tool call.',
        '语言模型生成并流式传输工具调用所花费的时间。',
    ],

    // 3. 反馈与支持 (Feedback & Support)
    ['Thank you! Your feedback has been submitted successfully.', '感谢您！您的反馈已成功提交。'],
    ['To provide feedback', '若要提供反馈'],
    ['Copy the trajectory ID', '复制轨迹 ID'],
    ['Click on "Send feedback"', '点击“发送反馈”'],
    ['Trajectory ID', '轨迹 ID'],
    ['Upload Debug Bundle', '上传调试捆绑包'],
    ['Upload debug bundle', '上传调试捆绑包'],
    ['Debug bundle uploaded!', '调试捆绑包已上传！'],
    ['Toggle this on to allow creating new issues.', '开启此项以允许创建新 Issue。'],

    // 4. 扩展与插件市场 (Extensions & MCP Plugins)
    ['Extension Is Loading', '扩展正在加载中'],
    ['No extensions available', '无可用扩展'],
    ['Start Extension', '启动扩展'],
    ['Loading installed plugins...', '正在加载已安装的插件...'],
    ['No matching plugins found.', '未找到匹配的插件。'],
    ['No plugins available in the marketplace.', '市场中无可用插件。'],
    [
        'Plugins, skills and MCP servers installed here. They run locally.',
        '此处安装了插件、技能和 MCP 服务器。它们在本地运行。',
    ],
    ['Removing the bundle removes all of its plugins.', '移除该捆绑包将移除其包含的所有插件。'],
    [
        'Replacing removes the currently installed plugin and installs the new one in its place.',
        '替换操作将移除当前已安装的插件，并在其位置安装新插件。',
    ],
    ['See less in Plugins', '在插件中收起'],
    ['See more in Plugins', '在插件中查看更多'],
    [
        "These MCP allowlist rules are enforced by your organization's administrator.",
        '这些 MCP 允许列表规则由您组织的管理员强制执行。',
    ],

    // 5. 视图导航与交互 (Views, Navigation & Actions)
    ['Click to view more', '点击查看更多'],
    ['Click to view or edit comment', '点击查看或编辑评论'],
    ['Close panel', '关闭面板'],
    ['Conversation is not open in this Hub window', '会话未在此 Hub 窗口中打开'],
    ['Dismiss conversation open elsewhere warning', '忽略会话已在别处打开的警告'],
    ['Embedded web preview', '嵌入式 Web 预览'],
    ['Generated image preview', '生成的图像预览'],
    ['Light preview', '浅色预览'],
    ['No workspaces open.', '未打开任何工作区。'],
    ['Open Browser Setup', '打开浏览器设置'],
    ['Open Google Chrome on the machine running Antigravity.', '在运行 Antigravity 的设备上打开 Google Chrome。'],
    ['Copy Conversation Markdown', '复制会话 Markdown'],
    ['Restart Main Language Server', '重启主语言服务'],
    ['Archive This Conversation', '归档此会话'],
    ['Refresh gcert Credentials', '刷新 gcert 凭据'],
    ['Toggle Sidebar', '切换侧边栏'],

    // 6. 智能体、会话与设置 (Agents & Settings)
    ['Agent Hooks Configuration', '智能体钩子 (Hooks) 配置'],
    [
        'Autonomous mode active: the agent works independently and does not ask questions or request new permissions.',
        '自主模式已激活：智能体将独立工作，不会提问或请求新权限。',
    ],
    ['Chat anyways', '仍然继续聊天'],
    ['Create a project whose conversations run remotely.', '创建一个会话在远程运行的项目。'],
    ['Custom agents are not available in Best of N mode.', '自定义智能体在 Best-of-N 模式下不可用。'],
    [
        'Download this site as an app to get notified when the agent needs your attention or completes a task.',
        '将此站点下载为应用程序，以便在智能体需要您的关注或完成任务时收到通知。',
    ],
    ['Browser Configuration Required', '需要配置浏览器'],
    ['Configure Branches', '配置分支'],
    ['Configure Worktree Branches', '配置工作树分支'],
    ['Configured servers', '已配置的服务器'],
    ['Go to global settings', '前往全局设置'],
    ['Telemetry is disabled in Settings', '设置中已停用遥测'],
    ['This sign-in option is only available to invited teams.', '此登录选项仅对受邀团队开放。'],
    ['Use Advanced SSO Config', '使用高级 SSO 配置'],
];

test('covers 2.26.0 UI labels and discovered leaks across text and attributes', () => {
    for (const [source, expected] of UI_2260_CASES) {
        assert.equal(
            translateTextNode(source),
            expected,
            `Text node localization failed for: ${source}`,
        );
        assert.equal(
            translateAttribute(source),
            expected,
            `Attribute localization failed for: ${source}`,
        );
    }
});

test('distinguishes New badges from action buttons in DOM context', () => {
    // 默认与按钮（如自动化/计划任务顶部 + 新建 按钮）保持为“新建”
    assert.equal(translateTextNode('New'), '新建');
    assert.equal(translateAttribute('New'), '新建');
    assert.equal(translateTextNode('Create New'), '新建');

    translateDomFixture({ exercise({ target, FakeElement, dispatch }) {
        function append(parent, child) {
            child.parentElement = child.parentNode = parent;
            parent.childNodes.push(child);
            return child;
        }
        function text(parent, nodeValue) { return append(parent, { nodeType: 3, nodeValue }); }

        // 1. 计划任务/自动化页面的 + 新建 按钮
        const actionBtn = append(target, new FakeElement('BUTTON', {
            'data-testid': 'sidecar-new-button',
            class: 'flex items-center gap-1',
        }));
        const btnSpan = append(actionBtn, new FakeElement('SPAN'));
        text(btnSpan, 'New');

        // 2. 模型选择器中的 New 胶囊徽标（无 tooltip）
        const modelRow = append(target, new FakeElement('DIV', {
            'data-testid': 'model-selector-effort-group',
            'data-model-base': 'Gemini 4 Argon',
        }));
        const modelBadge = append(modelRow, new FakeElement('DIV', {
            class: 'bg-secondary rounded-full px-1.5 text-xs',
        }));
        text(modelBadge, 'New');

        // 3. 模型选择器中的 New 胶囊徽标（带 info 图标和 tooltip）
        const modelItem = append(target, new FakeElement('DIV', {
            'data-testid': 'model-selector-item',
            'data-model-label': 'Claude Opus 5.5',
        }));
        const tooltipBadge = append(modelItem, new FakeElement('DIV', {
            class: 'bg-secondary opacity-70 flex items-center gap-1 rounded-full px-1.5 text-xs',
        }));
        const tooltipSpan = append(tooltipBadge, new FakeElement('SPAN'));
        text(tooltipSpan, 'New');

        // 4. Knowledge 卡片前缀的 New 徽标
        const knowledgeBadge = append(target, new FakeElement('SPAN', {
            class: 'text-xs bg-secondary rounded px-1 py-px',
        }));
        text(knowledgeBadge, 'New');

        dispatch([{ type: 'childList', target, addedNodes: [actionBtn, modelRow, modelItem, knowledgeBadge] }]);

        assert.equal(btnSpan.textContent, '新建');
        assert.equal(modelBadge.textContent, '新');
        assert.equal(tooltipSpan.textContent, '新');
        assert.equal(knowledgeBadge.textContent, '新');
    } });
});

test('translates Select model with shortcut and Child Subagents count while preserving unknown inputs', () => {
    for (const [source, expected] of [
        ['Select model with ⌘M', '使用 ⌘M 选择模型'],
        ['Select model with Ctrl+Shift+M', '使用 Ctrl+Shift+M 选择模型'],
        ['Child Subagents (1)', '子智能体 (1)'],
        ['Child Subagents (12)', '子智能体 (12)'],
    ]) {
        assert.equal(translateTextNode(source), expected);
        assert.equal(translateAttribute(source), expected);
    }

    // 未知后缀回退
    for (const unknown of [
        'Select model with higher accuracy',
        'Child Subagents (active)',
    ]) {
        assert.equal(translateTextNode(unknown), unknown);
        assert.equal(translateAttribute(unknown), unknown);
    }

    // 真实拆分节点：<h6>"Child Subagents (" + count + ")"</h6>
    translateDomFixture({ exercise({ target, FakeElement, dispatch }) {
        const heading = new FakeElement('H6', { class: 'text-[10px] text-secondary-foreground font-bold uppercase' });
        const prefix = { nodeType: 3, nodeValue: 'Child Subagents (', parentElement: heading, parentNode: heading };
        const count = { nodeType: 3, nodeValue: '3', parentElement: heading, parentNode: heading };
        const suffix = { nodeType: 3, nodeValue: ')', parentElement: heading, parentNode: heading };
        heading.childNodes.push(prefix, count, suffix);
        heading.parentElement = heading.parentNode = target;
        target.childNodes.push(heading);

        dispatch([{ type: 'childList', target, addedNodes: [heading] }]);
        assert.equal(heading.textContent, '子智能体 (3)');

        count.nodeValue = '5';
        dispatch([{ type: 'characterData', target: count }]);
        assert.equal(heading.textContent, '子智能体 (5)');
    } });

    // 确认 console.error 内部日志未被写入静态词典
    const pluginsDict = JSON.parse(fs.readFileSync(
        path.join(__dirname, '..', 'dicts', 'page_settings.08-plugins-remote-control.json'),
        'utf8',
    ));
    assert.ok(!Object.prototype.hasOwnProperty.call(pluginsDict, 'Failed to sync comments to extension'));
});
