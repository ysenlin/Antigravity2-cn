const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fixtures = require('./fixtures/frontend-errors-2290.json');
const manifest = require('../lib/frontend-rules-2290.json');
const { buildFrontendTextSource } = require('../lib/frontend-text');

const A = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useMemo: fn => fn(), useCallback: fn => fn, useState: () => [true, () => {}],
};
const text = node => node == null ? '' : Array.isArray(node) ? node.map(text).join('')
    : typeof node === 'object' ? node.children.map(text).join('') : String(node);
function consumer(id, context) {
    const fixture = fixtures.find(row => row.id === id);
    let source = fixture.source;
    for (const rule of manifest.rules.filter(row => row.start >= fixture.start && row.start < fixture.start + source.length).reverse()) {
        const offset = rule.start - fixture.start;
        assert.equal(source.slice(offset, offset + rule.before.length), rule.before);
        source = source.slice(0, offset) + rule.after + source.slice(offset + rule.before.length);
    }
    return vm.runInNewContext(buildFrontendTextSource() + ';(' + source + ')', { A, ...context });
}

test('actual error banner translates its config title and retry labels without changing callbacks or debug data', () => {
    const sent = [], copied = [];
    const render = consumer('prc', { uA: value => copied.push(value) });
    const options = { notificationId: 'notice', trajectoryId: 'trajectory', cascadeId: 'cascade',
        errorDetails: { fullError: 'RAW_ERROR C:\\Work\\Read', shortError: 'raw' },
        sendMessage: value => sent.push(value) };
    for (const kind of ['generic', 'retryable']) {
        const banner = render({ kind }, options);
        assert.equal(banner.title, '智能体因错误而终止');
        assert.equal(banner.primaryAction.label, '重试');
        assert.equal(banner.secondaryAction.label, '复制调试信息');
        assert.equal(banner.id, 'notice');
        banner.primaryAction.onClick();
        assert.equal(JSON.stringify(sent.at(-1)), '{"type":7,"cascadeId":"cascade"}');
        banner.secondaryAction.onClick();
        assert.equal(copied.at(-1), 'Trajectory ID: trajectory\nError: RAW_ERROR C:\\Work\\Read');
    }
    const customMessage = 'Unknown server error: Read C:\\Work\\Retry';
    assert.equal(text(render({ kind: 'generic', customMessage }, options).message), customMessage);
    assert.equal(render({ kind: 'retryable', customMessage }, options).message, customMessage);
    assert.equal(render({ kind: 'unknown' }, options), undefined);
});

test('actual error step translates plain and structured display text while retaining identifiers and raw details', () => {
    const render = consumer('EZb', {
        ND: () => ({}), vC: () => ({ customLinks: {} }), hk: () => ({ get: () => false }),
        Gp: error => ({ userErrorMessage: error.userErrorMessage, errorCodePrefix: error.prefix || '',
            errorParts: error.parts, isBenign: false }),
        K: { CortexStepStatus: { INVALID: 9 }, CortexStepType: { ERROR_MESSAGE: 7 } },
        DZb: () => '错误', hU: () => false, e_: 'step', t_: 'title', vZb: 'message', PQ: 'details', KD: 'uri',
    });
    for (const parts of [undefined, [{ part: { case: 'text', value: 'Agent execution terminated due to error.' } }]]) {
        const error = { userErrorMessage: 'Agent execution terminated due to error.', parts, errorId: 'error-id', fullError: 'RAW_ERROR' };
        const saved = JSON.stringify(error);
        const tree = render({ step: { status: 1, type: 1 }, errorDetails: error });
        assert.equal(text(tree.props.title.props.content), '智能体执行因错误而终止。');
        assert.equal(text(tree.props.supplementaryView.children[0].props.text), '智能体执行因错误而终止。');
        assert.equal(text(tree.props.stepDisplayElement), '错误 ID：error-id');
        assert.equal(tree.props.error, error);
        assert.equal(JSON.stringify(error), saved);
    }
    const raw = 'Agent execution terminated due to error.';
    const tree = render({ step: { status: 1, type: 1 }, errorDetails: { prefix: 'FAILED_PRECONDITION: ',
        userErrorMessage: 'Unknown backend response C:\\Work\\Read', fullError: raw,
        parts: [{ part: { case: 'codeText', value: raw } }, { part: { case: 'fileUri', value: 'file:///C:/Work/Read' } }] }, debugMode: true });
    assert.equal(text(tree.props.title.props.content), 'FAILED_PRECONDITION: ' + raw);
    assert.equal(tree.props.title.props.content.children[1][1].props.fileUri, 'file:///C:/Work/Read');
    assert.equal(text(tree.props.supplementaryView.children[2]), raw);
    const unknown = 'Unknown backend response C:\\Work\\Read';
    const fallback = render({ step: { status: 1, type: 1 }, errorDetails: { userErrorMessage: unknown, prefix: 'FAILED_PRECONDITION: ' } });
    assert.equal(text(fallback.props.title.props.content), 'FAILED_PRECONDITION: ' + unknown);
});
