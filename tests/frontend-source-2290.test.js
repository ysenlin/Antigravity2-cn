const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const hash = value => crypto.createHash('sha256').update(value).digest('hex');

function fixture(overrides = {}) {
    const source = 'const id="Settings",label="Settings";';
    const helper = 'const helper=1;\n';
    const start = source.lastIndexOf('"Settings"');
    const output = helper + source.slice(0, start) + '"设置"' + source.slice(start + 10);
    const manifest = { inputSha256: hash(source), helperSha256: hash(helper), outputSha256: hash(output),
        rules: [{ start, before: '"Settings"', after: '"设置"' }], ...overrides };
    const context = { module: { exports: {} }, require: name => {
        if (name === './frontend-rules-2290.json') return manifest;
        if (name === './frontend-text') return { buildFrontendTextSource: () => helper };
        return require(name);
    } };
    vm.runInNewContext(fs.readFileSync(require.resolve('../lib/frontend-source-2290'), 'utf8'), context);
    return { patch: context.module.exports.patchFrontendSource2290, source, output, manifest };
}

test('frozen frontend edits are positional, non-cascading and idempotent', () => {
    const r = fixture();
    assert.equal(r.patch(r.source), r.output);
    assert.match(r.output, /id="Settings",label="设置"/);
    assert.equal(r.patch(r.output), r.output);
    assert.throws(() => r.patch(r.source + ' '), /identity|hash/i);
});

test('frontend builder fails closed on drifted helpers, tokens, overlap and output', () => {
    for (const override of [
        { helperSha256: 'bad' }, { outputSha256: 'bad' },
        { rules: [{ start: 0, before: 'wrong', after: 'changed' }] },
        { rules: [{ start: 0, before: 'const', after: 'let' }, { start: 1, before: 'onst', after: 'x' }] },
    ]) { const r = fixture(override); assert.throws(() => r.patch(r.source)); }
});

const manifest = require('../lib/frontend-rules-2290.json');
const ruleContaining = value => {
    const matches = manifest.rules.filter(rule => rule.before.includes(value));
    assert.ok(matches.length, value);
    return matches[0];
};

test('frozen UI templates retain payloads, remove English plurals and balance display punctuation', () => {
    for (const [needle, context, expected] of [
        ['`Show ${B.length} breakdown', { B: [1, 2] }, '显示 2 项明细'],
        ['`${E} tool${E!==1?', { E: 2 }, '2 个工具 已启用'],
        ['`Add (${M.size})`', { M: new Set([1, 2]) }, '添加(2)'],
        ['`No MCP servers found for', { f: 'Read " Model-X' }, '未找到匹配的 MCP 服务器：“Read " Model-X”'],
        ['`Submit${H?', { H: true, Zj: () => '⌘Enter' }, '提交 (⌘Enter)'],
        ['`Auth code for ${x}`', { x: 'Read' }, '验证码： Read'],
    ]) {
        const rule = ruleContaining(needle);
        assert.equal(vm.runInNewContext(rule.after, context), expected, needle);
    }
    const input = { text: 'Read  C:\\Work\\file.txt', key: 'Ctrl+Enter' };
    const saved = JSON.stringify(input);
    const typing = ruleContaining('text:hU(b)?`Typing');
    const title = vm.runInNewContext('({' + typing.after + '})', { a: input, b: 2, hU: state => state === 2 });
    assert.equal(title.text, "正在浏览器中输入 'Read  C:\\Work\\file.txt'");
    assert.equal(JSON.stringify(input), saved);
});

test('source rules change display branches while preserving numeric status and protocol spec cases', () => {
    const state = { CANCELED: 6, INTERRUPTED: 12, ERROR: 7 };
    const prefix = ruleContaining('var J6b=(a,b)=>');
    const run = vm.runInNewContext(prefix.after + ';J6b', { K: { CortexStepStatus: state } });
    assert.equal(run(3, false), undefined);
    assert.equal(run(3, true), '已拒绝');
    assert.equal(run(6, false), '已取消');
    const action = ruleContaining('switch(u){case "command":case "sed":w=');
    const display = vm.runInNewContext('(function(u,t,v,b){var w="";' + action.after + ';return w})');
    assert.equal(display('createFile', true, false, { actionSpec: { spec: { value: {} } } }), '正在创建');
    assert.equal(display('command', false, false, {}), '已编辑');
    assert.equal(display('unknown', false, false, {}), '');
    assert.match(action.after, /case "createFile"/);
    assert.equal(manifest.rules.some(rule => rule.before === '"plan"' && rule.start === 4846534), false);
    assert.equal(manifest.rules.some(rule => rule.before.startsWith('`CRON_TZ=')), false);
    assert.equal(manifest.rules.some(rule => rule.before === '`~/${c.trim()}`'), false);
});

test('frozen rule table is sorted and bounded, and only the reviewed source identities are accepted', () => {
    let end = 0;
    for (const rule of manifest.rules) {
        assert.ok(rule.start >= end);
        assert.ok(rule.before.length);
        assert.notEqual(rule.before, rule.after);
        end = rule.start + rule.before.length;
    }
    assert.equal(manifest.inputSha256, '7ae69d6f7c9444419711977847559307bcbae25ebb29aec2ac7bf10548a28a5a');
    const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
    assert.throws(() => patchFrontendSource2290('const label="Settings";'), /identity/);
});

test('fixed system fallbacks and quota labels localize without changing unknown model display names', () => {
    const quota = ruleContaining('function cm(a)');
    const display = vm.runInNewContext(quota.after + ';cm', {
        gna: { daily: 'Daily limit', weekly: 'Weekly limit' },
        __agActivity2290Time: value => value === '3h' ? '3 小时' : value,
    });
    assert.equal(display({ window: 'daily', displayName: 'Read' }), '每日限额');
    assert.equal(display({ window: 'weekly', displayName: 'Model-X' }), '每周限额');
    assert.equal(display({ window: '3h', displayName: 'Model-X' }), '3 小时额度');
    assert.equal(display({ window: 'unknown', displayName: 'Read' }), 'Read');
    const system = ruleContaining('case "goal_stop":return');
    const label = vm.runInNewContext('(function(c){switch(c){' + system.after + '}return c})');
    assert.equal(label('goal_stop'), '目标验证');
    assert.equal(label('unknown'), 'unknown');
});

const returnFixture = require('./fixtures/frontend-returns-2290.json');
function patchedReturn(id, context = {}) {
    const original = returnFixture.find(item => item.id === id);
    assert.ok(original, id);
    let source = original.source;
    for (const rule of manifest.rules.filter(rule => rule.start >= original.start && rule.start < original.start + original.source.length).reverse()) {
        const offset = rule.start - original.start;
        assert.equal(source.slice(offset, offset + rule.before.length), rule.before);
        source = source.slice(0, offset) + rule.after + source.slice(offset + rule.before.length);
    }
    return vm.runInNewContext('(' + source + ')', context);
}

test('confirmed return-valued UI generators localize states without changing state keys or unknown names', () => {
    const update = patchedReturn('lna');
    for (const [value, expected] of [['available for download', '有可用更新'], ['downloading', '正在下载更新'], ['downloaded', '安装更新'], ['updating', '正在安装更新'], ['ready', '重启以更新']]) assert.equal(update(value), expected);
    assert.equal(update('unknown'), null);
    const workspace = patchedReturn('Cyb');
    assert.equal(workspace('newWorkspace'), '新建工作区');
    assert.equal(workspace('noProject'), '无项目');
    assert.equal(workspace('unknown'), undefined);
    const automation = patchedReturn('xLc');
    assert.equal(automation('scheduled'), '计划任务');
    assert.equal(automation('paused'), '已暂停');
    assert.equal(automation('Read'), 'Read');
});

test('settings display resolvers translate labels and descriptions while keeping stored option values', () => {
    const context = { K: { MessageDeliveryStrategy: { NEXT_INVOCATION: 2 } },
        D: { CascadeCommandsAutoExecution: { EAGER: 1, AUTO: 2, OFF: 3 }, BrowserJsExecutionPolicy: { DISABLED: 1, ALWAYS_ASK: 2, TURBO: 3 } } };
    const queued = patchedReturn('resolveOptionToString-4606104', context);
    assert.equal(queued(2), '立即发送');
    assert.equal(queued(0), '排队发送');
    const execution = patchedReturn('resolveOptionToString-4608275', context);
    assert.equal(execution(2), '自动');
    const browser = patchedReturn('resolveOptionToDescription-4613939', context);
    assert.equal(browser(1), '禁用所有浏览器 JavaScript 执行。');
    const placement = patchedReturn('resolveOptionToString-4611783');
    assert.equal(placement('bottomPanel'), '底部面板');
    assert.equal(placement('auxPane'), '侧边栏');
    const width = patchedReturn('resolveOptionToString-4611452');
    assert.equal(width(2), '窄');
    assert.equal(width(3), '宽');
    const vcs = patchedReturn('resolveOptionToString-4616373');
    assert.equal(vcs(2), 'Fig');
    assert.equal(vcs(1), 'Piper (g4)');
    const project = patchedReturn('project-rb', { ra: 'project', Wa: { project: { name: 'Read' } }, gb: '选择项目' });
    assert.equal(project, 'Read');
    const environment = patchedReturn('Ksc');
    assert.equal(environment({ type: 'environment', id: 'opaque' }, [{ envId: 'opaque', envLabel: 'Read' }]), 'Read');
    assert.equal(environment({ type: 'unknown' }, []), '未知环境');
});

test('the actual permissions dropdown maps Chinese labels back to the original machine enum', () => {
    const D = { CascadeCommandsAutoExecution: { UNSPECIFIED: 0, EAGER: 1, AUTO: 2, OFF: 3, PROCEED_IN_SANDBOX: 4 } };
    const A0a = patchedReturn('A0a', { D });
    const resolver = patchedReturn('permission-displayResolver-4842705', { D });
    const options = patchedReturn('permission-options-4842204', { D, p: 'project', C: false, Y: true });
    assert.deepEqual([...options], [0, 3, 4, 1]);
    const stored = [], forwarded = [], logged = [];
    const onSelect = patchedReturn('permission-onSelect-4842942', { D,
        ka: (...values) => logged.push(values), je: value => stored.push(value), g: value => forwarded.push(value) });
    const A = { useMemo: fn => fn(), createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const IQ = patchedReturn('IQ-renderer', { A, PD: () => 'test', dj: (...values) => values.filter(Boolean).join(' '),
        EQ: 'select', FQ: 'trigger', GQ: 'content', HQ: 'option', ZA: 'tooltip', lt: 'icon' });
    for (const option of options) {
        const selected = patchedReturn('permission-value-4841988', { D, A0a, Sc: option, aa: true });
        assert.equal(selected, resolver(option));
        const tree = IQ({ value: selected, options, displayResolver: resolver, onSelect });
        assert.equal(tree.props.value, resolver(option));
        tree.props.onValueChange(resolver(option));
        assert.equal(stored.at(-1), option);
        assert.equal(forwarded.at(-1), option);
    }
    assert.equal(logged[3][1], 'Always Proceed', 'logging and storage callback literals stay original');
    for (const item of returnFixture.filter(item => /^permission-(?:options|onSelect)-/.test(item.id))) {
        assert.equal(manifest.rules.some(rule => rule.start >= item.start && rule.start < item.start + item.source.length), false, item.id);
    }
});

test('home navigation uses owned display maps and leaves their filters and model identities original', () => {
    const sidecar = patchedReturn('owned-sidecar-display-map');
    const original = vm.runInNewContext('(' + returnFixture.find(x => x.id === 'owned-sidecar-display-map').source + ')');
    assert.equal(sidecar.automation.title, '自动化');
    assert.equal(sidecar.automation.sidebarLabel, '自动化');
    assert.equal(sidecar.schedule.filter.toString(), original.schedule.filter.toString());
    assert.equal(sidecar.automation.filter.toString(), original.automation.filter.toString());
    assert.equal(patchedReturn('owned-map-EQb').noMatches, '没有匹配的会话');
    assert.equal(patchedReturn('owned-map-$Ac').needsAttention, '需要关注');
    const effort = patchedReturn('owned-effort-display-map');
    assert.equal(effort.medium, '中');
    assert.deepEqual(Object.keys(effort), ['low', 'medium', 'high', 'xhigh', 'max']);
    assert.deepEqual([...patchedReturn('model-effort-enums')], ['low', 'medium', 'high', 'xhigh', 'max']);
    const model = { label: 'Gemini3.8Flash Medium', value: 'model/medium' }, selected = [];
    patchedReturn('model-selector-click', { a: model, b: value => selected.push(value) })();
    assert.equal(selected[0], model);
    assert.equal(model.label, 'Gemini3.8Flash Medium');
    for (const [group, expected] of [['none', '会话列表'], ['status', '会话列表'], ['project', '项目列表']]) {
        const Oa = patchedReturn('sidebar-title-Oa', { I: false });
        const Pa = patchedReturn('sidebar-title-Pa', { h: group, Oa });
        assert.equal(Pa, expected);
        assert.equal(patchedReturn('sidebar-title-Da', { x: false, Pa }), expected);
        assert.equal(patchedReturn('sidebar-title-Da', { x: true, Pa }), expected + ' （已归档）');
    }
});

test('home placeholder and greeting translate fixed branches while preserving matching user text', () => {
    const placeholder = patchedReturn('ewc');
    for (const isSubagent of [false, true]) for (const supportsWorkflows of [false, true]) {
        const text = placeholder({ isSubagent, supportsWorkflows });
        assert.match(text, /@/);
        assert.equal(text.includes('/'), supportsWorkflows);
        assert.equal(/Ask anything|Message subagent|for actions/.test(text), false);
    }
    for (const inputPlaceholder of ['Read  /tmp/Projects', 'Ask anything, @ to mention']) {
        assert.equal(placeholder({ activeAgentScript: { inputPlaceholder }, supportsWorkflows: true }), inputPlaceholder);
    }
    for (const name of ['Read', 'Projects']) {
        const greeting = patchedReturn('home-greeting', { b: name });
        assert.match(greeting, new RegExp(name));
        assert.equal(/what can we get done|Hi /.test(greeting), false);
    }
    assert.equal(patchedReturn('home-greeting', { b: '   ' }), '今天想完成什么？');
});

test('settings headings, dialog defaults and the plan hint localize only their display contracts', () => {
    const A = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const close = patchedReturn('default-close-button', { A, aB: 'button', lt: 'icon' });
    assert.equal(close({}, null).props['aria-label'], '关闭');
    assert.equal(close({ 'aria-label': 'Read  /tmp/Projects' }, null).props['aria-label'], 'Read  /tmp/Projects');
    const section = { title: 'Execution', settings: ['queuedMessageDeliveryStrategy'] };
    const render = patchedReturn('settings-section-renderer', { A, LQ: () => new Map([['General', { sections: [section] }]]),
        VP: value => ({ Execution: '执行' })[value] ?? value, YP: 'heading', WP: 'card', NQ: 'setting' });
    const tree = render({ screen: 'General', sectionTitle: 'Execution' });
    assert.equal(tree.props.title, '执行');
    assert.equal(section.title, 'Execution');
    assert.equal(render({ screen: 'General', sectionTitle: '执行' }), null);
    assert.equal(patchedReturn('settings-permissions-description', { Kc: true }), '修改文件、终端和 MCP 工具的权限。');
    assert.equal(patchedReturn('display-prop-4854467', { p: false }), '配置链接打开方式与内置浏览器偏好设置。');
    const plan = patchedReturn('owned-plan-instruction', { A });
    const text = value => typeof value === 'object' ? value.props.children.map(text).join('') : String(value);
    assert.equal(text(plan), '输入 / 并选择 plan，让智能体生成计划。');
    const pills = plan.props.children.filter(child => typeof child === 'object' && child.type === 'code');
    assert.deepEqual(pills.map(text), ['/', 'plan']);
    for (const id of ['feedback-submit-category-map', 'model-label-parser']) {
        const item = returnFixture.find(x => x.id === id);
        assert.ok(item, id);
        assert.equal(manifest.rules.some(rule => rule.start >= item.start && rule.start < item.start + item.source.length), false, id);
    }
});

test('owned empty-state grammar preserves opaque searches and generic headers never translate user group names', () => {
    const u = { emptyMessagePlural: '自动化' }, L = 'Read  /tmp/Projects';
    const empty = ruleContaining('"No ",u.emptyMessagePlural," match');
    assert.equal(vm.runInNewContext('[' + empty.after + '].join("")', { u, L }), '没有匹配“Read  /tmp/Projects”的自动化。');
    const initial = ruleContaining('"No ",u.emptyMessagePlural,\n" yet"');
    assert.equal(vm.runInNewContext('[' + initial.after + '].join("")', { u }), '尚无自动化');
    const A = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const header = patchedReturn('opaque-section-header', { A, YN: () => false, lt: 'icon', dj: (...values) => values.filter(Boolean).join(' ') });
    const text = value => value == null || value === false ? '' : typeof value === 'object' ? value.props.children.map(text).join('') : String(value);
    for (const title of ['Read', 'Projects', 'Read  /tmp/Projects']) assert.equal(text(header({ title, isCollapsible: false })), title);
});

test('the new-account secret hint is fully Chinese and preserves the provider interpolation', () => {
    const rule = ruleContaining('`Secret for a new ${Ba.provider} account`');
    const Ba = { provider: 'Read', value: 'opaque  input' }, original = JSON.stringify(Ba);
    assert.equal(vm.runInNewContext(rule.after, { Ba }), '新 Read 账户的密钥');
    assert.equal(JSON.stringify(Ba), original);
    assert.match(rule.after, /\$\{Ba\.provider\}/);
});

const screenshotFixture = require('./fixtures/frontend-screenshots-2290.json');
function screenshotValue(id, context = {}, patch = true) {
    const item = screenshotFixture.find(row => row.id === id);
    assert.ok(item, id);
    let source = item.source;
    if (patch) for (const rule of manifest.rules.filter(rule => rule.start >= item.start && rule.start < item.start + item.source.length).reverse()) {
        const offset = rule.start - item.start;
        assert.equal(source.slice(offset, offset + rule.before.length), rule.before);
        source = source.slice(0, offset) + rule.after + source.slice(offset + rule.before.length);
    }
    return vm.runInNewContext(item.mode === 'git-method' ? '({' + source + '})[' + JSON.stringify(id.slice(4)) + ']' : '(' + source + ')', context);
}

test('screenshot sidebar families localize display names while sort group filter and callbacks keep machine values', () => {
    const group = screenshotValue('sidebar-group-labels', { H: false });
    assert.equal(group.project, '项目');
    assert.equal(group.status, '状态');
    assert.equal(group.none, '无');
    assert.deepEqual(Object.keys(group), ['project', 'repo', 'location', 'status', 'none']);
    assert.equal(screenshotValue('sidebar-sort-projects-title', { H: false }), '排序项目');
    assert.equal(screenshotValue('sidebar-display-worktree', { J: true, H: false, G: true }), '工作树');
    const filters = screenshotValue('sidebar-custom-filters'), original = screenshotValue('sidebar-custom-filters', {}, false);
    assert.equal(filters[0].id, 'last_7_days');
    assert.equal(filters[0].label, '最近 7 天');
    assert.equal(filters[0].filterConversation.toString(), original[0].filterConversation.toString());
    const sort = screenshotValue('sidebar-sort-options');
    assert.deepEqual([...sort].map(row => row.value), ['last_updated', 'last_user_prompt', 'custom']);
    assert.deepEqual([...sort].map(row => row.label), ['最近更新', '最后提示时间', '自定义顺序']);
});

test('model badges and default agent names localize only owned display defaults', () => {
    const A = { Fragment: 'fragment', createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const text = node => node == null || node === false ? '' : typeof node === 'object' ? node.props.children.map(text).join('') : String(node);
    const helper = vm.runInNewContext(require('../lib/frontend-text').buildFrontendTextSource() + ';__agFrontendText2290');
    const render = screenshotValue('model-badge-renderer', { A, PD: () => 'tooltip', lt: 'icon', ZA: 'tooltip', __agFrontendText2290: helper, __agFrontendModelBadgeLabels2290: require('../lib/static-ui-labels').modelBadgeLabels });
    for (const [tagTitle, label] of [['New', '新'], ['Notice', '提示'], ['Unavailable', '不可用'], ['Read', 'Read'], ['toString', 'toString']]) {
        for (const tagDescription of [undefined, 'opaque  Read']) {
            const option = { tagTitle, tagDescription, label: 'Gemini Medium', value: 'model/medium' }, original = JSON.stringify(option);
            assert.equal(text(render({ option })), label + (tagDescription ?? ''));
            assert.equal(JSON.stringify(option), original);
        }
    }
    assert.equal(screenshotValue('main-agent-default', { hk: () => new Map() }), '主智能体');
    for (const mainAgentName of ['Main Agent', 'plan-controller', 'task-worker']) assert.equal(screenshotValue('main-agent-default', { hk: () => new Map([['agentScriptsFeature', { mainAgentName }]]) }), mainAgentName);
});

test('screenshot project menus and counts preserve type records and opaque project names', () => {
    const w = { capitalized: 'Project', lowercase: 'project' }, saved = JSON.stringify(w);
    assert.equal(screenshotValue('project-menu-copyLabel', { w }), '复制项目名称');
    assert.equal(screenshotValue('project-menu-settingsLabel', { w, R: true }), '项目设置');
    assert.equal(screenshotValue('project-menu-deleteLabel', { w, Q: false }), '删除项目');
    assert.equal(screenshotValue('project-menu-archiveLabel', { w, S: true, c: { label: 'Read' } }), 'Read');
    assert.equal(JSON.stringify(w), saved);
    const count = screenshotValue('project-conversation-count');
    const input = { activeCount: 1, archivedCount: 2 }, original = JSON.stringify(input);
    assert.equal(count(input), '1 个活跃会话和2 个归档会话');
    assert.equal(JSON.stringify(input), original);
    assert.equal(screenshotValue('project-description', { l: false, R: false, Ra: false, B: w, $a: false }), '管理项目文件夹和设置。');
});

test('project deletion display preserves names counts callbacks and machine type', () => {
    const A = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }), useCallback: callback => callback, useMemo: callback => callback() };
    const text = node => node == null || node === false ? '' : typeof node === 'object' ? node.props.children.map(text).join('') : String(node);
    const h = { capitalized: 'Project', lowercase: 'project' }, calls = [];
    const render = screenshotValue('project-delete-dialog', { A, OT: () => h, wE: () => ({ logEvent: value => calls.push(value) }), Mg: {}, jB: 'dialog', aB: 'button', xBb: screenshotValue('project-conversation-count') });
    const onClose = () => calls.push('close'), onConfirm = () => calls.push('confirm');
    const tree = render({ isOpen: true, projectName: 'Read  /tmp/Projects', activeConversationCount: 2, archivedConversationCount: 1, onClose, onConfirm });
    assert.equal(tree.props.title, '删除项目');
    assert.match(text(tree), /确定要删除项目 Read  \/tmp\/Projects？/);
    assert.match(text(tree), /永久删除其中的2 个活跃会话和1 个归档会话/);
    assert.deepEqual(calls, []);
    assert.equal(h.lowercase, 'project');
});

test('overview and git views localize display fields without touching refs keys or action implementations', () => {
    const overview = screenshotValue('overview-section-options');
    assert.deepEqual([...overview].map(row => row.title), ['子智能体', '后台任务', '目标', '文档', '交付件', '链接', '已修改的文件', '上传文件']);
    assert.deepEqual([...overview].map(row => row.id), [...screenshotValue('overview-section-options', {}, false)].map(row => row.id));
    const state = { upstreamBranch: 'origin/Read', targetBranch: 'origin/main', currentRef: 'Read  /tmp/Projects', commitsAhead: 2, mergeBaseCommitId: 'opaque', stagedChanges: ['a'] }, original = JSON.stringify(state);
    const actions = screenshotValue('git-getActions')(state), rawActions = screenshotValue('git-getActions', {}, false)(state);
    assert.deepEqual([...actions].map(row => row.label), ['提交', '修改提交', '推送']);
    assert.equal(actions[2].tooltip, '推送 2 个提交到 origin/Read');
    for (let i = 0; i < actions.length; i++) { assert.equal(actions[i].key, rawActions[i].key); assert.equal(actions[i].run.toString(), rawActions[i].run.toString()); assert.equal(actions[i].predicate.toString(), rawActions[i].predicate.toString()); }
    const views = screenshotValue('git-getDiffViewModes')(state);
    assert.equal(views[1].detail, state.currentRef);
    assert.equal(views[1].subtitle, '自 origin/main 以来的全部更改');
    assert.equal(views[0].id, 'staged_unstaged');
    assert.equal(JSON.stringify(state), original);
    assert.equal(/This conversation/.test(screenshotValue('open-elsewhere-message')), false);
});

test('disclosure labels and token summaries preserve unknown overrides units and raw category keys', () => {
    const A = { Fragment: 'fragment', createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const helper = vm.runInNewContext(require('../lib/frontend-text').buildFrontendTextSource() + ';__agFrontendText2290');
    const render = screenshotValue('disclosure-button', { A, aB: 'button', lt: 'icon', dj: (...x) => x.filter(Boolean).join(' '), __agFrontendText2290: helper });
    assert.equal(render({ count: 3 }).props.children[0].props['aria-label'], '再显示 3 项');
    assert.equal(render({ count: 3, label: 'Read  /tmp/Projects' }).props.children[0].props['aria-label'], 'Read  /tmp/Projects');
    assert.equal(render({ count: 3, noun: 'Read' }).props.children[0].props['aria-label'], 'See 3 more Read');
    const rule = ruleContaining('`${d.label}: ${d.tokens.toLocaleString()} tokens`');
    for (const [label, expected] of [['Rules', '规则'], ['Mcp Tools', 'MCP 工具'], ['Read  /tmp/Projects', 'Read  /tmp/Projects']]) {
        const d = { label, tokens: 1234, color: 'opaque' }, original = JSON.stringify(d);
        assert.equal(vm.runInNewContext(rule.after, { d, __agFrontendText2290: helper }), expected + ': ' + (1234).toLocaleString() + ' tokens');
        assert.equal(JSON.stringify(d), original);
    }
});

test('public marketplace display tuples are exact and never mutate catalog objects or mixed groups', () => {
    const catalog = vm.runInNewContext(require('../lib/frontend-text').buildFrontendTextSource() + ';__agFrontendCatalog2290');
    assert.equal(manifest.catalogDisplay.items.length, 71);
    const row = manifest.catalogDisplay.items.find(x => x.displayName === 'Browserbase');
    assert.ok(row);
    const item = { ...row, kind: { case: 'plugin' } }, original = JSON.stringify(item);
    assert.equal(catalog.description(item, item.description), row.translatedDescription);
    for (const changed of [{ id: 'unknown' }, { marketplace: 'custom' }, { displayName: 'Read' }, { description: 'Read' }, { kind: { case: 'skill' } }]) {
        const custom = { ...item, ...changed };
        assert.equal(catalog.description(custom, custom.description), custom.description);
    }
    assert.equal(catalog.description(item, 'Read'), 'Read');
    assert.equal(JSON.stringify(item), original);
    const groupRow = manifest.catalogDisplay.groups.find(x => x.displayName === 'Business');
    const group = { ...groupRow, items: [item] }, saved = JSON.stringify(group);
    assert.equal(catalog.group(group, 'displayName'), groupRow.translatedName);
    assert.equal(catalog.group(group, 'description'), groupRow.translatedDescription);
    assert.equal(catalog.group({ ...group, items: [item, { ...item, id: 'custom' }] }, 'displayName'), group.displayName);
    assert.equal(catalog.group({ ...group, items: [] }, 'description'), group.description);
    assert.equal(catalog.group({ ...group, description: 'Read' }, 'description'), 'Read');
    assert.equal(JSON.stringify(group), saved);
    const grid = ruleContaining('description:Na.description,logo:Na.logo');
    assert.equal(vm.runInNewContext('({' + grid.after + '})', { Na: item, __agFrontendCatalog2290: catalog }).description, row.translatedDescription);
});

test('the actual marketplace disclaimer preserves its privacy link and unknown flag text', () => {
    const A = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const render = screenshotValue('marketplace-disclaimer', { A, mXa: () => () => {}, dj: (...x) => x.filter(Boolean).join(' '), kD: 'link' });
    const dict = require('../lib/dictionary').loadDictionary();
    const sentences = Object.keys(dict).filter(key => key.startsWith('Google does not control the availability') && !key.includes('Your data') || key.startsWith('Your data from third party') || key.startsWith('Google will protect any such data'));
    assert.equal(sentences.length, 3);
    const input = sentences.join(' ') + ' {privacyPolicyLink}', tree = render({ text: input });
    assert.equal(tree.props.children[0], sentences.map(key => dict[key]).join(' ') + ' ');
    const link = tree.props.children[1];
    assert.equal(link.props.href, 'https://policies.google.com/privacy');
    assert.equal(link.props.children[0].props.href, 'https://policies.google.com/privacy');
    assert.equal(link.props.children[0].props.children[0], 'https://policies.google.com/privacy');
    assert.equal(render({ text: 'Read  /tmp/Projects {privacyPolicyLink}' }).props.children[0], 'Read  /tmp/Projects ');
    assert.equal(render({ text: 'Read  /tmp/Projects' }).props.children[0], 'Read  /tmp/Projects ');
    for (const unknown of [input + ' Additional terms apply.', sentences.join(' '), input.replace('{privacyPolicyLink}', '{otherLink}')]) {
        const prefix = unknown.includes('{privacyPolicyLink}') ? unknown.slice(0, unknown.indexOf('{privacyPolicyLink}')) : unknown + ' ';
        assert.equal(render({ text: unknown }).props.children[0], prefix);
    }
});

test('quota refresh descriptions use only the known duration grammar', () => {
    const helper = vm.runInNewContext(require('../lib/frontend-text').buildFrontendTextSource() + ';__agFrontendText2290');
    const render = screenshotValue('quota-display', { __agFrontendText2290: helper });
    const a = { remaining: { case: 'remainingFraction', value: .42 }, description: 'You have used some of your weekly limit, it will fully refresh in 2h 5m.' }, original = JSON.stringify(a);
    assert.equal(render(a).refreshText, '您已使用部分每周限额，将在 2 小时 5 分钟 后完全刷新。');
    assert.equal(render(a).remainingFraction, .42);
    assert.equal(JSON.stringify(a), original);
    for (const [description, expected] of [
        ['You have used some of your 5-hour limit, it will fully refresh in 5m.', '您已使用部分 5 小时限额，将在 5 分钟 后完全刷新。'],
        ['Your baseline quota will refresh in 1.5 hours.', '您的基准配额将在 1.5 小时 后刷新。'],
        ['Your baseline quota will refresh in 1.5 hours. To continue using this model now, enable AI Credit overages.', '您的基准配额将在 1.5 小时 后刷新。若要立即继续使用此模型，请启用 AI 额度超量使用。'],
        ['To continue using this model now, enable AI Credit overages.', '若要立即继续使用此模型，请启用 AI 额度超量使用。'],
    ]) assert.equal(render({ ...a, description }).refreshText, expected);
    for (const description of ['Your baseline quota will refresh in Model-X.', 'Your baseline quota will refresh in 1.5 hours. Additional terms apply.', 'You have used some of your 5-hour limit, it will fully refresh in Model-X.', 'To continue using this model now, enable AI Credit overages. New sentence Read.']) assert.equal(render({ ...a, description }).refreshText, description);
    for (const description of ['Read', 'Read  /tmp/Projects', 'You have used some of your weekly limit, new wording Read', 'You have used some of your weekly limit, it will fully refresh in Model-X.']) assert.equal(render({ ...a, description }).refreshText, description);
});

test('the standalone conversation section localizes only its display title', () => {
    const k = { label: 'Read' }, C = true;
    const header = screenshotValue('standalone-conversation-header', { k, C });
    assert.equal(header.title, '会话列表');
    assert.equal(header.type, 'section-header');
    assert.equal(header.id, 'section-standalone');
    assert.equal(header.collapseId, 'standalone');
    assert.equal(header.headerActions, k);
    assert.equal(header.isCollapsed, C);
    assert.equal(header.isCollapsible, true);
});

test('live appearance readers translate selected defaults and preserve raw theme selections', () => {
    const helper = vm.runInNewContext(require('../lib/frontend-text').buildFrontendTextSource() + ';__agFrontendText2290');
    const contrast = screenshotValue('contrast-display-resolver');
    assert.equal(contrast(1), '默认');
    assert.equal(contrast(2), '增强');
    const selected = [];
    const A = { useMemo: fn => fn(), createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const IQ = patchedReturn('IQ-renderer', { A, PD: () => 'test', dj: (...values) => values.filter(Boolean).join(' '), EQ: 'select', FQ: 'trigger', GQ: 'content', HQ: 'option', ZA: 'tooltip', lt: 'icon' });
    for (const v of ['Default Light', 'Default Dark', 'Default', 'Read  /tmp/Projects']) {
        const props = screenshotValue('theme-preset-dropdown-props', { v, p: { [v]: {} }, O: value => selected.push(value), __agFrontendText2290: helper });
        assert.equal(props.value, v === 'Read  /tmp/Projects' ? v : helper(v));
        assert.equal(props.displayResolver(v), props.value);
        assert.deepEqual([...props.options], [v]);
        const tree = IQ(props);
        tree.props.onValueChange(props.value);
        assert.equal(selected.at(-1), v);
    }
    assert.equal(screenshotValue('browser-download-dir-change'), '更改…');
    assert.equal(screenshotValue('featured-details-config').children, '详情');
    for (const [c, expected] of [['Featured', '精选'], ['Firebase', 'Firebase'], ['Read  /tmp/Projects', 'Read  /tmp/Projects']]) assert.equal(screenshotValue('featured-eyebrow-text', { A, c, __agFrontendText2290: helper }).props.children[0], expected);
});

test('live quota display readers preserve custom metadata while translating confirmed UI fields', () => {
    const helper = vm.runInNewContext(require('../lib/frontend-text').buildFrontendTextSource() + ';__agFrontendText2290');
    const A = { Fragment: 'fragment', useId: () => 'test', createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const render = screenshotValue('quota-Qub', { A, XP: 'row', Pub: 'quota', __agFrontendText2290: helper });
    for (const [label, expected] of [['Weekly Limit Remaining', '每周限额剩余'], ['Five Hour Limit Remaining', '5 小时限额剩余'], ['Read', 'Read']]) assert.equal(render({ label, remainingFraction: .42 }).props.label.props.children[0], expected);
    const groupRender = screenshotValue('quota-Rub', { A, YP: 'section', WP: 'card', XP: 'row', __agFrontendText2290: helper });
    for (const [displayName, expected] of [['Gemini Models', 'Gemini 模型'], ['Claude and GPT models', 'Claude 与 GPT 模型'], ['Gemini Medium', 'Gemini Medium']]) {
        const group = { displayName, buckets: [] }, original = JSON.stringify(group);
        assert.equal(groupRender({ group }).props.title.props.children[0].props.children[0], expected);
        assert.equal(JSON.stringify(group), original);
    }
    const E = 'You can upgrade to a Google AI Ultra plan to receive higher rate limits.';
    assert.equal(screenshotValue('account-upgrade-description', { d: false, g: false, E, __agFrontendText2290: helper }), '您可以升级到 Google AI Ultra 计划以获取更高的速率限制。');
    assert.equal(screenshotValue('account-upgrade-description', { d: false, g: false, E: 'Read  /tmp/Projects', __agFrontendText2290: helper }), 'Read  /tmp/Projects');
});

test('the project delete button handles known types without partly translating a custom noun', () => {
    const A = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const helper = vm.runInNewContext(require('../lib/frontend-text').buildFrontendTextSource() + ';__agFrontendText2290');
    for (const [capitalized, expected] of [['Project', '删除项目'], ['Workspace', '删除工作区'], ['Read', 'Delete Read']]) {
        const B = { capitalized }, original = JSON.stringify(B);
        const tree = screenshotValue('project-delete-button', { A, B, p: false, __agFrontendText2290: helper });
        assert.equal(tree.props.children.join(''), expected);
        assert.equal(tree.props['data-testid'], 'delete-project-button');
        assert.equal(JSON.stringify(B), original);
    }
});

test('sidebar project accessibility labels use complete static display phrases', () => {
    const labels = screenshotFixture.filter(row => row.id.startsWith('sidebar-accessibility-'));
    assert.equal(labels.length, 2);
    const options = labels.find(row => row.source === '"Project options"');
    const add = labels.find(row => row.source.includes('Create New Project'));
    assert.equal(screenshotValue(options.id), '项目选项');
    for (const ariaLabel of ['CustomNoun', 'Project options', 'Read  /tmp/Projects']) {
        const c = { ariaLabel }, f = () => {}, d = true;
        const props = screenshotValue('sidebar-project-options-props', { c, f, d });
        assert.equal(props.ariaLabel, ariaLabel);
        assert.equal(props.isOpen, d);
        assert.equal(props.onOpenChange, f);
        assert.equal(c.ariaLabel, ariaLabel);
    }
    for (const [I, expected] of [[false, '创建新项目'], [true, '添加工作区']]) {
        assert.equal(screenshotValue(add.id, { I }), expected);
        assert.equal(screenshotValue('sidebar-add-project-tooltip', { I }), expected);
    }
});

test('theme display collisions keep each raw preset selectable in the actual dropdown', () => {
    const helper = vm.runInNewContext(require('../lib/frontend-text').buildFrontendTextSource() + ';__agFrontendText2290');
    const A = { useMemo: fn => fn(), createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const IQ = patchedReturn('IQ-renderer', { A, PD: () => 'test', dj: (...values) => values.filter(Boolean).join(' '), EQ: 'select', FQ: 'trigger', GQ: 'content', HQ: 'option', ZA: 'tooltip', lt: 'icon' });
    const p = { 'Default Light': {}, '默认浅色': {}, 'Default Dark': {}, '默认深色': {}, Default: {}, '默认': {}, Read: {} }, received = [];
    for (const v of Object.keys(p)) {
        const props = screenshotValue('theme-preset-dropdown-props', { v, p, O: key => received.push(key), __agFrontendText2290: helper });
        assert.equal(props.value, props.displayResolver(v));
        IQ(props).props.onValueChange(props.displayResolver(v));
        assert.equal(received.at(-1), v);
    }
});

test('account upgrade display keeps localized sibling branches and opaque project IDs', () => {
    const helper = vm.runInNewContext(require('../lib/frontend-text').buildFrontendTextSource() + ';__agFrontendText2290');
    const A = { Fragment: 'fragment', createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    assert.equal(screenshotValue('account-upgrade-description', { d: true, __agFrontendText2290: helper }), '已通过企业网关认证');
    const E = 'Read  /tmp/Projects', h = 'raw-project-id';
    const tree = screenshotValue('account-upgrade-description', { A, d: false, g: true, h, E, __agFrontendText2290: helper });
    const text = value => value == null ? '' : typeof value === 'object' ? value.props.children.map(text).join('') : String(value);
    assert.equal(text(tree), '项目 ID： ' + h + E);
});

test('the actual review tab reader translates its fixed provider while custom tab titles remain opaque', () => {
    const A = { Fragment: 'fragment', createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const review = screenshotValue('live-review-definition');
    assert.equal(review.getTabTitle(), '审查');
    const renderer = screenshotValue('live-review-tab-renderer', { A, hk: () => new Map(), YN: () => false, H5: { reviewChanges: review, fileView: { getTabTitle: content => content.name, getTabIcon: () => 'file' } }, AS: () => [], BS: () => undefined, Oq: () => false, $Rb: () => undefined, kIc: {}, sW: {}, dj: (...values) => values.filter(Boolean).join(' '), lt: 'icon', lA: 'menu', ZA: 'tooltip' });
    for (const [content, expected] of [[{ type: 'reviewChanges', reviewChanges: {} }, '审查'], [{ type: 'fileView', name: 'Review' }, 'Review'], [{ type: 'fileView', name: 'Read  /tmp/Review' }, 'Read  /tmp/Review']]) {
        const tab = { id: 'raw-tab-id', content }, original = JSON.stringify(tab);
        const tree = renderer({ tab, isActive: true, onClose: () => {} }), button = tree.props.children[0].props.children[0];
        assert.equal(button.props.title, expected);
        assert.equal(button.props['data-tab-id'], 'raw-tab-id');
        const close = button.props.children.find(child => child && typeof child === 'object' && child.props.children?.[0]?.props?.['aria-label'])?.props.children[0];
        assert.equal(close.props['aria-label'], '关闭 ' + expected);
        assert.equal(JSON.stringify(tab), original);
    }
});

test('Models and Usage translates the upgrade text from its actual upstream user tier', () => {
    const helper = vm.runInNewContext(require('../lib/frontend-text').buildFrontendTextSource() + ';__agFrontendText2290');
    const A = { useRef: current => ({ current }), useState: initial => [initial, () => {}], useCallback: fn => fn, useMemo: fn => fn(), useEffect: () => {}, createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    for (const [upgradeSubscriptionText, expected] of [
        ['You can upgrade to a Google AI Ultra plan to receive higher rate limits.', '您可以升级到 Google AI Ultra 计划以获取更高的速率限制。'],
        ['Read  /tmp/Projects', 'Read  /tmp/Projects'],
        ['You can upgrade to a Google AI Ultra plan to receive higher rate limits. Additional terms apply.', 'You can upgrade to a Google AI Ultra plan to receive higher rate limits. Additional terms apply.'],
    ]) {
        const user = { userTier: { description: 'opaque-plan-name', upgradeSubscriptionText } }, original = JSON.stringify(user);
        const render = screenshotValue('models-usage-plan-renderer', { A, mu: 'user', Il: 'auth', JBa: 'credits', Ql: selector => ({ user, auth: { state: 'signedIn', context: {} }, credits: { useAICredits: false } })[selector], dm: () => ({}), tB: () => () => {}, iJ: () => ({ product: { nameShort: 'Antigravity' } }), atb: new Map([['useAICredits', true]]), Sub: () => () => {}, UP: 'page', YP: 'section', WP: 'card', XP: 'row', aB: 'button', lt: 'icon', yw: 'spinner', __agFrontendText2290: helper });
        const tree = render({ isActive: false });
        const row = tree.props.children[0].props.children[0].props.children[0];
        assert.equal(row.props.description, expected);
        assert.equal(row.props.label.props.children.at(-1), 'opaque-plan-name');
        assert.equal(JSON.stringify(user), original);
    }
});

test('plugin delete tooltip uses the actual producer and renderer while preserving the plugin payload', () => {
    const A = { Fragment: 'fragment', useState: initial => [initial, () => {}], useId: () => 'test', useCallback: fn => fn, createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
    const nodes = tree => tree && typeof tree === 'object' ? [tree, ...tree.props.children.flatMap(nodes)] : [];
    const produce = screenshotValue('plugin-settings-row-producer', { A, rS: 'row', Zwb: 'badge' });
    const render = screenshotValue('customization-settings-row-renderer', { A, aB: 'button', ZA: 'tooltip', lt: 'icon', $P: 'switch' });
    const plugin = { name: 'raw-plugin-id', displayName: 'Read', path: 'C:/synthetic/Read', description: 'You can upgrade to a Google AI Ultra plan to receive higher rate limits.' }, original = JSON.stringify(plugin), received = [];
    const props = produce({ plugin, onDeletePlugin: value => received.push(value) }).props;
    const tree = render(props), all = nodes(tree);
    const button = all.find(node => node.type === 'button' && node.props.onClick === props.onDelete);
    assert.equal(button.props['aria-label'], '删除插件');
    assert.ok(all.some(node => node.type === 'tooltip' && node.props.children[0] === '删除插件'));
    assert.equal(props.name, plugin.displayName);
    assert.equal(props.description, plugin.description);
    assert.equal(props.path, plugin.path);
    button.props.onClick();
    assert.equal(received[0], plugin);
    assert.equal(JSON.stringify(plugin), original);
    for (const deleteTitle of ['Read', 'Delete plugin']) assert.ok(nodes(render({ ...props, deleteTitle })).some(node => node.type === 'button' && node.props['aria-label'] === deleteTitle));
});
