const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runtime, patchExcerpt, expand, text, walk, assertDomDoesNotRewrite } = require('./helpers/tool-card-fixtures');
const { translateDomFixture } = require('./helpers/localization-fixtures');
const source = fs.readFileSync(path.join(__dirname, 'fixtures/tool-card-checkpoint-source.txt'), 'utf8').replace(/\r\n/g, '\n');
const titleSource = fs.readFileSync(path.join(__dirname, 'fixtures/tool-card-source.txt'), 'utf8').replace(/\r\n/g, '\n').split('const toolCardRegistry=')[0];

test('checkpoint raw markdown wrappers preserve Run/Cancel/technical whitespace and official copy callbacks', () => {
    const copied = [], modes = [];
    const code = '  Run\r\nCancel\nD:\\中文 路径\\Read  \n';
    assert.equal(translateDomFixture({ targetAttributes: { className: 'text-sm' }, sourceText: 'Cancel' }).text, '取消', 'unmarked raw markdown can be mistaken for a UI label');
    let header;
    const node = (type, children, props = {}) => ({ type, props: { ...props, children } });
    const markdown = () => node('div', [node('p', ['Run']), node('p', ['Cancel']), node('pre', [code]), header]);
    const app = runtime(patchExcerpt(titleSource + source), {
        bC: () => ({ renderers: { markdown } }), lD: value => copied.push(value), setTimeout: () => {},
    });
    header = expand(app.markdownHeader({ language: 'text', codeSnippet: code, previewMode: 'raw', onPreviewModeChange: mode => modes.push(mode) }));
    const buttons = [];
    walk(header, value => { if (value.type === 'button') buttons.push(value); });
    const copy = buttons.find(value => value.props['aria-label'] === '复制代码');
    assert.ok(copy);
    copy.props.onClick();
    assert.deepEqual(copied, [code]);
    assert.ok(text(header).includes('复制代码'));
    const toggle = [];
    walk(header, value => { if (value.props['data-testid'] === 'code-block-preview-toggle') toggle.push(value); });
    toggle[0].props.onValueChange('preview');
    toggle[0].props.onValueChange('unknown');
    assert.deepEqual(modes, ['preview']);
    const step = { checkpointIndex: 3, userIntent: 'Run', sessionSummary: 'Cancel', codeChangeSummary: code };
    const before = JSON.stringify(step);
    const result = expand(app.registry.checkpoint.renderer({ step, debugMode: true }));
    assert.equal(JSON.stringify(step), before);
    const wrappers = [];
    walk(result, value => { if (value.props['data-ag-localization-skip'] === '' && value.props.className === 'text-sm') wrappers.push(value); });
    assert.equal(wrappers.length, 3);
    for (const wrapper of wrappers) {
        assert.ok(text(wrapper).includes('Cancel'));
        assert.ok(text(wrapper).includes(code));
        assertDomDoesNotRewrite(wrapper);
    }
});
