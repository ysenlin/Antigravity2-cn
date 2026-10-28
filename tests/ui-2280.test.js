const test = require('node:test');
const {
    assert, fs, path, translateTextNode, translateAttribute, translateDomFixture,
} = require('./helpers/localization-fixtures');

const UI_2280_CASES = [
    // 1. 用户截图第 1 波：快捷键面板 (Shortcuts Modal)
    ['Search shortcuts...', '搜索快捷键...'],
    ['Reopen Closed Tab', '重新打开关闭的标签页'],
    ['Move Conversation Up', '将会话上移'],
    ['Move Conversation Down', '将会话下移'],
    ['Add Shortcut', '添加快捷键'],
    ['Edit Shortcut', '编辑快捷键'],
    ['Remove Shortcut', '移除快捷键'],
    ['Reset all shortcuts to defaults', '重置所有快捷键为默认值'],
    ['No keyboard shortcuts found matching your filter.', '没有找到匹配筛选条件的快捷键。'],
    [
        'This shortcut is reserved by browser tabs and may not trigger in Web mode. It works in the Desktop Hub or installed PWA.',
        '此快捷键已被浏览器标签页保留，在网页模式下可能无法触发。在桌面客户端或已安装的 PWA 中可正常使用。',
    ],

    // 2. 用户截图第 1 波：常规与内置浏览器设置 (General & Built-in Browser Settings)
    ['Built-in Browser', '内置浏览器'],
    ['Side Panel Preview', '侧边栏预览'],
    [
        'Configure link opening and built-in browser preferences.',
        '配置链接打开方式与内置浏览器偏好设置。',
    ],
    [
        'Configure link opening and side panel preview preferences.',
        '配置链接打开方式与侧边栏预览偏好设置。',
    ],
    ['Open Links In', '链接打开位置'],
    ['Choose where links open by default when clicked.', '选择点击链接时的默认打开位置。'],
    ['External Browser', '外部浏览器'],
    ['Browser Subagent', '浏览器子智能体'],
    ['Open in Side Panel', '在侧边栏打开'],
    ['Side Panel', '侧边栏'],

    // 3. 用户截图第 1 波：辅助面板搜索与命令 (Auxiliary Pane Search & Background Commands)
    [
        'Search tabs, files, extensions, subagents, artifacts, commands...',
        '搜索标签页、文件、扩展、子智能体、交付件、命令...',
    ],
    [
        'Search tabs, files, extensions, artifacts, commands...',
        '搜索标签页、文件、扩展、交付件、命令...',
    ],
    ['Search for content to open', '搜索要打开的内容'],
    ['Background Commands', '后台命令'],
    ['No background commands', '没有后台命令'],
    ['Collapse command', '折叠命令'],
    ['Show full command', '展开完整命令'],

    // 4. 用户截图第 1 波：扩展菜单中的插件面板标题 (Plugin Sidecar Panels)
    ['Android Compose Preview', 'Android Compose 预览'],
    ['Android Device Hub', 'Android 设备中心'],

    // 5. 用户截图第 2 波：截图按钮与网站信息 (Screenshot Action & Site Info)
    ['Add screenshot to conversation', '添加截图到会话'],
    ['View site information', '查看网站信息'],

    // 6. 用户截图第 3 波：环境与工作树选择器 (Environment & Worktree Selector)
    ['Local Checkout', '本地工作区'],
    ['Worktree Branch', '工作树分支'],
    ['Worktree Branches', '工作树分支'],

    // 7. 2.28.0 运行时缓存挖掘：环境暂停与恢复 (Environment & Terminal)
    [
        "This chat's environment is paused. Open a new terminal to resume it.",
        '当前会话的环境已暂停。打开新终端即可恢复。',
    ],
    ['Resume environment', '恢复环境'],
    ['Resume it to load this file.', '恢复环境以加载此文件。'],
    [
        'Resume it to open a new terminal. Anything that was running in this one has stopped.',
        '恢复环境以打开新终端。当前终端中正在运行的所有任务均已停止。',
    ],
    ['Kill Terminal', '终止终端'],

    // 8. 2.28.0 运行时缓存挖掘：Live Chat 实时语音通话
    ['Live chat', '实时语音'],
    ['Live chat in progress', '正在进行实时对话'],
    ['Start Live Chat', '开启实时对话'],
    ['End Live chat', '结束实时对话'],
    ['Mute Live Chat Mic', '静音实时对话麦克风'],
    ['Message this chat', '向此聊天发送消息'],
    ['Drop to attach', '拖放以附加'],
    ['Add files', '添加文件'],
    ['Attached context:', '已附加的上下文：'],
    ["Choose Jetski's Voice", "选择 Jetski 语音音色"],
    ["How loud Jetski's voice is.", "Jetski 语音音量。"],

    // 9. 2.28.0 运行时缓存挖掘：证书安全详情与远程智能体数据清理
    ['Certificate details', '证书详情'],
    ['Certificate is valid', '证书有效'],
    ['Issued by', '颁发者'],
    ['Issued to', '颁发给'],
    ['Remote Agents Data', '远程智能体数据'],
    ['Delete All Remote Agents Data', '删除所有远程智能体数据'],
    ['Delete All Data', '删除所有数据'],
    ['Delete All Remote Agents Data?', '删除所有远程智能体数据？'],
    [
        'Permanently delete your remote conversations, projects, scheduled tasks, connected plugins and settings. Data in the desktop app and your Google account are not affected.',
        '永久删除您的远程会话、项目、计划任务、已连接的插件及设置。桌面客户端和您 Google 账号中的数据不受影响。',
    ],
    [
        "This permanently deletes all of your Remote Agents conversations, projects, scheduled tasks, connected plugins and settings, and stops any running remote agents. It can't be undone. Data in the desktop app and your Google account are not affected, and you can keep using Remote Agents afterwards.",
        '这将永久删除您所有的远程智能体会话、项目、计划任务、已连接插件及设置，并停止所有正在运行的远程智能体。此操作无法撤销。桌面客户端和您的 Google 账号中的数据不受影响，操作完成后您仍可继续使用远程智能体。',
    ],
    ["Couldn't delete your data. Try again.", '无法删除您的数据。请重试。'],

    // 10. 2.28.0 错误与文件限制
    ['File size exceeds 20MB limit', '文件大小超过 20MB 限制'],
    ['Failed to attach file', '无法附加文件'],
    ['Failed to capture screenshot', '无法捕获截图'],
    ['Failed to read file data URL', '无法读取文件 Data URL'],
    ['Sign in to finish setting up this plugin.', '登录以完成此插件的配置。'],
    ['Disabled. Open Details to finish setup or enable.', '已禁用。打开详情以完成配置或启用。'],
    [
        'If you add multiple accounts, MCP servers use the one marked Default.',
        '如果添加了多个账号，MCP 服务将使用标记为默认的账号。',
    ],
];

test('translates 2.28.0 UI text nodes and attributes across both channels', () => {
    for (const [source, expected] of UI_2280_CASES) {
        assert.equal(translateTextNode(source), expected, `TextNode translation mismatch for: ${source}`);
        assert.equal(translateAttribute(source), expected, `Attribute translation mismatch for: ${source}`);
    }
});

test('handles 2.28.0 auxiliary pane, shortcuts and environment selector DOM mutations', () => {
    translateDomFixture({ exercise({ target, FakeElement, dispatch }) {
        function append(parent, child) {
            child.parentElement = child.parentNode = parent;
            parent.childNodes.push(child);
            return child;
        }
        function text(parent, nodeValue) { return append(parent, { nodeType: 3, nodeValue }); }

        // 快捷键搜索框 placeholder 属性变化
        const input = append(target, new FakeElement('INPUT', {
            type: 'text',
            placeholder: 'Search shortcuts...',
        }));
        // 工具栏截图按钮 tooltip
        const screenshotBtn = append(target, new FakeElement('BUTTON', {
            'data-tooltip': 'Add screenshot to conversation',
            title: 'Add screenshot to conversation',
        }));
        // 概览区域分组标题与计数
        const sectionHeading = append(target, new FakeElement('SPAN', {
            class: 'font-medium',
        }));
        text(sectionHeading, 'Background Commands');

        // 地址栏网站信息按钮
        const siteInfoBtn = append(target, new FakeElement('BUTTON', {
            title: 'View site information',
        }));

        // Live Chat 按钮与提示
        const liveChatBtn = append(target, new FakeElement('BUTTON', {
            'aria-label': 'Start Live Chat',
            title: 'Start Live Chat',
        }));

        // 环境选择器按钮与下拉菜单项
        const envSelectorBtn = append(target, new FakeElement('BUTTON', {
            'data-testid': 'environment-selector-button',
            title: 'Local Checkout',
        }));
        text(envSelectorBtn, 'Local Checkout');

        const envDropdownItem = append(target, new FakeElement('DIV', {
            role: 'menuitem',
        }));
        text(envDropdownItem, 'Local Checkout');

        dispatch([
            {
                type: 'childList',
                target,
                addedNodes: [input, screenshotBtn, sectionHeading, siteInfoBtn, liveChatBtn, envSelectorBtn, envDropdownItem],
            },
        ]);

        assert.equal(input.getAttribute('placeholder'), '搜索快捷键...');
        assert.equal(screenshotBtn.getAttribute('data-tooltip'), '添加截图到会话');
        assert.equal(screenshotBtn.getAttribute('title'), '添加截图到会话');
        assert.equal(sectionHeading.textContent, '后台命令');
        assert.equal(siteInfoBtn.getAttribute('title'), '查看网站信息');
        assert.equal(liveChatBtn.getAttribute('aria-label'), '开启实时对话');
        assert.equal(liveChatBtn.getAttribute('title'), '开启实时对话');
        assert.equal(envSelectorBtn.textContent, '本地工作区');
        assert.equal(envSelectorBtn.getAttribute('title'), '本地工作区');
        assert.equal(envDropdownItem.textContent, '本地工作区');
    } });
});

test('ensures inverted index search sequences and unknown inputs remain untranslated', () => {
    const dangerousIndex = 'General;Appearance;Notifications;Models;Customizations;Browser;Developer';
    assert.equal(translateTextNode(dangerousIndex), dangerousIndex);
    assert.equal(translateAttribute(dangerousIndex), dangerousIndex);

    const unknownShortcut = 'Shortcut to execute quantum algorithm';
    assert.equal(translateTextNode(unknownShortcut), unknownShortcut);
    assert.equal(translateAttribute(unknownShortcut), unknownShortcut);
});
