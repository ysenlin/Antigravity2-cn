const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const dictionary = {
    ...require('../dicts/common.json'),
    ...require('../dicts/menu_nav.json'),
    ...require('../dicts/page_agents.json'),
    ...require('../dicts/page_settings.json'),
    ...require('../dicts/page_mcp_knowledge.json'),
    ...require('../dicts/page_workspaces.json'),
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

function loadConversationTitlePatch() {
    const enginePath = require.resolve('../localization_engine.js');
    const source = fs.readFileSync(enginePath, 'utf8').replace(
        /\nmain\(\);\s*$/,
        '\nmodule.exports = { CONVERSATION_TITLE_PROMPT_210, LOCALIZED_CONVERSATION_TITLE_PROMPT_210, patchConversationTitlePromptBuffer };',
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

    return engineModule.exports;
}

function loadInstallerCleaners() {
    const enginePath = require.resolve('../localization_engine.js');
    const source = fs.readFileSync(enginePath, 'utf8').replace(
        /\nmain\(\);\s*$/,
        '\nmodule.exports = { SIGNATURE_START, SIGNATURE_END, cleanMarkedBlock, cleanJsContent, cleanMenuJsContent, cleanTrayJsContent };',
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

    return engineModule.exports;
}

function loadGovernanceControls() {
    const enginePath = require.resolve('../localization_engine.js');
    const source = fs.readFileSync(enginePath, 'utf8').replace(
        /\nmain\(\);\s*$/,
        '\nmodule.exports = { ISOLATED_COPY_MARKER, REQUIRED_2X_INJECTION_SURFACES, loadDictionaryFromDir, findMissingRequiredInjectionSurfaces, validateIsolatedCopyMode, closeAntigravityProcesses };',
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

    return engineModule.exports;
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

function translateSplitTextNodes(sourceTexts) {
    class FakeElement {
        constructor() {
            this.nodeType = 1;
            this.tagName = 'DIV';
            this.className = '';
            this.childNodes = [];
            this.parentElement = null;
            this.parentNode = null;
            this.shadowRoot = null;
        }

        getAttribute() { return null; }
        setAttribute() {}
        attachShadow() { return this.shadowRoot; }
        get textContent() { return this.childNodes.map(node => node.nodeValue || '').join(''); }
    }

    const body = new FakeElement();
    body.tagName = 'BODY';
    const textNodes = sourceTexts.map(nodeValue => ({
        nodeType: 3,
        nodeValue,
        parentElement: body,
        parentNode: body,
    }));
    body.childNodes.push(...textNodes);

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

    return textNodes.map(node => node.nodeValue);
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

function translateDomFixture({
    boundaryAttributes = {},
    shadow = false,
    directShadowText = false,
    fastpick = false,
    fileTree = false,
    pickerPlaceholder = null,
    sourceText = 'Open Antigravity IDE',
    sourceTitle = 'Open Antigravity IDE',
} = {}) {
    let notifyMutations;

    class FakeElement {
        constructor(tagName, attributes = {}) {
            this.nodeType = 1;
            this.tagName = tagName;
            this.className = attributes.class || attributes.className || '';
            this.childNodes = [];
            this.parentElement = null;
            this.parentNode = null;
            this.shadowRoot = null;
            this.style = {};
            this.attributes = new Map(Object.entries(attributes));
        }

        getAttribute(name) {
            return this.attributes.has(name) ? this.attributes.get(name) : null;
        }

        setAttribute(name, value) {
            this.attributes.set(name, value);
        }

        querySelector(selector) {
            const placeholderMatch = selector.match(/^\[placeholder="(.+)"\]$/);
            if (selector === '[aria-label="File path breadcrumbs"]'
                && this.getAttribute('aria-label') === 'File path breadcrumbs') return this;
            if (placeholderMatch && this.getAttribute('placeholder') === placeholderMatch[1]) return this;
            if (selector !== '[aria-label="File path breadcrumbs"]' && !placeholderMatch) return null;
            for (const child of this.childNodes) {
                if (child.nodeType === 1 && typeof child.querySelector === 'function') {
                    const match = child.querySelector(selector);
                    if (match) return match;
                }
            }
            return null;
        }

        attachShadow() {
            return this.shadowRoot;
        }

        get textContent() {
            return this.childNodes.map(node => node.nodeType === 3 ? node.nodeValue : node.textContent).join('');
        }

        set textContent(value) {
            if (this.childNodes.length === 1 && this.childNodes[0].nodeType === 3) {
                this.childNodes[0].nodeValue = value;
            }
        }
    }

    const body = new FakeElement('BODY');
    const boundary = new FakeElement(fastpick ? 'CODE' : 'DIV', boundaryAttributes);
    const target = new FakeElement('DIV', {
        title: sourceTitle,
        ...(fastpick ? { id: 'fastpick-show-more-test' } : {}),
    });
    const textNode = {
        nodeType: 3,
        nodeValue: fastpick ? 'Show 3 more...' : sourceText,
        parentElement: target,
        parentNode: target,
    };
    target.childNodes.push(textNode);
    const pickerInput = pickerPlaceholder
        ? new FakeElement('INPUT', { placeholder: pickerPlaceholder })
        : null;

    body.childNodes.push(boundary);
    boundary.parentElement = body;
    boundary.parentNode = body;
    if (shadow) {
        const shadowRoot = {
            nodeType: 11,
            host: boundary,
            childNodes: directShadowText ? [textNode] : [target],
            parentElement: null,
            parentNode: null,
        };
        boundary.shadowRoot = shadowRoot;
        if (directShadowText) {
            textNode.parentElement = null;
            textNode.parentNode = shadowRoot;
        } else {
            target.parentNode = shadowRoot;
        }
    } else if (fileTree) {
        const breadcrumb = new FakeElement('NAV', { 'aria-label': 'File path breadcrumbs' });
        const tree = new FakeElement('DIV', { role: 'tree' });
        for (const child of [breadcrumb, tree]) {
            child.parentElement = boundary;
            child.parentNode = boundary;
        }
        tree.childNodes.push(target);
        target.parentElement = tree;
        target.parentNode = tree;
        boundary.childNodes.push(breadcrumb, tree);
    } else if (pickerInput) {
        for (const child of [target, pickerInput]) {
            child.parentElement = boundary;
            child.parentNode = boundary;
        }
        boundary.childNodes.push(target, pickerInput);
    } else {
        boundary.childNodes.push(target);
        target.parentElement = boundary;
        target.parentNode = boundary;
    }

    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        Element: FakeElement,
        MutationObserver: class {
            constructor(callback) { notifyMutations = callback; }
            observe() {}
        },
        document: { body, documentElement: body, readyState: 'complete', addEventListener() {} },
        window: { addEventListener() {} }, console, setTimeout: () => 0, require,
    });

    for (let pass = 0; pass < 2; pass++) {
        notifyMutations([
            ...(directShadowText ? [] : [{ type: 'attributes', target }]),
            { type: 'characterData', target: textNode },
            ...(fastpick ? [{ type: 'childList', addedNodes: [target] }] : []),
        ]);
    }

    const result = { text: textNode.nodeValue, title: target.getAttribute('title') };
    if (pickerInput) {
        result.placeholder = pickerInput.getAttribute('placeholder');
        result.whiteSpace = target.style.whiteSpace;
    }
    return result;
}

function translateSplitThinkingFixture({ completed = false, separator = ' ', duration = '5s', separateComponent = false, prefixOverride = null } = {}) {
    let notifyMutations;

    class FakeElement {
        constructor(tagName) {
            this.nodeType = 1;
            this.tagName = tagName;
            this.className = '';
            this.childNodes = [];
            this.parentElement = null;
            this.parentNode = null;
            this.shadowRoot = null;
        }

        getAttribute() {
            return null;
        }

        setAttribute() {}

        get textContent() {
            return this.childNodes
                .map(node => node.nodeType === 3 ? node.nodeValue : node.textContent)
                .join('');
        }

        attachShadow() {
            return this.shadowRoot;
        }
    }

    const body = new FakeElement('BODY');
    const container = new FakeElement('DIV');
    const prefixText = {
        nodeType: 3,
        nodeValue: prefixOverride ?? `${completed ? 'Thought' : 'Thinking'} for${separator}`,
        parentElement: null,
        parentNode: null,
    };
    const durationText = {
        nodeType: 3,
        nodeValue: duration,
        parentElement: null,
        parentNode: null,
    };
    if (separateComponent) {
        const prefixNode = new FakeElement('SPAN');
        const durationNode = new FakeElement('SPAN');
        prefixNode.childNodes.push(prefixText);
        durationNode.childNodes.push(durationText);
        prefixText.parentElement = prefixNode;
        prefixText.parentNode = prefixNode;
        durationText.parentElement = durationNode;
        durationText.parentNode = durationNode;
        prefixNode.parentElement = container;
        prefixNode.parentNode = container;
        durationNode.parentElement = container;
        durationNode.parentNode = container;
        assert.equal(prefixNode.parentNode, container);
        assert.equal(durationNode.parentNode, container);
        container.childNodes.push(prefixNode, durationNode);
    } else {
        prefixText.parentElement = container;
        prefixText.parentNode = container;
        durationText.parentElement = container;
        durationText.parentNode = container;
        assert.equal(prefixText.parentNode, container);
        assert.equal(durationText.parentNode, container);
        container.childNodes.push(prefixText, durationText);
    }
    container.parentElement = body;
    container.parentNode = body;
    body.childNodes.push(container);

    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        Element: FakeElement,
        MutationObserver: class {
            constructor(callback) { notifyMutations = callback; }
            observe() {}
        },
        document: { body, documentElement: body, readyState: 'complete', addEventListener() {} },
        window: { addEventListener() {} },
        console,
        setTimeout: () => 0,
        require,
    });

    notifyMutations([
        { type: 'childList', addedNodes: [container] },
        { type: 'characterData', target: prefixText },
        { type: 'characterData', target: durationText },
    ]);

    return {
        prefix: prefixText.nodeValue,
        duration: durationText.nodeValue,
        childCount: container.childNodes.length,
    };
}

function translateSplitDeleteProjectFixture(projectName = '月报审查') {
    let notifyMutations;

    class FakeElement {
        constructor(tagName) {
            this.nodeType = 1;
            this.tagName = tagName;
            this.className = '';
            this.childNodes = [];
            this.parentElement = null;
            this.parentNode = null;
            this.shadowRoot = null;
        }

        getAttribute() {
            return null;
        }

        setAttribute() {}

        get textContent() {
            return this.childNodes
                .map(node => node.nodeType === 3 ? node.nodeValue : node.textContent)
                .join('');
        }

        attachShadow() {
            return this.shadowRoot;
        }
    }

    const body = new FakeElement('BODY');
    const container = new FakeElement('DIV');
    const nounNode = new FakeElement('SPAN');
    const nameNode = new FakeElement('STRONG');
    const textNode = (value, parent) => ({
        nodeType: 3,
        nodeValue: value,
        parentElement: parent,
        parentNode: parent,
    });
    const prefixText = textNode('Are you sure you want to delete the ', container);
    const nounText = textNode('Project', nounNode);
    const separatorText = textNode(' ', container);
    const nameText = textNode(projectName, nameNode);
    const suffixText = textNode('?', container);

    nounNode.childNodes.push(nounText);
    nameNode.childNodes.push(nameText);
    for (const child of [nounNode, nameNode]) {
        child.parentElement = container;
        child.parentNode = container;
    }
    container.childNodes.push(prefixText, nounNode, separatorText, nameNode, suffixText);
    container.parentElement = body;
    container.parentNode = body;
    body.childNodes.push(container);

    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        Element: FakeElement,
        MutationObserver: class {
            constructor(callback) { notifyMutations = callback; }
            observe() {}
        },
        document: { body, documentElement: body, readyState: 'complete', addEventListener() {} },
        window: { addEventListener() {} },
        console,
        setTimeout: () => 0,
        require,
    });

    notifyMutations([{ type: 'childList', addedNodes: [container] }]);

    return {
        text: container.textContent,
        projectName: nameText.nodeValue,
        projectNameTag: nameNode.tagName,
        childCount: container.childNodes.length,
    };
}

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
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');

    assert.equal(dictionary['Send message'], '发送消息');
    assert.equal(dictionary['Send message ↵'], '发送消息 ↵');
    assert.equal(dictionary['Send message ↩'], '发送消息 ↩');
    assert.ok(engineSource.includes('/^(Send message|Skills Used|Cancel|Comment|Add Terminal)\\\\b/i'));
});

test('translates the skills-used section heading without changing skill names', () => {
    assert.equal(dictionary['Skills Used'], '已使用技能');
    assert.equal(dictionary['Cancel'], '取消');
});

test('translates Antigravity 2.5.0 queued-message controls and tooltips', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');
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

    assert.ok(engineSource.includes("[/Sends immediately$/i, 'Sends immediately']"));
    assert.ok(engineSource.includes("return str.replace(pattern, translated)"));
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
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
    }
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
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');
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
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');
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
    assert.match(engineSource, /electron\.dialog\.showErrorBox/);
    assert.match(engineSource, /patchDialogOptions\('showMessageBox'/);
    assert.match(engineSource, /patchDialogOptions\('showMessageBoxSync'/);
    assert.match(engineSource, /patchDialogOptions\('showOpenDialog'/);
    assert.match(engineSource, /patchDialogOptions\('showOpenDialogSync'/);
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

test('ships Simplified Chinese localization only', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');

    assert.doesNotMatch(engineSource, /USE_TW|--tw|dicts_tw/);
    assert.doesNotMatch(engineSource, /lack_translations|\/Users\/ysl/);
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
    assert.match(engineSource, /options\.body = translateValue\(options\.body\)/);
});

test('fails closed when a dictionary directory is missing, empty, or malformed', () => {
    const { loadDictionaryFromDir } = loadGovernanceControls();
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-dicts-'));
    const emptyDir = path.join(tempRoot, 'empty');
    fs.mkdirSync(emptyDir);

    try {
        assert.throws(() => loadDictionaryFromDir(path.join(tempRoot, 'missing')), /词典目录不存在/);
        assert.throws(() => loadDictionaryFromDir(emptyDir), /没有 JSON 文件/);

        fs.writeFileSync(path.join(emptyDir, 'valid.json'), JSON.stringify({ Hello: '你好' }), 'utf8');
        assert.equal(loadDictionaryFromDir(emptyDir).Hello, '你好');

        fs.writeFileSync(path.join(emptyDir, 'broken.json'), '{', 'utf8');
        assert.throws(() => loadDictionaryFromDir(emptyDir), /broken\.json 读取或解析失败/);
    } finally {
        fs.rmSync(tempRoot, { recursive: true, force: true });
    }
});

test('requires an explicit marker for isolated-copy operations and all 2.x injection surfaces', () => {
    const {
        ISOLATED_COPY_MARKER,
        REQUIRED_2X_INJECTION_SURFACES,
        findMissingRequiredInjectionSurfaces,
        validateIsolatedCopyMode,
    } = loadGovernanceControls();
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-isolated-'));
    const resourcesDir = path.join(tempRoot, 'resources');
    const extractedDir = path.join(tempRoot, 'extracted');
    const messages = [];
    const logger = { error: message => messages.push(message) };
    fs.mkdirSync(resourcesDir);
    fs.mkdirSync(extractedDir);

    try {
        assert.equal(validateIsolatedCopyMode(resourcesDir, '', true, logger), false);
        assert.match(messages.pop(), /必须与 --install-dir 一起使用/);
        assert.equal(validateIsolatedCopyMode(resourcesDir, tempRoot, true, logger), false);
        assert.match(messages.pop(), /缺少标记文件/);

        fs.writeFileSync(path.join(resourcesDir, ISOLATED_COPY_MARKER), '', 'utf8');
        assert.equal(validateIsolatedCopyMode(resourcesDir, tempRoot, true, logger), true);
        assert.equal(findMissingRequiredInjectionSurfaces(extractedDir).length, REQUIRED_2X_INJECTION_SURFACES.length);

        for (const relativePath of REQUIRED_2X_INJECTION_SURFACES) {
            const target = path.join(extractedDir, ...relativePath.split('/'));
            fs.mkdirSync(path.dirname(target), { recursive: true });
            fs.writeFileSync(target, '', 'utf8');
        }
        assert.deepEqual(Array.from(findMissingRequiredInjectionSurfaces(extractedDir)), []);
    } finally {
        fs.rmSync(tempRoot, { recursive: true, force: true });
    }
});

test('skips process changes for isolated copies and verifies real process termination', () => {
    const { closeAntigravityProcesses } = loadGovernanceControls();
    const logs = [];
    const logger = {
        log: message => logs.push(message),
        warn: message => logs.push(message),
        error: message => logs.push(message),
    };
    const skippedCalls = [];
    assert.equal(closeAntigravityProcesses({
        skipProcessStop: true,
        platform: 'win32',
        runCommandFile: (...args) => skippedCalls.push(args),
        sleep() {},
        logger,
    }), true);
    assert.equal(skippedCalls.length, 0);

    let windowsQueryCount = 0;
    const windowsCalls = [];
    assert.equal(closeAntigravityProcesses({
        platform: 'win32',
        runCommandFile(command, args) {
            windowsCalls.push([command, args]);
            if (command === 'tasklist.exe') {
                windowsQueryCount++;
                return {
                    success: true,
                    stdout: windowsQueryCount === 1 ? '"Antigravity.exe","4242","Console","1","50,000 K"' : '',
                    stderr: '',
                };
            }
            return { success: true, stdout: '', stderr: '' };
        },
        sleep() {},
        logger,
    }), true);
    assert.deepEqual(windowsCalls.map(call => call[0]), ['tasklist.exe', 'taskkill.exe', 'tasklist.exe']);

    assert.equal(closeAntigravityProcesses({
        platform: 'win32',
        runCommandFile: () => ({ success: false, stdout: '', stderr: 'query failed' }),
        sleep() {},
        logger,
    }), false);

    let macQueryCount = 0;
    const killedPids = [];
    assert.equal(closeAntigravityProcesses({
        platform: 'darwin',
        runCommandFile(command, args) {
            if (command === '/bin/kill') {
                killedPids.push(args[1]);
                return { success: true, stdout: '', stderr: '' };
            }
            macQueryCount++;
            return {
                success: true,
                stdout: macQueryCount === 1
                    ? ' 4242 /Applications/Antigravity.app/Contents/MacOS/Antigravity\n 4343 /Applications/Antigravity IDE.app/Contents/MacOS/Antigravity IDE'
                    : ' 4343 /Applications/Antigravity IDE.app/Contents/MacOS/Antigravity IDE',
                stderr: '',
            };
        },
        sleep() {},
        logger,
    }), true);
    assert.deepEqual(killedPids, ['4242']);
});

test('hardens the Windows installer lifecycle and command execution', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');
    const installBat = fs.readFileSync(require.resolve('../双击安装中文汉化.bat'), 'utf8');
    const restoreBat = fs.readFileSync(require.resolve('../双击卸载还原官方英文.bat'), 'utf8');

    assert.match(engineSource, /function ensureWindowsExecutableBackup\(resourcesDir\)/);
    assert.match(engineSource, /function restoreWindowsExecutable\(resourcesDir\)/);
    assert.match(engineSource, /return \{ required: true, restored: false \};\s*}\s*\n\s*try \{\s*copyFileWithRetry\(backupPath, exePath\)/);
    assert.match(engineSource, /function rollbackFailed20\(resourcesDir, reason, options = \{\}\)/);
    assert.match(engineSource, /return rollbackFailed20\(resourcesDir, 'ASAR 打包失败', options\)/);
    assert.match(engineSource, /return rollbackFailed20\(resourcesDir, 'ASAR 完整性同步失败', options\)/);
    assert.match(engineSource, /return rollbackFailed20\(resourcesDir, '应用重签名失败', options\)/);
    assert.match(engineSource, /catch \(error\) \{\s*console\.error\(`\[\u9519\u8bef\] ASAR 完整性同步异常/);
    assert.match(engineSource, /未找到 Antigravity\.exe，无法同步 Windows ElectronAsar 资源[\s\S]*?return false;/);
    assert.match(engineSource, /function runNpxCommand\(args\)/);
    assert.match(engineSource, /runNpxCommand\(\['-y', '@electron\/asar', 'extract'/);
    assert.match(engineSource, /runNpxCommand\(\['-y', '@electron\/asar', 'pack'/);
    assert.doesNotMatch(engineSource, /runCommandSync\(`npx -y @electron\/asar/);
    assert.match(engineSource, /Atomics\.wait/);
    assert.match(engineSource, /for \(let attempt = 1; attempt <= 20; attempt\+\+\)/);
    assert.match(engineSource, /setTimeout\(resolve, 500\)/);
    assert.match(engineSource, /正在结束 Antigravity 运行进程以解除文件锁/);
    assert.match(engineSource, /runCommandFile\('taskkill\.exe', \['\/f', '\/im', 'Antigravity\.exe', '\/t'\]\)/);
    assert.doesNotMatch(engineSource, /execSync\('taskkill/);
    assert.match(engineSource, /--isolated-copy/);
    assert.match(engineSource, /function install20\(resourcesDir, options = \{\}\)[\s\S]*?validateIsolatedCopyMode\(resourcesDir, options\.manualDir, options\.isolatedCopy\)/);
    assert.match(engineSource, /function restore20\(resourcesDir, options = \{\}\)[\s\S]*?validateIsolatedCopyMode\(resourcesDir, options\.manualDir, options\.isolatedCopy\)/);
    assert.match(installBat, /^chcp 65001 >nul$/m);
    assert.match(restoreBat, /^chcp 65001 >nul$/m);
});

test('removes injected blocks without accumulating whitespace across reinstalls', () => {
    const {
        SIGNATURE_START,
        SIGNATURE_END,
        cleanMarkedBlock,
        cleanJsContent,
        cleanMenuJsContent,
        cleanTrayJsContent,
    } = loadInstallerCleaners();

    const officialMain = '"use strict";\nconst value = true;\n';
    const injectedMain = `/* --- MAIN TRANSLATION START --- */\nbody\n/* --- MAIN TRANSLATION END --- */\n${officialMain}`;
    assert.equal(
        cleanMarkedBlock(injectedMain, '/* --- MAIN TRANSLATION START --- */', '/* --- MAIN TRANSLATION END --- */'),
        officialMain,
    );

    const officialPreload = "electron.contextBridge.exposeInMainWorld('ide', ideAPI);\n";
    const injectedPreload = `${officialPreload}\n${SIGNATURE_START}\nbody\r\nbody\n${SIGNATURE_END}`;
    assert.equal(cleanJsContent(injectedPreload), officialPreload);

    const officialMenu = [
        'function setupApplicationMenu() {',
        '    // Re-apply the menu so the change takes effect.',
        '    electron.Menu.setApplicationMenu(menu);',
        '}',
        '',
    ].join('\n');
    const injectedMenu = officialMenu.replace(
        '    electron.Menu.setApplicationMenu(menu);',
        [
            '    ',
            '    // ==========================================',
            '    // Antigravity Native Menu Chinese Translation',
            '    // ==========================================',
            '    translateMenu(menu.items);',
            '    ',
            '    electron.Menu.setApplicationMenu(menu);',
        ].join('\n'),
    );
    assert.equal(cleanMenuJsContent(injectedMenu), officialMenu);

    const officialTray = [
        'function createTray(actions) {',
        '    // On macOS use a template image.',
        '}',
        '',
    ].join('\n');
    const injectedTray = officialTray.replace(
        'function createTray(actions) {',
        [
            'function createTray(actions) {',
            '    /* --- TRAY TRANSLATION START --- */',
            '    body',
            '    /* --- TRAY TRANSLATION END --- */',
        ].join('\n'),
    );
    assert.equal(cleanTrayJsContent(injectedTray), officialTray);
});

test('translates Antigravity 2.9.1 Customizations, Plugins, Project Switcher, and Error Recovery dialogs', () => {
    const cases = [
        ['Customizations', '个性化'],
        ['Build with Google Plugins', 'Google 官方推荐插件'],
        ['Installed Plugins', '已安装插件'],
        ['Available plugins:', '可用插件：'],
        ['Available skills:', '可用技能：'],
        ['Active Hook Context:', '当前激活的 Hook 上下文：'],
        ['Hooks & Sidecars', '钩子与 Sidecar 进程'],
        ['Install Plugin', '安装插件'],
        ['Uninstall Plugin', '卸载插件'],
        ['Disable Plugin', '禁用插件'],
        ['Enable Plugin', '启用插件'],
        ['Plugin Settings', '插件设置'],
        ['Create Skill', '创建技能'],
        ['Edit Skill', '编辑技能'],
        ['Skill Name', '技能名称'],
        ['Create Rule', '创建规则'],
        ['Edit Rule', '编辑规则'],
        ['Rule Content', '规则内容'],
        ['Describe when the agent should use this skill. Use third-person.', '描述智能体应在何时使用此技能。请使用第三人称。'],
        ['A disabled plugin still appears in the plugin list so you can turn it back on,', '已禁用的插件仍会显示在插件列表中，以便您可以随时重新开启，'],
        ['12,000 characters limit', '12,000 字符上限'],
        ['Switch project...', '切换项目...'],
        ['Recent workspaces', '最近使用的工作区'],
        ['Workspace Approved Data Handling', '工作区已核准的数据处理'],
        ['Workspace Data Eligibility', '工作区数据适用资格'],
        ['Workspace Item ID', '工作区项目 ID'],
        ['Workspace Owned Datastore', '工作区专属数据存储'],
        ['Error Recovery', '错误恢复'],
        ['Recover state', '恢复状态'],
        ['Retry with different approach', '尝试其他方案重试'],
        ['The agent encountered an error while executing the task.', '智能体在执行任务时遇到错误。'],
        ['Would you like to recover from the previous checkpoint?', '是否从上一个检查点进行恢复？'],
        ['Resume Task', '恢复任务'],
        ['Discard Changes', '放弃更改'],
        ['Review pane', '审查面板'],
        ['Drag file to reference', '拖拽文件以引用'],
        ['File header pills', '文件标题胶囊'],
        ['Switching to Gemini 3 Flash for speed and long-context analysis.', '切换至 Gemini 3 Flash 以获得更快的速度与超长上下文分析能力。'],
        ['No active tasks', '无活跃任务'],
        ['All tasks completed', '所有任务均已完成'],
        ['Task in progress', '任务进行中'],
        ['Task paused', '任务已暂停'],
        ['Task cancelled', '任务已取消'],
        ['Task failed', '任务失败'],
        ['No recent workspaces', '暂无最近使用的工作区'],
        ['Open Recent Workspace', '打开最近的工作区'],
        ['Clear Recent Workspaces', '清除最近的工作区记录'],
        ['Browse for folder...', '浏览文件夹...'],
        ['Enable Plugins', '启用插件'],
        ['Disable Plugins', '禁用插件'],
        ['Plugin configuration', '插件配置'],
        ['Confirm Action', '确认操作'],
        ['Are you sure?', '您确定吗？'],
        ['This action cannot be undone.', '此操作无法撤销。'],
        ['Save and Close', '保存并关闭'],
        ['Discard and Close', '放弃并关闭'],
        ['Keep Editing', '继续编辑'],
        ['Connection to language server lost.', '与语言服务器的连接已断开。'],
        ['Attempting to reconnect...', '正在尝试重新连接...'],
        ['Restart Language Server', '重启语言服务器'],
        ['Review Changes', '审查更改'],
        ['File Diff', '文件对比'],
        ['Inline Diff', '行内对比'],
        ['Privacy Control', '隐私控制'],
        ['Privacy and Security', '隐私与安全'],
        ['Conversation Logs', '会话日志'],
        ['System Prompt:', '系统提示词：'],
        ['Tool Call Response:', '工具调用响应：'],
        ['Response Consolidation', '响应整合'],
        ['Welcome to Antigravity', '欢迎使用 Antigravity'],
        ['Setting up…', '正在设置…'],
        ['Welcome to the new Antigravity!', '欢迎使用全新的 Antigravity！'],
        ['Download the Antigravity IDE', '下载 Antigravity IDE'],
        ['Explore the new Antigravity', '探索全新的 Antigravity'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
    }
});

test('translates baseline quota reached notification and dynamic refresh timestamp', () => {
    assert.equal(dictionary['Baseline model quota reached'], '基准模型配额已用完');
    assert.equal(dictionary['See plans'], '查看计划');
    assert.equal(dictionary['See plans.'], '查看计划。');
    assert.equal(dictionary['See Plans'], '查看计划');
    assert.equal(dictionary['Enable Overages'], '启用超量使用');
    assert.equal(dictionary['Enable overages'], '启用超量使用');

    assert.equal(
        translateTextNode('Baseline model quota reached'),
        '基准模型配额已用完',
    );
    assert.equal(
        translateTextNode("Your plan's baseline quota will refresh on 2026/8/21 13:18:39."),
        '您的计划基准配额将在 2026/8/21 13:18:39 刷新。',
    );
    assert.equal(
        translateTextNode("Your baseline quota will refresh on 2026/8/21 13:18:39."),
        '您的基准配额将在 2026/8/21 13:18:39 刷新。',
    );
    assert.equal(
        translateTextNode("Your plan's baseline quota will refresh in 2 hours."),
        '您的计划基准配额将在 2 小时 后刷新。',
    );
    assert.equal(
        translateTextNode('See plans.'),
        '查看计划。',
    );
    assert.equal(
        translateTextNode('See Plans'),
        '查看计划',
    );
    assert.equal(
        translateTextNode('Enable Overages'),
        '启用超量使用',
    );
    assert.equal(
        translateTextNode('Unknown baseline quota format without pattern'),
        'Unknown baseline quota format without pattern',
    );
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

test('translates conversation progress step fold headers, plural nouns, compound counts, and thinking durations', () => {
    // 1. 纯名词加箭头折叠头（单复数）
    assert.equal(translateTextNode('commands >'), '命令 >');
    assert.equal(translateTextNode('command >'), '命令 >');
    assert.equal(translateTextNode('commands ›'), '命令 ›');
    assert.equal(translateTextNode('searches >'), '搜索 >');
    assert.equal(translateTextNode('search >'), '搜索 >');
    assert.equal(translateTextNode('files >'), '文件 >');
    assert.equal(translateTextNode('file >'), '文件 >');
    assert.equal(translateTextNode('folders >'), '文件夹 >');
    assert.equal(translateTextNode('tasks >'), '任务 >');
    assert.equal(translateTextNode('tools >'), '工具 >');

    // 2. 单项与复合数量详情（带/不带箭头）
    assert.equal(translateTextNode('1 command >'), '1 个命令 >');
    assert.equal(translateTextNode('2 commands >'), '2 个命令 >');
    assert.equal(translateTextNode('1 command'), '1 个命令');
    assert.equal(translateTextNode('5 commands'), '5 个命令');
    assert.equal(translateTextNode('13 files, 4 searches >'), '13 个文件, 4 次搜索 >');
    assert.equal(translateTextNode('13 files, 4 searches'), '13 个文件, 4 次搜索');
    assert.equal(translateTextNode('1 file, 2 searches >'), '1 个文件, 2 次搜索 >');
    assert.equal(translateTextNode('2 commands, 1 search >'), '2 个命令, 1 次搜索 >');
    assert.equal(translateTextNode('Explored 13 files, 4 searches >'), '已探索 13 个文件, 4 次搜索 >');

    // 3. 正在思考与耗时时长标签
    assert.equal(translateTextNode('Thinking for 4s'), '正在思考 4 秒');
    assert.equal(translateTextNode('Thinking for 4s >'), '正在思考 4 秒 >');
    assert.equal(translateTextNode('Thinking for 10 seconds'), '正在思考 10 秒');
    assert.equal(translateTextNode('Thinking for 1 minute 20 seconds'), '正在思考 1 分钟 20 秒');
    assert.equal(translateTextNode('Thought for 4s'), '已思考 4 秒');
    assert.equal(translateTextNode('Thought for 10 seconds >'), '已思考 10 秒 >');
    assert.equal(translateTextNode('Working for 4s'), '正在工作 4 秒');

    // 4. 独立时间跨度文本节点（如耗时右侧分离的节点）
    assert.equal(translateTextNode('10 seconds >'), '10 秒 >');
    assert.equal(translateTextNode('10 seconds'), '10 秒');
    assert.equal(translateTextNode('1 second >'), '1 秒 >');
    assert.equal(translateTextNode('1 second'), '1 秒');
    assert.equal(translateTextNode('4s >'), '4 秒 >');
    assert.equal(translateTextNode('2 minutes 15 seconds >'), '2 分钟 15 秒 >');
    assert.equal(translateTextNode('1 min 30 secs'), '1 分钟 30 秒');
    assert.equal(translateTextNode('Timed 10 seconds >'), '耗时 10 秒 >');
    assert.equal(translateTextNode('Timed 1 second'), '耗时 1 秒');

    // 5. 静态字典单复数与属性支持
    assert.equal(translateTextNode('Searches'), '搜索');
    assert.equal(translateTextNode('Commands'), '命令');
    assert.equal(translateAttribute('commands >'), '命令 >');

    // 6. 定时器与等待通知事件
    assert.equal(translateTextNode('Wait frontend build: Timer has expired ›'), '等待 frontend build：定时器已到期 ›');
    assert.equal(translateTextNode('Wait frontend build: Timer has expired >'), '等待 frontend build：定时器已到期 >');
    assert.equal(translateTextNode('Wait task-503: Timer has expired'), '等待 task-503：定时器已到期');
    assert.equal(translateTextNode('Wait native:frontend:build finalize: Timer has expired ›'), '等待 native:frontend:build finalize：定时器已到期 ›');
    assert.equal(translateTextNode('Schedule wake-up timer: Timer has expired ˅'), '设置唤醒定时器：定时器已到期 ˅');
    assert.equal(translateTextNode('Schedule 15s timer: Timer has expired ›'), '设置 15 秒定时器：定时器已到期 ›');
    assert.equal(translateTextNode('Schedule 60s timer for tests: Timer has expired ›'), '为测试设置 60 秒定时器：定时器已到期 ›');
    assert.equal(translateTextNode('Schedule 30s timer for final tests: Timer has expired ›'), '为最终测试设置 30 秒定时器：定时器已到期 ›');
    assert.equal(translateAttribute('Schedule timer for python tests: Timer has expired >'), '为 Python 测试设置定时器：定时器已到期 >');
    assert.equal(translateTextNode('Schedule 15s timer for task-686: Timer has expired'), '为 task-686 设置 15 秒定时器：定时器已到期');
    assert.equal(translateTextNode('Timer has expired'), '定时器已到期');
    assert.equal(translateTextNode('Timer has expired.'), '定时器已到期。');
    assert.equal(translateTextNode('Schedule wake-up timer: Timer is active'), 'Schedule wake-up timer: Timer is active');
    assert.equal(
        translateTextNode('I am waiting for the test suite to finish running. I will review the results as soon as it completes.'),
        'I am waiting for the test suite to finish running. I will review the results as soon as it completes.',
    );

    // 7. 安全回退（代码标识不误伤）
    assert.equal(translateTextNode('commands.execute()'), 'commands.execute()');
    assert.equal(translateTextNode('file_search_v2'), 'file_search_v2');
});

test('translates comprehensive singular-plural nouns, fold headers, and process phrases', () => {
    // 1. 核心实体名词单复数对等支持
    const entityPairs = [
        ['Skill', 'Skills', '技能'],
        ['Tool', 'Tools', '工具'],
        ['Subagent', 'Subagents', '子智能体'],
        ['Hook', 'Hooks', '钩子'],
        ['Sidecar', 'Sidecars', 'Sidecar 进程'],
        ['Instruction', 'Instructions', '指令'],
        ['Parameter', 'Parameters', '参数'],
        ['Variable', 'Variables', '变量'],
        ['Prompt', 'Prompts', '提示词'],
        ['Folder', 'Folders', '文件夹'],
        ['Directory', 'Directories', '目录'],
        ['Document', 'Documents', '文档'],
        ['Artifact', 'Artifacts', '交付件'],
        ['Snippet', 'Snippets', '代码片段'],
        ['Template', 'Templates', '模板'],
        ['Change', 'Changes', '更改'],
        ['Upload', 'Uploads', '上传文件'],
        ['Message', 'Messages', '消息'],
        ['Thread', 'Threads', '讨论串'],
        ['Session', 'Sessions', '会话'],
        ['Process', 'Processes', '进程'],
        ['Server', 'Servers', '服务器'],
        ['Result', 'Results', '结果'],
        ['Warning', 'Warnings', '警告'],
        ['Error', 'Errors', '错误'],
        ['Credit', 'Credits', '额度'],
        ['Account', 'Accounts', '账户'],
        ['Option', 'Options', '选项'],
        ['Detail', 'Details', '详情'],
        ['Log', 'Logs', '日志'],
        ['Item', 'Items', '项'],
        ['Category', 'Categories', '分类'],
        ['Checkpoint', 'Checkpoints', '检查点'],
    ];

    for (const [singular, plural, expectedZh] of entityPairs) {
        assert.equal(translateTextNode(singular), expectedZh, `Singular: ${singular}`);
        assert.equal(translateTextNode(plural), expectedZh, `Plural: ${plural}`);
    }

    // 2. 扩展折叠项头部（带箭头）
    assert.equal(translateTextNode('messages >'), '消息 >');
    assert.equal(translateTextNode('message >'), '消息 >');
    assert.equal(translateTextNode('details >'), '详情 >');
    assert.equal(translateTextNode('options >'), '选项 >');
    assert.equal(translateTextNode('warnings >'), '警告 >');
    assert.equal(translateTextNode('errors >'), '错误 >');
    assert.equal(translateTextNode('changes >'), '更改 >');
    assert.equal(translateTextNode('checkpoints >'), '检查点 >');
    assert.equal(translateTextNode('items >'), '项 >');

    // 3. 会话过程与状态短语
    assert.equal(translateTextNode('Waiting for subagent-1'), '正在等待 subagent-1');
    assert.equal(translateTextNode('Waiting on build task'), '正在等待 build task');
    assert.equal(translateTextNode('Compacting conversation...'), '正在压缩会话...');
    assert.equal(translateTextNode('Compacted conversation'), '已压缩会话');
    assert.equal(translateTextNode('Retrying...'), '正在重试...');
    assert.equal(translateTextNode('Retrying tool call'), '正在重试 tool call');
    assert.equal(translateTextNode('Reconnecting...'), '正在重新连接...');
    assert.equal(translateTextNode('Reconnected'), '已重新连接');
    assert.equal(translateTextNode('Indexing workspace...'), '正在建立工作区索引...');
    assert.equal(translateTextNode('Stopping...'), '正在停止...');
    assert.equal(translateTextNode('Stopped'), '已停止');
    assert.equal(translateTextNode('Paused'), '已暂停');
    assert.equal(translateTextNode('Resumed'), '已恢复');

    // 4. 定时器与计划任务扩展短语
    assert.equal(translateTextNode('Timer set for 5 minutes'), '定时器已设置为 5 分钟');
    assert.equal(translateTextNode('Timer set for 10s'), '定时器已设置为 10 秒');
    assert.equal(translateTextNode('Wait task-12: Task has finished ›'), '等待 task-12：任务已完成 ›');
    assert.equal(translateTextNode('Recurring schedule active'), '周期计划已激活');
    assert.equal(translateTextNode('One-time timer active'), '一次性定时器已激活');
});

test('translates advanced conversation lifecycle states, diff stats, and execution controls', () => {
    // 1. 变更应用与撤销
    assert.equal(translateTextNode('Applying changes...'), '正在应用更改...');
    assert.equal(translateTextNode('Changes applied'), '已应用更改');
    assert.equal(translateTextNode('Applied changes'), '已应用更改');
    assert.equal(translateTextNode('Failed to apply changes'), '应用更改失败');
    assert.equal(translateTextNode('Reverting changes...'), '正在撤销更改...');
    assert.equal(translateTextNode('Changes reverted'), '已撤销更改');
    assert.equal(translateTextNode('Applying edit...'), '正在应用编辑...');
    assert.equal(translateTextNode('Edit applied'), '已应用编辑');
    assert.equal(translateTextNode('Failed to apply edit'), '应用编辑失败');

    // 2. 差异统计与行数
    assert.equal(translateTextNode('1 line changed'), '1 行已更改');
    assert.equal(translateTextNode('42 lines changed'), '42 行已更改');
    assert.equal(translateTextNode('12 lines added'), '已添加 12 行');
    assert.equal(translateTextNode('5 lines deleted'), '已删除 5 行');
    assert.equal(translateTextNode('5 lines removed'), '已删除 5 行');

    // 3. 子智能体与审查生命周期
    assert.equal(translateTextNode('Starting subagent...'), '正在启动子智能体...');
    assert.equal(translateTextNode('Subagent started'), '子智能体已启动');
    assert.equal(translateTextNode('Subagent completed'), '子智能体已完成');
    assert.equal(translateTextNode('Stopping subagent...'), '正在停止子智能体...');
    assert.equal(translateTextNode('Subagent stopped'), '子智能体已停止');
    assert.equal(translateTextNode('Waiting for approval...'), '正在等待批准...');
    assert.equal(translateTextNode('Waiting for user input...'), '正在等待用户输入...');
    assert.equal(translateTextNode('Approval granted'), '已批准');
    assert.equal(translateTextNode('Approval denied'), '已拒绝批准');
    assert.equal(translateTextNode('User rejected tool execution'), '用户拒绝了工具执行');
    assert.equal(translateTextNode('User approved tool execution'), '用户批准了工具执行');

    // 4. 定时任务周期与剩余时间
    assert.equal(translateTextNode('Runs every 5 minutes'), '每 5 分钟 运行一次');
    assert.equal(translateTextNode('Runs every 1 hour'), '每 1 小时 运行一次');
    assert.equal(translateTextNode('Next run in 10 minutes'), '下次运行将在 10 分钟 后');
    assert.equal(translateTextNode('5 minutes remaining'), '剩余 5 分钟');
    assert.equal(translateTextNode('30 seconds remaining'), '剩余 30 秒');

    // 5. 检查点与会话控制
    assert.equal(translateTextNode('Context window limit reached'), '已达到上下文窗口上限');
    assert.equal(translateTextNode('Context window full'), '上下文窗口已满');
    assert.equal(translateTextNode('Checkpoint created'), '已创建检查点');
    assert.equal(translateTextNode('Restored from checkpoint'), '已从检查点恢复');
    assert.equal(translateTextNode('Message queued'), '消息已排队');
    assert.equal(translateTextNode('Message sent'), '消息已发送');
    assert.equal(translateTextNode('Message failed to send'), '消息发送失败');
});

test('translates conversation thinking durations, floating timestamps, and dynamic time range filters', () => {
    // 1. Thinking / Thought 各种形态及带省略号/浮点时长
    assert.equal(translateTextNode('Thinking for 5s'), '正在思考 5 秒');
    assert.equal(translateTextNode('Thinking for 5s...'), '正在思考 5 秒...');
    assert.equal(translateTextNode('Thinking for 5.2s'), '正在思考 5.2 秒');
    assert.equal(translateTextNode('Thinking for 5 seconds'), '正在思考 5 秒');
    assert.equal(translateTextNode('Thinking for 5s ›'), '正在思考 5 秒 ›');
    assert.equal(translateTextNode('Thought for 5s'), '已思考 5 秒');
    assert.equal(translateTextNode('Thought for 5s...'), '已思考 5 秒...');
    assert.equal(translateTextNode('Thought for 5.2s'), '已思考 5.2 秒');
    assert.equal(translateTextNode('Thought for 12 seconds ›'), '已思考 12 秒 ›');
    assert.equal(translateTextNode('Working for 2.5s'), '正在工作 2.5 秒');
    assert.equal(translateTextNode('Worked for 1.8s ›'), '已工作 1.8 秒 ›');
    assert.equal(translateTextNode('Worked for 1m'), '已工作 1 分钟');
    assert.equal(translateTextNode('Timed 0.4s'), '耗时 0.4 秒');

    // 2. 日期与时间跨度下拉筛选
    assert.equal(translateTextNode('Last 7 days'), '最近 7 天');
    assert.equal(translateTextNode('Last 14 days'), '最近 14 天');
    assert.equal(translateTextNode('Last 30 days'), '最近 30 天');
    assert.equal(translateTextNode('Last 90 days'), '最近 90 天');
    assert.equal(translateTextNode('Last 24 hours'), '最近 24 小时');
    assert.equal(translateTextNode('Last 1 hour'), '最近 1 小时');
    assert.equal(translateTextNode('Past 7 days'), '过去 7 天');
    assert.equal(translateTextNode('Past 30 days'), '过去 30 天');
    assert.equal(translateTextNode('Past 24 hours'), '过去 24 小时');
    assert.equal(translateTextNode('Today'), '今天');
    assert.equal(translateTextNode('Yesterday'), '昨天');
    assert.equal(translateTextNode('This week'), '本周');
    assert.equal(translateTextNode('Last week'), '上周');
    assert.equal(translateTextNode('This month'), '本月');
    assert.equal(translateTextNode('Last month'), '上月');
    assert.equal(translateTextNode('All time'), '所有时间');
    assert.equal(translateTextNode('All tasks'), '所有任务');
    assert.equal(translateTextNode('All sessions'), '所有会话');
    assert.equal(translateTextNode('Active sessions'), '活动会话');
    assert.equal(translateTextNode('Archived sessions'), '已归档会话');
});

test('translates split thinking prefixes without treating durations as timestamps', () => {
    assert.equal(translateTextNode('Thinking for '), '正在思考 ');
    assert.equal(translateTextNode('Thinking for'), '正在思考');
    assert.equal(translateTextNode('Thinking for\u00a0'), '正在思考\u00a0');
    assert.equal(translateTextNode('Thought for '), '已思考 ');
    assert.equal(translateTextNode('Thought for\u00a0'), '已思考\u00a0');

    assert.deepEqual(
        translateSplitThinkingFixture(),
        { prefix: '正在思考 ', duration: '5 秒', childCount: 2 },
    );
    assert.deepEqual(
        translateSplitThinkingFixture({ separator: '\u00a0' }),
        { prefix: '正在思考\u00a0', duration: '5 秒', childCount: 2 },
    );
    assert.deepEqual(
        translateSplitThinkingFixture({ completed: true }),
        { prefix: '已思考 ', duration: '5 秒', childCount: 2 },
    );
    assert.deepEqual(
        translateSplitThinkingFixture({ separateComponent: true }),
        { prefix: '正在思考 ', duration: '5秒前', childCount: 2 },
    );
    assert.deepEqual(
        translateSplitThinkingFixture({ duration: 'unknown duration' }),
        { prefix: '正在思考 ', duration: 'unknown duration', childCount: 2 },
    );

    assert.equal(translateTextNode('5s'), '5秒前');
});

test('translates split delete-project confirmations while preserving the emphasized project name', () => {
    assert.deepEqual(
        translateSplitDeleteProjectFixture(),
        {
            text: '确定要删除项目 月报审查吗？',
            projectName: '月报审查',
            projectNameTag: 'STRONG',
            childCount: 5,
        },
    );
    assert.equal(translateTextNode('?'), '?');
    assert.equal(
        translateTextNode('Are you sure you want to delete the project 月报审查?'),
        '确定要删除项目 月报审查 吗？',
    );
});

test('translates Remote Control features, application settings, and onboarding/sign-in flows', () => {
    // 1. 远程控制相关卡片与设置项
    assert.equal(translateTextNode('Try Remote Control'), '尝试远程控制');
    assert.equal(
        translateTextNode('Kick off work on your computer and continue working with your agents from your phone or another device. Turn on Remote Control in app settings.'),
        '在电脑上启动工作，并从手机或其他设备继续与 Agent 协同工作。在应用设置中开启“远程控制”。'
    );
    assert.equal(translateTextNode('Turn on Remote Control in app settings.'), '在应用设置中开启“远程控制”。');
    assert.equal(translateTextNode('Turn on Remote Control in app settings'), '在应用设置中开启“远程控制”');
    assert.equal(translateTextNode('Turn on Remote Control'), '开启远程控制');
    assert.equal(translateTextNode('Remote Control'), '远程控制');
    assert.equal(translateTextNode('Enable Remote Control'), '启用远程控制');
    assert.equal(translateTextNode('Disable Remote Control'), '禁用远程控制');
    assert.equal(translateTextNode('Work with local agents from another device.'), '从其他设备与本地 Agent 协同工作。');
    assert.equal(translateTextNode('Device Name'), '设备名称');
    assert.equal(translateTextNode('Device name'), '设备名称');
    assert.equal(
        translateTextNode('Scan the code to open this device in Remote Control, or copy link.'),
        '扫描二维码以在远程控制中打开此设备，或复制链接。'
    );
    assert.equal(translateTextNode('Scan the code to open this device in Remote Control, or '), '扫描二维码以在远程控制中打开此设备，或');
    assert.equal(translateTextNode('Scan the code to open this device in Remote Control, or'), '扫描二维码以在远程控制中打开此设备，或');
    assert.equal(translateTextNode('Scan the code to open this device in Remote Control'), '扫描二维码以在远程控制中打开此设备');
    assert.equal(translateTextNode('copy link'), '复制链接');
    assert.equal(translateTextNode('Copy link'), '复制链接');
    assert.equal(translateTextNode('Copy Link'), '复制链接');
    assert.equal(translateTextNode('Open in Remote Control'), '在远程控制中打开');
    assert.equal(translateTextNode('Connected Devices'), '已连接设备');
    assert.equal(translateTextNode('No connected devices'), '暂无已连接设备');

    // 2. Application 设置与管理文案
    assert.equal(translateTextNode('Application'), '通用');
    assert.equal(translateTextNode('Manage Antigravity app settings.'), '管理 Antigravity 应用程序设置。');
    assert.equal(translateTextNode('Manage Antigravity settings.'), '管理 Antigravity 设置。');
    assert.equal(translateTextNode('App settings'), '应用设置');

    // 3. 登录与初始化引导文案
    assert.equal(translateTextNode('Sign in with Google'), '使用 Google 账号登录');
    assert.equal(translateTextNode('Sign in to Antigravity'), '登录 Antigravity');
    assert.equal(translateTextNode('Sign in to continue'), '登录以继续');
    assert.equal(translateTextNode('Sign in to get started'), '登录以开始使用');
    assert.equal(translateTextNode('Signed in as'), '已登录为');
    assert.equal(translateTextNode('Signed in successfully'), '登录成功');
    assert.equal(translateTextNode('Sign out'), '退出登录');
    assert.equal(translateTextNode('Signing in...'), '正在登录...');
    assert.equal(translateTextNode('Signing out...'), '正在退出登录...');
    assert.equal(translateTextNode('Get Started'), '开始使用');
    assert.equal(translateTextNode('Get started'), '开始使用');
    assert.equal(translateTextNode('Getting started'), '快速入门');
    assert.equal(translateTextNode('Set up your environment'), '配置您的环境');
    assert.equal(translateTextNode('Set up workspace'), '配置工作区');
    assert.equal(translateTextNode('Choose your workspace'), '选择您的工作区');
    assert.equal(translateTextNode('Select a workspace folder to get started'), '选择工作区文件夹以开始使用');
    assert.equal(translateTextNode('Open a project'), '打开项目');
    assert.equal(translateTextNode('Open Project'), '打开项目');
    assert.equal(translateTextNode('Create a new project'), '创建新项目');
    assert.equal(translateTextNode('Create new project'), '创建新项目');
    assert.equal(translateTextNode('Connect your account'), '连接您的账号');
    assert.equal(translateTextNode('Authentication required'), '需要身份验证');
    assert.equal(translateTextNode('Authentication failed'), '身份验证失败');
    assert.equal(translateTextNode('Please sign in to continue.'), '请登录以继续。');
    assert.equal(translateTextNode('Continue with Google'), '使用 Google 继续');
    assert.equal(translateTextNode('Continue as guest'), '以访客身份继续');
    assert.equal(translateTextNode('Skip for now'), '暂时跳过');
    assert.equal(translateTextNode('Skip setup'), '跳过设置');
    assert.equal(translateTextNode('Finish setup'), '完成设置');
    assert.equal(translateTextNode('Complete setup'), '完成设置');

    // 4. MCP 服务器空状态与配置引导
    assert.equal(translateTextNode('No MCP servers installed'), '未安装任何 MCP 服务器');
    assert.equal(
        translateTextNode('Use Add MCP to browse the store, or add a custom server via the MCP config.'),
        '使用“添加 MCP”浏览商店，或通过 MCP 配置文件添加自定义服务器。'
    );
    assert.equal(translateTextNode('Use Add MCP to browse the store'), '使用“添加 MCP”浏览商店');
    assert.equal(translateTextNode('add a custom server via the MCP config'), '通过 MCP 配置文件添加自定义服务器');
    assert.equal(translateTextNode('Add MCP'), '添加 MCP');

    // 5. 插件目录与扩展设置
    assert.equal(
        translateTextNode('Browse and enable plugins from the Build With Google catalog.'),
        '从 Build With Google 目录中浏览并启用插件。'
    );
    assert.equal(
        translateTextNode('Browse and enable plugins from the Build with Google catalog.'),
        '从 Build With Google 目录中浏览并启用插件。'
    );
    assert.equal(translateTextNode('Build With Google catalog'), 'Build With Google 目录');
});

test('translates Antigravity 2.11 tool output labels', () => {
    assert.equal(translateTextNode('Tool Output'), '工具输出');
    assert.equal(translateTextNode('Full output written to'), '完整输出已写入');
});

test('translates Antigravity 2.11 task activity labels while preserving generated content', () => {
    assert.equal(
        translateTextNode('Checked task Scan all 82 catalog templates in single process'),
        '已检查任务 Scan all 82 catalog templates in single process',
    );
    assert.equal(
        translateTextNode('Killed task Find mcp files in AppData'),
        '已终止任务 Find mcp files in AppData',
    );
    assert.equal(
        translateTextNode('Run $allResults = @()'),
        '运行 $allResults = @()',
    );
    assert.equal(
        translateTextNode('Search GB/T 14885 asset classification'),
        '搜索 GB/T 14885 asset classification',
    );
    assert.equal(
        translateTextNode('Search GB/T 14885-2010 categories'),
        '搜索 GB/T 14885-2010 categories',
    );
    assert.equal(translateTextNode('Task Log'), '任务日志');

    const splitRun = translateSplitThinkingFixture({
        prefixOverride: 'Run ',
        duration: '$allResults = @()',
        separateComponent: true,
    });
    assert.equal(splitRun.prefix, '运行 ');
    assert.equal(splitRun.duration, '$allResults = @()');

    const splitSearch = translateSplitThinkingFixture({
        prefixOverride: 'Search ',
        duration: 'GB/T 14885 asset classification',
        separateComponent: true,
    });
    assert.equal(splitSearch.prefix, '搜索 ');
    assert.equal(splitSearch.duration, 'GB/T 14885 asset classification');

    assert.equal(translateTextNode('Run'), 'Run');
    assert.equal(translateTextNode('Search'), '搜索');
    assert.equal(translateTextNode('Killed process language_server.exe'), 'Killed process language_server.exe');
    assert.equal(translateTextNode('Checked status'), 'Checked status');
});

test('translates subagents running status indicators and fold arrows', () => {
    assert.equal(translateTextNode('2 subagents running'), '2 个子智能体正在运行');
    assert.equal(translateTextNode('2 subagents running ˅'), '2 个子智能体正在运行 ˅');
    assert.equal(translateTextNode('2 subagents running v'), '2 个子智能体正在运行 v');
    assert.equal(translateTextNode('1 subagent running'), '1 个子智能体正在运行');
    assert.equal(translateTextNode('1 subagent running >'), '1 个子智能体正在运行 >');
    assert.equal(translateTextNode('2 background subagents running'), '2 个后台子智能体正在运行');
    assert.equal(translateTextNode('1 background subagent running ˅'), '1 个后台子智能体正在运行 ˅');
    assert.equal(translateTextNode('Subagents running'), '子智能体正在运行');
    assert.equal(translateTextNode('Subagent running ˅'), '子智能体正在运行 ˅');
    assert.equal(translateTextNode('2 tasks running ˅'), '2 个任务正在运行 ˅');
    assert.equal(translateTextNode('1 background task running >'), '1 个后台任务正在运行 >');
});

test('covers confirmed Antigravity 2.11 skills, inspector, and feedback UI additions', () => {
    const expected = {
        'Customizations & Skills': '自定义项与技能',
        'Active Skills': '已启用的技能',
        'Available globally': '全局可用',
        'Also active in': '同时启用于',
        'Agent Market Search Results': '智能体市场搜索结果',
        'Search skills…': '搜索技能…',
        'Search all skills on Agent Market…': '在智能体市场搜索所有技能…',
        'Searching Agent Market...': '正在搜索智能体市场...',
        'Show more results on Agent Market': '在智能体市场显示更多结果',
        'View Installed': '查看已安装项',
        'No skills available': '暂无可用技能',
        'No skills loaded.': '未加载技能。',
        'No recommended skills found in workspace': '工作区中未找到推荐技能',
        'Loading skills…': '正在加载技能…',
        'Scanning skills config file...': '正在扫描技能配置文件...',
        'Refresh skills': '刷新技能',
        'Close skills panel': '关闭技能面板',
        'Search customizations...': '搜索自定义项...',
        'Loading customizations...': '正在加载自定义项...',
        'Refresh customizations': '刷新自定义项',
        'No customizations found outside of plugins.': '插件之外未发现自定义项。',
        'No matching customizations found.': '未找到匹配的自定义项。',
        'This workspace adds no customizations of its own.': '此工作区未添加自己的自定义项。',
        "Search and discover customizations to extend your Agent's capabilities.": '搜索并发现自定义项，以扩展智能体能力。',
        'Describe the plugin you want and let the agent build it': '描述您想要的插件，让智能体为您构建',
        'Dismiss announcement': '关闭公告',
        'Everything Else': '其他所有项',
        'Number of responses': '回复数量',
        'Use full Git clones for Best of N': 'Best of N 使用完整 Git 克隆',
        'Inspector': '检查器',
        'Trajectory': '运行轨迹',
        'Trajectory Debug View': '轨迹调试视图',
        'Timeline': '时间线',
        'Step Details': '步骤详情',
        'Step Preview': '步骤预览',
        'Step Timing': '步骤耗时',
        'Prompt & Tools': '提示词与工具',
        'Trajectory Metadata': '轨迹元数据',
        'Execution ID': '执行 ID',
        'Invocation': '调用',
        'Tool Execution': '工具执行',
        'Time to First Token (TTFT)': '首个令牌耗时 (TTFT)',
        'No trajectory': '暂无运行轨迹',
        'No trajectory metadata available': '暂无可用的轨迹元数据',
        'No step data available': '暂无可用的步骤数据',
        'No steps with timestamps to place on a timeline.': '没有带时间戳的步骤可显示在时间线上。',
        'No execution metadata available for this step.': '此步骤没有可用的执行元数据。',
        'This step is not associated with an invocation.': '此步骤未关联任何调用。',
        'Select a step in the timeline to inspect': '在时间线中选择一个步骤进行检查',
        'Open in Trajectory Dashboard': '在轨迹面板中打开',
        'Copy trajectory ID': '复制轨迹 ID',
        'Go to Latest Invocation': '跳转到最新调用',
        'Go to Next Invocation': '跳转到下一次调用',
        'Code search is not available.': '代码搜索不可用。',
        'No conversations available': '暂无可用会话',
        'Reload Window': '重新加载窗口',
        'Fork Conversation': '派生会话',
        'Creating Fork...': '正在创建派生会话...',
        'What did you like about this response?': '您喜欢此回复的哪些方面？',
        'What did you like? Select any that apply (optional).': '您喜欢哪些方面？请选择所有适用项（可选）。',
        'What was off? Select any that apply (optional).': '哪些方面不理想？请选择所有适用项（可选）。',
        'Tell us anything else here (optional)': '其他反馈（可选）',
        'Attach the trajectory ID to the feedback form': '将轨迹 ID 附加到反馈表单',
    };

    for (const [source, translated] of Object.entries(expected)) {
        assert.equal(dictionary[source], translated, `missing 2.11 dictionary entry: ${source}`);
    }
    assert.equal(translateTextNode('Customizations & Skills'), '自定义项与技能');
    assert.equal(translateTextNode('Trajectory Debug View'), '轨迹调试视图');
    assert.equal(translateTextNode('No execution metadata available for this step.'), '此步骤没有可用的执行元数据。');
});

test('covers confirmed Antigravity 2.12 quote and boost UI additions', () => {
    const expected = {
        Quote: '引用',
        'Invoke the Boost multi-agent orchestrator for complex tasks.': '调用 Boost 多智能体编排器处理复杂任务。',
    };

    for (const [source, translated] of Object.entries(expected)) {
        assert.equal(dictionary[source], translated, `missing 2.12 dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), translated, source);
    }
    assert.equal(translateTextNode('/boost'), '/boost');
});

test('covers the first Antigravity 2.12 screenshot localization batch', () => {
    const expected = {
        'Controls the actions the agent can take.': '控制智能体可执行的操作。',
        'Whether the agent asks you to review its documents.': '控制智能体是否要求您审查其交付件。',
        'Tool Permissions': '工具权限',
        'Modify permissions for file, terminal, and MCP tools.': '修改文件、终端和 MCP 工具的权限。',
        'App version': '应用版本',
        'Browser settings have moved': '浏览器设置已移动',
        'Browser settings have moved to the Browser section of General settings.': '浏览器设置已移至“常规设置”的“浏览器”部分。',
        'Go to General settings': '前往常规设置',
        'Add to Chat/Quote': '添加到会话/引用',
        'Toggle Terminal': '切换终端',
        'Specialized suite of skills for data engineers and database practitioners on Google Cloud': '面向 Google Cloud 数据工程师和数据库从业者的专业技能套件。',
        'Build applications with the Gemini Interactions API and Live API, including text generation, multi-turn chat, streaming, function calling, managed agents, and real-...': '使用 Gemini Interactions API 和 Live API 构建应用，包括文本生成、多轮对话、流式传输、函数调用、托管智能体等……',
    };

    for (const [source, translated] of Object.entries(expected)) {
        assert.equal(dictionary[source], translated, `missing screenshot dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), translated, source);
    }

    assert.deepEqual(
        translateSplitTextNodes([
            'Controls the actions the agent can take. ',
            'Modified in ',
            '2',
            'Projects',
        ]),
        ['控制智能体可执行的操作。', '修改于 ', '2', ' 个项目'],
    );
    assert.deepEqual(
        translateSplitTextNodes([
            'Whether the agent asks you to review its documents. ',
            'Modified in ',
            'LATO-AI',
        ]),
        ['控制智能体是否要求您审查其交付件。', '修改于 ', 'LATO-AI'],
    );
    assert.equal(translateTextNode('Projects'), '项目列表');
    assert.equal(translateTextNode('Modified elsewhere'), 'Modified elsewhere');
});

test('covers the second Antigravity 2.12 runtime screenshot batch', () => {
    const expected = {
        'Maximize Pane': '最大化面板',
        'Stage and commit all changes': '暂存并提交所有更改',
        'No commits to push': '没有可推送的提交',
        'Copy Command': '复制命令',
        'Open Diff': '查看差异',
        'At mention code block': '使用 @ 提及代码块',
        'Run until the specified goal is completely finished.': '持续运行，直到指定的目标完全完成。',
        'Run an instruction on a recurring schedule or as a one-time timer.': '按周期计划或一次性定时器运行指令。',
        'All scheduled tasks run as Flash.': '所有计划任务均以 Flash 模型运行。',
    };

    for (const [source, translated] of Object.entries(expected)) {
        assert.equal(dictionary[source], translated, `missing runtime screenshot dictionary entry: ${source}`);
        assert.equal(translateTextNode(source), translated, source);
    }
    assert.equal(translateAttribute('Maximize Pane'), '最大化面板');
    assert.equal(translateAttribute('Stage and commit all changes'), '暂存并提交所有更改');
    assert.equal(translateAttribute('Copy Command'), '复制命令');
    assert.equal(translateAttribute('Open Diff'), '查看差异');
    assert.equal(translateAttribute('At mention code block'), '使用 @ 提及代码块');
});

test('identifies the embedded wizard as part of Antigravity in terminal logs', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');

    assert.match(engineSource, /\[修改\] 正在汉化 Antigravity 内置向导\.\.\./);
    assert.match(engineSource, /\[修改\] Antigravity 内置向导汉化成功！/);
    assert.doesNotMatch(engineSource, /console\.log\(`\[修改\].*IDE 安装向导/);
});

test('patches the shared 2.10/2.11/2.12.0/2.12.2 conversation-title prompt in place and remains idempotent', () => {
    const {
        CONVERSATION_TITLE_PROMPT_210,
        LOCALIZED_CONVERSATION_TITLE_PROMPT_210,
        patchConversationTitlePromptBuffer,
    } = loadConversationTitlePatch();
    const originalPrompt = Buffer.from(CONVERSATION_TITLE_PROMPT_210, 'utf8');
    const localizedPrompt = Buffer.from(LOCALIZED_CONVERSATION_TITLE_PROMPT_210, 'utf8');
    const fixture = Buffer.concat([Buffer.from('prefix:'), originalPrompt, Buffer.from(':suffix')]);

    assert.ok(localizedPrompt.length <= originalPrompt.length);

    const first = patchConversationTitlePromptBuffer(fixture);
    assert.equal(first.changed, true);
    assert.equal(first.buffer.length, fixture.length);
    assert.equal(first.buffer.includes(originalPrompt), false);
    assert.equal(first.buffer.includes(localizedPrompt), true);

    const second = patchConversationTitlePromptBuffer(first.buffer);
    assert.equal(second.changed, false);
    assert.equal(second.buffer.length, fixture.length);
    assert.equal(Buffer.compare(second.buffer, first.buffer), 0);

    assert.throws(
        () => patchConversationTitlePromptBuffer(Buffer.from('unknown language server')),
        /expected exactly one original or localized conversation title prompt/,
    );
});

test('ties the Windows title-language patch to install rollback and official restore', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');

    assert.match(engineSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_211 = "701d9a66ee57b272fd7961f1a2f380be6e11daa7819530af059bbc4b2e82337d";/);
    assert.match(engineSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_2120 = "c1382418c46362916ebc35b967684a4dcd44169963ba1feff31f99589832a20e";/);
    assert.match(engineSource, /const OFFICIAL_LANGUAGE_SERVER_SHA256_2122 = "424ed4ef6fc9cb470ce785d8f4b392de3fa94fd16d030e6ff83e043440659f94";/);
    assert.match(engineSource, /SUPPORTED_OFFICIAL_LANGUAGE_SERVER_SHA256/);
    assert.match(engineSource, /function patchWindowsConversationTitlePrompt\(resourcesDir\)/);
    assert.match(engineSource, /return rollbackFailed20\(resourcesDir, '会话标题语言补丁失败', options\)/);
    assert.match(engineSource, /function restoreWindowsConversationTitlePrompt\(resourcesDir\)/);
    assert.match(engineSource, /const titlePromptRestore = restoreWindowsConversationTitlePrompt\(resourcesDir\)/);
    assert.match(engineSource, /language_server\.exe\.bak/);
});

test('keeps the conversation-title binary patch Windows-only to preserve macOS code signatures', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');

    assert.match(
        engineSource,
        /function patchWindowsConversationTitlePrompt\(resourcesDir\) \{\s*if \(process\.platform !== 'win32'\) return true;/,
    );
    assert.match(
        engineSource,
        /function restoreWindowsConversationTitlePrompt\(resourcesDir\) \{\s*if \(process\.platform !== 'win32'\) return \{ required: false, restored: false \};/,
    );
    assert.doesNotMatch(engineSource, /OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN/);
    assert.doesNotMatch(engineSource, /targetName = process\.platform === 'win32'/);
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
test('translates subagents/tasks composite running/working states, found items, and timer descriptions', () => {
    // 1. 复合与工作状态（对应 image.png, image copy.png 及状态显示）
    assert.equal(translateTextNode('4 subagents/tasks running'), '4 个子智能体/任务正在运行');
    assert.equal(translateTextNode('1 subagent/task running'), '1 个子智能体/任务正在运行');
    assert.equal(translateTextNode('subagents/tasks running'), '子智能体/任务正在运行');
    assert.equal(translateTextNode('subagent/task running'), '子智能体/任务正在运行');
    assert.equal(translateTextNode('4 background subagents/tasks running'), '4 个后台子智能体/任务正在运行');
    assert.equal(translateTextNode('2 subagents working'), '2 个子智能体正在工作');
    assert.equal(translateTextNode('1 subagent working'), '1 个子智能体正在工作');
    assert.equal(translateTextNode('Subagents working'), '子智能体正在工作');
    assert.equal(translateTextNode('Subagent working'), '子智能体正在工作');
    assert.equal(translateTextNode('2 agents working'), '2 个智能体正在工作');
    assert.equal(translateTextNode('1 agent working'), '1 个智能体正在工作');
    assert.equal(translateTextNode('Agents working'), '智能体正在工作');
    assert.equal(translateTextNode('Agent working'), '智能体正在工作');
    assert.equal(translateTextNode('2 agents running'), '2 个智能体正在运行');
    assert.equal(translateTextNode('1 agent running'), '1 个智能体正在运行');
    assert.equal(translateTextNode('Agents running'), '智能体正在运行');
    assert.equal(translateTextNode('Agent running'), '智能体正在运行');
    assert.equal(translateTextNode('4 subagents/tasks working'), '4 个子智能体/任务正在工作');

    // 2. 折叠动作 Found（对应 image copy 2.png, image copy 5.png）
    assert.equal(translateTextNode('Found 2 subagents >'), '已找到 2 个子智能体 >');
    assert.equal(translateTextNode('Found 2 subagents ∨'), '已找到 2 个子智能体 ∨');
    assert.equal(translateTextNode('Found 1 subagent'), '已找到 1 个子智能体');
    assert.equal(translateTextNode('Found 3 tasks >'), '已找到 3 个任务 >');

    // 3. 定时器与等待通知事件（对应 image copy 4.png 修复中英混杂）
    assert.equal(translateTextNode('Wait for subagents: Timer has expired >'), '等待子智能体：定时器已到期 >');
    assert.equal(translateTextNode('Wait for subagent: Timer has expired ›'), '等待子智能体：定时器已到期 ›');
    assert.equal(translateTextNode('Wait for tasks: Timer has expired'), '等待任务：定时器已到期');
    assert.equal(translateTextNode('Wait for task-503: Timer has expired'), '等待 task-503：定时器已到期');

    // 4. 监控与步骤状态（对应 image copy 3.png）
    assert.equal(translateTextNode('Continue monitoring subagents resolution'), '继续监控子智能体完成情况');
});

test('translates status displays, task activity completion, and screenshot states', () => {
    // 1. 截图中的半中半英与漏译修复
    assert.equal(translateTextNode('Run native:overlay:check finished >'), '运行 native:overlay:check 已完成 >');
    assert.equal(translateTextNode('Run shadow-compare finished >'), '运行 shadow-compare 已完成 >');
    assert.equal(translateTextNode('Wait for TestBidDesktop'), '等待 TestBidDesktop');
    assert.equal(translateTextNode('Pending'), '等待中');
    assert.equal(translateTextNode('In Progress'), '处理中');
    assert.equal(translateTextNode('Queued'), '已排队');
    assert.equal(translateTextNode('Blocked'), '已受阻');

    // 2. 工具调用实时动作状态（不带省略号与带省略号）
    assert.equal(translateTextNode('Running command'), '正在运行命令');
    assert.equal(translateTextNode('Running command...'), '正在运行命令...');
    assert.equal(translateTextNode('Viewing file'), '正在查看文件');
    assert.equal(translateTextNode('Viewing file...'), '正在查看文件...');
    assert.equal(translateTextNode('Editing file'), '正在编辑文件');
    assert.equal(translateTextNode('Editing file...'), '正在编辑文件...');
    assert.equal(translateTextNode('Analyzing directory'), '正在分析目录');
    assert.equal(translateTextNode('Analyzing directory...'), '正在分析目录...');
    assert.equal(translateTextNode('Searching the web'), '正在搜索网络');
    assert.equal(translateTextNode('Searching the web...'), '正在搜索网页...');
    assert.equal(translateTextNode('Semantic searching'), '语义搜索中');
    assert.equal(translateTextNode('Semantic searching...'), '正在进行语义搜索...');
    assert.equal(translateTextNode('Reading file'), '正在读取文件');
    assert.equal(translateTextNode('Reading file...'), '正在读取文件...');
    assert.equal(translateTextNode('Writing file'), '正在写入文件');
    assert.equal(translateTextNode('Writing file...'), '正在写入文件...');
    assert.equal(translateTextNode('Listing directory'), '正在列出目录');
    assert.equal(translateTextNode('Listing directory...'), '正在列出目录...');
    assert.equal(translateTextNode('Listing directory…'), '正在列出目录…');

    // 3. 等待与交互阻塞状态
    assert.equal(translateTextNode('Waiting for user input'), '正在等待用户输入');
    assert.equal(translateTextNode('Waiting for user response'), '正在等待用户响应');
    assert.equal(translateTextNode('Waiting for user feedback'), '正在等待用户反馈');
    assert.equal(translateTextNode('Waiting for user confirmation'), '正在等待用户确认');
    assert.equal(translateTextNode('Waiting for confirmation'), '正在等待确认');
    assert.equal(translateTextNode('Waiting for input'), '正在等待输入');
    assert.equal(translateTextNode('Waiting on user'), '正在等待用户');
    assert.equal(translateTextNode('Wait on user'), '等待用户');
    assert.equal(translateTextNode('Awaiting user input'), '等待用户输入');
    assert.equal(translateTextNode('Awaiting user confirmation'), '等待用户确认');
    assert.equal(translateTextNode('Awaiting approval'), '等待批准');
    assert.equal(translateTextNode('Awaiting user approval'), '等待用户批准');

    // 4. 工具与步骤执行终态
    assert.equal(translateTextNode('Tool completed'), '工具已完成');
    assert.equal(translateTextNode('Tool failed'), '工具执行失败');
    assert.equal(translateTextNode('Tool timed out'), '工具执行超时');
    assert.equal(translateTextNode('All subagents completed'), '所有子智能体已完成');
    assert.equal(translateTextNode('All tasks finished'), '所有任务已完成');
    assert.equal(translateTextNode('All subagents finished'), '所有子智能体已完成');
    assert.equal(translateTextNode('Subagent timed out'), '子智能体已超时');
    assert.equal(translateTextNode('Subagent cancelled'), '子智能体已取消');
    assert.equal(translateTextNode('Step completed'), '步骤已完成');
    assert.equal(translateTextNode('Step failed'), '步骤失败');
    assert.equal(translateTextNode('Step timed out'), '步骤已超时');
    assert.equal(translateTextNode('Task timed out'), '任务已超时');
    assert.equal(translateTextNode('Task cancelled'), '任务已取消');
    assert.equal(translateTextNode('Action completed'), '操作已完成');
    assert.equal(translateTextNode('Action failed'), '操作失败');
    assert.equal(translateTextNode('Execution paused'), '执行已暂停');
    assert.equal(translateTextNode('Execution resumed'), '执行已恢复');
    assert.equal(translateTextNode('Execution cancelled'), '执行已取消');
    assert.equal(translateTextNode('Checks completed'), '检查已完成');
    assert.equal(translateTextNode('Check failed'), '检查失败');

    // 5. 时间线折叠栏动态动作（扩展进行时与过去时）
    assert.equal(translateTextNode('Checking git status >'), '正在检查 git status >');
    assert.equal(translateTextNode('Testing changes >'), '正在测试 更改 >');
    assert.equal(translateTextNode('Building workspace >'), '正在构建 工作区 >');
    assert.equal(translateTextNode('Fetching URL >'), '正在获取 URL >');
    assert.equal(translateTextNode('Checked git status >'), '已检查 git status >');
    assert.equal(translateTextNode('Tested changes >'), '已测试 更改 >');
    assert.equal(translateTextNode('Built workspace >'), '已构建 工作区 >');
    assert.equal(translateTextNode('Timer set for subagents: Timer expired >'), '为子智能体设置的定时器：定时器已到期 >');
    assert.equal(translateTextNode('Running tests >'), '正在运行 测试 >');
    assert.equal(translateTextNode('Running check'), '正在运行 检查');
    assert.equal(translateTextNode('Installing packages'), '正在安装软件包');
    assert.equal(translateTextNode('Installing plugin'), '正在安装 插件');
    assert.equal(translateTextNode('Installed packages >'), '已安装 软件包 >');
    assert.equal(translateTextNode('Installed dependencies ∨'), '已安装 依赖 ∨');

    // 6. 多智能体/后台活跃与空闲态
    assert.equal(translateTextNode('No active subagents'), '无活跃的子智能体');
    assert.equal(translateTextNode('No active agents'), '无活跃的智能体');
    assert.equal(translateTextNode('No running tasks'), '没有正在运行的任务');
    assert.equal(translateTextNode('No running subagents'), '没有正在运行的子智能体');
    assert.equal(translateTextNode('All agents idle'), '所有智能体均空闲');
    assert.equal(translateTextNode('All tasks idle'), '所有任务均空闲');
    assert.equal(translateTextNode('1 task active'), '1 个任务处于活跃状态');
    assert.equal(translateTextNode('2 tasks active'), '2 个任务处于活跃状态');
    assert.equal(translateTextNode('1 task idle'), '1 个任务处于空闲状态');
    assert.equal(translateTextNode('2 tasks idle'), '2 个任务处于空闲状态');
    assert.equal(translateTextNode('1 agent active'), '1 个智能体处于活跃状态');
    assert.equal(translateTextNode('2 agents active'), '2 个智能体处于活跃状态');
    assert.equal(translateTextNode('1 subagent active'), '1 个子智能体处于活跃状态');
    assert.equal(translateTextNode('2 subagents active'), '2 个子智能体处于活跃状态');
    assert.equal(translateTextNode('1 subagent idle'), '1 个子智能体处于空闲状态');
    assert.equal(translateTextNode('2 subagents idle'), '2 个子智能体处于空闲状态');

    // 7. 模型深度思考与流式生成
    assert.equal(translateTextNode('Deep thinking...'), '深度思考中...');
    assert.equal(translateTextNode('Deep thinking'), '深度思考');
    assert.equal(translateTextNode('Generating response'), '正在生成响应');
    assert.equal(translateTextNode('Streaming response...'), '正在流式传输响应...');
    assert.equal(translateTextNode('Streaming response'), '正在流式传输响应');
    assert.equal(translateTextNode('Synthesizing response...'), '正在综合响应...');
    assert.equal(translateTextNode('Synthesizing response'), '正在综合响应');
    assert.equal(translateTextNode('Agent is thinking...'), '智能体正在思考...');
    assert.equal(translateTextNode('Agent is thinking'), '智能体正在思考');
    assert.equal(translateTextNode('Agent is typing...'), '智能体正在输入...');
    assert.equal(translateTextNode('Agent is typing'), '智能体正在输入');
    assert.equal(translateTextNode('Model is thinking...'), '模型正在思考...');
    assert.equal(translateTextNode('Planning mode'), '规划模式');
    assert.equal(translateTextNode('Executing plan'), '正在执行计划');
});

test('translates subagent lifecycle states, execution verbs, progress ratios, and status key-value indicators', () => {
    // 1. 子智能体/任务执行状态动词全谱（文本与属性）
    assert.equal(translateTextNode('2 tasks in progress'), '2 个任务处理中');
    assert.equal(translateTextNode('3 subagents completed'), '3 个子智能体已完成');
    assert.equal(translateTextNode('1 task failed'), '1 个任务失败');
    assert.equal(translateTextNode('3 tasks pending'), '3 个任务等待中');
    assert.equal(translateTextNode('2 subagents blocked'), '2 个子智能体已受阻');
    assert.equal(translateTextNode('1 task queued'), '1 个任务已排队');
    assert.equal(translateTextNode('1 task cancelled'), '1 个任务已取消');
    assert.equal(translateTextNode('1 task interrupted'), '1 个任务已中断');
    assert.equal(translateTextNode('subagents running >'), '子智能体正在运行 >');
    assert.equal(translateTextNode('background tasks running >'), '后台任务正在运行 >');
    assert.equal(translateTextNode('2 background tasks in progress'), '2 个后台任务处理中');
    assert.equal(translateTextNode('2 subagents/tasks in progress'), '2 个子智能体/任务处理中');

    // 属性层面同样生效
    assert.equal(translateAttribute('2 tasks in progress'), '2 个任务处理中');
    assert.equal(translateAttribute('3 subagents completed'), '3 个子智能体已完成');
    assert.equal(translateAttribute('background tasks running >'), '后台任务正在运行 >');

    // 2. 进度比例 (Progress ratios)
    assert.equal(translateTextNode('1 of 3 tasks completed'), '1/3 个任务已完成');
    assert.equal(translateTextNode('2 of 4 subagents completed'), '2/4 个子智能体已完成');
    assert.equal(translateTextNode('1 of 2 completed'), '1/2 已完成');
    assert.equal(translateTextNode('0 of 2 tasks running'), '0/2 个任务正在运行');
    assert.equal(translateTextNode('3 of 5 tasks in progress >'), '3/5 个任务处理中 >');
    assert.equal(translateAttribute('1 of 3 tasks completed'), '1/3 个任务已完成');

    // 3. 状态键值对 (Status / State / Priority / Mode)
    assert.equal(translateTextNode('Status: Pending'), '状态: 等待中');
    assert.equal(translateTextNode('状态: Pending'), '状态: 等待中');
    assert.equal(translateTextNode('状态：Pending'), '状态：等待中');
    assert.equal(translateTextNode('Status: In Progress'), '状态: 处理中');
    assert.equal(translateTextNode('状态: In Progress'), '状态: 处理中');
    assert.equal(translateTextNode('Status: Blocked'), '状态: 已受阻');
    assert.equal(translateTextNode('Status: Queued'), '状态: 已排队');
    assert.equal(translateTextNode('Status: Completed'), '状态: 已完成');
    assert.equal(translateTextNode('Status: Running'), '状态: 运行中');
    assert.equal(translateTextNode('Priority: High'), '优先级: 高');
    assert.equal(translateTextNode('Priority: Medium'), '优先级: 中');
    assert.equal(translateTextNode('Priority: Low'), '优先级: 低');
    assert.equal(translateTextNode('Mode: Fast'), '模式: 快速');
    assert.equal(translateTextNode('Mode: Planning'), '模式: 规划');
    assert.equal(translateAttribute('Status: Pending'), '状态: 等待中');

    // 4. 统计与完成折叠行
    assert.equal(translateTextNode('Audit task completed >'), 'Audit 任务 已完成 >');
    assert.equal(translateTextNode('Found 3 background tasks'), '已找到 3 个后台任务');
    assert.equal(translateTextNode('Redo'), '重做');
    assert.equal(translateTextNode('Cut'), '剪切');
    assert.equal(translateTextNode('Paste'), '粘贴');
});
