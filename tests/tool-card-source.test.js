const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const { OFFICIAL_FRONTEND_SHA256, OFFICIAL_FRONTEND_2290_SHA256 } = require('../lib/tool-card-archive');
const { patchToolCardSource, TOOL_CARD_SOURCE_MARKER } = require('../lib/tool-card-source');
const { translateDomFixture } = require('./helpers/localization-fixtures');
const rows = require('./fixtures/tool-card-states');
const source = fs.readFileSync(path.join(__dirname, 'fixtures/tool-card-source.txt'), 'utf8').replace(/\r\n/g, '\n');
const { patchExcerpt, runtime, expand, text, walk, assertDomDoesNotRewrite } = require('./helpers/tool-card-fixtures');

test('source entry rejects incomplete excerpts while original renderer excerpts remain executable', () => {
    const patched = patchExcerpt(source);
    assert.equal(source.includes(TOOL_CARD_SOURCE_MARKER), false);
    assert.equal(patched.split(TOOL_CARD_SOURCE_MARKER).length - 1, 1);
    new vm.Script(patched);
    assert.throws(() => patchToolCardSource(source), /anchors/);
    assert.throws(() => patchToolCardSource(patched), /anchors/);
    assert.throws(() => patchToolCardSource(null), /must be a string/);
    assert.throws(() => patchToolCardSource(source.replace('Moving Mouse in Browser', 'Moving pointer')), /anchors/);
    assert.throws(() => patchToolCardSource(source + source), /anchors/);
    assert.throws(() => patchToolCardSource(source + '(wZ,{prefix:"Run",tooltipText:h'), /anchors/);
    assert.throws(() => patchToolCardSource(patched.replace('已在浏览器中移动鼠标', 'Moved Mouse in Browser')), /anchors/);
    const originalRuntime = runtime(source), patchedRuntime = runtime(patched);
    assert.equal(JSON.stringify(patchedRuntime.untouched), JSON.stringify(originalRuntime.untouched));
});

test('unowned title calls stay unchanged; source-owned command states use complete templates', () => {
    const original = runtime(source), patched = runtime(patchExcerpt(source));
    for (const props of [
        { prefix: 'Run', content: 'Moving Mouse in Browser', tooltipText: 'Read' },
        { customTitle: 'Read' },
        { customTitle: { type: 'button', props: { children: ['Open'] } } },
        { prefix: 'Unknown', content: { type: 'button', props: { children: ['Open'] } }, progressMessage: 'Read' },
    ]) assert.equal(JSON.stringify(expand(patched.title(props))), JSON.stringify(expand(original.title(props))));
    for (const waitDurationSeconds of [0, 7]) {
        const input = { step: { waitDurationSeconds }, status: 'RUNNING' };
        assert.equal(text(expand(patched.registry.commandStatus.renderer(input).props.title)), waitDurationSeconds ? '正在等待命令完成（最多 7 秒）' : '正在检查命令状态');
    }
    const input = { step: { userRejected: true, commandLine: 'Read' }, status: 'ERROR' };
    assert.equal(text(expand(patched.registry.runCommand.renderer(input).props.title)), text(expand(original.registry.runCommand.renderer(input).props.title)).replace('Rejected', '已拒绝'));
});

test('actual frozen renderer excerpts route all 21 states and preserve raw title data', () => {
    const original = runtime(source), patched = runtime(patchExcerpt(source));
    for (const row of rows) {
        const input = { step: row.step, status: row.state, metadata: row.meta };
        const before = JSON.stringify(input);
        const rawTitle = expand(original.registry[row.tool].renderer(input).props.title);
        const title = expand(patched.registry[row.tool].renderer(input).props.title);
        assert.equal(JSON.stringify(input), before);
        assert.equal(text(title), row.en ? text(rawTitle).replace(row.en, row.zh) : text(rawTitle), row.tool + '/' + row.state);
        const rawAttributes = [], attributes = [];
        walk(rawTitle, node => { if (node.props.title !== undefined) rawAttributes.push(node.props.title); });
        walk(title, node => { if (node.props.title !== undefined) attributes.push(node.props.title); });
        assert.deepEqual(attributes, rawAttributes.map(value => row.field === 'content' ? row.zh : value));
        assert.equal(title.props['data-ag-localization-skip'], undefined, 'whole title is never skipped');
        assertDomDoesNotRewrite(title);
    }
});

test('raw title attribute gate preserves only title while mixed JSX controls still translate', () => {
    const { title: render } = runtime(patchExcerpt(source));
    const tree = expand(render({ __agToolCard: 1, tooltipText: 'Read', content: { type: 'button', props: { children: ['Open'] } } }));
    const content = tree.props.children[1];
    assert.equal(content.props['data-ag-tool-card-raw-title'], 'true');
    assert.equal(content.props['data-ag-localization-skip'], undefined);
    const result = translateDomFixture({ sourceText: 'Open', sourceTitle: 'Read',
        targetAttributes: { 'data-ag-tool-card-raw-title': 'true', 'aria-label': 'Open' },
        exercise({ target }) { assert.equal(target.getAttribute('aria-label'), '打开'); } });
    assert.equal(result.title, 'Read');
    assert.equal(result.text, '打开');
    for (const marker of [undefined, '', 'false', 'TRUE']) {
        assert.notEqual(translateDomFixture({ sourceTitle: 'Read', targetAttributes: marker === undefined ? {} : { 'data-ag-tool-card-raw-title': marker } }).title, 'Read');
    }
    const labelOnly = translateDomFixture({ sourceText: 'Open', sourceTitle: 'Read',
        targetAttributes: { 'data-ag-tool-card-raw-label': 'true', 'aria-label': 'Read' },
        exercise({ target }) { assert.equal(target.getAttribute('aria-label'), 'Read'); } });
    assert.equal(labelOnly.text, '打开');
    assert.notEqual(labelOnly.title, 'Read', 'raw aria-label does not exempt title or children');
});

test('optional frozen complete source parses and patches idempotently', { skip: !process.env.AG_TOOL_CARD_FROZEN_SOURCE }, () => {
    const bytes = fs.readFileSync(process.env.AG_TOOL_CARD_FROZEN_SOURCE);
    const inflated = process.env.AG_TOOL_CARD_FROZEN_SOURCE.endsWith('.gz') ? require('node:zlib').gunzipSync(bytes) : bytes;
    const hash = createHash('sha256').update(inflated).digest('hex');
    const changes = hash === OFFICIAL_FRONTEND_2290_SHA256 ? [
        ...require('../lib/tool-card-source-2290').getToolCard2290Replacements(),
        ...require('../lib/tool-card-headers-2290').getActivityHeader2290Replacements(),
    ] : undefined;
    assert.ok([OFFICIAL_FRONTEND_SHA256, OFFICIAL_FRONTEND_2290_SHA256].includes(hash), 'complete source is a frozen official frontend');
    const full = inflated.toString();
    const patch = value => patchToolCardSource(value, changes);
    const patched = patch(full);
    new vm.Script(patched);
    assert.equal(patch(patched), patched);
    const probe = changes ? 'function H1b(a)' : 'Moving Mouse in Browser';
    assert.throws(() => patch(full.replace(probe, probe + 'Changed')), /anchors/);
    assert.throws(() => patch(full + full), /anchors/);
    assert.throws(() => patch(patched.replace(TOOL_CARD_SOURCE_MARKER, TOOL_CARD_SOURCE_MARKER + 'Changed')), /anchors/);
});
