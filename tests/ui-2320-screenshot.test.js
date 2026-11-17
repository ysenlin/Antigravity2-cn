const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { catalogDisplay } = require('../lib/frontend-rules-2320.json');
const { translateTextNode } = require('./helpers/localization-fixtures');

const sourcePath = process.env.AG_FRONTEND_2320_SOURCE;
const description = 'Argon that may offload routine steps to Hydrogen. Same Argon-level quality, fewer tokens used.';
const translatedDescription = 'Argon 可将常规步骤交给 Hydrogen 处理，在保持 Argon 级别质量的同时减少 Token 用量。';
const disabledReason = '请先在主会话中发送消息，再开始附加提问';
const createElement = (type, props, ...children) => ({ type, props, children });
const patchedSource = () => patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
const contextWithHelper = extra => {
    const context = vm.createContext({ B: { createElement, Fragment: 'fragment' }, ...extra });
    vm.runInContext(buildFrontendTextSource(catalogDisplay), context);
    return context;
};

test('2.32.0 side question menu translates display fields and preserves native navigation', { skip: !sourcePath }, () => {
    const patched = patchedSource();
    const start = patched.indexOf('{type:"sideQuestionView",id:"side-question",title:');
    const end = patched.indexOf('];\nfunction F5c(', start);
    assert.ok(start >= 0 && end > start);
    const context = contextWithHelper({ nq: 'icon' });
    const item = vm.runInContext('(' + patched.slice(start, end) + ')', context);
    assert.equal(item.title, '附加提问');
    assert.equal(item.id, 'side-question');
    assert.equal(item.type, 'sideQuestionView');
    assert.equal(item.disabledReason({ paneConversationHasSteps: false }), disabledReason);
    assert.equal(item.disabledReason({ paneConversationHasSteps: true }), undefined);
    const calls = [];
    const treeId = { kind: 'cascadeId', cascadeId: 'keep-id' };
    item.onSelect({ treeId, logEvent: event => calls.push(event), openSidePanelTab: (...args) => calls.push(args) });
    assert.equal(calls[0], 'aux_new_tab_side_question_click');
    assert.equal(calls[1][0].type, 'sideQuestionView');
    assert.equal(calls[1][1], undefined);
    assert.equal(calls[1][2].treeId, treeId);
    assert.equal(calls[1][2].source, 'new_tab_card');
    calls.length = 0;
    item.onSelect({ treeId: { kind: 'other' }, logEvent: event => calls.push(event), openSidePanelTab: () => calls.push('opened') });
    assert.equal(calls.length, 0);
});

test('2.32.0 side question titles translate only built-in fallbacks', { skip: !sourcePath }, () => {
    const patched = patchedSource();
    const anchor = patched.indexOf('dataTestId:"side-question-tab-delete"');
    const start = patched.indexOf('accessibilityLabel:', anchor);
    const end = patched.indexOf(',backgroundTaskView:', start);
    assert.ok(anchor >= 0 && end > start);
    const context = contextWithHelper({ Ak: fn => fn({}), Xt: () => 'Environment  Custom  Argon' });
    const registry = vm.runInContext('({' + patched.slice(start, end) + ')', context);
    assert.equal(registry.accessibilityLabel, '附加提问');
    assert.equal(registry.getTabTitle({ type: 'sideQuestionView', sideQuestionView: {} }), '新建附加提问');
    assert.equal(registry.getTabTitle({ type: 'sideQuestionView', sideQuestionView: { cascadeId: 'child' } }), '附加提问');
    assert.equal(registry.selectLiveTitle({}, { type: 'sideQuestionView', sideQuestionView: { cascadeId: 'child', parentCascadeId: 'parent' } }, {}), 'Environment  Custom  Argon');
    const fallback = patched.slice(patched.indexOf('function zYc('), patched.indexOf('function AYc('));
    vm.runInContext(fallback, context);
    assert.equal(vm.runInContext('zYc("parent", "child")', context), 'Environment  Custom  Argon');
    context.Xt = () => undefined;
    assert.equal(vm.runInContext('zYc("parent", "child")', context), '附加提问');
    const headerEnd = patched.indexOf('};function O4c(');
    const headerStart = patched.lastIndexOf('B.createElement("span",{"data-testid":"side-question-tab-header-title",title:', headerEnd);
    assert.ok(headerStart >= 0 && headerEnd > headerStart);
    const header = vm.runInContext(patched.slice(headerStart, headerEnd), context);
    assert.equal(header.props.title, '新建附加提问');
    assert.equal(header.children[0], '新建附加提问');
});

test('2.32.0 environment submenu translates the heading without changing filter IDs or callbacks', { skip: !sourcePath }, () => {
    const patched = patchedSource();
    const anchor = patched.indexOf('"data-testid":"filter-option-plugins"');
    const start = patched.indexOf('B.createElement(iU,null,B.createElement(jU,null,', anchor);
    const end = patched.indexOf('P.label))))', start) + 'P.label))))'.length;
    assert.ok(anchor >= 0 && end > start);
    let selected;
    const context = contextWithHelper({ iU: 'group', jU: 'heading', eU: 'option', nq: 'icon', C: ['env:local'], m: id => { selected = id; } });
    const registry = patched.match(/KWc=(\[[^\n]+?\]),F6=/)[1];
    vm.runInContext('const KWc=' + registry, context);
    const options = vm.runInContext('KWc', context);
    assert.deepEqual([...options].map(option => [option.id, option.label]), [['env:local', '此计算机'], ['env:cloud', '远程']]);
    const group = vm.runInContext(patched.slice(start, end), context);
    assert.equal(group.children[0].children[0], '环境');
    for (const [index, option] of group.children[1].entries()) {
        assert.equal(option.props.key, options[index].id);
        assert.equal(option.props.checked, index === 0);
        assert.equal(option.children[0].props['data-testid'], 'filter-option-' + options[index].id);
        assert.equal(option.children[0].children[1], options[index].label);
        option.props.onCheckedChange();
        assert.equal(selected, options[index].id);
    }
});

test('2.32.0 model badge consumes the exact Argon explanation and preserves unknown descriptions and model identity', { skip: !sourcePath }, () => {
    const patched = patchedSource();
    const start = patched.indexOf('var q2=');
    const end = patched.indexOf(';var prc=', start);
    assert.ok(start >= 0 && end > start);
    const context = contextWithHelper({ eC: () => 'model-info', nq: 'icon', qz: 'tooltip' });
    vm.runInContext(patched.slice(start, end), context);
    const render = vm.runInContext('q2', context);
    const option = Object.freeze({ label: 'Orchestrator (Argon)', value: 'original-model-id', tagTitle: 'New', tagDescription: description });
    for (const iconOnly of [false, true]) {
        const tree = render({ option, iconOnly });
        assert.equal(tree.children[1].props.id, 'model-info');
        assert.equal(tree.children[1].children[0].children[0], translatedDescription);
    }
    assert.equal(option.label, 'Orchestrator (Argon)');
    assert.equal(option.value, 'original-model-id');
    for (const unknown of ['Custom  Argon / Hydrogen', description + ' Additional terms apply.']) {
        assert.equal(render({ option: { ...option, tagDescription: unknown } }).children[1].children[0].children[0], unknown);
    }
});

test('Argon model explanation uses the same exact dictionary in generated DOM fallback', () => {
    assert.equal(translateTextNode(description), translatedDescription);
    assert.equal(translateTextNode(description + ' Additional terms apply.'), description + ' Additional terms apply.');
});

test('2.32.0 review tab, staged changes, and find bar controls are fully localized', { skip: !sourcePath }, () => {
    const patched = patchedSource();

    // 1. Review Tab title
    assert.ok(patched.includes('accessibilityLabel:"审查",getTabTitle:()=>\n"审查"'));

    // 2. Trailing agent edits definition
    assert.ok(patched.includes('{id:"agent_edits",label:"智能体编辑",subtitle:"智能体在此会话中修改的文件"'));

    // 3. Staged changes and working directory classification
    assert.ok(patched.includes('case "workingDirectory":case "battleManifest":return"更改";case "agentEdits":return"智能体编辑";case "staged":return"已暂存的更改";case "branch":return"分支更改";'));
    assert.ok(patched.includes('title:"已暂存的更改",diffInfoMap:'));

    // 4. Find bar controls & tooltips
    assert.ok(patched.includes('"区分大小写 (Aa)"'));
    assert.ok(patched.includes('"全字匹配 (ab)"'));
    assert.ok(patched.includes('"使用正则表达式 (.*)"'));
    assert.ok(patched.includes('b===0?"无结果"'));
    assert.ok(patched.includes('"关闭 (Escape)"'));

    // 5. Image error
    assert.ok(patched.includes('d?.("处理图片失败")'));
});

test('2.32.0/2.32.2 Ws duration formatter formats seconds, minutes, hours and days into Chinese', { skip: !sourcePath }, () => {
    const patched = patchedSource();
    const anchor = 'Ws=a=>{a=Math.max(1,Math.floor(a/1E3));';
    const start = patched.indexOf(anchor);
    assert.ok(start >= 0, 'Ws function definition must be present');
    const end = patched.indexOf('};const JMa=', start) + 2;
    const wsCode = patched.slice(start, end);
    const context = vm.createContext({});
    vm.runInContext('var ' + wsCode, context);
    const Ws = context.Ws;
    assert.equal(typeof Ws, 'function');
    assert.equal(Ws(500), '1 秒');
    assert.equal(Ws(1000), '1 秒');
    assert.equal(Ws(59000), '59 秒');
    assert.equal(Ws(60000), '1 分钟');
    assert.equal(Ws(5 * 60 * 1000), '5 分钟');
    assert.equal(Ws(59 * 60 * 1000), '59 分钟');
    assert.equal(Ws(60 * 60 * 1000), '1 小时');
    assert.equal(Ws((60 + 30) * 60 * 1000), '1 小时 30 分钟');
    assert.equal(Ws(24 * 60 * 60 * 1000), '1 天 0 小时 0 分钟');
    assert.equal(Ws((25 * 60 + 15) * 60 * 1000), '1 天 1 小时 15 分钟');
});

test('2.32.0/2.32.2 model retry status and compacting state are routed through frontend text translation', { skip: !sourcePath }, () => {
    const patched = patchedSource();
    assert.ok(patched.includes('return __agFrontendText2290(f>0?`Model unavailable, retrying in ${f}s${a}`:`Model unavailable, retrying${a}`)'));
    assert.ok(patched.includes('"正在压缩":b??"正在运行"'));

    const context = vm.createContext({});
    vm.runInContext(buildFrontendTextSource(catalogDisplay) + '\n;globalThis.translate = __agFrontendText2290;', context);
    const tr = context.translate;
    assert.equal(tr('Model unavailable, retrying in 1s (attempt 1/9)'), '模型暂不可用，1 秒后重试（第 1/9 次）');
    assert.equal(tr('Model unavailable, retrying in 5s (attempt 2/5)'), '模型暂不可用，5 秒后重试（第 2/5 次）');
    assert.equal(tr('Model unavailable, retrying in 10s'), '模型暂不可用，10 秒后重试');
    assert.equal(tr('Model unavailable, retrying (attempt 1/9)'), '模型暂不可用，正在重试（第 1/9 次）');
    assert.equal(tr('Model unavailable, retrying'), '模型暂不可用，正在重试');
    assert.equal(tr('Model unavailable, retrying eventually'), 'Model unavailable, retrying eventually');
});
