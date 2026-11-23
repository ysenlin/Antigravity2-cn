const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const manifest = require('../lib/frontend-rules-2340.json');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');

const sourcePath = process.env.AG_FRONTEND_2340_SOURCE;
const modelName = 'Gemini 4 Neon';
const levels = [
    ['low', 'Low', '低'],
    ['medium', 'Medium', '中'],
    ['high', 'High', '高'],
    ['xhigh', 'Extra High', '超高'],
    ['max', 'Max', '最高'],
];
const labels = new Map(levels.map(([value, label]) => [value, label]));
const options = new Map(levels.map(([value, label]) =>
    [value, { value, label: modelName + ' (' + label + ')', modelId: 'gemini-neon-' + value }]));
const family = { base: modelName, efforts: [...options.keys()], byEffort: options };

const createElement = (type, props, ...children) => ({ type, props, children });
const react = { createElement, Fragment: 'fragment', forwardRef: fn => fn, useCallback: fn => fn, useMemo: fn => fn(), useId: () => 'model-id' };
const flatten = node => Array.isArray(node) ? node.flatMap(flatten) : [node, ...(node?.children ?? []).flatMap(flatten)];
const text = node => flatten(node).filter(value => typeof value === 'string').join('');
const extract = (source, start, end) => {
    const first = source.indexOf(start);
    const last = source.indexOf(end, first);
    assert.ok(first >= 0 && last > first, start);
    return source.slice(first, last);
};
const nativeSource = () => patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
const helperSource = () => buildFrontendTextSource(manifest.catalogDisplay);

test('2.34.0 uses 新 for model badges and 新建 for the New action', () => {
    const rule = manifest.rules.find(({ before }) => before.startsWith('var a3=({option:a,iconOnly:'));
    const { badge, translate } = vm.runInNewContext(helperSource() + rule.after
        + ';({badge:a3,translate:__agFrontendText2290})', { E: react, fL: () => 'id', Ew: 'icon', zI: 'tooltip' });
    const option = Object.freeze({ tagTitle: 'New', tagDescription: 'For most deep reasoning and complex problems' });
    const withTooltip = badge({ option });
    assert.equal(text(withTooltip.children[0]), '新');
    assert.equal(text(withTooltip.children[1]), '适合大多数深度推理和复杂问题');
    assert.equal(text(badge({ option: { tagTitle: 'New' } })), '新');
    assert.equal(text(badge({ option, iconOnly: true }).children[0]), '');
    assert.equal(text(badge({ option: { tagTitle: 'Vendor Preview' } })), 'Vendor Preview');
    assert.equal(translate('New'), '新建');
});

test('2.34.0 recognized effort labels use whole-label translation and preserve raw enum values', () => {
    const modelLabel = vm.runInNewContext(helperSource() + '\n__agFrontendText2290.modelLabel');
    for (const [, label, expected] of levels) {
        assert.equal(modelLabel(label, true), expected);
        assert.equal(modelLabel('(' + label + ')', true), '(' + expected + ')');
    }
    assert.equal(modelLabel(modelName + ' (Extra High)', 'model'), modelName + ' (超高)');
    assert.equal(modelLabel(modelName + '  Extra High', 'model'), modelName + '  超高');
    assert.equal(modelLabel('Custom Model (Extra High)'), 'Custom Model (Extra High)');
    assert.equal(modelLabel('Resource limit Max'), 'Resource limit Max');
    for (const value of ['Adaptive Extra High', 'Extra High soon', 'xhigh', 'max', 'Expert level']) {
        assert.equal(modelLabel(value, true), value);
    }
});

test('2.34.0 actual model menu localizes the row tail and effort options without changing selection',
    { skip: !sourcePath }, () => {
        const source = nativeSource();
        const site = extract(source, 'var D7c=({model:a})=>', ';var E7c=');
        const picked = [];
        const state = { setSelectedModel: model => picked.push(model), selectedModel: options.get('xhigh'), orchestratorPlanners: [] };
        const render = vm.runInNewContext(helperSource() + site + ';D7c', {
            E: react, Yi: () => '', l6: () => state,
            kW: () => false, hW: () => family, gW: () => family.base, mSb: () => 'xhigh',
            GJ: () => ({}), r7c: () => ({}), CJ: () => ({ contextWindow: { EffortRow: 'context-effort' } }),
            KUb: () => true, zcc: () => false, iW: value => labels.get(value), lW: /-(low|medium|high|xhigh|max)$/,
            a3: 'badge', GW: 'submenu', HW: 'trigger', yW: 'panel', zI: 'tooltip', Ew: 'icon', BW: 'choices', CW: 'choice', zW: 'item',
        });
        const model = options.get('xhigh');
        const main = render({ model });
        const trigger = flatten(main).find(node => node?.type === 'trigger');
        assert.equal(text(trigger), modelName + '超高');
        const choiceList = flatten(main).find(node => node?.type === 'choices');
        assert.equal(choiceList.props.value, 'xhigh');
        choiceList.props.onValueChange('xhigh');
        assert.equal(picked.at(-1), model);
        for (const [value, , expected] of levels) {
            const option = flatten(main).find(node => node?.props?.['data-effort'] === value);
            assert.equal(text(option), expected);
        }
        state.contextWindow = {};
        const contextual = flatten(render({ model })).find(node => node?.props?.['data-effort'] === 'xhigh');
        assert.equal(text(contextual), '超高');
    });

test('2.34.0 composer localizes the Orchestrator planner suffix and keeps unowned model names',
    { skip: !sourcePath }, () => {
        const source = nativeSource();
        const composer = extract(source, 'var x7c=E.forwardRef', ';x7c.displayName=');
        const planner = extract(source, 'function pSb(a,b)', 'function qSb(');
        const state = { selectedModel: { modelId: 'orchestrator', label: 'Orchestrator' }, orchestratorPlanners: [options.get('xhigh')] };
        let effortLabel = '(Extra High)';
        const render = vm.runInNewContext(helperSource() + planner + composer + ';x7c', {
            E: react, l6: () => state, kW: value => value?.modelId === 'orchestrator',
            r7c: () => ({ planner: 'xhigh' }), GJ: () => ({}), yP: () => null,
            zcc: () => false, Yi: () => '', LUb: () => null, nSb: model => ({ name: model.label }),
            lW: /-(low|medium|high|xhigh|max)$/, oSb: () => ({ name: modelName, effortLabel }), Ew: 'icon', zI: 'tooltip',
        });
        let view = render({ suppressShortcutTooltip: true });
        assert.equal(text(view), '编排器 ' + modelName + ' (超高)');
        assert.equal(view.props['aria-label'], '选择模型，当前：编排器 ' + modelName + ' (超高)');
        effortLabel = 'Extra High';
        assert.equal(text(render({ suppressShortcutTooltip: true })), '编排器 ' + modelName + ' 超高');
        effortLabel = 'Adaptive Extra High';
        assert.equal(text(render({ suppressShortcutTooltip: true })), '编排器 ' + modelName + ' Adaptive Extra High');
        state.selectedModel = { label: 'Custom  Model (Extra High)', modelId: 'custom-xhigh', isCustom: true };
        assert.equal(text(render({ suppressShortcutTooltip: true })), 'Custom  Model (Extra High)');
    });

test('2.34.0 Orchestrator flat options localize an owned effort suffix and keep exact selection values',
    { skip: !sourcePath }, () => {
        const site = extract(nativeSource(), 'var JSb=({rows:', ';var KSb=');
        const menu = vm.runInNewContext(helperSource() + site + ';JSb', {
            E: react, ISb: () => () => {}, gW: () => undefined, hW: () => undefined,
            lW: /-(low|medium|high|xhigh|max)$/, zW: 'item',
        });
        const chosen = options.get('xhigh');
        const custom = { ...chosen, value: 'custom', label: 'Custom Model (Extra High)', isCustom: true };
        let picked;
        const rows = [chosen, custom].map(option => ({ kind: 'model', option }));
        const view = menu({ rows, onPick: option => { picked = option; } });
        const [owned, unowned] = view.children[0];
        assert.equal(text(owned), modelName + ' (超高)');
        assert.equal(owned.props['data-model-label'], chosen.label);
        assert.equal(text(unowned), custom.label);
        owned.props.onClick();
        assert.equal(picked, chosen);
    });
