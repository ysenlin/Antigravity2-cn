const test = require('node:test');
const {
    assert,
    translateTextNode,
    translateAttribute,
    translateDomFixture,
} = require('./helpers/localization-fixtures');

test('compatibility renderer translates completed question counts with split text nodes', () => {
    for (const count of [1, 3]) {
        translateDomFixture({
            boundaryAttributes: { class: 'flex items-center gap-1.5 border-b border-border px-2 py-1.5 text-sm text-secondary-foreground' },
            targetTag: 'SPAN',
            sourceText: String(count),
            exercise({ target, textNode, dispatch }) {
                const fragments = (count === 1 ? [' question'] : [' question', 's']).map(nodeValue => ({
                    nodeType: 3, nodeValue, parentElement: target, parentNode: target,
                }));
                target.childNodes.push(...fragments);
                dispatch([{ type: 'childList', target, addedNodes: [target] }]);
                assert.equal(target.textContent, `${count} 个问题`);
                assert.equal(textNode.nodeValue, String(count));
            },
        });
    }
});

test('compatibility mode translates localized work durations and the Pull Requests section', () => {
    for (const [input, expected] of [
        ['Worked for 10 分钟 ›', '已工作 10 分钟 ›'],
        ['Worked for 1 小时 30 分钟', '已工作 1 小时 30 分钟'],
        ['Worked for 12.5 秒', '已工作 12.5 秒'],
        ['Worked for 10 分钟 in review', 'Worked for 10 分钟 in review'],
        ['Pull Requests', '拉取请求'],
    ]) {
        assert.equal(translateTextNode(input), expected, input);
        assert.equal(translateAttribute(input), expected, input);
    }
});

test('localizes the observed onboarding and shortcut accessibility text in compatibility mode', () => {
    const question = "Let's tailor the experience for you. What best describes your work?";
    assert.equal(translateTextNode(question), '让我们为你定制体验。以下哪项最符合你的工作？');
    assert.equal(translateTextNode('Data & Analytics'), '数据与分析');
    assert.equal(translateTextNode('Antigravity can review code, trace errors, and ship across your stack.'), 'Antigravity 可以审查代码、追踪错误，并交付覆盖整个技术栈的改动。');
    assert.equal(translateTextNode('Build me a web app'), '帮我构建一个 Web 应用');
    assert.equal(translateTextNode('Not set'), '未设置');
    assert.equal(translateAttribute('Search shortcuts'), '搜索快捷键');
    assert.equal(translateAttribute('Shortcut Ctrl+[ for Back'), '返回的快捷键：Ctrl+[');
    assert.equal(translateAttribute('Remove shortcut Ctrl+K Ctrl+I for Custom  Action'), '移除 Custom  Action 的快捷键：Ctrl+K Ctrl+I');
    assert.equal(translateAttribute('Shortcut guide for developers'), 'Shortcut guide for developers');
    const greeting = 'Hey O’Neil!';
    assert.equal(translateTextNode(greeting), greeting);
    assert.equal(translateDomFixture({ targetTag: 'P', targetAttributes: { class: 'entrance-step' }, sourceText: greeting }).text, '你好，O’Neil！');
    assert.equal(translateDomFixture({ targetTag: 'P', targetAttributes: { class: 'entrance-step' }, sourceText: 'Hey there!' }).text, '你好！');
});

test('translates new 2.33.0 browser, bundle, and SSH labels in text and attributes', () => {
    const cases = [
        ['Enable Browser Agent', '启用浏览器智能体'],
        ['Loading preview…', '正在加载预览…'],
        ['Browsing Data', '浏览数据'],
        ['Clear history, cookies and site data from the built-in browser, or manage cookies for each site.', '清除内置浏览器中的历史记录、Cookie 和网站数据，或管理各网站的 Cookie。'],
        ['Cookies by Site', '按网站管理 Cookie'],
        ['Clear Browsing Data?', '清除浏览数据？'],
        ["Choose what to clear from the built-in browser. It can't be undone.", '选择要从内置浏览器中清除的内容。此操作无法撤销。'],
        ['Visited URLs and autocomplete suggestions.', '访问过的网址和自动补全建议。'],
        ['Cookies and other site data', 'Cookie 和其他网站数据'],
        ['Cookies, site storage and cache. Signs you out of all sites in the built-in browser and reloads its open tabs.', 'Cookie、网站存储和缓存。清除后会使你退出内置浏览器中的所有网站，并重新加载已打开的标签页。'],
        ['An agent is using the built-in browser. Clearing its data signs the agent out of sites and may interrupt its task.', '智能体正在使用内置浏览器。清除数据会使智能体退出网站，并可能中断其任务。'],
        ["Couldn't clear browsing data. Try again.", '无法清除浏览数据。请重试。'],
        ['Loading cookies…', '正在加载 Cookie…'],
        ["Couldn't load cookies.", '无法加载 Cookie。'],
        ['No sites have cookies in the built-in browser.', '内置浏览器中没有网站 Cookie。'],
        ['Sites with cookies', '包含 Cookie 的网站'],
        ["Cookies the built-in browser stores for each site. Deleting a site's cookies usually signs you out of it. Other site data (local storage, IndexedDB, cache) is cleared only by Browsing Data → Clear.", '内置浏览器会按网站存储 Cookie。删除网站 Cookie 通常会使你退出该网站。其他网站数据（local storage、IndexedDB、缓存）只能通过“浏览数据”→“清除”操作清除。'],
        ['Search sites...', '搜索网站...'],
        ['Search sites', '搜索网站'],
        ['Manage your keybinding scheme and customize shortcuts in VS Code.', '在 VS Code 中管理键位绑定方案并自定义快捷键。'],
        ['Keybinding Scheme', '键位绑定方案'],
        ['VS Code Default', 'VS Code 默认方案'],
        ['Honors standard VS Code shortcuts without collisions (e.g. Ctrl+L Focus Input, Ctrl+Shift+L New Conversation, Ctrl+Shift+A Picker, Ctrl+Shift+, Settings).', '遵循 VS Code 标准快捷键且不会冲突（例如：Ctrl+L 聚焦输入框、Ctrl+Shift+L 新建会话、Ctrl+Shift+A 选择器、Ctrl+Shift+, 设置）。'],
        ['Honors standard VS Code shortcuts without collisions (e.g. ⌘L Focus Input, ⌘⇧L New Conversation, ⌘⇧A Picker, ⌘⇧, Settings).', '遵循 VS Code 标准快捷键且不会冲突（例如：⌘L 聚焦输入框、⌘⇧L 新建会话、⌘⇧A 选择器、⌘⇧, 设置）。'],
        ['Antigravity (AGY) Style', 'Antigravity (AGY) 风格'],
        ['Uses standalone Antigravity chords (e.g. Ctrl+I Focus Input, Ctrl+Shift+O New Conversation, Ctrl+K Picker in chat, Ctrl+, Settings, Ctrl+[/] History). Replaces Go to Symbol (Ctrl+Shift+O) and Trigger Suggest (Ctrl+I), and rebinds VS Code Settings to Ctrl+Alt+,.', '使用独立的 Antigravity 快捷键组合（例如：Ctrl+I 聚焦输入框、Ctrl+Shift+O 新建会话、Ctrl+K 在会话中打开选择器、Ctrl+, 设置、Ctrl+[/] 历史记录）。它会替换“转到符号”(Ctrl+Shift+O) 和“触发建议”(Ctrl+I) 快捷键，并将 VS Code 设置重新绑定到 Ctrl+Alt+,。'],
        ['Uses standalone Antigravity chords (e.g. ⌘I Focus Input, ⌘⇧O New Conversation, ⌘K Picker in chat, ⌘, Settings, ⌘[/] History). Replaces Go to Symbol (⌘⇧O) and Trigger Suggest (⌘I), and rebinds VS Code Settings to ⌘⌥,.', '使用独立的 Antigravity 快捷键组合（例如：⌘I 聚焦输入框、⌘⇧O 新建会话、⌘K 在会话中打开选择器、⌘, 设置、⌘[/] 历史记录）。它会替换“转到符号”(⌘⇧O) 和“触发建议”(⌘I) 快捷键，并将 VS Code 设置重新绑定到 ⌘⌥,。'],
        ['Choose between non-colliding VS Code defaults or standalone Antigravity chords.', '选择不会与 VS Code 默认快捷键冲突的方案，或使用独立的 Antigravity 快捷键组合。'],
        ['Customize Shortcuts', '自定义快捷键'],
        ['All active Antigravity shortcuts and user keybinding overrides are managed directly by VS Code.', '所有已启用的 Antigravity 快捷键和用户键位绑定覆盖项都直接在 VS Code 中管理。'],
        ['VS Code Keyboard Shortcuts', 'VS Code 键盘快捷键'],
        ['Managed by application menu', '由应用菜单管理'],
        ['Setup Script', '设置脚本'],
        ['Open browser screenshot', '打开浏览器截图'],
        ['Open in settings', '在设置中打开'],
        ['Insert into main conversation', '插入到主会话'],
        ['Unarchive the main conversation to insert', '取消归档主会话以插入'],
        ['Access restricted', '访问受限'],
        ['Checking access...', '正在检查访问权限...'],
        ['Response actions', '响应操作'],
        ['Voice dictation unavailable', '语音听写不可用'],
        ['Transcribing audio…', '正在转写音频…'],
        ['Stop transcription', '停止转写'],
        ['No longer available', '已不可用'],
        ['Removed from the marketplace. Stays installed until you uninstall it.', '已从插件市场下架。卸载前仍会保留在本机。'],
        ['Installed separately', '单独安装'],
        ["Disabling or removing this bundle doesn't affect it.", '停用或移除此插件包不会影响它。'],
        ['Bundles', '插件包'],
        ['No bundles available.', '没有可用的插件包。'],
        ['Loading bundles...', '正在加载插件包...'],
        ['Toggle Virtual Machine', '切换虚拟机面板'],
        ['Side Question Selection', '附加提问选择'],
        ['Terminal: Select All', '终端：全选'],
        ['System default app', '系统默认应用'],
        ["The main conversation's input isn't available right now.", '主会话的输入框当前不可用。'],
        ['This side question isn\'t available in this conversation.', '此会话中无法使用此附加提问。'],
        ['Check that the microphone is unmuted and the right input device is selected.', '请检查麦克风未静音，并已选择正确的输入设备。'],
        ['Interrupt Agent', '中断智能体'],
        ['Robot', '机器人'],
        ['Sliders', '滑块'],
        ['Terminal window', '终端窗口'],
        ['Command prompt', '命令提示符'],
        ['Code', '代码'],
        ['Sparkles', '闪光'],
        ['Wrench', '扳手'],
        ['Shield', '盾牌'],
        ['Speedometer', '速度表'],
        ['Gauge', '仪表'],
        ['Flask', '烧瓶'],
        ['Radar', '雷达'],
        ['Web (desktop, remote agents)', 'Web（桌面，远程智能体）'],
        ['Web (desktop, remote agents, PWA)', 'Web（桌面，远程智能体，PWA）'],
        ['Web (mobile, remote agents)', 'Web（移动，远程智能体）'],
        ['Web (mobile, remote agents, PWA)', 'Web（移动，远程智能体，PWA）'],
        ['Hide advanced', '隐藏高级选项'],
        [' (for example, passwords, messages, or credit cards).', '（例如：密码、消息或信用卡信息）。'],
        [' (unsafe)', '（不安全）'],
        ['Browser Javascript Execution Policy', '浏览器 JavaScript 执行策略'],
        ['Let the agent open URLs, read web pages, and interact with browser content. This gives the agent access to important (and often critical) knowledge and methods of validation, but any browser integration does increase exposure to external malicious parties for security exploits.', '允许智能体打开 URL、阅读网页并与浏览器内容交互。这让智能体能够获取重要（且往往至关重要）的知识和验证方法，但任何浏览器集成都可能增加遭受外部恶意方利用安全漏洞的风险。'],
        ['⚠️ Warning: "Always Proceed" is enabled without sandbox protection. This is very dangerous and we do not recommend doing this.', '⚠️ 警告：“始终继续”已在未启用沙盒保护的情况下启用。这非常危险，我们不建议这样做。'],
        ['Add bundle', '添加插件包'],
        ['Remove bundle', '移除插件包'],
        ['Review bundle before adding', '添加前查看插件包'],
        ['Review contents', '查看内容'],
        ['Add anyway', '仍要添加'],
        ['Take Over', '接管'],
        ['Shared home directory', '共享主目录'],
        ['Restart SSH server', '重启 SSH 服务器'],
        ['Later', '稍后'],
        ['Could not restart the SSH server', '无法重启 SSH 服务器'],
        ['This window opens it again once it has started.', '服务器启动后，此窗口会重新打开。'],
        ['Accept updated host keys?', '接受更新后的主机密钥吗？'],
        ['Password', '密码'],
        ['Current password', '当前密码'],
        ['New password', '新密码'],
        ['Confirm new password', '确认新密码'],
        ['Passphrase', '密钥口令'],
        ['PIN', 'PIN 码'],
        ['Antigravity needs a Linux host on x64 or arm64 with glibc 2.26 or newer.', 'Antigravity 需要使用 x64 或 arm64 架构且 glibc 版本不低于 2.26 的 Linux 主机。'],
        ['SSH can\'t use your SSH config file. Fix the problem ssh reports, or choose another config file.', 'SSH 无法使用你的 SSH 配置文件。请按 ssh 提示修复问题，或选择其他配置文件。'],
        ['Another host that shares your home directory runs the Antigravity server. Connect to that host, or connect again and choose Take Over.', '另一台与你共享主目录的主机正在运行 Antigravity 服务器。请连接到该主机，或重新连接并选择“接管”。'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(translateTextNode(source), expected, `text: ${source}`);
        assert.equal(translateAttribute(source), expected, `attribute: ${source}`);
    }
});

test('translates exact 2.33.0 plugin bundle count and caution templates', () => {
    const cases = [
        ['1 plugin, all already installed. Adding the bundle installs plugins it gains later.', '1 个插件，均已安装。添加插件包时，今后新加入的插件也会自动安装。'],
        ['3 plugins, all already installed. Adding the bundle installs plugins it gains later.', '3 个插件，均已安装。添加插件包时，今后新加入的插件也会自动安装。'],
        ['1 plugin. Adding the bundle installs plugins it gains later.', '1 个插件。添加插件包时，今后新加入的插件也会自动安装。'],
        ['3 plugins. Adding the bundle installs plugins it gains later.', '3 个插件。添加插件包时，今后新加入的插件也会自动安装。'],
        ['1 plugin. Add bundle installs it.', '1 个插件。添加插件包即可安装。'],
        ['3 plugins. Add bundle installs all of them.', '3 个插件。添加插件包即可全部安装。'],
        ['5 plugins. Add bundle installs 2; the ones you already have stay as they are.', '5 个插件。添加插件包会安装其中 2 个，已安装的插件保持不变。'],
        ['3 plugins. Disabling or removing the bundle applies only to the ones it installed.', '3 个插件。停用或移除此插件包只会影响由它安装的插件。'],
        ['This plugin in Workspace Tools may have looser code review. Review its contents before adding the bundle.', '此插件包中的插件（Workspace Tools）可能未经过严格的代码审查。添加前请检查其内容。'],
        ['These plugins in Workspace Tools may have looser code review. Review their contents before adding the bundle.', '此插件包中的这些插件（Workspace Tools）可能未经过严格的代码审查。添加前请检查其内容。'],
        ['This plugin in Workspace  “Tools” may have looser code review. Review its contents before adding the bundle.', '此插件包中的插件（Workspace  “Tools”）可能未经过严格的代码审查。添加前请检查其内容。'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(translateTextNode(source), expected, `text: ${source}`);
        assert.equal(translateAttribute(source), expected, `attribute: ${source}`);
    }

    for (const unknown of [
        '0 plugin. Add bundle installs it.',
        '3 plugins. Add bundle installs 3; the ones you already have stay as they are.',
        '3 plugin. Adding the bundle installs plugins it gains later.',
        'These plugins in Workspace Tools may have looser code review.',
        'Add bundle Workspace Tools',
        'Added unrelated user data.',
        'Removed File.',
        'Added Workspace Tools and installed 2 plugins.',
    ]) {
        assert.equal(translateTextNode(unknown), unknown, `unknown: ${unknown}`);
        assert.equal(translateAttribute(unknown), unknown, `unknown attribute: ${unknown}`);
    }
});
