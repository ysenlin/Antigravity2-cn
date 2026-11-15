const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { catalogDisplay } = require('../lib/frontend-rules-2320.json');

const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
const sourcePath = process.env.AG_FRONTEND_2320_SOURCE;

test('macOS 2.32.0 patches the verified official frontend and rejects source drift', { skip: !sourcePath }, () => {
    const source = fs.readFileSync(sourcePath, 'utf8');
    assert.equal(sha256(source), '4c0a1ff5659e7dd92e6ad249a386c0dbce2c8e94b88522a2f366ff20b397081e');
    const patched = patchFrontendSource2290(source);
    new vm.Script(patched);
    assert.equal(patchFrontendSource2290(patched), patched);
    assert.throws(() => patchFrontendSource2290(source + '\n'), /identity/);
});

test('macOS 2.32.0 search mode labels preserve native keys, prefix routing and selection', { skip: !sourcePath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    const declaration = patched.match(/var jZ=\{Commands:[^\n]+?};/)[0];
    const codeSearchRow = patched.match(/\{id:"Code Search",label:[^\n]+?onSelect:\(\)=>\{q\(jZ\[[^\]]+\]\)}}/)[0];
    const start = patched.indexOf('B.createElement(ER,{value:c.title,onOpenChange:');
    const end = patched.indexOf(',B.createElement(rFb,', start);
    assert.ok(start >= 0 && end > start);

    let selected;
    const context = vm.createContext({
        B: { createElement: (type, props, ...children) => ({ type, props, children }) },
        ER: 'menu', FR: 'trigger', GR: 'options', HR: 'option', sz: 'button', nq: 'icon',
        f: value => { selected = value; }, q: value => { selected = value; }, F: 'shortcut',
    });
    vm.runInContext(buildFrontendTextSource(catalogDisplay) + '\n' + declaration, context);
    const modes = vm.runInContext('jZ', context);
    const names = new Map([
        ['Commands', '命令'], ['Files', '文件'], ['Conversations', '会话列表'],
        ['Projects', '项目列表'], ['Code Search', '代码搜索'],
    ]);
    context.n = Object.values(modes);
    for (const [id, name] of names) {
        assert.equal(modes[id].title, id);
        context.c = modes[id];
        const menu = vm.runInContext(patched.slice(start, end), context);
        assert.equal(menu.props.value, id);
        assert.equal(menu.children[0].children[0].children[0].children[0], name);
        const option = menu.children[1].children[0].find(node => node.props.value === id);
        assert.equal(option.children[0], name);
        menu.props.onValueChange(option.props.value);
        assert.equal(selected, modes[id]);
    }
    const row = vm.runInContext('(' + codeSearchRow + ')', context);
    assert.equal(row.label, '代码搜索');
    row.onSelect();
    assert.equal(selected, modes['Code Search']);
    assert.deepEqual([...selected.prefix], ['search:']);
});

test('macOS 2.32.0 settings screen policies and section filters use official identifiers', { skip: !sourcePath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    const registry = patched.slice(patched.indexOf('var ZDb='), patched.indexOf('function $Db('));
    const policy = patched.slice(patched.indexOf('function GQ(){'), patched.indexOf('var dEb='));
    const section = patched.slice(patched.indexOf('function UIb('), patched.indexOf('function MR('));
    const screen = patched.slice(patched.indexOf('function NR('), patched.indexOf('const VIb='));
    const appSection = patched.match(/B\.createElement\(UIb,\{screen:"App",sectionTitle:"[^"]+"\}\)/)[0];
    const context = vm.createContext({
        B: {
            Fragment: 'fragment', useMemo: fn => fn(),
            createElement: (type, props, ...children) => ({ type, props, children }),
        },
        oj: () => ({ get: () => undefined, settings: { isVisible: () => true } }),
        Lk: () => ({ enabledScreens: [
            { screen: 'Browser' }, { screen: 'Account', settings: ['disableCodeSnippetTelemetry'] },
            { screen: 'App' }, { screen: 'Appearance' },
        ] }),
        FQ: () => new Set(), kQ: () => false, Kk: () => false, QIb: () => 0, Up: () => false,
        LQ: 'section', JQ: 'group', MR: 'setting',
    });
    vm.runInContext(buildFrontendTextSource(catalogDisplay) + '\n' + registry + policy + section + screen, context);
    const browser = vm.runInContext('cEb()', context);
    assert.equal(browser.showBrowserSubagentSection, true);
    assert.deepEqual([...browser.browserGeneralSettings], ['agentBrowserTools', 'browserJsExecutionPolicy']);
    const app = vm.runInContext(appSection, context);
    const appPanel = app.type(app.props);
    assert.equal(appPanel.props.title, '常规');
    assert.equal(appPanel.children[0].children[0][0].props.settingKey, 'keepComputerAwake');
    const account = vm.runInContext('NR({screen:"Account"})', context);
    assert.equal(account.children[0][0].props.title, '常规');
    assert.equal(account.children[0][0].children[0].children[0][0].props.settingKey, 'disableCodeSnippetTelemetry');
    const chat = vm.runInContext('NR({screen:"Appearance",sectionFilter:title=>title==="Chat"})', context);
    assert.equal(chat.children[0][0].props.title, '会话');
});

test('macOS 2.32.0 renders tool status, timers and marketplace text at the official consumers', { skip: !sourcePath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    const toolStatus = patched.match(/l=\(z\?"已拒绝":[^\n]+?if\(__agP\)l=__agP;}/)[0];
    const toolExit = patched.match(/g=\(H=n1\(n,c===J\.CortexStepStatus\.DONE\?[^\n]+?D=m1\(n,h\);/)[0];
    const timer = patched.match(/q=(l>0\?l>1\?[^\n]+?:void 0),t=\(0,B\.useMemo\)/)[1];
    const description = patched.match(/return B\.createElement\(v5,\{key:Xa,name:fb,description:([^\n]+?),logo:Pa\.logo,/)[1];
    const context = vm.createContext({ J: { CortexStepStatus: { RUNNING: 1, DONE: 2 } } });
    vm.runInContext(buildFrontendTextSource(catalogDisplay), context);

    const status = vm.runInContext(`(a,c,H,l,z=false,p=false,C=false)=>{ ${toolStatus} return l; }`, context);
    assert.equal(status('read_file', 1, 'Reading', undefined), '正在读取');
    assert.equal(status('read_file', 2, 'Read', undefined), '已读取');
    assert.equal(status('read_file', 2, 'Read', undefined, true), '已拒绝');
    assert.equal(status('vendor_tool', 1, 'Read', undefined), 'Read');
    const exit = vm.runInContext(`(g,n1,m1,c,n,D,A,h)=>{let H;${toolExit} return {g,D};}`, context);
    for (const [raw, expected] of [
        ['echo OK · Exited with code -3', 'echo OK · 退出代码为 -3'],
        ['echo OK · Exited with code -3 more', 'echo OK · Exited with code -3 more'],
    ]) {
        const n = 'raw';
        const result = exit(raw, (payload, info) => {
            assert.equal(payload, n);
            assert.equal(info.cascadeId, 'session');
            assert.equal(info.stepIndex, 4);
        }, (payload, value) => payload + value, 2, n, 'session', 4, ':keep');
        assert.equal(result.g, expected);
        assert.equal(result.D, 'raw:keep');
    }
    const formatTimer = vm.runInContext(`(l,m)=>${timer}`, context);
    assert.equal(formatTimer(0), undefined);
    assert.equal(formatTimer(1, 'Build  X'), '正在等待 Build  X');
    assert.equal(formatTimer(3), '正在等待 3 个定时器');

    const renderDescription = vm.runInContext(`Pa=>${description}`, context);
    const official = catalogDisplay.items.find(item => item.id === 'antigravity-plugins-official/plugin/gdocs');
    const item = { ...official, kind: { case: 'plugin' } };
    assert.equal(renderDescription(item), official.translatedDescription);
    const custom = { ...item, description: 'Custom description' };
    assert.equal(renderDescription(custom), custom.description);
});

test('macOS 2.32.0 shortcuts retain English and Chinese label search and native command IDs', { skip: !sourcePath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    const registry = patched.slice(patched.indexOf('const wMb='), patched.indexOf('function BMb()'));
    const start = patched.indexOf('c=(0,B.useMemo)(()=>{var S=G.trim().toLowerCase()');
    const end = patched.indexOf('[O,p,n,M,G]);', start) + '[O,p,n,M,G]);'.length;
    assert.ok(start >= 0 && end > start);
    const filter = patched.slice(start, end);
    const context = vm.createContext({
        B: { useMemo: fn => fn() },
        ij: () => 'Cmd+K', Qma: () => ['Cmd', 'K'], gj: () => ({ meta: true }), fj: () => 'K',
    });
    vm.runInContext(buildFrontendTextSource(catalogDisplay) + '\n' + registry + `
        const pin = wMb.find(item => item.commandId === "conversationView.pinConversation");
        const M = [
            {...pin, label: pin.overrides.label, bindings: []},
            {commandId:"openConvoPicker",category:"navigation",label:"打开会话选择器",bindings:[{binding:{key:"K"}}]},
        ];
        const O = [], p = true, n = "darwin";
        const search = G => { let c; ${filter} return c.flatMap(group => group.items.map(item => item.commandId)); };
    `, context);
    const search = vm.runInContext('search', context);
    for (const query of ['pin / unpin conversation', '置顶或取消置顶会话']) {
        assert.deepEqual([...search(query)], ['conversationView.pinConversation'], query);
    }
    for (const query of ['navigation', '导航', 'open conversation picker', '打开会话选择器', 'Cmd+K']) {
        assert.deepEqual([...search(query)], ['openConvoPicker'], query);
    }
});

test('macOS 2.32.0 translated return expressions preserve minified function boundaries', { skip: !sourcePath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    const github = patched.slice(patched.indexOf('function eNa('), patched.indexOf('function fNa('));
    const credentials = patched.slice(patched.indexOf('function PPb('), patched.indexOf('function QPb('));
    const table = patched.slice(patched.indexOf('function PHc('), patched.indexOf('function QHc('));
    const context = vm.createContext({ Y5: null });
    vm.runInContext(buildFrontendTextSource(catalogDisplay) + '\n' + github + credentials + table, context);
    assert.equal(vm.runInContext('eNa("fix_gh_token")', context), 'GitHub 拒绝了 `GH_TOKEN`。请更新或取消设置后重启应用。');
    assert.equal(vm.runInContext('PPb([], false)', context), '凭据保存在此计算机上，仅发送到列出的域名。');
    assert.equal(vm.runInContext('PHc("x".repeat(524289), ",")', context), '文件超出表格预览的 512 KB 限制。');
    assert.equal(vm.runInContext('PHc("表".repeat(174763), ",")', context), '文件超出表格预览的 512 KB 限制。');
    assert.equal(vm.runInContext('PHc("a,".repeat(100) + "z", ",")', context), '表格列数超过 100。');
    assert.equal(vm.runInContext('PHc("a,b", ",")', context), null);
});

test('macOS 2.32.0 permission scope and clone toast retain real context and raw error details', { skip: !sourcePath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    const start = patched.indexOf('pe=B.createElement(B.Fragment,null,D==="outside-of-project"');
    const end = patched.indexOf(',ke=F?', start);
    assert.ok(start >= 0 && end > start);
    const rawPermission = patched.slice(start, end);
    const toast = patched.match(/"Failed to clone project locally"\)\),message:([^\n]+?),tag:"clone-cloud-project-error"/)[1];
    const context = vm.createContext({
        B: { Fragment: 'fragment', createElement: (type, props, ...children) => ({ type, props, children }) },
    });
    vm.runInContext(buildFrontendTextSource(catalogDisplay), context);
    const permission = vm.runInContext(`(D,y,yc)=>{ let ${rawPermission}; return pe; }`, context);
    const docs = { product: { customLinks: {} } };
    assert.equal(permission('outside-of-project', docs).children[0], '处理这些会话时，还会应用');
    assert.equal(permission('project', docs).children[0], '处理此项目时，还会应用');
    const message = vm.runInContext(`(S,I)=>${toast}`, context);
    assert.equal(message('Clone did not return a valid folder path.', []), '克隆操作未返回有效的文件夹路径。');
    assert.equal(message('EIO: /Work/Foo  Bar', ['one']), 'EIO: /Work/Foo  Bar（失败前已克隆 1 个文件夹）');
});

test('macOS 2.32.0 automation translates model and clock labels while preserving option values', { skip: !sourcePath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    const clock = patched.slice(patched.indexOf('function $6(a,b){'), patched.indexOf('function $7c('));
    const schedule = patched.slice(patched.indexOf('function v8c('), patched.indexOf('function w8c('));
    const model = patched.slice(patched.indexOf('function R8c('), patched.indexOf('function S8c('));
    const context = vm.createContext({
        B: { createElement: (tag, props, ...children) => ({ tag, props, children }) },
        Gi: () => '', ER: 'select', FR: 'trigger', GR: 'options', HR: 'option', nq: 'icon',
    });
    vm.runInContext(buildFrontendTextSource(catalogDisplay) + clock + schedule + model, context);
    const options = vm.runInContext('v8c({hour:16,minute:5},true)', context);
    assert.equal(options.find(option => option.value === '0:0').label, '上午 12:00');
    assert.equal(options.find(option => option.value === '16:5').label, '下午 4:05');
    const modelOption = { value: 'model-id', label: 'Claude Opus 4.8 (Thinking)' };
    const renderModel = vm.runInContext('R8c', context);
    let selected;
    const menu = renderModel({ selected: modelOption.value, options: [modelOption], onChange: value => { selected = value; } });
    assert.equal(menu.props.value, 'model-id');
    assert.equal(menu.children[0].children[0].children[0].children[0], 'Claude Opus 4.8 (思考)');
    const item = menu.children[1].children[0][0];
    assert.equal(item.props.value, modelOption.value);
    assert.equal(item.children[0], 'Claude Opus 4.8 (思考)');
    menu.props.onValueChange(item.props.value);
    assert.equal(selected, modelOption.value);
    assert.equal(renderModel({ selected: 'custom High', options: [] }).children[0].children[0].children[0].children[0], 'custom High');
    for (const display of [
        'label:__agFrontendText2290.scheduleClock($6(q.hour,q.minute))',
        'B.createElement("span",null,Oa?"此计算机":"远程")',
        '},__agFrontendText2290(S(U)))',
        'variant:"secondary",onClick:b},"取消")',
        'ge=Na==="cron"?"计划任务":',
        'text-muted-foreground"},"触发器")',
        'text-muted-foreground"},\n"指令")',
        'text-muted-foreground select-none"},"于")',
    ]) assert.ok(patched.includes(display), display);
});

test('macOS 2.32.0 sidecar empty states and schedule controls render complete Chinese labels', { skip: !sourcePath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    const start = patched.indexOf('var ja=P?\nB.createElement("p",{className:"px-2.5 py-10');
    const end = patched.indexOf('\nreturn B.createElement("div",{className:"@container/sidecars', start);
    assert.ok(start > 0 && end > start);
    const newButton = patched.match(/B\.createElement\(sz,\{size:"md",variant:"secondary",disabled:!x,onClick:la,[\s\S]+?\},"新建"\)/)[0];
    const list = patched.match(/B\.createElement\(qVc,\{sidecars:Q,emptyMessage:([\s\S]+?),onToggleEnabled:na/)[1];
    const timeStart = patched.indexOf('B.createElement(c7,{value:`${q.hour}:${q.minute}`');
    const timeEnd = patched.indexOf(',k&&B.createElement', timeStart);
    const repeatStart = patched.indexOf('B.createElement(c7,{value:t,', timeEnd);
    const repeatEnd = patched.indexOf(',!p&&q?.repeat', repeatStart);
    assert.ok(timeStart > 0 && timeEnd > timeStart && repeatStart > timeEnd && repeatEnd > repeatStart);
    let added = 0;
    let edited;
    const context = vm.createContext({
        B: { createElement: (tag, props, ...children) => ({ tag, props, children }) },
        sz: 'button', nq: 'icon', x: true, la: () => { added++; }, c7: 'select',
        $6: () => '4:05 PM', v8c: () => [], g: true, p: false, h: value => { edited = value; },
        q: { hour: 16, minute: 5 }, c: [{ value: 'daily', label: '每天' }],
    });
    vm.runInContext(buildFrontendTextSource(catalogDisplay), context);
    const empty = vm.runInContext('(P,t)=>{' + patched.slice(start, end) + ';return ja;}', context);
    const t = { emptyMessagePlural: '自动化', emptyMessageSingular: '自动化' };
    assert.equal(empty('', t).children[0].children[0], '暂无自动化');
    assert.equal(empty('Read  Only', t).children.join(''), '未找到与“Read  Only”匹配的自动化。');
    const button = vm.runInContext(`(a,t)=>${newButton}`, context);
    assert.equal(button('automation', t).props['aria-label'], '新建自动化');
    assert.equal(button('schedule', t).props['aria-label'], '新建计划任务');
    button('automation', t).props.onClick();
    assert.equal(added, 1);
    const emptySchedule = vm.runInContext(`(P,t)=>${list}`, context);
    assert.equal(emptySchedule('', t), '尚未配置计划任务。');
    assert.equal(emptySchedule('Read', t), '未找到匹配的计划任务。');
    const time = vm.runInContext(patched.slice(timeStart, timeEnd), context).props;
    assert.equal(time.ariaLabel, '运行时间');
    assert.equal(time.value, '16:5');
    time.onChange('18:25');
    assert.deepEqual({ ...edited }, { hour: 18, minute: 25 });
    const repeat = vm.runInContext(`(t)=>${patched.slice(repeatStart, repeatEnd)}`, context)('daily').props;
    assert.equal(repeat.ariaLabel, '运行频率');
    assert.equal(repeat.value, 'daily');
});

test('macOS 2.32.0 project picker matches both displayed and original names without changing its action', { skip: !sourcePath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    const start = patched.indexOf('var jZ=');
    const end = patched.indexOf('var J4b=', start);
    assert.ok(start > 0 && end > start);
    let executed;
    const commands = { items: [{ id: 'openWorkspaceSelector', label: 'Open Workspace Selector' }],
        executeCommand: id => { executed = id; } };
    const context = vm.createContext({ zG: service => service.items, commands, Pma: () => '⇧⌘K' });
    vm.runInContext(buildFrontendTextSource(catalogDisplay) + '\n' + patched.slice(start, end), context);
    const provider = vm.runInContext('new I4b(commands)', context);
    const row = query => provider.getSections(query)[0].items[0];
    assert.equal(row('').label, '打开项目选择器');
    const original = row('Open Project Picker');
    assert.equal(original.label, '打开项目选择器');
    assert.equal(original.labelMatchRanges, undefined);
    const translated = row('项目');
    assert.equal(translated.label.slice(translated.labelMatchRanges[0].startOffset, translated.labelMatchRanges[0].endOffsetExclusive), '项目');
    translated.onSelect();
    assert.equal(executed, 'openWorkspaceSelector');
});

test('macOS 2.32.0 verified account, browser and command descriptions use their display fields', { skip: !sourcePath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    const start = patched.indexOf('var uGb=');
    const end = patched.indexOf('function Bkc(', start);
    assert.ok(start > 0 && end > start);
    const account = patched.slice(start, start + 5300);
    assert.ok(account.includes('N&&B.createElement(LQ,{title:"常规"}'));
    assert.ok(account.includes('B.createElement(LQ,{title:"账户"}'));
    assert.ok(account.includes('F?`您的计划： ${F}`:"您的计划"'));
    const description = account.match(/:g&&h\?B\.createElement\(B\.Fragment,[^\n]+?\):(.*?),rightElement:d\|\|x/)[1];
    const context = vm.createContext({
        B: {
            Fragment: 'fragment', createElement: (tag, props, ...children) => ({ tag, props, children }),
            useId: () => 'command', useCallback: fn => fn,
        },
        nq: 'icon', qz: 'tooltip', copied: false, copy: undefined,
    });
    context.qV = () => ({ copied: context.copied, copy: value => { context.copy = value; } });
    vm.runInContext(buildFrontendTextSource(catalogDisplay) + '\n' + patched.slice(end, patched.indexOf('function Ckc(', end)), context);
    const plan = vm.runInContext(`G=>${description}`, context);
    assert.equal(plan('You can upgrade to a Google AI Ultra plan to receive higher rate limits.'), '您可以升级到 Google AI Ultra 计划以获取更高的速率限制。');
    assert.equal(plan('Unrecognized plan description'), 'Unrecognized plan description');
    const card = vm.runInContext('Bkc({command:"echo  /tmp/Name"})', context);
    assert.equal(card.children[0].props['aria-label'], '复制命令');
    assert.equal(card.children[1].children[0], '复制命令');
    card.children[0].props.onClick();
    assert.equal(context.copy, 'echo  /tmp/Name');
    assert.ok(patched.includes('onClick:()=>{I(!0)}},"编辑")'));
    assert.ok(patched.includes('label:"MCP 工具",badge:Ib>0?Ib:void 0'));
    assert.ok(patched.includes('onItemChange:ua("Terminal & Tooling Permissions","MCP Tools")'));
});

test('macOS 2.32.0 appearance accessibility names preserve theme enum and color input', { skip: !sourcePath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    const context = vm.createContext({
        B: {
            createElement: (tag, props, ...children) => ({ tag, props, children }),
            useMemo: fn => fn(), useCallback: fn => fn,
        },
        eC: () => 'test', KR: 'theme', KQ: 'row', qz: 'tooltip', nq: 'icon',
        VG: 'popover', WG: 'trigger', XG: 'popup', Tqd: 'picker',
    });
    const appearance = patched.slice(patched.indexOf('var OIb='), patched.indexOf('var PIb='));
    const resolver = patched.match(/nrd=a=>\{switch\(a\)\{[^\n]+?}},(?=ord=)/)[0].slice(0, -1);
    const color = patched.slice(patched.indexOf('drd=({label:'), patched.indexOf(';const e$='));
    vm.runInContext(appearance + 'const ' + resolver + ';const ' + color, context);
    const theme = vm.runInContext('OIb', context);
    let selected;
    const row = theme({ label: '主题', value: 1, options: [1, 2, 3],
        resolveOptionToDescription: vm.runInContext('nrd', context), resolveOptionToIconName: value => String(value),
        onSelect: value => { selected = value; } });
    const menu = row.props.rightElement.props;
    assert.deepEqual([...menu.options].map(option => [option.value, option.tooltip]), [
        ['1', '系统默认'], ['2', '浅色'], ['3', '深色'],
    ]);
    menu.onValueChange('3');
    assert.equal(selected, 3);
    let changed;
    const swatch = vm.runInContext('drd', context)({ label: '背景颜色', value: '6352ff', onChange: value => { changed = value; } });
    const [popover, , input] = swatch.props.rightElement.children[1].children;
    assert.equal(popover.children[0].props['aria-label'], '选择背景颜色');
    assert.equal(input.props.value, '6352ff');
    input.props.onChange({ target: { value: '#b21080' } });
    assert.equal(changed, 'b21080');
});

test('macOS 2.32.0 marketplace uses the live catalog identities and preserves the privacy link', { skip: !sourcePath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    const start = patched.indexOf('function qFc(');
    const end = patched.indexOf('function J5(', start);
    assert.ok(start > 0 && end > start);
    const display = patched.match(/return B\.createElement\(v5,\{key:Xa,name:fb,description:([^\n]+?),logo:Pa\.logo,/)[1];
    const context = vm.createContext({
        B: { createElement: (tag, props, ...children) => ({ tag, props, children }) },
        f4a: () => () => {}, Gi: (...args) => args.join(' '), kB: 'link',
    });
    vm.runInContext(buildFrontendTextSource(catalogDisplay) + '\n' + patched.slice(start, end), context);
    const render = vm.runInContext(`Pa=>${display}`, context);
    const raw = [
        ['official', 'gemini-api', 'Gemini API', 'Build applications and shell workflows with the Gemini Interactions API, Decisions API, Live API, and Gemini API CLI, including text, image, video, and speech generation, managed agents, and real-time multimodal streaming.'],
        ['partners', 'coderabbit', 'CodeRabbit', 'AI-powered code review, review-comment autofix, and repository configuration, powered by CodeRabbit.'],
        ['partners', 'betterstack', 'Better Stack', "Investigate incidents, check who's on call, and query logs, metrics, traces, errors and RUM in Better Stack. Build dashboards and manage uptime monitors."],
        ['partners', 'cloudflare', 'Cloudflare', 'Build, deploy and manage apps on Cloudflare Workers, storage and AI, with platform skills and the Cloudflare API through one MCP server.'],
        ['partners', 'grafana-cloud-mcp', 'Grafana Cloud', 'Query Grafana Cloud metrics, logs, traces and profiles, manage dashboards, alerts and incidents, and ask Grafana Assistant through the hosted MCP server.'],
    ];
    const items = raw.map(([source, slug, displayName, description]) => {
        const marketplace = 'antigravity-plugins-' + source;
        return { marketplace, id: marketplace + '/plugin/' + slug, displayName, description, kind: { case: 'plugin' } };
    });
    for (const item of items) {
        assert.match(render(item), /[\u4e00-\u9fff]/, item.displayName);
        assert.equal(render({ ...item, id: 'custom', marketplace: 'custom' }), item.description);
    }
    const catalog = vm.runInContext('__agFrontendCatalog2290', context);
    const workspace = { displayName: 'Google Workspace', description: 'Connect to Google Workspace, including Docs, Sheets, Slides, Drive, Calendar, and Gmail.', items: catalogDisplay.items.filter(item => ['Google Docs', 'Gmail'].includes(item.displayName)).map(item => ({...item, kind:{case:'plugin'}})) };
    const more = { displayName: 'More Plugins', description: 'Explore other marketplace customizations', items: items.slice(2) };
    assert.equal(catalog.group(workspace, 'description'), '连接到 Google Workspace，包括 Docs、Sheets、Slides、Drive、Calendar 和 Gmail。');
    assert.equal(catalog.group(more, 'displayName'), '更多插件');
    assert.equal(catalog.group({ ...more, items: [...more.items, { ...items[0], id: 'custom' }] }, 'displayName'), 'More Plugins');
    const disclaimer = 'Google does not control the availability or functionality of third party developer tools. Your data from third party developer tools connected to your Antigravity instance may be shared with Google. Google will protect any such data in accordance with the Google Privacy Policy, found here: ';
    const footer = vm.runInContext('qFc', context);
    const tree = footer({ text: disclaimer + '{privacyPolicyLink}' });
    assert.match(tree.children[0], /^Google 不控制第三方开发者工具/);
    assert.equal(tree.children[1].children[0].props.href, 'https://policies.google.com/privacy');
    assert.equal(footer({ text: disclaimer + '{privacyPolicyLink} Additional terms apply.' }).children[0], disclaimer);
    assert.equal(footer({ text: 'Read C:\\Work {privacyPolicyLink}' }).children[0], 'Read C:\\Work ');
});
