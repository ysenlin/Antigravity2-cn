const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { getActivityHeader2290Replacements } = require('../lib/tool-card-headers-2290');
const { getToolCard2290Replacements } = require('../lib/tool-card-source-2290');
const { expand, text, assertDomDoesNotRewrite } = require('./helpers/tool-card-fixtures');
const { translateDomFixture } = require('./helpers/localization-fixtures');
const fixture = fs.readFileSync(path.join(__dirname, 'fixtures/tool-card-headers-2290.txt'), 'utf8');
const sections = Object.fromEntries([...fixture.matchAll(/^@@ (\w+)\n([\s\S]*?)(?=^@@ |$(?![\s\S]))/gm)].map(m => [m[1], m[2].trim()]));

function runtime(applyChanges = true) {
    let source = ['var ' + sections.duration + ';', sections.elapsed, sections.activity, sections.header, sections.transcript, sections.notification,
        sections.label, 'function sidebar(l){return ' + sections.sidebar + '}',
        sections.title, sections.renderInfo, sections.parts,
    ].join('\n');
    for (const [before, after] of applyChanges ? getActivityHeader2290Replacements() : []) {
        assert.equal(source.split(before).length - 1, 1);
        source = source.replace(before, () => after);
        assert.equal(source.includes(before), false);
    }
    for (const [before, after] of getToolCard2290Replacements()) if (source.includes(before)) source = source.replace(before, () => after);
    const context = { nU: a => a.hidden, mU: a => a.kind, iU: a => a.running,
        gDb: a => a[0]?.noun || '', Kf: a => a, M_: a => a.toolSummary,
        yg: () => false, uhc: a => a.opaque, Ag: a => a, xg: a => a.opaque,
        If: a => a.type, gU: 'shimmer', HZb: 'animation', s_: ({ text }) => text, dj: (...values) => values.join(' '),
        hk: () => new Map(), kt: [], lt: 'icon', KD: 'file', C1b: 'diff', y1b: 'agent',
        A: { createElement: (type, props, ...values) => {
            const children = values.flat(Infinity);
            return { type, props: { ...props, children }, children };
        } } };
    vm.runInNewContext(source + ';globalThis.result={Hhc,whc,vhc,LCb,Q6b,xhc,sidebar,t_,__agActivity2290Worked:typeof __agActivity2290Worked==="undefined"?null:__agActivity2290Worked};', context);
    return context.result;
}

test('2.29 activity headers are Chinese before DOM translation and retain source metadata', () => {
    const r = runtime();
    const steps = [{ metadata: { executionId: 'opaque', createdAt: { seconds: 0, nanos: 0 }, completedAt: { seconds: 660, nanos: 0 } } }];
    const original = JSON.stringify(steps);
    assert.equal(r.Hhc({ steps, effectiveShouldCollapse: true, content: 'payload' }).headerText, '已工作 11 分钟');
    assert.equal(JSON.stringify(steps), original);
    for (const [ms, expected] of [[1, '1 秒'], [3600000, '1 小时'], [90060000, '1 天 1 小时 1 分钟']]) {
        assert.equal(r.LCb({ durationMs: ms }), '已工作 ' + expected);
    }
    assert.equal(r.LCb({ active: true }), '正在工作');
    assert.equal(r.LCb({}), '已工作');
    assert.equal(r.sidebar({ lastModifiedAtMs: 660001, createdAtMs: 1 }), '已工作 11 分钟');
    assert.equal(r.__agActivity2290Worked('unknown 11m'), 'Worked for unknown 11m');
    const input = [{ kind: 'other', noun: 'files' }, { kind: 'terminal' }, { kind: 'edit', noun: 'files' }];
    const summary = r.whc({ steps: input, isRunning: false });
    assert.equal(summary, '已探索 文件, 已运行 命令, 已编辑 文件');
    const tree = r.xhc({ label: summary, lastStepIndex: 3 });
    assert.equal(tree.props.title, summary);
    assert.equal(tree.children[0].children[0].props.text, summary);
    let writes = 0;
    const dom = translateDomFixture({ sourceText: summary, sourceTitle: summary, inspectObservation: true,
        exercise({ textNode }) {
            let value = textNode.nodeValue;
            Object.defineProperty(textNode, 'nodeValue', { get: () => value, set: next => { writes++; value = next; } });
        } });
    assert.equal(dom.initialText, summary);
    assert.equal(dom.text, summary);
    assert.equal(writes, 0);
});

test('raw system titles stay opaque through the actual title component and DOM fallback', () => {
    const r = runtime();
    for (const eventType of ['unknown', 'agent_message', 'task_notification']) {
        for (const renderInfo of [
            { title: 'Read finished' },
            { title: 'Read finished', titlePrefix: 'Open' },
            { titleParts: [{ part: { case: 'text', value: 'Read' } }, { part: { case: 'text', value: 'finished' } }] },
            { title: 'Read completed' },
            { titlePrefix: 'Open', titleParts: [{ part: { case: 'text', value: 'Read finished' } }, { part: { case: 'badge', value: { label: 'Open', tooltip: 'Read' } } }] },
        ]) {
            const payload = { eventType, renderInfo }, saved = JSON.stringify(payload);
            assertDomDoesNotRewrite(expand(r.t_({ content: r.Q6b(payload) })));
            assert.equal(JSON.stringify(payload), saved);
        }
    }
    const rich = r.Q6b({ eventType: 'unknown', renderInfo: { titleParts: [
        { part: { case: 'text', value: 'Read finished' } },
        { part: { case: 'file', value: { uri: 'file:///Read', startLine: 7 } } },
    ] } });
    assert.equal(rich.props['data-ag-localization-skip'], undefined);
    const richTree = expand(rich);
    assert.equal(richTree.props.children[1].type, 'file');
    assert.equal(richTree.props.children[1].props.fileUri, 'file:///Read');
    // No metadata title: preserve the normal DOM route for fixed system UI labels.
    const fallback = r.Q6b({ eventType: 'goal_stop' });
    assert.equal(fallback, 'Goal Verification');
    assert.equal(translateDomFixture({ sourceText: fallback }).text, '目标验证');
});

test('every activity replacement is unique, non-overlapping and idempotently recognizable', () => {
    let source = fs.readFileSync(path.join(__dirname, 'fixtures/tool-card-headers-2290.txt'), 'utf8');
    const changes = getActivityHeader2290Replacements();
    for (const [before, after] of changes) {
        assert.equal(source.split(before).length - 1, 1);
        assert.equal(source.includes(after), false);
    }
    for (const [before, after] of changes) source = source.replace(before, () => after);
    for (const [before, after] of changes) {
        assert.equal(source.includes(before), false);
        assert.equal(source.split(after).length - 1, 1);
    }
    assert.equal(source.split('const __agActivity2290Labels=').length - 1, 1);
});

test('activity defaults localize without rewriting model summaries, errors or unknown nouns', () => {
    const r = runtime();
    assert.equal(r.whc({ steps: [], isRunning: false }), '完成');
    assert.equal(r.whc({ steps: [{ kind: 'other' }], isRunning: false }), '已探索');
    assert.equal(r.whc({ steps: [], isRunning: true }), '正在工作');
    assert.equal(r.whc({ steps: [{ type: 'plannerResponse' }], isRunning: true }), '正在思考');
    assert.equal(r.vhc({ kind: 'terminal' }), '正在运行命令');
    assert.equal(r.vhc({ kind: 'edit', noun: 'artifact' }), '正在编辑 交付件');
    assert.equal(r.vhc({ kind: 'other' }), '正在探索');
    const opaque = 'Explored files / C:\\Work  Space / Model-X';
    assert.equal(r.vhc({ metadata: { toolSummary: opaque } }), opaque);
    assert.equal(r.vhc({ opaque }), opaque);
    assert.equal(r.whc({ steps: [{ kind: 'other', noun: 'new_payload' }], isRunning: false }), 'Explored new_payload');
    assert.equal(r.whc({ steps: [{ kind: 'edit', noun: 'files', error: 'EACCES' }], isRunning: false }), '完成');
    for (const eventType of ['agent_message', 'unknown']) {
        const payload = { eventType, renderInfo: { title: '中文任务 finished' }, message: 'original payload' };
        const original = JSON.stringify(payload);
        assert.equal(text(expand(r.Q6b(payload))), '中文任务 finished');
        assert.equal(JSON.stringify(payload), original);
    }
});

test('sampled task completion suffix is Chinese in the first React tree and task names stay opaque', () => {
    const r = runtime();
    const original = runtime(false);
    for (const name of ['中文任务', 'Read', 'Open  file://C:/Work/Task']) {
        const payload = { eventType: 'task_notification', renderInfo: { title: name + ' finished', contentBlocks: [] }, message: 'Read finished' };
        const saved = JSON.stringify(payload), tree = r.Q6b(payload);
        assert.equal(tree.type, 'span');
        assert.equal(tree.props['data-ag-localization-skip'], '');
        assert.equal(tree.children[0], name + ' 已完成');
        assert.equal(JSON.stringify(payload), saved);
        let writes = 0;
        translateDomFixture({ sourceText: '', sourceTitle: '', exercise({ target, FakeElement, dispatch }) {
            const span = new FakeElement('SPAN', tree.props);
            assert.equal(span.getAttribute('title'), name + ' 已完成');
            span.parentElement = span.parentNode = target;
            let value = tree.children[0];
            const leaf = { nodeType: 3, parentElement: span, parentNode: span,
                get nodeValue() { return value; }, set nodeValue(next) { writes++; value = next; } };
            span.childNodes = [leaf];
            target.childNodes = [span];
            for (let i = 0; i < 3; i++) dispatch([{ type: 'childList', target, addedNodes: [span] }, { type: 'characterData', target: leaf }]);
            assert.equal(value, name + ' 已完成');
        } });
        assert.equal(writes, 0);
    }
    for (const payload of [
        { eventType: 'task_notification', renderInfo: { title: ' finished' } },
        { eventType: 'task_notification', renderInfo: { title: 'Read completed' } },
        { eventType: 'task_notification', renderInfo: { title: 'Read finished', titlePrefix: 'Custom' } },
        { eventType: 'task_notification', renderInfo: { title: 'Read finished', titleParts: [{ part: { case: 'text', value: 'opaque' } }] } },
        { eventType: 'task_notification', message: 'Read finished' },
        { eventType: 'agent_message', renderInfo: { title: 'Read finished' } },
        { eventType: 'unknown', renderInfo: { title: 'Read finished' } },
    ]) {
        assert.equal(text(expand(r.Q6b(payload))), text(expand(original.Q6b(payload))));
    }
});
