const test = require('node:test');
const vm = require('node:vm');
const {
    assert,
    generateLocalizationScript,
    translateDomFixture,
    translateTextNode,
} = require('./helpers/localization-fixtures');

function instrumentDynamicDispatcher(source, firstRuleUnchanged = false) {
    const names = [
        ['translateAnnouncementRules', 'originalAnnouncementRules'],
        ['translateQuotaSettingsRules', 'originalQuotaSettingsRules'],
        ['translateCountTimeRules', 'originalCountTimeRules'],
        ['translateActivityErrorRules', 'originalActivityErrorRules'],
    ];
    let instrumented = source;
    for (const [name, originalName] of names) {
        const signature = `function ${name}`;
        assert.ok(instrumented.includes(signature), signature);
        instrumented = instrumented.replace(signature, `function ${originalName}`);
    }
    const wrappers = firstRuleUnchanged
        ? `
    function translateAnnouncementRules(valNorm) {
        calls.push('announcement');
        return valNorm;
    }
    function translateQuotaSettingsRules(valNorm) {
        calls.push('quota');
        return originalQuotaSettingsRules(valNorm);
    }
    function translateCountTimeRules(valNorm) {
        calls.push('count');
        return originalCountTimeRules(valNorm);
    }
    function translateActivityErrorRules(valNorm, originalVal) {
        calls.push('activity');
        return originalActivityErrorRules(valNorm, originalVal);
    }
`
        : `
    function translateAnnouncementRules(valNorm) {
        calls.push('announcement');
        return originalAnnouncementRules(valNorm);
    }
    function translateQuotaSettingsRules(valNorm) {
        calls.push('quota');
        return originalQuotaSettingsRules(valNorm);
    }
    function translateCountTimeRules(valNorm) {
        calls.push('count');
        return originalCountTimeRules(valNorm);
    }
    function translateActivityErrorRules(valNorm, originalVal) {
        calls.push('activity');
        return originalActivityErrorRules(valNorm, originalVal);
    }
`;
    const marker = 'function translateDynamicText(valNorm, originalVal) {';
    assert.ok(instrumented.includes(marker), marker);
    return instrumented.replace(marker, `${wrappers}    ${marker}`);
}

function runInstrumentedRenderer(source, sourceText) {
    const calls = [];
    const textNode = { nodeType: 3, nodeValue: sourceText, parentElement: null, parentNode: null };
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
    vm.runInNewContext(source, {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        Element: FakeElement,
        MutationObserver: class { observe() {} },
        document: {
            body,
            documentElement: body,
            readyState: 'complete',
            addEventListener() {},
        },
        window: { addEventListener() {} },
        console,
        setTimeout: () => 0,
        require,
        calls,
    });
    return { calls, value: textNode.nodeValue };
}

test('keeps ordered renderer rules and dynamic fallbacks behaviorally stable', () => {
    const generated = generateLocalizationScript();
    assert.match(generated, /function translateNode\(node\)/);
    assert.match(generated, /function translateAnnouncementRules\(valNorm\)/);
    assert.match(generated, /function translateQuotaSettingsRules\(valNorm, originalVal = valNorm\)/);
    assert.match(generated, /function translateCountTimeRules\(valNorm\)/);
    assert.match(generated, /function translateActivityErrorRules\(valNorm, originalVal\)/);
    const mapBranch = generated.indexOf('} else if (map.has(valNorm))');
    const groupedDispatcher = generated.indexOf('const groupedResult = translateDynamicText');
    assert.ok(mapBranch >= 0 && mapBranch < groupedDispatcher);
    assert.match(generated, /if \(groupedResult !== null\) newVal = groupedResult/);

    const cases = [
        ['Running command', '正在运行命令'],
        [
            "You have 3 conversations in progress. Updating will cancel them and you'll need to manually restart them.",
            '您有 3 个正在进行的会话。更新会将其取消，之后需要手动重新启动。',
        ],
        ['Rules (3)', '规则 (3)'],
        ['Searching 2 files >', '正在搜索 2 个文件 >'],
        ['Error ID: abc-123', '错误 ID：abc-123'],
        ['Unknown: Agent execution terminated due to error.', '未知: 智能体执行因错误而终止。'],
        ['Unknown: File not found', '未知: 未找到文件'],
        ['Unknown: 智能体执行因错误而终止。', '未知: 智能体执行因错误而终止。'],
        ['Error Unknown: Agent execution terminated due to error.', '错误 未知: 智能体执行因错误而终止。'],
        ['错误 Unknown: 智能体执行因错误而终止。', '错误 未知: 智能体执行因错误而终止。'],
        ['Error: Agent execution terminated due to error.', '错误: 智能体执行因错误而终止。'],
        ['Unknown renderer probe', 'Unknown renderer probe'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(translateTextNode(source), expected, source);
    }
});

test('treats matching unchanged values as terminal and keeps unknown input intact', () => {
    assert.equal(translateTextNode('Antigravity'), 'Antigravity');
    assert.equal(translateTextNode('Google Chrome'), 'Google Chrome');
    assert.equal(translateTextNode('Status: unknown thing'), 'Status: unknown thing');
    assert.equal(translateTextNode('Status: Undo changes up to this point extra'), 'Status: Undo changes up to this point extra');
    assert.equal(translateTextNode('Unknown notice: some subagents are still running.'), 'Unknown notice: some subagents are still running.');
});

test('keeps grouped renderer rules behind localization safety guards', () => {
    assert.deepEqual(
        translateDomFixture({
            boundaryAttributes: { class: 'monaco-editor editor-container' },
            sourceText: 'Searching 2 files >',
            sourceTitle: 'Searching 2 files >',
        }),
        { text: 'Searching 2 files >', title: 'Searching 2 files >' },
    );
    assert.deepEqual(
        translateDomFixture({
            boundaryAttributes: { 'data-testid': 'user-input-step' },
            sourceText: 'Searching 2 files >',
            sourceTitle: 'Searching 2 files >',
        }),
        { text: 'Searching 2 files >', title: 'Searching 2 files >' },
    );
});

test('keeps dynamic dispatcher order and stops after an unchanged match', () => {
    const generated = generateLocalizationScript();
    const probe = '__unmatched_dispatcher_probe__';
    assert.deepEqual(
        runInstrumentedRenderer(instrumentDynamicDispatcher(generated), probe),
        { calls: ['announcement', 'quota', 'count', 'activity'], value: probe },
    );
    assert.deepEqual(
        runInstrumentedRenderer(instrumentDynamicDispatcher(generated, true), probe),
        { calls: ['announcement'], value: probe },
    );
});
