const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { expand, text, walk, assertDomDoesNotRewrite } = require('./helpers/tool-card-fixtures');
const { translateDomFixture } = require('./helpers/localization-fixtures');
const { getToolCard2290Replacements } = require('../lib/tool-card-source-2290');
const { patchToolCardSource } = require('../lib/tool-card-source');
const source = fs.readFileSync(__dirname + '/fixtures/tool-card-2290.txt', 'utf8');
const STATUS = vm.runInNewContext('(' + source.match(/K\.CortexStepStatus=(\{[^;]+\});/)[1] + ')');

function patch(value) {
    return patchToolCardSource(value, getToolCard2290Replacements());
}
function runtime(code) {
    const A = { createElement: (type, props, ...children) => ({ type, props: { ...props, children: children.flat(Infinity) } }),
        Fragment: 'fragment', useState: v => [v, () => {}], useCallback: fn => fn };
    const context = { A, K: { CortexStepStatus: STATUS },
        hk: () => new Map(), hU: v => v === STATUS.RUNNING || v === STATUS.WAITING, Fp: ({ completedInteractions }) => completedInteractions.some(v => v.rejected),
        hra: () => 'Read', J_: () => false, A1b: () => false, s_: ({ text }) => text, dj: (...v) => v.join(' '), kt: [],
        MZ: () => () => true, hD: v => v, r_: () => true, cD: v => v, dD: v => ({ kind: v === 'task.md' ? 8 : 0 }), eD: () => false,
        vC: () => ({ artifactsDir: '', workspaceInfo: { homeDir: '', workspaceUris: [] } }),
    };
    A.useMemo = fn => fn();
    for (const [, name] of code.matchAll(/A\.createElement\((\w+)[,)]/g)) if (!(name in context)) context[name] = name;
    vm.runInNewContext(code + ';globalThis.render=H1b;globalThis.dedicated=dedicated2290;globalThis.title=t_;', context);
    const render = input => context.render(input);
    render.dedicated = context.dedicated;
    render.title = context.title;
    return render;
}

test('all 2.29 replacement anchors are exact unique fixture sites', () => {
    for (const [before, after] of getToolCard2290Replacements()) {
        assert.equal(source.split(before).length - 1, 1, before);
        assert.equal(source.includes(after), false, after);
        assert.equal(patch(source).includes(before), false, before);
        assert.equal(patch(source).split(after).length - 1, 1, after);
    }
    new vm.Script(patch(source));
    assert.equal(patch(patch(source)), patch(source));
    assert.throws(() => patch(source + source), /anchors/);
    assert.throws(() => patch(source.replace('function H1b(a)', 'function Changed(a)')), /anchors/);
});
function input(tool = 'run_command', status = 'DONE', prefix = 'Ran', content = 'Read') {
    return { step: { args: {}, result: { stepRenderInfo: { titlePrefix: prefix, title: content } } }, status: typeof status === 'string' ? STATUS[status] : status,
        metadata: { toolCall: { name: tool } }, completedInteractions: [] };
}

test('2.29 generic components translate verified fields before React renders and preserve payload', () => {
    const render = runtime(patch(source));
    for (const [tool, state, before, after] of [
        ['run_command', 'DONE', 'Ran', '已运行'], ['run_command', 'RUNNING', 'Running', '正在运行'],
        ['read_file', 'DONE', 'Analyzed', '已分析'], ['read_file', 'RUNNING', 'Analyzing', '正在分析'],
        ['edit_file', 'DONE', 'Edited', '已编辑'], ['edit_file', 'RUNNING', 'Editing', '正在编辑'],
        ['write_file', 'DONE', 'Created', '已创建'], ['write_file', 'DONE', 'Edited', '已编辑'], ['write_file', 'RUNNING', 'Writing', '正在写入'],
    ]) {
        const props = input(tool, state, before), saved = JSON.stringify(props);
        const result = render(props), title = expand(result.props.title);
        assert.equal(text(title), after + 'Read');
        assert.equal(JSON.stringify(props), saved);
        assertDomDoesNotRewrite(title);
        assertDomDoesNotRewrite(title);
    }
});

test('2.29 unknown tools, overrides and mismatched states keep original action fields', () => {
    const original = runtime(source), render = runtime(patch(source));
    for (const props of [input('unknown'), input('read_file', 'DONE', 'Ran'), input('run_command', 'ERROR', 'Ran'),
        input('run_command', 'RUNNING', 'Ran'), input('run_command', 99, 'Ran'), input('read_file', STATUS.WAITING, 'Analyzing'), { ...input(), toolNameOverride: 'read_file' },
        { ...input('unknown'), toolNameOverride: 'run_command' }]) {
        assert.equal(text(expand(render(props).props.title)), text(expand(original(props).props.title)));
    }
});

test('2.29 independently sampled command exit field translates without touching summary or metadata', () => {
    const render = runtime(patch(source)), original = runtime(source);
    const parts = (...values) => values.map(value => ({ part: { case: 'text', value } }));
    for (const code of ['0', '1', '-1', '001']) {
        const props = input(), summary = 'Read  · Exited with code 9  ';
        props.step.result.stepRenderInfo.titleParts = parts(summary, '· Exited with code ' + code);
        const saved = JSON.stringify(props), tree = expand(render(props).props.title);
        assert.equal(text(tree), '已运行' + summary + ' · 退出代码 ' + code);
        assert.equal(JSON.stringify(props), saved);
        assertDomDoesNotRewrite(tree);
    }
    const cases = [
        { tool: 'unknown' }, { tool: 'read_file' }, { status: STATUS.RUNNING }, { status: STATUS.ERROR }, { status: STATUS.CANCELED }, { status: STATUS.INTERRUPTED }, { status: 99 },
        { prefix: 'Running' }, { override: 'read_file' }, { error: { shortError: 'EACCES' } }, { rejected: true },
        { values: ['Read · Exited with code 1'] }, { values: ['· Exited with code 1', 'Read'] },
        { values: ['Read', '· exited with code 1'] }, { values: ['Read', '· Exited with code +1'] },
        { values: ['Read', '· Exited with code 1 '] }, { values: ['Read', '· Exited with code one'] },
        { noParts: true },
    ];
    for (const row of cases) {
        const props = input(row.tool, row.status, row.prefix);
        props.toolNameOverride = row.override;
        props.error = row.error;
        props.completedInteractions = row.rejected ? [{ rejected: true }] : [];
        props.step.result.stepRenderInfo.titleParts = parts(...(row.values || ['Read', '· Exited with code 1']));
        if (row.noParts) {
            delete props.step.result.stepRenderInfo.titleParts;
            props.step.result.stepRenderInfo.title = 'Read · Exited with code 1';
        }
        props.step.args.command = 'Read · Exited with code 1';
        const saved = JSON.stringify(props), tree = expand(render(props).props.title);
        assert.equal(text(tree).includes('退出代码'), false, JSON.stringify(row));
        assert.equal(text(tree).replace(/^已运行/, 'Ran').replace(/^已拒绝/, 'Rejected').replace(/^已取消/, 'Canceled').replace(/^已中断/, 'Interrupted'), text(expand(original(props).props.title)), JSON.stringify(row));
        assert.equal(JSON.stringify(props), saved);
        assertDomDoesNotRewrite(tree);
    }
    const rich = input();
    rich.step.result.stepRenderInfo.titleParts = [{ part: { case: 'file', value: { uri: 'Read' } } }, ...parts('· Exited with code 1')];
    assert.equal(text(expand(render(rich).props.title)).includes('退出代码'), false);
});

test('2.29 rejection cancellation interruption take priority over task details and action prefix', () => {
    const render = runtime(patch(source));
    for (const [state, rejected, expected] of [['DONE', true, '已拒绝'], ['CANCELED', false, '已取消'], ['INTERRUPTED', false, '已中断'], ['CANCELED', true, '已拒绝']]) {
        const props = { ...input('run_command', state, 'Running'), taskDetails: {}, completedInteractions: rejected ? [{ rejected: true }] : [] };
        assert.equal(text(expand(render(props).props.title)), expected + 'Read');
    }
    const props = { ...input('run_command', 'RUNNING', 'Running'), taskDetails: {} };
    assert.equal(text(expand(render(props).props.title)), '已运行Read');
});

test('2.29 rich title text badges tooltip progress and errors remain opaque to DOM fallback', () => {
    const render = runtime(patch(source)), props = input();
    props.step.result.stepRenderInfo = { titlePrefix: 'Ran', showOnError: true,
        titleParts: [{ part: { case: 'text', value: 'Read' } }, { part: { case: 'badge', value: { label: 'Open', tooltip: 'Read' } } }],
        progress: { progressMessage: 'Read' } };
    const tree = expand(render(props).props.title);
    assert.equal(text(tree), '已运行ReadOpen');
    assertDomDoesNotRewrite(tree);
    for (const state of ['RUNNING', 'ERROR']) {
        props.status = STATUS[state];
        props.error = { userErrorMessage: 'Read' };
        assertDomDoesNotRewrite(expand(render(props).props.supplementaryView));
    }
});

test('2.29 elicitation title and fallback summary use the same protected fields', () => {
    const render = runtime(patch(source)), props = input('read_file', 'WAITING', 'Read');
    props.requestedInteraction = { interaction: { case: 'elicitation', value: {} } };
    assertDomDoesNotRewrite(expand(render(props).props.title));
    delete props.requestedInteraction;
    props.step.result.stepRenderInfo = { titlePrefix: 'Ran' };
    props.status = STATUS.DONE;
    props.metadata.toolSummary = 'Read';
    assert.equal(text(expand(render(props).props.title)), 'RanRead');
    assertDomDoesNotRewrite(expand(render(props).props.title));
});

test('2.29 dedicated file and directory actions translate labels and keep paths summaries and names', () => {
    const render = runtime(patch(source));
    for (const state of ['RUNNING', 'DONE']) {
        const title = render.dedicated.viewFile.renderer({ step: { absolutePathUri: 'Read' }, status: STATUS[state] }).props.title;
        assert.equal(title.props.prefix, state === 'RUNNING' ? '正在分析' : '已分析');
        assert.equal(title.props.content.props.fileUri, 'Read');
        assertDomDoesNotRewrite(expand(title));
        for (const summary of [undefined, 'Read']) {
            const task = render.dedicated.viewFile.renderer({ step: { absolutePathUri: 'task.md' }, status: STATUS[state], metadata: { toolSummary: summary } }).props.title;
            assert.equal(task.props.content, summary ?? (state === 'RUNNING' ? '正在分析任务日志' : '已分析任务日志'));
            assertDomDoesNotRewrite(expand(task));
        }
    }
    const directory = render.dedicated.listDirectory.renderer({ status: STATUS.DONE, step: { directoryPathUri: 'Read', results: [{ name: 'Read', isDir: false }] } });
    assert.equal(directory.props.title.props.prefix, '已分析');
    assertDomDoesNotRewrite(expand(directory.props.supplementaryView));
});

test('2.29 controlled title keeps tooltip progress custom title and repeated DOM observations unchanged', () => {
    const render = runtime(patch(source));
    const tree = expand(render.title({ __agToolCard: 1, __agPrefix: 1, prefix: '已运行', content: 'Read', tooltipText: 'Open', progressMessage: 'Read' }));
    let content;
    walk(tree, node => { if (node.props.title === 'Open') content = node; });
    assert.equal(content.props['data-ag-tool-card-raw-title'], 'true');
    assertDomDoesNotRewrite(tree);
    assertDomDoesNotRewrite(expand(render.title({ __agToolCard: 1, customTitle: 'Read' })));
    translateDomFixture({ sourceText: '', sourceTitle: '', exercise({ target, FakeElement, dispatch }) {
        const attrs = Object.fromEntries(Object.entries(content.props).filter(([key, value]) => key !== 'children' && typeof value === 'string'));
        const span = new FakeElement('SPAN', attrs);
        span.parentElement = span.parentNode = target;
        let stored = 'Read', writes = 0;
        const leaf = { nodeType: 3, parentElement: span, parentNode: span, get nodeValue() { return stored; }, set nodeValue(value) { writes++; stored = value; } };
        span.childNodes = [leaf];
        target.childNodes = [span];
        for (let i = 0; i < 3; i++) dispatch([{ type: 'childList', target, addedNodes: [span] }, { type: 'characterData', target: leaf }]);
        assert.equal(stored, 'Read');
        assert.equal(span.getAttribute('title'), 'Open');
        assert.equal(writes, 0);
    } });
});
