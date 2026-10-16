const test = require('node:test');
const {
    assert, translateTextNode, translateAttribute, translateNotification, translateDomFixture,
} = require('./helpers/localization-fixtures');

const STATIC_CASES = [
    ['Admin escalation', '管理员提权'],
    ['App update required', '需要更新应用'],
    ['Authentication expired', '身份验证已过期'],
    ['Browser actions', '浏览器操作'],
    ['Capture Console Logs', '采集控制台日志'],
    ['Capture Screenshot', '截取屏幕截图'],
    ['Close Other Tabs', '关闭其他标签页'],
    ['Close Tabs to the Right', '关闭右侧标签页'],
    ['Console Telemetry', '控制台遥测'],
    ['Context Providers', '上下文提供程序'],
    ['Credentials expired. This automation will not run until credentials are refreshed', '凭据已过期。刷新凭据前，此自动化不会运行'],
    ['Credentials expiring soon. Refresh credentials to keep this automation running', '凭据即将过期。请刷新凭据以保持此自动化运行'],
    ['Credentials for one or more automations expire in less than a week.', '一个或多个自动化的凭据将在一周内过期。'],
    ['Credentials for one or more automations have expired.', '一个或多个自动化的凭据已过期。'],
    ['Customizations source', '个性化配置来源'],
    ['Event triggers need Cloud', '事件触发器需要在云端运行'],
    ['Failed to refresh credentials', '刷新凭据失败'],
    ['Go to Accounts', '前往账户设置'],
    ['Loading cloud plugins...', '正在加载云端插件...'],
    ['Loading resources...', '正在加载资源...'],
    ['Log back in', '重新登录'],
    ["Logs each telemetry event to the browser's DevTools console as it fires, with the click or key that caused it. Stays on across reloads until you turn it off.", '每个遥测事件触发时都会记录到浏览器的 DevTools 控制台，并显示触发它的点击或按键。重新加载后仍会保持启用，直到您将其关闭。'],
    ['Needs reconnect', '需要重新连接'],
    ['New: Per-Conversation Telemetry', '新增：按会话控制遥测'],
    ['No cloud plugins available.', '没有可用的云端插件。'],
    ['No cloud plugins connected.', '尚未连接云端插件。'],
    ['No plugins match your search.', '没有匹配搜索条件的插件。'],
    ['Open the page in system browser', '在系统浏览器中打开此页面'],
    ['Pin Tab', '置顶标签页'],
    ['Plugin update required', '需要更新插件'],
    ['Print telemetry to the console', '将遥测数据输出到控制台'],
    ['Refresh all credentials', '刷新所有凭据'],
    ['Refreshed credentials for all automations.', '已刷新所有自动化的凭据。'],
    ['Refreshing credentials...', '正在刷新凭据...'],
    ['Runs in the cloud', '在云端运行'],
    ['Runs on', '运行位置'],
    ['Runs on this computer', '在此计算机上运行'],
    ['Sign in required', '需要登录'],
    ['Sign in required.', '需要登录。'],
    ['This computer', '此计算机'],
    ["This page is blocked in the built-in browser by your organization's Context-Aware Access policy.", '您的组织的 Context-Aware Access 策略阻止在内置浏览器中打开此页面。'],
    ['Time Zone', '时区'],
    ['Unpin Tab', '取消置顶标签页'],
    ['Unsandboxed commands', '沙箱外命令'],
    ['Uses your local files and tools. Schedules only.', '使用本地文件和工具。仅支持定时计划。'],
    ['Working with sensitive data? You can now disable telemetry on a per-conversation basis.', '正在处理敏感数据？现在可以为单个会话关闭遥测。'],
    ['Your session has expired. Please log back in to continue.', '您的会话已过期。请重新登录以继续。'],
    ['Build with one agent or a team', '使用单个智能体或团队构建'],
    ['By default, agents work in folders you choose and ask before sensitive changes. Adjust this anytime in Settings.', '默认情况下，智能体在您选择的文件夹中工作，并在执行敏感更改前征求许可。您随时可以在设置中调整。'],
    ['Cloud plugins error:', '云端插件错误：'],
    ['Comment on the plan before your agent starts, and get a walkthrough when it finishes.', '在智能体开始前评论计划，完成后查看执行说明。'],
    ['Context window', '上下文窗口'],
    ['Conversation turns', '会话轮次'],
    ['Curated sets of plugins for common workflows and roles.', '为常见工作流和角色精选的插件合集。'],
    ['Describe what you want. Your agent plans and builds it, and brings in other agents when needed.', '描述您的需求。智能体会制定计划并实施，必要时让其他智能体参与。'],
    ['Getting started with Google Antigravity', 'Google Antigravity 入门'],
    ['Harness per Response', '每次响应使用的智能体运行框架'],
    ['No message text', '无消息正文'],
    ['Open Drive bundle', '打开 Drive 插件包'],
    ['Paste the code shown after you sign in.', '登录后，请粘贴页面上显示的代码。'],
    ['Please provide a more detailed description (at least 10 characters).', '请提供更详细的描述（至少 10 个字符）。'],
    ['Please provide more detailed steps to reproduce (at least 5 characters).', '请提供更详细的复现步骤（至少 5 个字符）。'],
    ['Remove All', '全部移除'],
    ['Review plans and walkthroughs', '审阅计划与执行说明'],
    ['Select Resource(s)', '选择资源'],
    ['Set the rules, define the boundaries.', '设置规则，明确边界。'],
    ['Snooze for 24 Hours', '暂停提醒 24 小时'],
    ['This bundle has no plugins yet.', '此插件包中尚无插件。'],
    ['Unknown Worktree', '未知工作树'],
    ['Runs even when your computer is off. Schedules and events.', '即使计算机关机也能运行。支持定时计划和事件。'],
    ['Runs even when your computer is off. Schedules only.', '即使计算机关机也能运行。仅支持定时计划。'],
];

test('covers the 69 reviewed 2.24 UI labels and both complete cloud scheduling descriptions', () => {
    assert.equal(STATIC_CASES.length, 71);
    for (const [source, expected] of STATIC_CASES) {
        assert.equal(translateTextNode(source), expected, source);
        assert.equal(translateAttribute(source), expected, source);
    }
});

test('2.24 UI copy translates in asynchronous shadow controls without rewriting identifiers or content', () => {
    for (const shadow of [false, true]) translateDomFixture({ shadow, exercise({ target, FakeElement, dispatch }) {
        const controls = STATIC_CASES.map(([source, expected]) => {
            const button = new FakeElement('BUTTON', { title: source, 'data-testid': 'reviewed-ui', 'data-action': 'escalate_admin' });
            button.parentElement = button.parentNode = target;
            button.childNodes.push({ nodeType: 3, nodeValue: source, parentElement: button, parentNode: button });
            target.childNodes.push(button);
            return { button, expected };
        });
        dispatch([{ type: 'childList', target, addedNodes: controls.map(x => x.button) }]);
        for (let pass = 0; pass < 2; pass++) {
            for (const { button, expected } of controls) {
                assert.equal(button.textContent, expected);
                assert.equal(button.getAttribute('title'), expected);
                assert.equal(button.getAttribute('data-testid'), 'reviewed-ui');
                assert.equal(button.getAttribute('data-action'), 'escalate_admin');
            }
            dispatch([{ type: 'childList', target, addedNodes: controls.map(x => x.button) }]);
        }
    } });
    for (const source of ['Pin Tab', 'Console Telemetry', 'No cloud plugins available.']) {
        assert.equal(translateDomFixture({ targetTag: 'CODE', sourceText: source }).text, source);
        const protectedCopy = translateDomFixture({ boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: source, sourceTitle: source });
        assert.deepEqual(protectedCopy, { text: source, title: source });
    }
});

test('2.24 plugin counts, query names and credential durations use complete templates across channels', () => {
    for (const [source, expected] of [
        ['Add All 3', '全部添加 3'], ['Add All 1', '全部添加 1'], ['Add All 0', '全部添加 0'],
        ['Credentials expire in 2 days. Refresh credentials to keep this automation running', '凭据将在 2 天 后过期。请刷新凭据以保持此自动化运行。'],
        ['Credentials expire in 1 hour and 30 minutes. Refresh credentials to keep this automation running', '凭据将在 1 小时 和 30 分钟 后过期。请刷新凭据以保持此自动化运行。'],
        ['No cloud plugins found for "TestPlugin".', '未找到匹配“TestPlugin”的云端插件。'],
        ['  No cloud plugins found for "API  “Tools” v2".  ', '未找到匹配“API  “Tools” v2”的云端插件。'],
    ]) {
        assert.equal(translateTextNode(source), expected, source);
        assert.equal(translateAttribute(source), expected, source);
        assert.deepEqual(translateNotification(source, source), { title: expected, body: expected });
        assert.equal(translateDomFixture({ targetTag: 'CODE', sourceText: source }).text, source);
    }
    for (const source of [
        'Add All', 'Add All 3 more plugins',
        '  Credentials expire in several days. Refresh credentials to keep this automation running  ',
        'Credentials expire in 2 days. Refresh credentials to keep this automation running. Contact support.',
        'No cloud plugins found for "TestPlugin". Try again later.',
        'Runs even when your computer is off. Schedules and events. Availability may vary.',
        'Conversation navigator off', 'CSS variable keys available to MCP apps for theming.',
        'Permissions;Appearance;Notifications;Models;Customizations;Browser',
    ]) {
        assert.equal(translateTextNode(source), source, source);
        assert.equal(translateAttribute(source), source, source);
    }
});

test('split Add All buttons retain their count, markup, state changes and unknown fallback', () => {
    for (const shadow of [false, true]) translateDomFixture({ shadow, targetTag: 'BUTTON', sourceText: 'Add All ',
        sourceTitle: 'Add All 3', exercise({ target, textNode, FakeElement, dispatch }) {
            const count = new FakeElement('SPAN', { class: 'opacity-50' });
            count.parentElement = count.parentNode = target;
            const number = { nodeType: 3, nodeValue: '3', parentElement: count, parentNode: count };
            count.childNodes.push(number);
            target.childNodes.push(count);
            dispatch([{ type: 'childList', target, addedNodes: [count] }]);
            assert.equal(textNode.nodeValue, '全部添加 ');
            assert.equal(target.getAttribute('title'), '全部添加 3');
            number.nodeValue = '12';
            dispatch([{ type: 'characterData', target: number }]);
            assert.equal(target.textContent, '全部添加 12');
            textNode.nodeValue = 'Add All ';
            dispatch([{ type: 'characterData', target: textNode }]);
            assert.equal(textNode.nodeValue, '全部添加 ');
            assert.equal(target.childNodes[1], count);
            assert.equal(count.getAttribute('class'), 'opacity-50');
            assert.equal(number.nodeValue, '12');
        } });
    translateDomFixture({ targetTag: 'BUTTON', sourceText: 'Add All ', exercise({ target, textNode, FakeElement, dispatch }) {
        const extra = new FakeElement('SPAN');
        extra.parentElement = extra.parentNode = target;
        extra.childNodes.push({ nodeType: 3, nodeValue: '3 extra', parentElement: extra, parentNode: extra });
        target.childNodes.push(extra);
        dispatch([{ type: 'childList', target, addedNodes: [extra] }]);
        assert.equal(textNode.nodeValue, 'Add All ');
    } });
    for (const boundaryAttributes of [{ 'data-testid': 'user-input-step' }, { 'data-ag-localization-skip': '' }]) {
        translateDomFixture({ boundaryAttributes, targetTag: 'BUTTON', sourceText: 'Add All ', exercise({ target, textNode, FakeElement, dispatch }) {
            const count = new FakeElement('SPAN');
            count.parentElement = count.parentNode = target;
            count.childNodes.push({ nodeType: 3, nodeValue: '3', parentElement: count, parentNode: count });
            target.childNodes.push(count);
            dispatch([{ type: 'childList', target, addedNodes: [count] }]);
            assert.equal(textNode.nodeValue, 'Add All ');
            assert.equal(count.textContent, '3');
        } });
    }
});
