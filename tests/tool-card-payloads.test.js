const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { getToolCardPayloadReplacements } = require('../lib/tool-card-payloads');
const { getToolCardSourceReplacements } = require('../lib/tool-card-source');
const { translateDomFixture, dictionary } = require('./helpers/localization-fixtures');
const fixture = fs.readFileSync(path.join(__dirname, 'fixtures/tool-card-payloads.txt'), 'utf8').replace(/\r\n/g, '\n');
const children = value => value === undefined ? [] : Array.isArray(value) ? value : [value];

function patchedFixture() {
    let source = fixture;
    for (const [before, after] of getToolCardPayloadReplacements()) {
        assert.equal(source.split(before).length - 1, 1, before.slice(0, 100));
        source = source.replace(before, () => after);
    }
    const [before, after] = getToolCardSourceReplacements()[0];
    assert.equal(source.split(before).length - 1, 1);
    return source.replace(before, () => after);
}

function runtime(source = patchedFixture(), overrides = {}) {
    const calls = [];
    let settings = { debug: false, ...overrides };
    const A = {
        Fragment: 'fragment',
        createElement: (type, props, ...values) => ({ type, props: { ...props, ...(values.length ? { children: values.length === 1 ? values[0] : values } : {}) } }),
        useState: value => [typeof value === 'function' ? value() : value, () => {}],
        useMemo: fn => fn(), useCallback: fn => fn, useContext: () => undefined, useId: () => 'fixture-id',
    };
    const pass = name => props => A.createElement(name, props, ...children(props.children));
    const context = {
        A, URL, console, Set, JSON, Math,
        J: { CortexStepStatus: Object.fromEntries(['INVALID','WAITING','RUNNING','DONE','ERROR','CANCELED'].map(value => [value, value])), CortexStepType: { ERROR_MESSAGE: 'ERROR_MESSAGE' } },
        QY: value => ['WAITING','RUNNING'].includes(value), Hi: (...values) => values.filter(Boolean).join(' '),
        vZ: ({ text }) => A.createElement('span', null, text), Z: props => A.createElement('icon', props),
        rZ: 'card', QZ: ({ renderInfo, fallbackMarkdown }) => A.createElement('pre', null, renderInfo?.markdown || fallbackMarkdown),
        QKb: ({ text }) => A.createElement('div', null, text), EQ: props => A.createElement('section', null, props.title, props.children),
        iA: pass('tooltip'), lA: pass('button'), pZ: pass('button'), LZ: props => A.createElement('span', null, props.idleFallback, A.createElement('button', { onClick: () => calls.push('nested-open') }, 'Open')),
        aZ: fn => fn, EF: () => (...args) => calls.push(args), wg: { VIEW_SUBAGENT_FROM_CHAT: 'view' }, INb: new Set(),
        bC: () => ({ cascadeContext: { debug: { debugMode: settings.debug } }, renderers: { markdown: pass('pre') }, customLinks: {}, userStatus: {},
            stepHandler: { openFile: (...args) => calls.push(args), onViewSubagent: value => calls.push(value), openMcpAppInAuxPane: value => calls.push(value) } }),
        wE: () => ({ openUrlInAgyBrowser: async value => calls.push(value), openUrlInSystemBrowser: value => calls.push(value) }),
        Fj: () => ({ get: key => key === 'enableRawErrorDetails' ? true : undefined }),
        oq: value => ({ ...value, isBenign: value?.isBenign || false }), pHb: () => settings.quotaMessage ? { message: settings.quotaMessage } : null,
        SY: value => value?.uri, ig: value => value.renderInfo,
        lda: value => (value?.titleParts || []).filter(part => part.part.case === 'file').map(part => part.part.value.uri),
        lg: value => value?.title || '', oda: value => !value || /^[A-Z]{2}/.test(value) ? value : value[0].toLowerCase() + value.slice(1),
        OZ: value => !!value?.markdown, MNb: () => false, ONb: pass('diff'), Vr: ['info'],
        nq: ({ completedInteractions = [] }) => completedInteractions.some(value => value.rejected),
        nta: ({ completedInteractions = [], requestedInteraction }) => requestedInteraction?.target || completedInteractions.find(value => value.target)?.target,
        VNb: {}, uNb: pass('progress'), TRb: pass('interaction'), ORb: pass('app-view'), $Nb: pass('details'),
        QRb: () => true, RRb: () => 'Open', SRb: () => false, PRb: () => true, qLb: pass('review'), BS: props => A.createElement('div', null, props.trigger, props.children),
        tE: () => 'fixture-cascade', GZ: () => ({ sendInteraction: (...args) => calls.push(args) }), Vb: (_, value) => value,
        ao: (value, validate) => { try { const data = JSON.parse(value); return { success: validate(data), data }; } catch { return { success: false, error: { message: 'fixture parse' } }; } },
        Df: value => ({ value, with() { return this; }, toString() { return value; } }), Xf: { basename: value => (value.value || value).split('/').at(-1) },
        eD: () => '', hD: value => value,
    };
    context.iD = props => A.createElement('button', { title: props.fileUri, onClick: props.openUri }, props.contentOverride ?? context.payloadFileLeaf(props.fileUri.split('/').at(-1)));
    vm.runInNewContext(source + ';globalThis.exports={YKb,ZKb,$Kb,PZ,NNb,RNb,RZ,TNb,KNb,uE,oSb,payloadRegistry,HNb,ENb,GNb,wNb,yNb,zNb,vNb,ANb,BNb,CNb,payloadFileLeaf,payloadArtifactFileLeaf,$Nb};', context);
    context.payloadFileLeaf = context.exports.payloadFileLeaf;
    return { ...context.exports, A, calls, configure: value => { settings = { ...settings, ...value }; } };
}

function expand(value) {
    if (Array.isArray(value)) return value.map(expand);
    if (value == null || typeof value !== 'object') return value;
    if (typeof value.type === 'function') return expand(value.type(value.props));
    return { ...value, props: { ...value.props, children: children(value.props.children).map(expand) } };
}

function text(value) {
    return Array.isArray(value) ? value.map(text).join('') : value == null || value === false ? '' : typeof value !== 'object' ? String(value) : text(value.props.children);
}

function walk(value, visit) {
    if (Array.isArray(value)) { value.forEach(child => walk(child, visit)); return; }
    if (!value || typeof value !== 'object') return;
    visit(value);
    walk(value.props.children, visit);
}

function translated(value) {
    const tree = expand(value);
    let result;
    translateDomFixture({ sourceText: '', sourceTitle: '', exercise({ target, FakeElement, dispatch }) {
        const nodes = [];
        const build = (element, parent) => {
            if (Array.isArray(element)) return element.flatMap(child => build(child, parent));
            if (element == null || element === false) return [];
            if (typeof element !== 'object') return [{ nodeType: 3, nodeValue: String(element), parentElement: parent, parentNode: parent }];
            const attrs = Object.fromEntries(Object.entries(element.props).filter(([key, value]) => key !== 'children' && typeof value === 'string'));
            const node = new FakeElement(String(element.type).toUpperCase(), attrs);
            node.parentElement = node.parentNode = parent;
            node.childNodes = children(element.props.children).flatMap(child => build(child, node));
            nodes.push(node);
            return [node];
        };
        const roots = build(tree, target);
        target.childNodes = roots;
        dispatch([{ type: 'childList', target, addedNodes: roots }]);
        const once = target.textContent;
        dispatch([{ type: 'childList', target, addedNodes: roots }]);
        assert.equal(target.textContent, once, 'repeated observer delivery stays stable');
        result = { text: target.textContent, nodes, tree };
    } });
    return result;
}

test('error labels translate at their source while raw error parts, IDs, URLs and quota CTA remain isolated', () => {
    const r = runtime();
    assert.equal(r.YKb({ status: 'ERROR', step: { case: 'grepSearch', value: {} } }), '搜索时出错');
    const error = { userErrorMessage: 'Read', shortError: 'Open', fullError: 'Read\r\nOpen', errorId: 'Read' };
    const card = r.ZKb({ step: { type: 'TOOL', status: 'ERROR', step: { case: 'errorMessage', value: {} } }, errorDetails: error, debugMode: true });
    const title = translated(card.props.title);
    assert(title.text.includes('Read'));
    assert.equal(translated(card.props.stepDisplayElement).text, '错误 ID：Read');
    const details = translated(card.props.supplementaryView);
    assert(details.text.includes('Read'));
    assert(details.text.includes('Open'));
    const parts = ['text', 'codeText', 'fileUri', 'directoryUri', 'url'].map(kind => ({ part: { case: kind, value: kind === 'url' ? 'https://Read/' : kind.endsWith('Uri') ? 'file:///D:/Read' : 'Read' } }));
    const mixed = r.ZKb({ step: { type: 'TOOL', status: 'ERROR', step: { case: 'errorMessage', value: {} } }, errorDetails: { errorParts: parts, errorCodePrefix: 'Open' } });
    assert.equal(translated(mixed.props.title).text, '错误OpenReadReadReadReadread');
    r.configure({ quotaMessage: r.A.createElement('button', { onClick: () => r.calls.push('quota') }, 'Open') });
    const quota = r.ZKb({ step: { type: 'ERROR_MESSAGE', status: 'ERROR', step: { case: 'errorMessage', value: {} } }, errorDetails: { ...error, isBenign: true, errorCode: 429 } });
    const quotaTree = expand(quota.props.title);
    assert(translated(quotaTree).text.includes(dictionary.Open));
    walk(quotaTree, node => { if (node.type === 'button') node.props.onClick(); });
    assert(r.calls.includes('quota'));
    const mcp = translated(r.$Nb({ mcpStep: { media: [], result: { case: 'none' } }, errorDetailsProp: { errorCodePrefix: 'Open', userErrorMessage: 'Read' } }));
    assert.equal(mcp.text, 'Open: Read');
    assert.equal(translated(r.$Nb({ mcpStep: { media: [], result: { case: 'none' } }, errorDetailsProp: {} })).text, '智能体遇到内部错误。');
});

test('renderInfo mixed leaves and generic permission/progress/error values survive same-word collisions', () => {
    const r = runtime();
    const rich = { titleParts: [
        { part: { case: 'text', value: 'Read' } },
        { part: { case: 'badge', value: { label: 'Open', tooltip: 'Read', icon: 'info' } } },
        { part: { case: 'agent', value: { conversationId: 'fixture', title: 'Read', subtitle: 'Open' } } },
    ] };
    const mixed = translated(r.PZ(rich));
    assert(mixed.text.includes('ReadOpen'));
    assert(mixed.nodes.some(node => node.getAttribute('title') === 'Read'));
    assert(mixed.nodes.some(node => node.getAttribute('aria-label') === '打开子智能体：Read (Open)'));
    assert(mixed.text.includes(dictionary.Open), 'nested UI control remains translatable');
    const input = { step: { args: {}, result: { stepRenderInfo: { titlePrefix: 'Running', progress: { progress: 0, progressTotal: 3, progressMessage: 'Read' } } } },
        status: 'RUNNING', metadata: { toolSummary: 'Open' }, requestedInteraction: { interaction: { case: 'permission', value: { actionDescription: 'Read' } } } };
    const card = r.TNb(input);
    assert.equal(translated(card.props.title).text, 'RunningRead');
    assert(translated(card.props.supplementaryView).text.includes('Read'));
    const failed = r.TNb({ ...input, status: 'ERROR', error: { userErrorMessage: 'Read' }, step: { ...input.step, result: { stepRenderInfo: { showOnError: true } } } });
    assert(translated(failed.props.supplementaryView).text.includes('Read'));
    const unknown = r.RNb({ block: { status: 'DONE', renderInfo: { titlePrefix: 'Read', title: 'Open' } } });
    assert.equal(translated(unknown.props.title).text, 'ReadOpen');
    assert.equal(r.RZ({ toolAction: '  Read  ', toolSummary: 'Open', toolName: 'Unknown', isRunning: true }), 'Read');
    for (const [status, prefix] of [['CANCELED','已取消'],['DONE','']]) {
        const card = r.TNb({ step: { args: {} }, status, metadata: { toolSummary: 'Read' } });
        assert.equal(translated(card.props.title).text, prefix + 'Read');
    }
    assert.equal(translated(r.TNb({ step: { args: {} }, status: 'DONE' }).props.title).text, '通用工具');
    const elicitation = r.TNb({ step: { args: {} }, status: 'WAITING', metadata: { toolSummary: 'Read' }, requestedInteraction: { interaction: { case: 'elicitation', value: { mode: 'form', message: 'Open', requestedSchemaJson: '{"type":"object"}' } } } });
    assert.equal(elicitation.props.isExpanded, true);
    assert.equal(translated(elicitation.props.title).text, 'Read');
    assert(translated(elicitation.props.supplementaryView).text.startsWith('Open'));
});

test('MCP custom title precedence, empty fallback, raw progress/server/tool names and side-pane action stay intact', () => {
    const r = runtime();
    for (const title of [undefined, null, '', 'Read']) {
        const input = { step: { toolCall: { name: 'Read', argumentsJson: '{"value":"Open"}' }, serverName: 'Open', renderInfo: { title }, appView: { resourceUri: 'fixture://app', entrypoints: [] }, progressMessage: 'Read' }, status: 'RUNNING', metadata: { toolAction: 'Read' } };
        const before = JSON.stringify(input);
        const card = r.payloadRegistry.mcpTool.renderer(input);
        const shown = translated(card.props.title).text;
        assert.equal(shown, title ? 'Read' : 'Read · Open—Read');
        assert.equal(JSON.stringify(input), before);
        let stopped = false;
        card.props.cta.props.onClick({ stopPropagation() { stopped = true; } });
        assert(stopped);
        assert.deepEqual(JSON.parse(JSON.stringify(r.calls.at(-1))), { serverName: 'Open', toolName: 'Read', resourceUri: 'fixture://app', title: 'Open', argumentsJson: '{"value":"Open"}' });
    }
    const custom = r.payloadRegistry.mcpTool.renderer({ step: { toolCall: { name: 'hidden fallback' }, serverName: 'hidden server', renderInfo: { titleParts: [{ part: { case: 'agent', value: { conversationId: 'fixture', title: 'Read' } } }] }, progressMessage: 'hidden progress' }, status: 'RUNNING' });
    const shown = translated(custom.props.title).text;
    assert(shown.includes('Read'));
    assert(shown.includes(dictionary.Open));
    assert.equal(shown.includes('hidden'), false);
});

test('system/config fallback strings, file/directory names and subagent labels preserve payload identity', () => {
    const r = runtime();
    for (const value of [{ eventType: 'read' }, { message: 'Read\nOpen' }, { renderInfo: { title: 'Read', titlePrefix: 'Open' } }]) {
        const card = r.payloadRegistry.systemMessage.renderer({ step: value, debugMode: false });
        const shown = translated(card).text;
        assert(shown.includes('Read'));
    }
    assert.equal(r.oSb({ eventType: 'goal_stop' }), '目标验证');
    const fallback = r.$Kb({ status: 'DONE', icon: 'icon', title: 'Read', secondaryTitle: 'Open' });
    assert.equal(translated(fallback.props.title).text, 'Read—Open');
    const richProgress = r.$Kb({ status: 'DONE', icon: 'icon', title: 'Read', secondaryTitle: r.A.createElement('button', { onClick: () => r.calls.push('progress') }, 'Open') });
    const progress = translated(richProgress.props.title);
    assert.equal(progress.text, 'Read—' + dictionary.Open);
    walk(progress.tree, node => { if (node.type === 'button') node.props.onClick(); });
    assert(r.calls.includes('progress'));
    for (const props of [{ fileUri: 'file:///D:/Read' }, { fileUri: 'file:///D:/Read', isDirectory: true, children: 'Open' }, { fileUri: 'file:///D:/Read', diffStats: { additions: 1, deletions: 2 } }]) {
        const shown = translated(r.uE(props));
        assert(shown.text.startsWith(props.children || 'Read'));
    }
    const richFile = translated(r.uE({ fileUri: 'file:///D:/Read', children: r.A.createElement('button', { onClick: () => r.calls.push('file-control') }, 'Open') }));
    assert.equal(richFile.text, dictionary.Open);
    walk(richFile.tree, node => { if (node.type === 'button' && text(node) === 'Open') node.props.onClick(); });
    assert(r.calls.includes('file-control'));
    assert.equal(translated(r.payloadArtifactFileLeaf({ displayName: 'Read' }, '#L1')).text, 'Read#L1');
    const agent = translated(r.KNb({ conversationId: 'fixture', title: 'Read', subtitle: 'Open' }));
    assert(agent.text.includes('Read'));
    assert(agent.text.includes(dictionary.Open));
    const missing = translated(r.KNb({}));
    assert(missing.text.includes('子智能体'));
});

test('elicitation payload fields and answers stay raw while submit/decline/open controls remain usable', () => {
    const r = runtime();
    const schema = { type: 'object', properties: {
        Read: { type: 'string', title: 'Read', description: 'Open', default: 'Read' },
        Open: { type: 'string', title: 'Open', enum: ['Read', 'Open'], default: 'Open' },
    } };
    const props = { sourceTrajectoryStepInfo: { trajectoryId: 'fixture', stepIndex: 0 }, elicitation: { mode: 'form', requestedSchemaJson: JSON.stringify(schema), message: 'Read' } };
    const result = translated(r.HNb(props));
    assert(result.text.startsWith('ReadReadOpen'));
    assert(result.nodes.some(node => node.getAttribute('placeholder') === 'Read'));
    assert(result.text.includes(dictionary.Submit));
    const tree = expand(r.HNb(props));
    walk(tree, node => { if (node.type === 'form') node.props.onSubmit({ preventDefault() {} }); });
    assert(r.calls.some(call => Array.isArray(call) && call[3]?.value?.contentJson === '{"Read":"Read","Open":"Open"}'));
    const url = expand(r.GNb({ url: 'https://example.invalid/Read', sourceTrajectoryStepInfo: props.sourceTrajectoryStepInfo }));
    assert(translated(url).text.includes('https://example.invalid/Read'));
    walk(url, node => { if (node.type === 'button' && text(node).includes('Open URL')) node.props.onClick(); });
    assert(r.calls.includes('https://example.invalid/Read'));
});

test('dynamic generated error templates retain upstream payload case/whitespace and unknown schema values', () => {
    const r = runtime(), raw = runtime(fixture);
    for (const input of [
        { renderInfo: { title: 'Read  /D:/中文 Open', titlePrefix: 'Running' }, step: { case: 'generic', value: {} } },
        { renderInfo: { titlePrefix: 'HTTP Read', titleParts: [{ part: { case: 'file', value: { uri: 'file:///D:/Open' } } }] }, step: { case: 'generic', value: {} } },
        { metadata: { toolSummary: 'Read  Open' }, step: { case: 'unknown', value: {} } },
        { metadata: { toolCall: { name: 'Read  Open' } }, step: { case: 'unknown', value: {} } },
    ]) {
        const value = { status: 'ERROR', ...input };
        const before = text(expand(raw.YKb(value)));
        const after = text(expand(r.YKb(value)));
        assert.equal(after, before.replace(/^Error while running: /, '运行出错：').replace(/^Error while running /, '运行出错：').replace(/^Error while /, '执行出错：'));
        assert.equal(translated(r.YKb(value)).text, after);
    }
    const future = { title: 'Read\t Open\nunknown', titleParts: [] };
    assert.equal(r.PZ(future), future.title);
    assert.equal(r.oSb({ eventType: 'future_read_event' }), raw.oSb({ eventType: 'future_read_event' }));
    assert.equal(translated(r.CNb({ propertyKey: 'Read', property: { type: 'future', title: 'Open' }, error: 'Read' })).text, 'OpenRead');
});

test('every payload replacement is an exclusive original/patched excerpt and leaves the fixture parseable', () => {
    const source = patchedFixture();
    new vm.Script(source);
    for (const [before, after] of getToolCardPayloadReplacements()) {
        assert.equal(source.split(before).length - 1, 0, before.slice(0, 80));
        assert.equal(source.split(after).length - 1, 1, after.slice(0, 80));
    }
});

test('provided generic prefixes and fallback-looking names retain their source even in conflicting states', () => {
    const r = runtime();
    for (const titlePrefix of ['Running','Ran','Rejected','Canceled','Generic Tool']) {
        const card = r.TNb({ step: { args: {}, result: { stepRenderInfo: { titlePrefix } } }, status: 'CANCELED', metadata: { toolSummary: 'Read' }, completedInteractions: [{ rejected: true }] });
        assert.equal(translated(card.props.title).text, titlePrefix + 'Read');
    }
    const generated = r.TNb({ step: { args: {}, result: { stepRenderInfo: { titlePrefix: 'Running' } } }, status: 'DONE', taskDetails: {}, metadata: { toolSummary: 'Read' } });
    assert.equal(translated(generated.props.title).text, '已运行Read');
    const rejected = r.TNb({ step: { args: {} }, status: 'DONE', metadata: { toolSummary: 'Read' }, completedInteractions: [{ rejected: true }] });
    assert.equal(translated(rejected.props.title).text, '已拒绝Read');
    const explicitTool = r.TNb({ step: { args: {} }, status: 'DONE', metadata: { toolCall: { name: 'Generic Tool' } } });
    assert.equal(translated(explicitTool.props.title).text, 'Generic Tool');
    assert.equal(translated(r.KNb({ title: 'Subagent' })).text, dictionary.Open + 'Subagent');
    assert.equal(translated(r.vNb({ name: 'enabled', schema: { title: 'Enabled' }, value: true })).text, 'Enabled');
});

test('completed built-in generic history translates only the observed tool/prefix pairs', () => {
    const r = runtime();
    const command = 'git  status -- "Read Me"';
    const path = 'file:///D:/history/Read';
    for (const [name, titlePrefix, expected] of [
        ['run_command', 'Ran', '已运行'], ['read_file', 'Analyzed', '已分析'],
        ['run_command', 'Analyzed', 'Analyzed'], ['read_file', 'Ran', 'Ran'],
        ['mcp_tool', 'Ran', 'Ran'], ['my_read_file', 'Analyzed', 'Analyzed'],
    ]) {
        const part = name === 'read_file' ? {case:'file', value:{uri:path, startLine:1, endLine:55}} : {case:'text', value:command};
        const input = { status:'DONE', step:{args:{}, result:{stepRenderInfo:{titlePrefix, titleParts:[{part}]}}},
            metadata:{toolCall:{name, argumentsJson:JSON.stringify({command, path})}} };
        const before = JSON.stringify(input);
        const title = r.TNb(input).props.title.props.children;
        assert.equal(title.props.prefix, expected);
        const visible = translated(title).text;
        assert.ok(visible.startsWith(expected));
        assert.ok(visible.includes(part.case === 'file' ? 'Read' : command));
        assert.equal(JSON.stringify(input), before);
        for (const extra of [{status:'RUNNING'}, {status:'ERROR'}, {status:'CANCELED'}, {error:{shortError:'Ran'}},
            {completedInteractions:[{rejected:true}]}, {toolNameOverride:'custom'}]) {
            assert.equal(r.TNb({...input, ...extra}).props.title.props.children.props.prefix, titlePrefix);
        }
    }
});

test('generic file cards translate observed prefixes only for their tool and lifecycle state', () => {
    const r = runtime();
    for (const [name, status, prefix, expected] of [
        ['edit_file', 'RUNNING', 'Editing', '正在编辑'], ['edit_file', 'DONE', 'Edited', '已编辑'],
        ['edit_file', 'ERROR', 'Editing', 'Editing'], ['write_file', 'RUNNING', 'Writing', '正在写入'],
        ['write_file', 'ERROR', 'Writing', 'Writing'], ['write_file', 'DONE', 'Edited', '已编辑'],
        ['write_file', 'DONE', 'Created', '已创建'],
        ['edit_file', 'CANCELED', 'Editing', 'Editing'], ['write_file', 'RUNNING', 'Edited', 'Edited'],
        ['custom_edit_file', 'DONE', 'Edited', 'Edited'], ['write_file', 'DONE', 'Custom title', 'Custom title'],
        ['grep_search', 'DONE', 'Edited', 'Edited'], ['list_dir', 'DONE', 'Created', 'Created'],
        ['search_web', 'DONE', 'Searched', 'Searched'], ['search_marketplace', 'DONE', 'Searched', 'Searched'],
    ]) {
        const content = 'Read  "D:/中文 路径/Edited"';
        const input = { status, metadata: {toolCall:{name, argumentsJson:JSON.stringify({content})}},
            step: {args:{}, result:{stepRenderInfo:{titlePrefix:prefix,titleParts:[{part:{case:'text',value:content}}]}}} };
        if (status === 'ERROR') input.error = {shortError:'Writing: exact  tool error'};
        const snapshot = JSON.stringify(input);
        const getPrefix = props => r.TNb(props).props.title.props.children.props.prefix;
        assert.equal(getPrefix(input), expected);
        assert.equal(translated(r.TNb(input).props.title).text, expected + content);
        assert.equal(getPrefix({...input, toolNameOverride:'other'}), prefix);
        assert.equal(getPrefix({...input, completedInteractions:[{rejected:true}]}), prefix);
        assert.equal(JSON.stringify(input), snapshot);
    }
});
