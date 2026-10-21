const test = require('node:test');
const { assert, translateTextNode, translateAttribute, translateDomFixture } = require('./helpers/localization-fixtures');

const actions = [
    ['Send message', '发送消息'], ['Continue', '继续'], ['Cancel', '取消'],
    ['Comment', '添加评论'], ['Quote', '引用'], ['Add Terminal', '添加终端'],
    ['Queue message', '排队发送消息'], ['New Tab', '新建标签页'],
    ['Delete', '删除'], ['Confirm', '确认'], ['Rename', '重命名'],
];

test('shortcut labels share return-key, modifier and parenthesis handling on text and attributes', () => {
    const suffixes = [
        ...['↵', '↩', '⏎', '⮐', 'Enter', 'Return'].flatMap(key => [key, `(${key})`, `⌘${key}`, `Ctrl+${key}`]),
        'Esc', 'Escape', 'Tab', 'Shift+Tab', '(Ctrl+Alt+M)', '(⌥⌘M)',
        '(⌥+Enter)', 'Ctrl+Shift+`', 'Meta+F12', '⌘⇧P',
    ];
    for (const [label, translated] of actions) {
        for (const suffix of suffixes) {
            const input = `${label} ${suffix}`, expected = `${translated} ${suffix}`;
            assert.equal(translateTextNode(input), expected, 'text: ' + input);
            assert.equal(translateAttribute(input), expected, 'attribute: ' + input);
        }
    }
    for (const [input, expected] of [
        ['  Send message  ( Ctrl + Enter )  ', '  发送消息  ( Ctrl + Enter )  '],
        ['Comment\t(⌥ + ⌘ + M)', '添加评论\t(⌥ + ⌘ + M)'],
        ['Skills Used (3)', '已使用技能 (3)'],
    ]) {
        assert.equal(translateTextNode(input), expected);
        assert.equal(translateAttribute(input), expected);
    }
});

test('queue shortcut hints translate only a complete known hint with a valid key prefix', () => {
    const hints = [
        ['Sends immediately', '立即发送'],
        ['Queues after the turn', '本轮结束后排队发送'],
        ['On empty prompt, sends next in queue', '输入为空时，发送队列中的下一条消息'],
    ];
    for (const [label, translated] of hints) {
        for (const key of ['⏎', '↩', '⌥↩', '(Ctrl+Enter)', '⌥+Return']) {
            const input = `${key}  ${label}`, expected = `${key}  ${translated}`;
            assert.equal(translateTextNode(input), expected);
            assert.equal(translateAttribute(input), expected);
        }
    }
});

test('shortcut rules leave prose, malformed shortcuts, unbalanced counts and unknown actions intact', () => {
    for (const input of [
        ...actions.flatMap(([label]) => [`${label} (later today)`, `${label} (Ctrl+Enter`, `${label} Ctrl++Enter`, `${label} Ctrl+Enter now`]),
        'Send message to subagent', 'Send message Return to editor', 'Send message (E n t e r)',
        'Unknown action ⏎', 'Skills Used (3', 'Skills Used 3)',
        'Queue message 3', 'Continue (3)', 'Send message 3', 'Skills Used Enter',
        'This operation Sends immediately', 'Custom workflow Queues after the turn',
        'Unexpected: On empty prompt, sends next in queue', '↩ Sends immediately when ready',
        '  Queue message  (later today)  ',
    ]) {
        assert.equal(translateTextNode(input), input, 'text: ' + input);
        assert.equal(translateAttribute(input), input, 'attribute: ' + input);
    }
});

test('shortcut mutations handle async tooltips, split keycaps and reused portal/shadow nodes', () => {
    for (const surface of ['portal', 'shadow']) {
        translateDomFixture({ exercise({ body, boundary, FakeElement, dispatch }) {
            const mount = surface === 'shadow' ? boundary.attachShadow() : body;
            const tooltip = new FakeElement('DIV', { role: 'tooltip' });
            tooltip.parentNode = mount;
            tooltip.parentElement = mount.nodeType === 1 ? mount : null;
            const label = { nodeType: 3, nodeValue: 'Send message ', parentElement: tooltip, parentNode: tooltip };
            const kbd = new FakeElement('KBD');
            kbd.parentElement = kbd.parentNode = tooltip;
            const key = { nodeType: 3, nodeValue: '⏎', parentElement: kbd, parentNode: kbd };
            kbd.childNodes.push(key);
            const icon = new FakeElement('SVG');
            icon.parentElement = icon.parentNode = tooltip;
            tooltip.childNodes.push(label, kbd, icon);
            mount.childNodes.push(tooltip);
            dispatch([{ type: 'childList', target: mount, addedNodes: [tooltip] }]);
            assert.equal(label.nodeValue, '发送消息 ');
            for (const shortcut of ['Tab', '↩', '⏎', 'Return']) {
                key.nodeValue = shortcut;
                dispatch([{ type: 'characterData', target: key }]);
                assert.equal(key.nodeValue, shortcut, 'keycaps must never be dictionary-translated');
            }
            for (const [input, expected] of [
                ['Continue ⏎', '继续 ⏎'], ['Queue message (later today)', 'Queue message (later today)'],
                ['Cancel Esc', '取消 Esc'], ['Send message ⏎', '发送消息 ⏎'],
            ]) {
                label.nodeValue = input;
                for (const name of ['title', 'aria-label', 'data-tooltip-dynamic-label']) tooltip.setAttribute(name, input);
                tooltip.setAttribute('data-tooltip-id', input);
                const records = [{ type: 'characterData', target: label },
                    ...['title', 'aria-label', 'data-tooltip-dynamic-label', 'data-tooltip-id'].map(attributeName => ({ type: 'attributes', target: tooltip, attributeName }))];
                for (let pass = 0; pass < 2; pass++) {
                    dispatch(records);
                    assert.equal(label.nodeValue, expected);
                    for (const name of ['title', 'aria-label', 'data-tooltip-dynamic-label']) assert.equal(tooltip.getAttribute(name), expected);
                    assert.equal(tooltip.getAttribute('data-tooltip-id'), input);
                }
            }
            assert.deepEqual(tooltip.childNodes, [label, kbd, icon]);
        } });
    }
});

test('shortcut labels do not cross user, code, editable, resource and explicit skip boundaries', () => {
    for (const options of [
        { boundaryAttributes: { 'data-testid': 'user-input-step' } }, { targetTag: 'CODE' },
        { boundaryAttributes: { contenteditable: 'true' } },
        { boundaryAttributes: { 'data-resource-name': 'Send message ⏎' } },
        { shadow: true, boundaryAttributes: { 'data-ag-localization-skip': '' } },
    ]) {
        for (const input of ['Send message ⏎', 'Continue (Return)', 'Queue message (Alt+Enter)']) {
            assert.deepEqual(translateDomFixture({ ...options, sourceText: input, sourceTitle: input }), { text: input, title: input });
        }
    }
});
