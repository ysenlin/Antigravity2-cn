const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const { translateTextNode, translateAttribute } = require('./helpers/localization-fixtures');

const officialPath = process.env.AG_FRONTEND_2340_SOURCE;

test('2.34.0 Business and More Plugins cards match the official descriptions shown in the marketplace', () => {
    const { catalogDisplay } = require('../lib/frontend-rules-2340.json');
    const catalog = vm.runInNewContext(buildFrontendTextSource(catalogDisplay) + '__agFrontendCatalog2290;');
    const marketplace = 'antigravity-plugins-partners';
    const cards = [
        ['levels-fyi', 'Levels.fyi', 'Real salaries and company levels from Levels.fyi: check if an offer is fair, compare offers, find jobs with pay shown and add your own salary.'],
        ['n8n-skills', 'n8n', 'Build, test, and manage n8n workflows and Agents through your instance MCP server. Use official skills for node setup, credentials, and debugging.'],
        ['descrybe-legal-engine', 'Descrybe Legal Engine', 'Research U.S. case law, statutes, regulations, and court rules. Find authorities, check quotations against opinions, and see how later courts cite a case.'],
        ['midpage', 'Midpage Legal Research', 'Research US case law, statutes, and regulations, plus live dockets from federal and state courts. A Midpage account is required.'],
    ];
    for (const [slug, displayName, description] of cards) {
        const item = { id: marketplace + '/plugin/' + slug, kind: { case: 'plugin' }, marketplace, displayName, description };
        assert.match(catalog.description(item, description), /\p{Script=Han}/u, displayName);
        assert.equal(catalog.description({ ...item, marketplace: 'custom' }, description), description);
    }
});

function frontend() {
    return patchFrontendSource2290(fs.readFileSync(officialPath, 'utf8'));
}

function between(source, first, last) {
    const from = source.indexOf(first);
    assert.ok(from >= 0, first);
    const to = source.indexOf(last, from + first.length);
    assert.ok(to >= 0, last);
    return source.slice(from, to);
}

function find(node, predicate) {
    if (node && predicate(node)) return node;
    if (Array.isArray(node)) {
        for (const item of node) {
            const found = find(item, predicate);
            if (found) return found;
        }
    }
    return node?.children ? find(node.children, predicate) : undefined;
}

test('2.34.0 shortcut search and display use the Cancel Generation translation',
    { skip: !officialPath }, () => {
        const source = frontend();
        assert.match(source, /cancelInvocation:\{label:"Cancel Generation"\}/);
        const page = between(source, 'function HUb(', ';const IUb=');
        assert.match(page, /__agFrontendText2290\(value\)\.toLowerCase\(\)\.includes\(ca\)/);
        const entry = vm.runInNewContext(buildFrontendTextSource()
            + '({' + between(page, 'commandId:V.commandId,label:', ',description:V.description') + '})',
        { V: { commandId: 'cancelInvocation', label: 'Cancel Generation' } });
        assert.equal(entry.commandId, 'cancelInvocation');
        assert.equal(entry.label, '取消生成');
        assert.equal(translateTextNode('Cancel Generation'), '取消生成');
        assert.equal(translateAttribute('Cancel Generation'), '取消生成');
    });

test('2.34.0 Orchestrator settings display effort labels and preserve model names and dispatch IDs',
    { skip: !officialPath }, () => {
        const E = { Fragment: 'fragment', createElement: (type, props, ...children) => ({ type, props, children }),
            useMemo: fn => fn() };
        const context = { E, F: { Model: { UNSPECIFIED: 0 } }, fL: () => 'v', dW: () => ({}), tSb: () => [],
            oSb: option => option, gW: () => undefined, hW: () => undefined, ISb: () => () => {},
            mSb: () => 'low', iW: (_, __, option) => option.effortLabel, OU: 'row', wW: 'menu',
            xW: 'trigger', Ew: 'icon', yW: 'popup', zW: 'option', GW: 'group', HW: 'group-trigger',
            BW: 'radio-group', CW: 'item' };
        vm.runInNewContext(buildFrontendTextSource()
            + between(frontend(), 'var JSb=', 'var LSb=')
            + 'globalThis.setting = KSb; globalThis.menu = JSb;', context);
        const option = { value: 71, name: 'Work Model High', effortLabel: 'Extra High' };
        const other = { value: 72, name: 'Another Model', effortLabel: 'Vendor MAX Ultra' };
        let selected;
        const tree = context.setting({ candidates: [option], defaultModel: undefined, value: option.value,
            onChange: id => { selected = id; }, testId: 'orchestrator-model' });
        const trigger = find(tree.props.rightElement, node => node.type === 'button');
        assert.ok(find(trigger, node => node.children?.includes('Work Model High')));
        assert.ok(find(trigger, node => node.children?.includes('超高')));
        const picker = find(tree.props.rightElement, node => typeof node.type === 'function');
        picker.props.onPick(other);
        assert.equal(selected, other.value);

        const menu = context.menu({ rows: [{ kind: 'family', groupKey: 'm',
            group: { base: 'Work Model High', efforts: ['xhigh', 'vendor'],
                byEffort: new Map([['xhigh', option], ['vendor', other]]) } }],
        selected: undefined, onPick: model => { selected = model.value; } });
        assert.ok(find(menu, node => node.props?.['data-model-base'] === 'Work Model High'));
        const high = find(menu, node => node.props?.['data-effort'] === 'xhigh');
        assert.equal(high.children[0], '超高');
        const vendor = find(menu, node => node.props?.['data-effort'] === 'vendor');
        assert.equal(vendor.children[0], 'Vendor MAX Ultra');
        const radio = find(menu, node => node.type === 'radio-group');
        radio.props.onValueChange('xhigh');
        assert.equal(selected, option.value);
    });

test('2.34.0 featured marketplace tile accessibility statuses preserve plugin names',
    { skip: !officialPath }, () => {
        const source = frontend();
        const status = vm.runInNewContext(buildFrontendTextSource()
            + between(source, 'function vcd(', 'function wcd(') + '\nvcd;', {
            qcd: value => value,
            M5: value => value.note,
        });
        assert.equal(status({ isReadyInstalled: true }), '，已安装');
        assert.equal(status({ isBlocked: true }), '，已受阻');
        assert.equal(status({ isDisabled: true }), '，已禁用');
        assert.equal(status({ processing: true }), '，正在安装');
        assert.equal(status({ isReadyInstalled: true, health: { note: 'Vendor MCP detail' } }),
            '，Vendor MCP detail');
        assert.equal(status({}), '');
        assert.match(between(source, 'function wcd(', 'function xcd('), /\$\{a\.readableTitle\}\$\{vcd\(a\)\}/);
    });

test('2.34.0 market sections and filters translate exact current or previously verified catalog fields',
    { skip: !officialPath }, () => {
        const { catalogDisplay } = require('../lib/frontend-rules-2340.json');
        const { groups, items } = catalogDisplay;
        const science = groups.find(group => group.id === 'science');
        assert.equal(science?.displayName, 'Science');
        assert.equal(science.description, 'Agent skills, databases, and interactive viewers for scientific research.');

        const source = frontend();
        const categories = [{ id: 'science', label: 'Science' }, { id: 'different', label: 'Science' }];
        const selected = [];
        const E = { createElement: (type, props, ...children) => ({ type, props, children }) };
        const context = { E, wW: 'menu', xW: 'trigger', BI: 'button', Ew: 'icon', Yi: () => '',
            yW: 'popup', EW: 'group', FW: 'heading', AW: 'option',
            Ybd: () => ({ categories }), C5: () => ({ logCategoryFilter() {} }) };
        const config = { id: 'science', label: 'Science' };
        const chips = between(source, 'id:"category",label:', ',removeLabel:');
        vm.runInNewContext(buildFrontendTextSource(catalogDisplay)
            + between(source, 'function Hcd(', 'const Icd=') + '\nglobalThis.market = Hcd;'
            + '\nglobalThis.catalog = __agFrontendCatalog2290;'
            + '\nglobalThis.chip = q => ({' + chips + '});', context);
        const menu = context.market({ category: null, onCategoryChange: value => selected.push(value) });
        const option = find(menu, node => node.props?.['data-testid'] === 'marketplace-category-option-science');
        assert.equal(option.children[0], '科学研究');
        assert.equal(context.chip(config).label, '科学研究');
        assert.equal(context.chip({ id: 'other', label: 'Science' }).label, 'Science');
        option.props.onCheckedChange(true);
        assert.strictEqual(selected[0], categories[0]);
        const fallback = find(menu, node => node.props?.['data-testid'] === 'marketplace-category-option-different');
        assert.equal(fallback.children[0], 'Science');

        const plugin = name => ({ ...items.find(item => item.id === 'antigravity-plugins-official/plugin/' + name),
            kind: { case: 'plugin' } });
        const shelf = { ...science, items: [plugin('science-overview')] };
        assert.equal(context.catalog.group(shelf, 'displayName'), '科学研究');
        assert.equal(context.catalog.group(shelf, 'description'), '用于科学研究的智能体技能、数据库和交互式查看器。');
        assert.equal(context.catalog.group({ ...shelf, id: 'different' }, 'displayName'), 'Science');
        assert.equal(context.catalog.group({ ...shelf, description: 'Unknown description' }, 'displayName'), 'Science');
        const workspace = groups.find(group => group.id === 'google-workspace');
        const previous = workspace.descriptionVariants[0];
        assert.equal(context.catalog.group({ ...workspace, description: previous, items: [plugin('gdocs')] }, 'description'),
            '连接到 Google Workspace，包括 Docs、Sheets、Slides、Drive 和 Calendar。');
    });
