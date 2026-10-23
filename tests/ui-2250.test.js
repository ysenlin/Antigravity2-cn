const test = require('node:test');
const {
    assert, translateTextNode, translateAttribute, translateDomFixture,
} = require('./helpers/localization-fixtures');

const UI_2250_CASES = [
    // 1. 通知与声音设置 (Notification & Sound Settings)
    ['Show system notifications when your action is needed or the agent finishes.', '当需要您执行操作或智能体完成任务时，显示系统通知。'],
    ['Sound', '声音'],
    ['Play a sound when your action is needed or the agent finishes.', '当需要您执行操作或智能体完成任务时，播放提示音。'],
    ['Volume', '音量'],
    ['Set the volume of agent sounds.', '设置智能体提示音的音量。'],
    ['Chime volume', '提示声音量'],

    // 2. 概览面板与快捷键 (Overview Panel & Shortcuts)
    ['Goals', '目标'],
    ['Links', '链接'],
    ['Upload Files', '上传文件'],
    ['See all', '显示全部'],
    ['Toggle Maximize Auxiliary Pane', '切换最大化辅助面板'],

    // 3. MCP 服务器菜单 (MCP Server Context Menu)
    ['Restart', '重启'],
    ['Stop', '停止'],
    ['Refresh MCP servers', '刷新 MCP 服务器'],

    // 4. 市场插件描述更新 (Marketplace Plugins Descriptions)
    [
        'Build applications with the Gemini Interactions API and Live API, including text, image, video, and speech generation, managed agents, and real-time multimodal streaming.',
        '使用 Gemini Interactions API 和 Live API 构建应用，包括文本、图像、视频和语音生成、托管智能体以及实时多模态流式传输。',
    ],
    [
        'Google Cloud guidance for coding agents: first-project onboarding, authentication and credential selection, and safety-critical validation for gcloud CLI commands. Includes the Google Developer Knowledge MCP server for grounded, up-to-date Google Cloud documentation.',
        '面向编码智能体的 Google Cloud 开发指南：首个项目入门、身份认证与凭据选择，以及 gcloud CLI 关键命令安全校验。包含用于获取可靠、最新 Google Cloud 文档的 Google Developer Knowledge MCP 服务器。',
    ],

    // 5. 2.24/2.25 超长上下文配额与模型 (Long Context & Quota)
    ['512K context uses about 1.3x quota per turn because each request sends more tokens.', '512K 上下文每轮约消耗 1.3 倍配额，因为每次请求发送的 Token 更多。'],
    ['900K context uses about 1.8x quota per turn because each request sends more tokens.', '900K 上下文每轮约消耗 1.8 倍配额，因为每次请求发送的 Token 更多。'],
    ['Context usage', '上下文用量'],
    ['First Token', '首个 Token'],
    ['Active token streaming duration from the language model.', '来自语言模型的活跃 Token 流式传输时长。'],
    ['Structured content for machine-readable context data.', '用于机器可读上下文数据的结构化内容。'],

    // 6. 插件市场与设置 (Plugins & Marketplace)
    ['Disabled. Open the plugin page to finish setup.', '已禁用。打开插件页面以完成设置。'],
    ['This plugin requires authentication before the agent can use its tools.', '此插件需要完成身份验证后智能体才能使用其工具。'],
    ['Explore the plugin marketplace', '探索插件市场'],
    ['Show or Hide Plugins', '显示或隐藏插件'],
    ['No plugins available.', '无可用插件。'],
    ['Open plugin page', '打开插件页面'],
    ['Enable this plugin to use this prompt', '启用此插件以使用此提示词'],
    ['Failed to toggle plugin. Please try again.', '切换插件状态失败。请重试。'],
    ['Encountered an error while running the plugin.', '运行插件时遇到错误。'],
    ['Could not determine plugin config file path', '无法确定插件配置文件路径'],

    // 7. MCP 工具与交互 (MCP Tools & Interaction)
    ['Could not determine MCP config file path', '无法确定 MCP 配置文件路径'],
    ['Configure MCP Server', '配置 MCP 服务器'],
    ['Enter the required configuration values to install this MCP server.', '输入安装此 MCP 服务器所需的配置值。'],
    ['Ask the agent to diagnose and fix this server', '让智能体诊断并修复此服务器'],
    ['Click to enable tool', '点击以启用工具'],
    ['Click to disable tool', '点击以禁用工具'],
    ['Tool Call Ready', '工具调用已就绪'],
    ['Partial tool call arguments (incomplete, may change).', '部分工具调用参数（不完整，可能会变动）。'],
    ['Complete tool call arguments as key-value pairs.', '以键值对形式呈现完整的工具调用参数。'],
    ['Execution duration for this tool call (including pre/post-tool hooks and user approval prompts).', '此工具调用的执行时长（包括前置/后置工具钩子和用户审批提示）。'],

    // 8. 工作区与项目管理 (Workspace & Projects)
    ['New chats will be grouped by workspace.', '新聊天将按工作区进行分组。'],
    ['Workspace name cannot be empty', '工作区名称不能为空'],
    ['A project with this name already exists.', '已存在同名项目。'],
    ['Untitled project', '未命名项目'],
    ['Available workspaces', '可用工作区'],
    ['Enter project name...', '输入项目名称...'],
    ['Enter workspace name (e.g., my-feature)', '输入工作区名称（例如 my-feature）'],
    ['Configure workspace-specific permissions, resources, and customizations.', '配置工作区特定的权限、资源和自定义项。'],

    // 9. 会话派生、分屏与子智能体 (Conversation Actions & Subagents)
    ['Close split view and go to forked conversation', '关闭分屏视图并转到派生会话'],
    ['Creating the forked conversation...', '正在创建派生会话...'],
    ['Creating workspace for the forked conversation...', '正在为派生会话创建工作区...'],
    ['Creating worktree for the forked conversation...', '正在为派生会话创建工作树...'],
    ['Couldn\'t mark conversations as read', '无法将所有会话标记为已读'],
    ['Collapse subagents', '折叠子智能体'],
    ['Expand subagents', '展开子智能体'],
    ['Conversation copied as Markdown to clipboard', '会话已作为 Markdown 复制到剪贴板'],
    ['Cancel questionnaire and stop the agent', '取消问卷并停止智能体'],
    ['Agent Stopped', '智能体已停止'],
    ['Agent data is not available', '智能体数据不可用'],
    ['Artifact updated by agent', '智能体已更新制品'],
    ['Dismiss artifact update notice', '关闭制品更新通知'],

    // 10. 沙箱、终端与通用工具 (Sandbox, Terminal & Editor Tools)
    ['This command ran in the sandbox.', '此命令在沙箱中运行。'],
    ['Commands the agent can run outside the sandbox in this workspace.', '智能体在此工作区中可以在沙箱外运行的命令。'],
    ['Enable Sandbox Mode', '启用沙箱模式'],
    ['Connecting to terminal...', '正在连接到终端...'],
    ['Click to copy full command', '点击复制完整命令'],
    ['Error while running command', '运行命令时出错'],
    ['Cancel Task', '取消任务'],
    ['Copy File Name', '复制文件名'],
    ['Copy File Path', '复制文件路径'],
    ['Copy error', '复制错误'],
    ['Copy value', '复制值'],
    ['Copy output', '复制输出'],
    ['Open in Preview', '在预览中打开'],
    ['Open in external browser', '在外部浏览器中打开'],
    ['Enter command...', '输入命令...'],
    ['File explorer', '文件资源管理器'],
    ['Error editing file', '编辑文件时出错'],
    ['Error while searching filesystem', '搜索文件系统时出错'],

    // 11. 语音、媒体与附件限制 (Voice, Media & Attachments)
    ['Couldn\'t start voice. Try again.', '无法启动语音。请重试。'],
    ['Voice disconnected.', '语音已断开连接。'],
    ['End voice', '结束语音'],
    ['Audio file size exceeds 20MB limit', '音频文件大小超出 20MB 限制'],
    ['Document file size exceeds 10MB limit', '文档文件大小超出 10MB 限制'],
    ['Zip file size exceeds 20MB limit', 'Zip 文件大小超出 20MB 限制'],
    ['Media upload failed after 3 attempts.', '媒体上传失败，已尝试 3 次。'],
    ['Generated media', '生成的媒体'],
    ['Enlarged media', '放大的媒体'],
    ['Download video', '下载视频'],
    ['Download File', '下载文件'],
    ['Agent can scroll on browser pages to access more content.', '智能体可以在浏览器页面上滚动以访问更多内容。'],

    // 12. 通用操作、通知与账号 (General Operations & Notifications)
    ['Copied to clipboard', '已复制到剪贴板'],
    ['Close Logs Modal', '关闭日志弹窗'],
    ['Close Settings', '关闭设置'],
    ['Enter authorization code...', '输入授权码...'],
    ['Your changes were not saved. Please try again.', '您的更改未保存。请重试。'],
    ['Account connected.', '账户已连接。'],
    ['Business Account Sign In', '企业账户登录'],
    ['Allow Gemini to notify you when the agent needs your attention or completes a task.', '允许 Gemini 在智能体需要您关注或完成任务时通知您。'],
    ['Could not determine agent config file path', '无法确定智能体配置文件路径'],
    ["What's in this bundle", '此插件包包含的内容'],
    ['Loading available plugins...', '正在加载可用插件...'],
    ["This is a preview of the plugin's source. Nothing below is active until you install it.", '这是插件源内容的预览。安装插件前，下方内容均不会启用。'],
    ['Plugin metadata', '插件元数据'],
    ['Show token', '显示令牌'],
    ['Hide token', '隐藏令牌'],
    ['Search for content to open', '搜索要打开的内容'],
    ['Agent can retrieve console logs from the browser and return it for further processing.', '智能体可以获取浏览器控制台日志并返回，以供进一步处理。'],
    // 13. 2.25.0 运行时缓存审计补充 (Runtime Cache Additions)
    ['Stop Recording and Send', '停止录音并发送'],
    ['Voice recording is unavailable while the Chief of Staff mic is on', '当幕僚长 (Chief of Staff) 麦克风开启时，语音录制不可用'],
    ['Not suitable for Best-of-N', '不适合 Best-of-N 对比生成'],
    ['This request is not well-suited for parallel Best-of-N generation.', '此请求不太适合进行并行的 Best-of-N 多路生成。'],
    ['This prompt is straightforward and does not need alternative comparisons.', '此提示词很明确，不需要其他候选对比。'],
    ['I prefer an immediate single response to prioritize productivity right now.', '我希望立即获得单个回答以提升当前的效率。'],
    ['Learn from my conversation history to write a personalized set of rules for future agentic interactions.', '根据我的历史会话记录学习，编写一组个性化规则以供后续智能体交互使用。'],
    ['Check pending conversations in the last 3 days that require action from me.', '检查过去 3 天内需要我处理的待办会话。'],
    ['Complete Onboarding Step', '完成新手引导步骤'],
    ['Dismiss service announcement', '关闭服务公告'],
    ['Document attachment', '文档附件'],
    ['document attachments', '文档附件'],
    ['Browser tools are not available in the Antigravity Android desktop app.', 'Antigravity Android 桌面应用中暂不支持浏览器工具。'],
    ['Browser tools are disabled in the Antigravity Android desktop app.', 'Antigravity Android 桌面应用中已禁用浏览器工具。'],
    // 14. 2.25.0 运行时缓存第二轮审计补充 (Runtime Cache Round 2 Additions)
    ['The app is currently connected to a WSL distro. Reopening locally relaunches it directly on Windows.', '应用当前已连接到 WSL 发行版。在本地重新打开将直接在 Windows 上重新启动它。'],
    ['Run the app against a Linux environment. Connecting relaunches the app into the selected WSL distro.', '在 Linux 环境中运行应用。连接将把应用重新启动到选定的 WSL 发行版中。'],
    ['Reopen Locally', '在本地重新打开'],
    ['Choose between the Default and Project 4K experience.', '在默认体验与 Project 4K 体验之间进行选择。'],
    ['Choose the experience that fits how you work.', '选择适合您工作方式的体验。'],
    ['Project 4K interface without developer tooling.', '不包含开发者工具的 Project 4K 界面。'],
    ['This migration may mess up your settings, chats, and sidebar.', '此项迁移可能会打乱您的设置、会话与侧边栏。'],
    ['Cannot start best-of-N mode: background tasks are still running.', '仍有后台任务在运行，无法启动 N 选优模式。'],
    ['Predict the location of your next edit and navigate you there with a tab keypress.', '预测您下一次编辑的位置，并按 Tab 键导航至该处。'],
    ['Give each Best of N fork a full clone of your workspace, including its local commit history. Choosing a winner then gives your workspace that fork\'s state, so the commits it made are kept. Forks take longer to create than the default CitC clone. See go/jetski-best-of-n.', '为每个 Best of N 分叉提供工作区的完整克隆，包括其本地提交历史。选出胜出者后会将您工作区更新为该分叉的状态，从而保留其所做的提交。创建分叉所花费的时间要长于默认的 CitC 克隆。详情请参阅 go/jetski-best-of-n。'],
    ['Web (desktop, remote control, PWA)', 'Web（桌面，远程控制，PWA）'],
    ['Web (mobile, remote control, PWA)', 'Web（移动，远程控制，PWA）'],
    ['Check CLs that require my attention and fix them in their respective conversations.', '检查需要我处理的 CL 并在对应的会话中修复它们。'],
    ['Message subagent, @ to mention', '向子智能体发送消息，使用 @ 提及'],
    ['Discover helpful skills & plugins', '发现实用的技能与插件'],
    ['Drag to resize, double-click to reset', '拖动以调整大小，双击以重置'],
    ['Default Workspace VCS', '默认工作区版本控制系统'],
    ['VCS used when creating a new workspace, including workspaces generated based off your initial prompt.', '创建新工作区时使用的版本控制系统 (VCS)，包括根据您的初始提示词生成的工作区。'],
    ['Change VCS in General settings, under Advanced', '在“通用设置”的“高级”部分更改版本控制系统'],
    ['CitC Clone', 'CitC 克隆'],
    ['None (clear inherited style)', '无（清除继承的样式）'],
    ['Note: please reload for these changes to take effect.', '注意：请重新加载以使这些更改生效。'],
    ['Antigravity: Start Demo Mode', 'Antigravity: 启动演示模式'],
    ['Antigravity: Stop Demo Mode', 'Antigravity: 停止演示模式'],
    ['Inline Actions', '内联操作'],
    ['Open Folder (Interactive)', '打开文件夹（交互式）'],
    ['Failed to parse saved battle mode models:', '解析已保存的对战模式模型失败：'],
    ['Failed to fetch available MCP servers:', '获取可用的 MCP 服务器失败：'],
    ['Failed to fetch skills paths:', '获取技能路径失败：'],
    ['Failed to load skills paths:', '加载技能路径失败：'],
    // 15. 2.25.0 运行时缓存第三轮审计补充 (Runtime Cache Round 3 Additions)
    ['Ask anything, @ to mention', '询问任何问题，输入 @ 提及'],
    ['The full developer experience.', '完整的开发者体验。'],
    ['Local Windows environment', '本地 Windows 环境'],
    ['In a rush', '时间紧迫 / 急需产出'],
    ['Side Question:', '侧边提问：'],
    ['Side question failed:', '侧边提问失败：'],
    ['We recommend attaching logs. Attaching logs will help the Antigravity team act on and prioritize your feedback.', '我们建议附加日志。附加日志有助于 Antigravity 团队处理并优先跟进您的反馈。'],
    ['Specifies the agent\'s behavior when asking for review on artifacts, which are documents it creates to enable a richer conversation experience.', '指定智能体在请求审查制品（制品是智能体创建用于丰富会话体验的文档）时的行为。'],
    ['Use the IDE\'s shell integration to detect and report terminal command execution. When disabled, the agent uses its own shell. Restart the application for this to take effect.', '使用 IDE 的 Shell 集成检测并报告终端命令执行情况。禁用后，智能体将使用自己的 Shell。重启应用程序以使此设置生效。'],
    ['Toggle if a confirmation is shown when using the "Reload Window" button.', '切换使用“重新加载窗口”按钮时是否显示确认提示。'],
    ['Sync JJ Worktrees to Head', '同步 JJ 工作树至最新提交 (HEAD)'],
    ['Sync newly created JJ worktrees to head when starting a conversation.', '开启会话时，将新建的 JJ 工作树同步至最新提交 (HEAD)。'],
    ['Windows Subsystem for Linux', '适用于 Linux 的 Windows 子系统 (WSL)'],
    ['Videos must be at least 1 second long', '视频时长必须至少为 1 秒'],
    ['This may take a few minutes', '这可能需要几分钟时间'],
    ['Auto (detected)', '自动（已检测到）'],
];

test('covers 2.25.0 UI labels and marketplace plugin copy across text and attributes', () => {
    for (const [source, expected] of UI_2250_CASES) {
        assert.equal(translateTextNode(source), expected, 'text: ' + source);
        assert.equal(translateAttribute(source), expected, 'attribute: ' + source);
    }
});

test('user message action labels translate without changing message content or protected controls', () => {
    for (const shadow of [false, true]) {
        translateDomFixture({ boundaryAttributes: { 'data-testid': 'user-input-step' }, shadow,
            sourceText: 'Copy', sourceTitle: 'Undo to this point',
            exercise({ boundary, target, FakeElement, dispatch }) {
                function append(parent, child) {
                    child.parentElement = parent.nodeType === 11 ? null : parent;
                    child.parentNode = parent;
                    parent.childNodes.push(child);
                    return child;
                }
                const root = shadow ? boundary.shadowRoot : boundary;
                const controls = [
                    { 'data-tooltip-id': 'copy-user-message-:r1:', 'aria-label': 'Copy' },
                    { 'data-testid': 'revert-button', 'data-tooltip-id': 'undo-tooltip-:r2:', 'aria-label': 'Undo to this point' },
                ].map(attrs => append(root, new FakeElement('BUTTON', { ...attrs, 'data-no-scroll-jump': 'true' })));
                const ordinary = append(root, new FakeElement('BUTTON', { 'aria-label': 'Copy' }));
                const protectedControls = [
                    new FakeElement('PRE'),
                    new FakeElement('DIV', { 'data-ag-localization-skip': 'true' }),
                    new FakeElement('DIV', { contenteditable: 'true' }),
                ].map(wrapper => {
                    append(root, wrapper);
                    return append(wrapper, new FakeElement('BUTTON', {
                        'data-no-scroll-jump': 'true', 'data-tooltip-id': 'copy-user-message-probe', 'aria-label': 'Copy',
                    }));
                });
                dispatch([{ type: 'childList', target: boundary.parentNode, addedNodes: [boundary] }]);
                assert.equal(controls[0].getAttribute('aria-label'), '复制');
                assert.equal(controls[1].getAttribute('aria-label'), '撤销到此处');
                assert.equal(controls[0].getAttribute('data-tooltip-id'), 'copy-user-message-:r1:');
                assert.equal(target.textContent, 'Copy');
                assert.equal(target.getAttribute('title'), 'Undo to this point');
                assert.equal(ordinary.getAttribute('aria-label'), 'Copy');
                for (const control of protectedControls) assert.equal(control.getAttribute('aria-label'), 'Copy');
                controls[0].setAttribute('aria-label', 'Copied');
                dispatch([{ type: 'attributes', target: controls[0], attributeName: 'aria-label' }]);
                assert.equal(controls[0].getAttribute('aria-label'), '已复制');
                controls[0].setAttribute('aria-label', 'Copy new content');
                dispatch([{ type: 'attributes', target: controls[0], attributeName: 'aria-label' }]);
                assert.equal(controls[0].getAttribute('aria-label'), 'Copy new content');
            },
        });
    }
});

test('translates 2.25.0 delete dialog confirm button with return arrow shortcut suffix', () => {
    for (const suffix of ['↵', '↩', '⏎', 'Enter']) {
        assert.equal(translateTextNode(`Delete ${suffix}`), `删除 ${suffix}`);
        assert.equal(translateTextNode(`Confirm ${suffix}`), `确认 ${suffix}`);
        assert.equal(translateTextNode(`Rename ${suffix}`), `重命名 ${suffix}`);
        assert.equal(translateAttribute(`Delete ${suffix}`), `删除 ${suffix}`);
    }

    // 真实删除会话对话框按钮 DOM（文字节点与回车箭头 span）
    translateDomFixture({ exercise({ boundary, FakeElement, dispatch }) {
        const dialog = new FakeElement('DIV', { role: 'dialog' });
        function append(parent, child) {
            child.parentElement = child.parentNode = parent;
            parent.childNodes.push(child);
            return child;
        }
        function text(parent, nodeValue) { return append(parent, { nodeType: 3, nodeValue }); }

        const title = append(dialog, new FakeElement('H2'));
        text(title, 'Delete Conversation');

        const message = append(dialog, new FakeElement('P'));
        text(message, 'Are you sure you want to delete this conversation? This action cannot be undone.');

        const buttonGroup = append(dialog, new FakeElement('DIV'));
        const cancelButton = append(buttonGroup, new FakeElement('BUTTON'));
        text(cancelButton, 'Cancel');

        const deleteButton = append(buttonGroup, new FakeElement('BUTTON', {
            'data-testid': 'confirm-delete-conversation',
        }));
        const deleteText = text(deleteButton, 'Delete');
        const arrowSpan = append(deleteButton, new FakeElement('SPAN', { className: 'opacity-60 text-xs' }));
        text(arrowSpan, '\u21b5');

        append(boundary, dialog);
        dispatch([{ type: 'childList', target: boundary, addedNodes: [dialog] }]);

        assert.equal(title.textContent, '删除会话');
        assert.equal(message.textContent, '确定要删除此会话吗？此操作无法撤销。');
        assert.equal(cancelButton.textContent, '取消');
        assert.equal(deleteText.nodeValue, '删除');
        assert.equal(deleteButton.textContent, '删除↵');

        // 重新触发时稳定且幂等
        deleteText.nodeValue = 'Delete';
        dispatch([{ type: 'characterData', target: deleteText }]);
        assert.equal(deleteText.nodeValue, '删除');
    } });
});

test('split activities inside controls preserve complete translations and unknown fallback', () => {
    for (const tag of ['BUTTON', 'A']) {
        for (const wrapped of [false, true]) {
            translateDomFixture({ targetTag: tag, exercise({ target, textNode, FakeElement, dispatch }) {
                const content = wrapped ? new FakeElement('SPAN') : target;
                if (wrapped) {
                    content.parentElement = content.parentNode = target;
                    target.childNodes = [content];
                    textNode.parentElement = textNode.parentNode = content;
                    content.childNodes.push(textNode);
                }
                textNode.nodeValue = 'Viewing ';
                const details = { nodeType: 3, nodeValue: 'fetched skills content', parentElement: content, parentNode: content };
                const icon = new FakeElement('SVG');
                icon.parentElement = icon.parentNode = content;
                content.childNodes.push(details, icon);
                dispatch([{ type: 'childList', target, addedNodes: [content] }]);
                assert.equal(target.textContent, '正在查看 已获取的技能内容');
                details.nodeValue = 'new content';
                dispatch([{ type: 'characterData', target: details }]);
                assert.equal(target.textContent, 'Viewing new content');
                details.nodeValue = 'fetched skills content';
                dispatch([{ type: 'characterData', target: details }]);
                assert.equal(target.textContent, '正在查看 已获取的技能内容');
                assert.equal(content.childNodes.at(-1), icon);
            } });
        }
        assert.equal(translateDomFixture({ targetTag: tag, siblingText: 'Check', sourceText: 'Run tests on updated code' }).text,
            '运行更新后代码的测试', 'must not assemble an activity across separate controls');
    }
});
