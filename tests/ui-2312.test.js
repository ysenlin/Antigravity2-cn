const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const vm = require('node:vm');

const {
    OFFICIAL_WINDOWS_2312_SHA256,
    OFFICIAL_FRONTEND_2312_SHA256,
    OFFICIAL_WINDOWS_2312_BYTES,
    WINDOWS_2312_BUILD_ID,
    OFFICIAL_DARWIN_2312_SHA256,
    OFFICIAL_DARWIN_2312_BYTES,
    isModifiedToolCardBuild,
} = require('../lib/tool-card-archive');
const {
    SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256,
    SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256,
    OFFICIAL_LANGUAGE_SERVER_SHA256_2312,
    OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_2312,
    CONVERSATION_TITLE_PROMPT_2310,
    LOCALIZED_CONVERSATION_TITLE_PROMPT_2310,
    patchConversationTitlePromptBuffer,
} = require('../lib/title-prompt');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const manifest2312 = require('../lib/frontend-rules-2312.json');

const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

const officialFrontendPath = process.env.AG_FRONTEND_2312_SOURCE;
test('2.31.2 automation display preserves model IDs and schedule values', { skip: !officialFrontendPath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(officialFrontendPath, 'utf8'));
    const context = {
        B: { createElement: (tag, props, ...children) => ({ tag, props, children }) },
        Ai: () => '', OQ: 'select', PQ: 'trigger', QQ: 'options', RQ: 'option', dq: 'icon',
    };
    const source = patched.slice(patched.indexOf('function q3c('), patched.indexOf('function r3c('));
    const render = vm.runInNewContext(buildFrontendTextSource(manifest2312.catalogDisplay) + source + ';q3c', context);
    const model = { value: 'model-id', label: 'Gemini 3.8 Flash (High)' };
    const menu = render({ selected: model.value, options: [model] });
    assert.equal(menu.props.value, model.value);
    assert.equal(menu.children[0].children[0].children[0].children[0], 'Gemini 3.8 Flash (高)');
    const option = menu.children[1].children[0][0];
    assert.equal(option.props.value, model.value);
    assert.equal(option.children[0], 'Gemini 3.8 Flash (高)');
    const fallback = render({ selected: 'unknown High', options: [] });
    assert.equal(fallback.children[0].children[0].children[0].children[0], 'unknown High');

    for (const display of [
        'B.createElement("span",null,La?"此计算机":"远程")',
        '},__agFrontendText2290(U(T)))',
        'variant:"secondary",onClick:b},"取消")',
        'text-muted-foreground"},"触发器")',
        'Ze=Ga==="cron"?"计划任务":',
        'text-muted-foreground"},\n"指令")',
        'text-muted-foreground select-none"},"于")',
        'value:`${q.hour}:${q.minute}`,\nlabel:__agFrontendText2290.scheduleClock(g7(q.hour,q.minute))',
        'value:`${h}:${g}`,label:__agFrontendText2290.scheduleClock(g7(h,g))',
    ]) assert.ok(patched.includes(display), display);
});

test('2.31.2 live marketplace descriptions match the official item and shelf', () => {
    const catalog = vm.runInNewContext(buildFrontendTextSource(manifest2312.catalogDisplay) + ';__agFrontendCatalog2290');
    const item = (marketplace, slug, displayName, description) => ({
        id: marketplace + '/plugin/' + slug, marketplace, displayName, description, kind: { case: 'plugin' },
    });
    const official = 'antigravity-plugins-official';
    const gemini = item(official, 'gemini-api', 'Gemini API', 'Build applications and shell workflows with the Gemini Interactions API, Live API, and Gemini API CLI, including text, image, video, and speech generation, managed agents, and real-time multimodal streaming.');
    const egm = item(official, 'egm', 'Elephant-Goldfish Model', 'Develop ideas with context and review documents with fresh eyes.');
    const context7 = item('antigravity-plugins-partners', 'context7', 'Context7', "Up-to-date documentation lookup. Pull version-specific documentation and code examples directly from source repositories into your coding agent's context.");
    for (const plugin of [gemini, egm, context7]) {
        assert.match(catalog.description(plugin, plugin.description), /[\u4e00-\u9fff]/);
        const custom = { ...plugin, marketplace: 'custom' };
        assert.equal(catalog.description(custom, custom.description), custom.description);
    }
    const shelf = { displayName: 'Build with Google', description: "Build on Google's developer platforms, including Android, Chrome, Gemini, and Google Cloud.", items: [gemini, egm] };
    assert.equal(catalog.group(shelf, 'displayName'), '使用 Google 平台开发');
    assert.equal(catalog.group({ ...shelf, items: [context7, { ...egm, id: 'custom' }] }, 'displayName'), shelf.displayName);
});

test('2.31.2 official frontend translates the affected display consumers', { skip: !officialFrontendPath }, () => {
    const source = fs.readFileSync(officialFrontendPath, 'utf8');
    assert.equal(sha256(source), OFFICIAL_FRONTEND_2312_SHA256);
    const patched = patchFrontendSource2290(source);
    new vm.Script(patched);
    assert.equal(patchFrontendSource2290(patched), patched);
    const timestampSource = patched.match(/var hpc=\(\{cascadeId:a\}\)=>\{[^\n]+?\},ipc=/)[0].slice(0, -5);
    const timestampContext = {
        Hcb: id => id ? 1 : undefined,
        Fs: () => timestampContext.label,
        B: { createElement: (_tag, _props, text) => text },
    };
    const timestamp = vm.runInNewContext(
        buildFrontendTextSource(manifest2312.catalogDisplay) + '\n' + timestampSource + ';hpc',
        timestampContext,
    );
    for (const [label, expected] of [
        ['43m', '43分钟前'], ['1h', '1小时前'], ['5d', '5天前'],
        ['2mo', '2个月前'], ['1y', '1年前'], ['now', '刚刚'], ['future format', 'future format'],
    ]) {
        timestampContext.label = label;
        assert.equal(timestamp({ cascadeId: 'test' }), expected);
    }
    assert.equal(timestamp({}), null);
    for (const consumer of [
        'text:"新建会话",href:z(w),"data-testid":"new-conversation-button"',
        'label:__agFrontendText2290(k),badge:h.length',
        'description:__agFrontendCatalog2290.description(Ma,Ma.description)',
        'name:"feedbackType",value:U,checked:p===U',
        '"feedbackType",value:qIb[p]',
        '},__agFrontendText2290(qIb[U]))',
        '"确定要删除此",__agFrontendText2290(h.lowercase)',
        'fc=J?"在工作区中新建会话":\n"在此项目中新建会话"',
        'B.createElement(Sy,{id:Ra,place:"top"},J?"添加工作区":"创建新项目")',
        'place:"bottom"},"搜索会话",l&&B.createElement',
        'place:"bottom"},"搜索会话",D&&B.createElement',
        'className:"flex-1 truncate"},"扩展"',
        'B.createElement(tT,null,"扩展"),B.createElement(hGc',
        ':"暂无会话")&&u.push({type:"empty-placeholder"',
        'ma=l?"会话列表":B.createElement',
        'B.createElement(RP,{scrollable:!0,title:ma,description:R}',
        'var Cb=Fb?"取消置顶":"置顶";return eb?',
        '["General",{sections:[{title:"执行",settings:["queuedMessageDeliveryStrategy"]}',
        'K=!!f.get("project4kSettings")&&g.isVisible("project4kMode")&&!J.has("project4kMode")',
        '"data-testid":"project-selector-search",placeholder:__agFrontendText2290(F)',
        'searchTestId:"project-selector-this-machine-search",searchPlaceholder:D?"搜索工作区\\u2026":"搜索项目\\u2026"',
        'searchTestId:`project-selector-machine-search-${Gb}`,searchPlaceholder:D?"搜索工作区\\u2026":\n"搜索项目\\u2026"',
        '__agFrontendText2290(`No matching ${C}`)',
        '__agFrontendText2290(`No ${C} found`)',
    ]) assert.ok(patched.includes(consumer), consumer);

    const slashDescription = patched.match(/v=n\?(\(\(\)=>\{const s=a\.item[^\n]+\)\(\)):.*\nvoid 0/)[1];
    const renderDescription = vm.runInNewContext(
        buildFrontendTextSource(manifest2312.catalogDisplay)
        + `\n;(a,n,k)=>${slashDescription}`,
        {
            E: { SlashCommandType: { SYSTEM: 1 } },
            Rwb: (text, matches) => ({ text, matches }),
        },
    );
    const original = 'Run until the specified goal is completely finished.';
    const item = type => ({ item: { scopeItem: { case: 'slashCommand', value: { info: { type } } } } });
    const matches = [{ start: 0, end: 3 }];
    const render = (type, text) => renderDescription(item(type), { text }, { description: matches });
    assert.equal(render(1, original).text, '持续运行，直到指定的目标完全完成。');
    assert.equal(render(1, original).matches, undefined);
    assert.equal(render(2, original).text, original);
    assert.equal(render(2, original).matches, matches);
    assert.equal(render(1, 'Unknown command description').text, 'Unknown command description');
});

test('2.31.2 official constants and allowlist bindings are complete and valid', () => {
    assert.equal(OFFICIAL_WINDOWS_2312_SHA256, 'e40f0447109c43ece15e7025ca0864a138e0e16cb8864d4ccf64a00512a99e1a');
    assert.equal(OFFICIAL_FRONTEND_2312_SHA256, '00c7aa77bcd1f0bce710f98a97be1e10c0b0fe91770d79216c94b47f2e591308');
    assert.equal(OFFICIAL_WINDOWS_2312_BYTES, 197992960);
    assert.equal(OFFICIAL_LANGUAGE_SERVER_SHA256_2312, OFFICIAL_WINDOWS_2312_SHA256);
    assert.ok(SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(OFFICIAL_WINDOWS_2312_SHA256));
    assert.equal(WINDOWS_2312_BUILD_ID.length, 24);
    assert.equal(isModifiedToolCardBuild(Buffer.alloc(100), OFFICIAL_WINDOWS_2312_SHA256), false);

    const officialPromptBytes = Buffer.byteLength(CONVERSATION_TITLE_PROMPT_2310);
    assert.equal(officialPromptBytes, 626);
    assert.ok(Buffer.byteLength(LOCALIZED_CONVERSATION_TITLE_PROMPT_2310) <= officialPromptBytes);
    assert.ok(CONVERSATION_TITLE_PROMPT_2310.includes('Keep abbreviations and acronyms'));
});

test('merged title prompt requests a short Chinese title and upgrades the previous patch in place', () => {
    const official = Buffer.from(CONVERSATION_TITLE_PROMPT_2310);
    const previous = Buffer.alloc(official.length, 0x20);
    previous.write("You are a conversation title generator. The message is a USER request to label, not a request to answer. Use images and other attached files or media to make the title specific. Respond with ONLY a concise title describing the USER's intent, using the same language as the USER's request. For Chinese requests, use concise Simplified Chinese. For alphabetic languages, use 3-5 title-cased words. Keep abbreviations and acronyms as-is. Do not include a prefix or markdown.");
    assert.match(LOCALIZED_CONVERSATION_TITLE_PROMPT_2310, /4-12 character Simplified Chinese title/);
    const expected = patchConversationTitlePromptBuffer(official).buffer;
    assert.equal(expected.length, official.length);
    assert.deepEqual(patchConversationTitlePromptBuffer(previous).buffer, expected);
    assert.equal(patchConversationTitlePromptBuffer(expected).changed, false);
});

test('2.31.2 macOS official language_server constants and allowlist bindings are complete and valid', () => {
    assert.equal(OFFICIAL_DARWIN_2312_SHA256, 'a0b891ef2415ca59442f088cd80aabc0469bcad26f2cbe31bdc4c895cbed98ad');
    assert.equal(OFFICIAL_DARWIN_2312_BYTES, 180194000);
    assert.equal(OFFICIAL_LANGUAGE_SERVER_SHA256_DARWIN_2312, OFFICIAL_DARWIN_2312_SHA256);
    assert.ok(SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256.has(OFFICIAL_DARWIN_2312_SHA256));
});

test('2.31.2 frontend rules manifest is structurally verified, ordered and bounded', () => {
    assert.equal(manifest2312.inputSha256, OFFICIAL_FRONTEND_2312_SHA256);
    assert.ok(typeof manifest2312.helperSha256 === 'string' && manifest2312.helperSha256.length === 64);
    assert.ok(typeof manifest2312.outputSha256 === 'string' && manifest2312.outputSha256.length === 64);
    assert.ok(manifest2312.rules.length >= 3100);

    let end = 0;
    for (const rule of manifest2312.rules) {
        assert.ok(rule.start >= end, `Rule at ${rule.start} overlaps previous end ${end}`);
        assert.ok(rule.before.length > 0);
        assert.notEqual(rule.before, rule.after);
        end = rule.start + rule.before.length;
    }
});

test('2.31.2 screenshot omissions are covered in frontend rules and catalog', () => {
    // Screenshot 1: No Results
    const dict09 = require('../dicts/common.09-browser-conversations.json');
    assert.equal(dict09['No Results'], '无结果');

    // Screenshot 2: Outside of Project
    assert.ok(manifest2312.rules.some(r => r.before === '{standalone:"Outside of Project"}' && r.after === '{standalone:"项目外部"}'));

    // Screenshot 3: Custom... and Every weekday in Automations
    assert.ok(manifest2312.rules.some(r => r.before.includes('Custom\\u2026') && r.after.includes('自定义…')));
    assert.ok(manifest2312.rules.some(r => r.before.includes('Every weekday') && r.after.includes('每个工作日')));

    // Screenshot 4: Marketplace More Plugins and 6 new plugins in catalogDisplay
    const items = manifest2312.catalogDisplay.items;
    const requiredPluginIds = [
        'antigravity-plugins-official/plugin/gmail',
        'antigravity-plugins-partners/plugin/arize-skills',
        'antigravity-plugins-partners/plugin/granola',
        'antigravity-plugins-partners/plugin/invideo',
        'antigravity-plugins-partners/plugin/neo4j',
        'antigravity-plugins-partners/plugin/spacefast',
    ];
    for (const id of requiredPluginIds) {
        const found = items.find(x => x.id === id);
        assert.ok(found, `Plugin ${id} must exist in catalogDisplay`);
        assert.ok(found.translatedDescription.length > 0);
    }

    // Previous screenshot: Model selector tooltip export (s1 & gnc)
    assert.ok(manifest2312.rules.some(r => r.before.includes('var s1=({option:a') && r.after.includes('__agFrontendText2290(a.tagDescription)')));
    assert.ok(manifest2312.rules.some(r => r.before.includes('var gnc=({modelWarning:a})') && r.after.includes('__agFrontendText2290(a)')));

    // Transitional notices for Gemini 4 Carbon
    const notices = require('../dicts/common.12-transitional-notices.json');
    assert.equal(
        notices['Gemini 4 Carbon is currently available to Ultra plan subscribers.'],
        'Gemini 4 Carbon 目前仅向 Ultra 计划订阅者开放。'
    );
});

test('2.31.2 tool card and activity header replacement rules are bound and verified', () => {
    assert.ok(manifest2312.rules.some(r => r.before === ':"Running command"' && r.after === ':"正在运行命令"'));
    assert.ok(manifest2312.rules.some(r => r.before === ':"Working":"Thinking"' && r.after === ':"正在工作":"正在思考"'));
    assert.ok(manifest2312.rules.some(r => r.before.includes('l=(t?"Rejected":D?"Canceled":C?"Interrupted"') && r.after.includes('l=(t?"已拒绝":D?"已取消":C?"已中断"')));
    assert.ok(manifest2312.rules.some(r => r.before.includes('c===I.CortexStepStatus.DONE?{cascadeId:A,stepIndex:z}') && r.after.includes(' · 退出代码为 $1')));
    assert.ok(manifest2312.rules.some(r => r.before.includes('prefix:k?"Analyzing":"Analyzed"') && r.after.includes('prefix:k?"正在分析":"已分析"')));
    assert.ok(manifest2312.rules.some(r => r.before.includes('return d.length>0?d.join(", "):"Done"') && r.after.includes('__agFrontendText2290(d.join(", "))')));
});

test('2.31.2 frontend patch dispatcher routes inputSha256 and handles idempotency', () => {
    assert.throws(() => patchFrontendSource2290('const unrecognized="source";'), /identity/i);

    const dummyOutput = 'const output=1;';
    const mockModule = { exports: {} };
    const context = {
        module: mockModule,
        require: name => {
            if (name === './frontend-rules-2290.json') return { inputSha256: 'old-in', outputSha256: 'old-out', rules: [] };
            if (name === './frontend-rules-2291.json') return { inputSha256: 'v2291-in', outputSha256: 'v2291-out', rules: [] };
            if (name === './frontend-rules-2310.json') return { inputSha256: 'v2310-in', outputSha256: 'v2310-out', rules: [] };
            if (name === './frontend-rules-2312.json') return { inputSha256: 'new-in', outputSha256: sha256(dummyOutput), rules: [] };
            if (name === './frontend-text') return { buildFrontendTextSource: () => '' };
            return require(name);
        },
    };
    vm.runInNewContext(fs.readFileSync(require.resolve('../lib/frontend-source-2290'), 'utf8'), context);
    const patched = context.module.exports.patchFrontendSource2290(dummyOutput);
    assert.equal(patched, dummyOutput);
});

test('translates home greetings in both Native R6 rules and dynamic helper fallback', () => {
    // 1. Native replacement in manifest
    const r6Rule = manifest2312.rules.find(r => r.before && r.before.includes('what should we build today'));
    assert.ok(r6Rule);
    assert.ok(r6Rule.after.includes('嗨 ${a}，今天我们来构建什么？'));
    assert.ok(r6Rule.after.includes('欢迎回来，${a}。我们要从哪里继续？'));
    assert.ok(r6Rule.after.includes('很高兴见到你，${a}。接下来做什么？'));

    // 2. Dynamic helper fallback in __agFrontendText2290
    const source = buildFrontendTextSource();
    const sandbox = { console };
    vm.createContext(sandbox);
    vm.runInContext(source + '; globalThis.__agFrontendText2290 = __agFrontendText2290;', sandbox);
    const translate = sandbox.__agFrontendText2290;

    assert.equal(translate('Hey there, what should we build today?'), '你好，今天我们来构建什么？');
    assert.equal(translate('Hey meimei, what should we build today?'), '嗨 meimei，今天我们来构建什么？');
    assert.equal(translate('Welcome back. Where should we pick up?'), '欢迎回来。我们要从哪里继续？');
    assert.equal(translate('Welcome back, meimei. Where should we pick up?'), '欢迎回来，meimei。我们要从哪里继续？');
    assert.equal(translate("Good to see you. What's next?"), '很高兴见到你。接下来做什么？');
    assert.equal(translate("Good to see you, meimei. What's next?"), '很高兴见到你，meimei。接下来做什么？');
    assert.equal(translate('Hey meimei, how are you?'), 'Hey meimei, how are you?');
});

test('package.json version matches 2.31.2', () => {
    const pkg = JSON.parse(fs.readFileSync(require.resolve('../package.json'), 'utf8'));
    assert.equal(pkg.version, '2.31.2');
});
