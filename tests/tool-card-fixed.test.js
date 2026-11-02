const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { patchExcerpt, runtime, expand, text, assertDomDoesNotRewrite } = require('./helpers/tool-card-fixtures');
const { getFixedToolCardReplacements } = require('../lib/tool-card-fixed');
const source = fs.readFileSync(path.join(__dirname, 'fixtures/tool-card-fixed-source.txt'), 'utf8').replace(/\r\n/g, '\n');
const patched = runtime(patchExcerpt(source));
const raw = 'Moving Mouse in Browser';

test('official fixed renderer title states preserve same-word payloads before and after DOM fallback', () => {
    const cases = [
        ['blazeTestTargets', { args: { targets: [raw] }, reply: { succeeded: true } }, '正在测试' + raw, '已测试' + raw],
        ['buildCleaner', { args: { workspacePaths: [raw] } }, 'Build Cleaner 正在运行于' + raw, 'Build Cleaner 已完成' + raw],
        ['moma', { args: { query: raw } }, '正在 Moma 中搜索"' + raw + '"', '已在 Moma 中搜索"' + raw + '"'],
        ['retrieveContent', { args: { uri: [raw] } }, '正在分析' + raw, '已分析' + raw],
        ['sendCommandInput', { input: raw }, '正在向命令发送输入', '已向命令发送输入'],
        ['readTerminal', { name: raw }, '正在读取终端： ' + raw, '已读取终端： ' + raw],
        ['readResource', { uri: raw, contents: [] }, ' 读取资源：' + raw, ' 读取资源：' + raw],
        ['listResources', { serverName: raw, resources: [{ name: 'Read', description: raw }] }, '资源列表：' + raw, '资源列表：' + raw],
        ['editNotebook', { args: {} }, '正在编辑未知笔记本', '已编辑未知笔记本'],
        ['readNotebook', { args: {} }, '正在读取笔记本', '已读取笔记本'],
        ['generateImage', { modelName: 'Known', generatedMedia: { uri: 'Read' } }, '新正在使用 Read 生成 🍌', '新已使用 Read 生成 🍌'],
    ];
    for (const [tool, step, active, done] of cases) {
        for (const [status, expected] of [['RUNNING', active], ['DONE', done]]) {
            const input = { step, status };
            const before = JSON.stringify(input);
            const result = patched.registry[tool].renderer(input);
            const card = result.props.title ? result : result.props.children.find(node => node?.props?.title);
            const title = expand(card.props.title);
            assert.equal(text(title), expected, tool + '/' + status);
            assert.equal(JSON.stringify(input), before);
            assertDomDoesNotRewrite(title);
        }
    }
});

test('official failed and rejected states distinguish status UI from raw error and input data', () => {
    for (const [tool, input, expected] of [
        ['blazeTestTargets', { step: { args: { targets: ['Read'] }, reply: { succeeded: false } }, status: 'DONE' }, '测试失败Read'],
        ['editNotebook', { step: { args: {} }, status: 'ERROR', error: { userErrorMessage: 'Read' } }, '编辑失败未知笔记本'],
        ['readNotebook', { step: { args: {} }, status: 'ERROR', error: { shortError: 'Cancel' } }, '读取失败笔记本'],
        ['sendCommandInput', { step: { terminate: true, input: 'Read', userRejected: true }, status: 'ERROR' }, '已拒绝向命令发送终止请求'],
        ['sendCommandInput', { step: { terminate: true, input: 'Cancel' }, status: 'WAITING' }, '建议向命令发送终止请求'],
        ['sendCommandInput', { step: { terminate: true, input: 'Run' }, status: 'ERROR' }, '向命令发送终止请求时出错'],
    ]) {
        const before = JSON.stringify(input);
        const title = expand(patched.registry[tool].renderer(input).props.title);
        assert.equal(text(title), expected);
        assert.equal(JSON.stringify(input), before);
        assertDomDoesNotRewrite(title);
    }
});

test('official webpage titles and tooltips preserve English query, page title and summary leaves', () => {
    for (const [tool, step, expected] of [
        ['searchWeb', { query: raw, domain: 'Read', searchType: 'IMAGE' }, '正在搜索'],
        ['readUrlContent', { url: 'https://Read.example/', webDocument: { title: raw, summary: 'Read', chunks: [] } }, '正在读取页面'],
        ['viewContentChunk', { croppedItem: { title: raw, chunks: [{ chunkType: { case: 'text', value: 'Read' } }] }, position: 7 }, '正在分析内容'],
    ]) {
        const input = { step, status: 'RUNNING' }, before = JSON.stringify(input);
        const title = expand(patched.registry[tool].renderer(input).props.title);
        assert.ok(text(title).startsWith(expected), tool);
        assert.ok(text(title).includes(raw), tool);
        assert.equal(JSON.stringify(input), before);
        assertDomDoesNotRewrite(title);
    }
});

test('official resource raw names and descriptions stay unchanged while empty and count UI is Chinese', () => {
    const result = patched.registry.listResources.renderer({ status: 'DONE', step: { serverName: 'Read', resources: [{ name: 'Read', description: raw, uri: 'Read' }] } });
    const content = expand(result.props.supplementaryView);
    assert.ok(text(content).includes('Read'));
    assert.ok(text(content).includes(raw));
    assertDomDoesNotRewrite(content);
    assert.equal(text(expand(result.props.cta)), '1 项结果');
});

test('explicit Task Log summary wins over the same UI phrase and internal result titles stay raw', () => {
    for (const summary of ['Analyzing Task Log', 'Read', 'Moving Mouse in Browser']) {
        const title = expand(patched.registry.viewFile.renderer({ status: 'WAITING', step: { absolutePathUri: 'task.md' }, metadata: { toolSummary: summary } }).props.title);
        assert.equal(text(title), summary);
        assertDomDoesNotRewrite(title);
    }
    const automatic = expand(patched.registry.viewFile.renderer({ status: 'WAITING', step: { absolutePathUri: 'task.md' } }).props.title);
    assert.equal(text(automatic), '正在分析任务日志');
    const result = patched.registry.internalSearch.renderer({ status: 'DONE', step: { query: 'Read', results: [{ title: 'Cancel', url: 'https://example.invalid/Read' }] } });
    assertDomDoesNotRewrite(expand(result.props.title));
    assertDomDoesNotRewrite(expand(result.props.supplementaryView));
});

test('compiled action helper keeps protocol cases and unknown action fallback', () => {
    const [, after] = getFixedToolCardReplacements().find(([before]) => before.startsWith('SMb='));
    const context = { QY: x => x === 'RUNNING', J: { CortexStepStatus: { CANCELED: 'CANCELED' } }, FB: () => false };
    vm.runInNewContext(after, context);
    for (const [kind, active, done] of [['command', '正在编辑', '已编辑'], ['createFile', '正在创建', '已创建'], ['deleteFile', '正在删除', '已删除']]) {
        assert.equal(context.SMb({ spec: { case: kind } }, 'RUNNING'), active);
        assert.equal(context.SMb({ spec: { case: kind } }, 'DONE'), done);
    }
    assert.equal(context.SMb({ spec: { case: 'Editing' } }, 'RUNNING'), '');
});
