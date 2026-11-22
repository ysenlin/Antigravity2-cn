const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const vm = require('node:vm');
const manifest = require('../lib/frontend-rules-2340.json');
const { translateTextNode, translateAttribute } = require('./helpers/localization-fixtures');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');

const inputSha256 = 'd52ce739c15044c02a32e1b9df62bfe39dd8164c70a2ab783540e6ed5e070251';
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
const sourcePath = process.env.AG_FRONTEND_2340_SOURCE;
const ruleFor = needle => {
    const rules = manifest.rules.filter(({ before }) => before.includes(needle));
    assert.equal(rules.length, 1, needle);
    return rules[0].after;
};

test('2.34.0 Native rules freeze the helper and ordered replacements', () => {
    assert.equal(manifest.inputSha256, inputSha256);
    assert.equal(sha256(buildFrontendTextSource(manifest.catalogDisplay)), manifest.helperSha256);
    let end = 0;
    for (const { start, before, after } of manifest.rules) {
        assert.ok(Number.isSafeInteger(start) && start >= end);
        assert.ok(before.length > 0);
        assert.notEqual(before, after);
        end = start + before.length;
    }
});

test('2.34.0 official front end builds through the Native entry and rejects source drift',
    { skip: !sourcePath }, () => {
        const source = fs.readFileSync(sourcePath, 'utf8');
        assert.equal(sha256(source), inputSha256);
        const output = patchFrontendSource2290(source);
        assert.equal(sha256(output), manifest.outputSha256);
        assert.equal(patchFrontendSource2290(output), output);
        assert.throws(() => patchFrontendSource2290(source + ' '), /identity/);
        new vm.Script(output);
    });

test('2.34.0 localizes the permissions note from the actual project scope and retains the link action', () => {
    const note = ruleFor('"Also includes"," "');
    const onOpen = () => {};
    const run = projectId => vm.runInNewContext('var ' + note + ');wd', {
        C: projectId, E: { Fragment: 'fragment', createElement: (type, props, ...children) => ({ type, props, children }) },
        Nb: onOpen,
    });
    const standalone = run('outside-of-project');
    assert.equal(standalone.children[0], '处理这些会话时，还会应用');
    assert.equal(standalone.children[1].props.onClick, onOpen);
    assert.equal(standalone.children[1].children[0], '全局权限');
    assert.equal(run('project-1').children[0], '处理此项目时，还会应用');
});

test('2.34.0 model selection aria label preserves the model name, modifiers and tier', () => {
    const expression = ruleFor('Select model, current:');
    const run = (H, I, N) => vm.runInNewContext(expression, { D: 'Custom  Model', H, I, N });
    assert.equal(run('High', 'Custom Exact', ' · Standard'), '选择模型，当前：Custom  Model High Custom Exact · Standard');
    assert.equal(run('', null, ''), '选择模型，当前：Custom  Model');
});

test('2.34.0 history status uses the same bounded templates for accessibility and visible text', () => {
    const helper = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n__agFrontendText2290');
    for (const [template, variable, count, input, expected] of [
        ['No messages in last ${k} steps \\u2014 load older', 'k', 1, 'No messages in last 1 steps — load older', '最近 1 步中没有消息，加载更早的消息'],
        ['No messages in last ${k} steps, load older', 'k', 35, 'No messages in last 35 steps, load older', '最近 35 步中没有消息，加载更早的消息'],
        ['No messages in last ${k} steps \\u00b7 Load more', 'k', 12, 'No messages in last 12 steps · Load more', '最近 12 步中没有消息 · 加载更多'],
        ['No visible messages in last ${Z} steps.', 'Z', 45,
            'No visible messages in last 45 steps. Activate Load older messages to continue.',
            '最近 45 步中没有可见消息。选择“加载更早的消息”以继续。'],
    ]) {
        assert.equal(vm.runInNewContext(ruleFor(template), { [variable]: count, __agFrontendText2290: helper }), expected);
        assert.equal(translateTextNode(input), expected);
        assert.equal(translateAttribute(input), expected);
    }
    const unknown = 'No messages in last 2 steps, load something else';
    assert.equal(helper(unknown), unknown);
    assert.equal(translateTextNode(unknown), unknown);
});

test('2.34.0 chat send menu retains the configured primary accelerator and action choice', () => {
    const menu = ruleFor('accelerator:M?"CmdOrCtrl+Enter":"Enter"');
    for (const [O, M, label, accelerator] of [
        [true, false, '发送消息', 'Enter'],
        [false, true, '排队消息', 'CmdOrCtrl+Enter'],
    ]) {
        const item = vm.runInNewContext('({' + menu + '})', { O, M });
        assert.equal(item.label, label);
        assert.equal(item.accelerator, accelerator);
    }
});

test('2.34.0 migrated card, slash command and retry consumers use the current renderer bindings', () => {
    const helper = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n__agFrontendText2290');
    const question = ruleFor('a.length," question",a.length===1');
    const render = { createElement: (type, props, ...children) => children.join('') };
    for (const length of [1, 3]) {
        assert.equal(vm.runInNewContext(question, { E: render, a: { length }, __agFrontendText2290: helper }), length + ' 个问题');
    }
    const command = ruleFor('v=n?oHb(n.text,k?.description):');
    const runCommand = (type, text) => vm.runInNewContext('(' + command.slice(2) + 'null)', {
        a: { item: { scopeItem: { case: 'slashCommand', value: { info: { type } } } } },
        F: { SlashCommandType: { SYSTEM: 1, SKILL: 2 } }, n: { text }, k: { description: [1, 2] },
        oHb: (value, ranges) => ({ value, ranges }),
        __agFrontendText2290: value => value === 'Search the web' ? '搜索网络' : value,
    });
    assert.deepEqual(runCommand(1, 'Search the web'), { value: '搜索网络', ranges: undefined });
    assert.deepEqual(runCommand(2, 'Search the web'), { value: 'Search the web', ranges: [1, 2] });
    assert.deepEqual(runCommand(1, 'Custom  /tmp/Exact'), { value: 'Custom  /tmp/Exact', ranges: [1, 2] });

    const retry = vm.runInNewContext('function retry(a,b,c){' + ruleFor('if(a?.status.case==="modelRequest")') + ';retry', {
        __agFrontendText2290: helper,
    });
    const status = { status: { case: 'modelRequest', value: { attempt: 2, maxAttempts: 5 } } };
    assert.equal(retry(status, 6000, 1000), '模型暂不可用，5 秒后重试（第 2/5 次）');
    assert.equal(retry(status, undefined, 1000), '模型暂不可用，正在重试（第 2/5 次）');
    assert.equal(helper('Model unavailable, retrying eventually'), 'Model unavailable, retrying eventually');
});

test('2.34.0 welcome screen localizes the enterprise-enabled sign-in path and preserves its actions',
    { skip: !sourcePath }, () => {
        const output = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
        const createElement = (type, props, ...children) => ({ type, props, children });
        const helper = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n__agFrontendText2290');
        const start = output.indexOf('function lad({onSignIn:');
        const end = output.indexOf(';var mad=', start);
        const welcomeStart = output.indexOf('var nad=({productName:');
        const welcomeEnd = output.indexOf(';var oad=', welcomeStart);
        const [panel, welcome] = vm.runInNewContext(
            output.slice(start, end) + '\n' + output.slice(welcomeStart, welcomeEnd) + ';[lad,nad]',
            {
                E: { createElement, Fragment: 'fragment', useState: value => [value, () => {}], useEffect: () => {}, useRef: () => ({ current: null }) },
                BI: 'button', Ew: 'icon', eE: 'spinner', kz: 'google', o3: 'back-button',
                iad: () => null, mad: 'google', __agFrontendText2290: helper,
            },
        );
        const children = node => node?.children?.flatMap(child => [child, ...children(child)]) ?? [];
        const action = (screen, label) => {
            const button = children(screen).find(child => child?.type === 'button' && child.children.includes(label));
            assert.ok(button, label);
            return button;
        };
        const calls = [];
        const params = {
            onSignIn: () => calls.push('google'),
            onGcpSignIn: () => calls.push('cloud'),
            onFeedback: () => calls.push('feedback'),
            onBusinessViewChange: value => calls.push(value),
        };
        const landing = welcome({ ...params, productName: 'An Exact Brand', isBusinessLoginEnabled: true });
        assert.ok(children(landing).includes('欢迎使用 An Exact Brand！'));
        assert.ok(children(landing).some(child => child?.type === panel));
        const personal = panel(params);
        assert.equal(action(personal, '使用 Google 继续').props.title, '使用 Google 继续');
        action(personal, '使用 Google 继续').props.onClick();
        action(personal, '使用企业账号').props.onClick();
        action(personal, '登录遇到问题？').props.onClick();
        const business = panel({ ...params, isBusinessView: true });
        assert.ok(children(business).includes('企业账户登录'));
        assert.ok(children(business).includes('使用高级 SSO 配置'));
        assert.equal(action(business, '使用 Google Cloud 继续').props.title, '使用 Google Cloud 继续');
        action(business, '使用 Google Cloud 继续').props.onClick();
        assert.deepEqual(calls, ['google', true, 'feedback', 'cloud']);
    });

test('2.34.0 shared archive notification localizes Undo and preserves the restore payload',
    { skip: !sourcePath }, () => {
        const output = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
        const archive = output.indexOf('function ZAc()');
        const start = output.indexOf('d({...n,primaryAction:', archive);
        const end = output.indexOf('}},[a,b,c,d,f,g,h,k,l])}', start);
        assert.ok(archive >= 0 && start > archive && end > start);
        let notification;
        const ids = ['A', 'B'];
        const refreshed = [];
        const restored = [];
        vm.runInNewContext(output.slice(start, end), {
            n: { title: '会话已归档' }, m: ids,
            d: value => { notification = value; },
            g: id => refreshed.push(id),
            h: update => restored.push(JSON.parse(JSON.stringify(update))),
        });
        assert.equal(notification.primaryAction.label, '撤销');
        notification.actionCallback();
        assert.deepEqual(refreshed, ids);
        assert.deepEqual(restored, [{ cascadeIds: ids, annotations: { archived: false }, onError: { action: 'restore' } }]);
    });

test('2.34.0 conversation overview localizes the plugin entry and preserves its plugin names',
    { skip: !sourcePath }, () => {
        const output = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
        const row = output.indexOf('E.createElement(B6,{testId:"overview-panel-row-plugins"');
        const rowEnd = output.indexOf('),E.createElement(yW,{side:"left"', row);
        const panel = output.indexOf('function p1c({panelScope:');
        const panelEnd = output.indexOf('function q1c({tools:', panel);
        assert.ok(row >= 0 && rowEnd > row && panel >= 0 && panelEnd > panel);
        const make = (type, props, ...children) => ({ type, props, children });
        const plugin = { sidecarId: 'plugin-1', title: 'Plugins' };
        const opened = [];
        const events = [];
        let visible = [];
        const [entry, render] = vm.runInNewContext(
            buildFrontendTextSource(manifest.catalogDisplay) + output.slice(panel, panelEnd) +
                ';[' + output.slice(row, rowEnd) + ',p1c]',
            {
                E: { createElement: make, Fragment: 'fragment' }, B6: 'row', Ew: 'chevron', U4: 'icon', zW: 'item',
                Nj: () => new Map(), hl: () => [], n1c: () => ({ extensionViews: visible, mcpAppTools: [] }),
                KBc: () => item => opened.push(item), EK: () => ({ logEvent: event => events.push(event) }), mEc: () => ({}),
            },
        );
        assert.equal(entry.props.label, '插件');
        assert.equal(render({}).children[0], '暂无可用插件');
        visible = [plugin];
        const popup = render({ analyticsEventName: 'overview_panel_open_extension_click' });
        const [item] = popup.children[0];
        assert.equal(item.props['data-sidecar-id'], plugin.sidecarId);
        assert.equal(item.children[1].children[0], plugin.title);
        item.props.onClick();
        assert.deepEqual(opened, [plugin]);
        assert.deepEqual(events, ['overview_panel_open_extension_click']);
    });

test('2.34.0 side-panel new tab localizes the Plugins button and popup heading while keeping Swarm',
    { skip: !sourcePath }, () => {
        const output = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
        const marker = output.indexOf('"new-tab-card-extensions"');
        const start = output.lastIndexOf('E.createElement(wW,null,', marker);
        const end = output.indexOf('),u&&b.length>0&&', marker);
        const panel = output.indexOf('function p1c({panelScope:');
        const panelEnd = output.indexOf('function q1c({tools:', panel);
        assert.ok(start >= 0 && marker > start && end > marker && panel >= 0 && panelEnd > panel);
        const scope = { kind: 'cascadeId', cascadeId: 'conversation-1' };
        const swarm = { sidecarId: 'plugin-1', title: 'Swarm' };
        const actions = [];
        const createElement = (type, props, ...children) => ({ type, props, children });
        const popup = vm.runInNewContext(
            buildFrontendTextSource(manifest.catalogDisplay) + output.slice(panel, panelEnd) + output.slice(start, end),
            {
                E: { createElement, Fragment: 'fragment' }, Ew: 'icon', U4: 'plugin-icon', zW: 'item',
                wW: 'menu', xW: 'trigger', yW: 'popup', EW: 'group', FW: 'heading',
                a: scope, u: scope.cascadeId, t: false,
                Nj: () => new Map(), hl: () => [], n1c: () => ({ extensionViews: [swarm], mcpAppTools: [] }),
                KBc: () => item => actions.push(item), EK: () => ({ logEvent: event => actions.push(event) }), mEc: () => ({}),
            },
        );
        const [trigger, dropdown] = popup.children;
        const [button] = trigger.children;
        assert.equal(button.props['data-testid'], 'new-tab-card-extensions');
        assert.equal(button.children[1].children[0], '插件');
        assert.equal(dropdown.props.side, 'bottom');
        const [heading, body] = dropdown.children[0].children;
        assert.equal(heading.children[0], '插件');
        assert.equal(body.props.panelScope, scope);
        const [item] = body.type(body.props).children[0];
        assert.equal(item.children[1].children[0], 'Swarm');
        item.props.onClick();
        assert.deepEqual(actions, ['new_tab_open_extension_click', swarm]);
    });

test('2.34.0 titlebar and add-tab plugin submenu use Chinese text and preserve the shared panel scope',
    { skip: !sourcePath }, () => {
        const output = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
        const start = output.indexOf('function r1c({panelScope:');
        const end = output.indexOf('function s1c()', start);
        assert.ok(start >= 0 && end > start);
        const createElement = (type, props, ...children) => ({ type, props, children });
        const render = vm.runInNewContext(
            buildFrontendTextSource(manifest.catalogDisplay) + output.slice(start, end) + 'r1c',
            { E: { createElement }, GW: 'submenu', HW: 'trigger', Ew: 'icon', yW: 'popup', p1c: 'plugins', o1c: id => id === 'conversation-1' },
        );
        const panelScope = { kind: 'cascadeId', cascadeId: 'conversation-1' };
        for (const analyticsEventName of ['header_plus_dropdown_open_extension_click', 'titlebar_more_actions_open_extension_click']) {
            const submenu = render({ panelScope, conversationId: panelScope.cascadeId, analyticsEventName });
            const [trigger, popup] = submenu.children;
            assert.equal(submenu.props.title, '插件');
            assert.equal(trigger.props['data-testid'], 'plugins-submenu-trigger');
            assert.equal(trigger.children[1].children[0], '插件');
            assert.deepEqual(JSON.parse(JSON.stringify(popup.children[0].props)), {
                panelScope, conversationId: panelScope.cascadeId, analyticsEventName,
            });
        }
        assert.equal(render({ conversationId: 'no-plugins' }), null);
    });

test('2.34.0 new-tab plugin search localizes its display group and retains result identity',
    { skip: !sourcePath }, () => {
        const output = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
        const resultStart = output.indexOf('h.filter(ia=>ia.title.toLowerCase().includes(aa)||ia.sidecarId');
        const resultEnd = output.indexOf('var qa=ia=>{t(ia)==="preview"', resultStart);
        const viewStart = output.indexOf('W.map((V,U)=>{var S=', resultEnd);
        const viewEnd = output.indexOf('})):E.createElement("div",{className:"flex flex-col gap-4"}', viewStart);
        assert.ok(resultStart >= 0 && resultEnd > resultStart && viewStart > resultEnd && viewEnd > viewStart);
        const swarm = { title: 'Swarm', sidecarId: 'swarm-id', path: '/view' };
        const app = { title: 'Swarm MCP', serverName: 'SwarmServer', toolName: 'Launch' };
        const helper = buildFrontendTextSource(manifest.catalogDisplay);
        const createElement = (type, props, ...children) => ({ type, props, children });
        const E = { createElement, Fragment: 'fragment' };
        const results = vm.runInNewContext(helper + '\nvar S=[];' + output.slice(resultStart, resultEnd) + 'S', {
            h: [swarm], k: [app], aa: 'swarm', E, Ew: 'icon', U4: 'swarm-icon',
            B4: tool => tool.title, lp: (server, tool) => server + '/' + tool,
        });
        assert.deepEqual(Array.from(results, ({ key, group }) => [key, group]), [
            ['plugin__swarm-id__/view', 'Plugins'], ['SwarmServer/Launch', 'Plugins'],
        ]);
        const views = vm.runInNewContext(helper + output.slice(viewStart, viewEnd + 2),
            { E, W: results, Y: 0, Yi: () => '' });
        assert.equal(views[0].children[0].props['data-testid'], 'new-tab-group-Plugins');
        assert.equal(views[0].children[0].children[0], '插件');
        assert.equal(views[0].children[1].children[1].children[0], 'Swarm');
        assert.equal(views[1].children[0], false);
        assert.equal(views[1].children[1].children[1].children[0], 'Swarm MCP');
    });

test('2.34.0 sidebar localizes the Plugins section, navigation button and tooltip and preserves identifiers',
    { skip: !sourcePath }, () => {
        const output = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
        const section = output.indexOf('E.createElement($2c,{title:', output.indexOf('"data-testid":"plugins-section"'));
        const sectionEnd = output.indexOf('),!k&&l.map', section) + 1;
        const nav = output.indexOf('E.createElement(N6,{icon:E.createElement(Ew,{name:"dashboard_customize"})');
        const navEnd = output.indexOf('),f==="sidebar"&&', nav) + 1;
        assert.ok(section >= 0 && sectionEnd > section && nav >= 0 && navEnd > nav);
        const actions = [];
        const [header, button] = vm.runInNewContext(
            buildFrontendTextSource(manifest.catalogDisplay) +
                ';[' + output.slice(section, sectionEnd) + ',' + output.slice(nav, navEnd) + ']',
            {
                E: { createElement: (type, props) => ({ type, props }) },
                $2c: 'section', ujd: 'actions', N6: 'nav', Ew: 'icon',
                a: 'sidebar', k: false, c: [], b: [], d: keys => actions.push(Array.from(keys)),
                f: 'sidebar', g: () => {}, h: false, z: 'plugin', l: true, A: id => '/tab/' + id,
                Kg: { SIDECARS_OPEN: 1 }, P: (event, action) => actions.push([event, action]),
                x: { navigate: route => actions.push(route.to) },
            },
        );
        assert.equal(header.props.title, '插件');
        assert.equal(header.props['data-testid'], 'plugins-section-header');
        assert.equal(button.props.text, '插件');
        assert.equal(button.props.tooltipText, '插件');
        assert.equal(button.props['data-testid'], 'plugins-button');
        assert.equal(button.props.href, '/tab/plugin');
        header.props.onToggle();
        button.props.onClick();
        button.props.onActivate();
        assert.deepEqual(actions, [['plugins-section-header'], [1, 'plugins_sidebar_button'], '/customizations']);
    });
