const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const vm = require('node:vm');
const manifest = require('../lib/frontend-rules-2351.json');
const { translateTextNode, translateAttribute } = require('./helpers/localization-fixtures');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');

const inputSha256 = 'f039eca519f153aeac9a0f1d10abc7afd8ff4b8009ef78d684669a3c7955f54d';
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
const sourcePath = process.env.AG_FRONTEND_2351_SOURCE;

test('2.35.1 onboarding localizes data-use notices and preserves privacy controls', { skip: !sourcePath }, () => {
    const source = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    const start = source.indexOf('var XBc=({productName:');
    const end = source.indexOf('const VBc=', start);
    assert.ok(start >= 0 && end > start);
    const E = { createElement: (type, props, ...children) => ({ type, props, children }) };
    const render = vm.runInNewContext(source.slice(start, end) + '\nXBc', { E, JJ: 'checkbox', R1: 'back', VBc: 'notice', WBc: 'choice' });
    const walk = node => [node, ...(node?.children ?? []).flatMap(walk), ...(node?.props?.label ? walk(node.props.label) : [])];
    const onTelemetryChange = () => {};
    const consumer = walk(render({ productName: 'Test Product', telemetryEnabled: true, onTelemetryChange }));
    assert.ok(consumer.includes('开始之前，还有最后一件事…'));
    assert.ok(consumer.some(node => node?.props?.title === '帮助我们改进 Test Product。'));
    const checkbox = consumer.find(node => node?.type === 'checkbox');
    assert.equal(checkbox.props.checked, true);
    assert.equal(checkbox.props.onChange, onTelemetryChange);
    assert.ok(consumer.some(node => node?.props?.href === 'https://antigravity.google/terms'));
    const enterprise = walk(render({ productName: 'Test Product', gcpTos: true }));
    assert.ok(enterprise.includes('服务条款与数据使用'));
});
const ruleFor = needle => {
    const rules = manifest.rules.filter(({ before }) => before.includes(needle));
    assert.equal(rules.length, 1, needle);
    return rules[0].after;
};

test('2.35.1 Native rules freeze the helper and ordered replacements', () => {
    assert.equal(manifest.version, '2.35.1');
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

test('2.35.1 official front end builds through the Native entry and rejects source drift',
    { skip: !sourcePath }, () => {
        const source = fs.readFileSync(sourcePath, 'utf8');
        assert.equal(sha256(source), inputSha256);
        const output = patchFrontendSource2290(source);
        assert.equal(sha256(output), manifest.outputSha256);
        assert.equal(patchFrontendSource2290(output), output);
        assert.throws(() => patchFrontendSource2290(source + ' '), /identity/);
        new vm.Script(output);
    });

test('2.35.1 Fzc permission labelParts preserves emphasized raw command and domain payloads', () => {
    const helper = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n__agFrontendText2290');
    const Fzc = vm.runInNewContext(
        ruleFor('function Fzc(a,b){return a&&a.length!==0?') + ';Fzc',
        {
            E: { Fragment: 'fragment', createElement: (type, props, ...children) => ({ type, props, children }) },
            __agFrontendText2290: helper,
        },
    );
    const run = (parts, fallback) => Fzc(parts, fallback);
    const dlRun = run([{ text: 'Yes, allow downloads from ' }, { text: 'example.com', emphasis: true }, { text: ' for this run' }]);
    assert.deepEqual(dlRun.children[0], '是，本次运行允许从 ');
    assert.equal(dlRun.children[1].type, 'strong');
    assert.equal(dlRun.children[1].children[0], 'example.com');
    assert.deepEqual(dlRun.children[2], ' 下载');

    const saveConv = run([{ text: "Yes, save rule for '" }, { text: 'git status', emphasis: true }, { text: "' in this conversation" }]);
    assert.equal(saveConv.children[0], '是，在当前会话中为 “');
    assert.equal(saveConv.children[1].type, 'strong');
    assert.equal(saveConv.children[1].children[0], 'git status');
    assert.equal(saveConv.children[2], '” 保存规则');

    const saveGlobal = run([{ text: "Yes, save rule for '" }, { text: 'npm test', emphasis: true }, { text: "' globally" }]);
    assert.equal(saveGlobal.children[0], '是，全局为 “');
    assert.equal(saveGlobal.children[1].children[0], 'npm test');
    assert.equal(saveGlobal.children[2], '” 保存规则');

    assert.equal(run(undefined, 'Yes, allow for this task'), '是，允许用于此任务');
    assert.equal(run(undefined, 'Custom raw prompt'), 'Custom raw prompt');
});

test('2.35.1 permission scopes, grants and inline card settled decisions preserve machine keys', () => {
    const VYc = vm.runInNewContext(ruleFor('const VYc=[[K.PermissionScope.CONVERSATION') + ';JSON.stringify(VYc)', {
        K: { PermissionScope: { CONVERSATION: 2, PROJECT: 3, GLOBAL: 4 } },
    });
    assert.deepEqual(JSON.parse(VYc), [[2, '是，在此会话中允许'], [3, '是，在此项目中始终允许'], [4, '是，始终允许']]);

    const g7c = vm.runInNewContext(ruleFor('const g7c=new Map([[K.PermissionScope.CONVERSATION') + ';g7c', {
        K: { PermissionScope: { CONVERSATION: 2, PROJECT: 3, GLOBAL: 4 } },
    });
    assert.equal(g7c.get(2), '在此会话中允许');
    assert.equal(g7c.get(3), '在此项目中始终允许');
    assert.equal(g7c.get(4), '始终允许');

    const zWc = vm.runInNewContext(ruleFor('const zWc={in_chat:"Answered in chat"') + ';JSON.stringify(zWc)');
    assert.deepEqual(JSON.parse(zWc), { in_chat: '已在聊天中回答', dismissed: '已忽略' });
});

test('2.35.1 inbox/sidebar filters, fork targets and viewers retain machine keys and option values', () => {
    const helper = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n__agFrontendText2290');
    const [bsd, csd, dsd] = JSON.parse(vm.runInNewContext(ruleFor('const bsd=[{value:0,label:"Never"}') + ';JSON.stringify([bsd,csd,dsd])'));
    assert.deepEqual(bsd.map(x => x.value), [0, 3, 7, 14]);
    assert.equal(bsd[0].label, '从不');
    assert.equal(csd[0].value, 'any');
    assert.equal(csd[0].label, '任意时间');
    assert.deepEqual(dsd.map(x => x.value), ['last_updated', 'last_user_prompt', 'custom']);
    assert.equal(dsd[2].label, '手动排序');

    const Hud = vm.runInNewContext(ruleFor('function Hud(a,b){switch(a){case 1:') + ';Hud', { __agFrontendText2290: helper });
    assert.equal(Hud(1, 'fallback'), '在当前工作区继续');
    assert.equal(Hud(2, 'fallback'), '在共享工作区继续');
    assert.equal(Hud(3, 'fallback'), '在新工作区继续');
    assert.equal(Hud(99, 'Custom  Target'), 'Custom  Target');

    const pic = vm.runInNewContext('const ' + ruleFor('pic={text:"Text viewer"') + ';pic');
    assert.equal(pic.text, '文本查看器');
    assert.equal(pic.notebook, 'Notebook 查看器');
    assert.equal(pic.pdf, 'PDF 查看器');
});

test('2.35.1 distinguishes New badge ("新") from add button ("新建") and preserves model effort regex', () => {
    const helper = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n__agFrontendText2290');
    const badgeRule = ruleFor('var G5=({option:a,iconOnly:');
    const G5 = vm.runInNewContext(badgeRule + ';G5', {
        E: { Fragment: 'fragment', createElement: (type, props, ...children) => ({ type, props, children }) },
        NL: () => 'tip-id', sx: 'icon', jJ: 'tooltip',
        __agFrontendModelBadgeLabels2290: { New: '新' },
        __agFrontendText2290: helper,
    });
    const badgeNode = G5({ option: { tagTitle: 'New', tagDescription: 'For speed and efficiency in execution tasks' } });
    assert.equal(badgeNode.children[0].children[0].children[0], '新');
    const dictRule = manifest.rules.find(r => r.before === '"Dictation languages"');
    const dictNew = manifest.rules.find(r => r.start > dictRule.start && r.start < dictRule.start + 400 && r.before === '"New"');
    assert.equal(dictNew?.after, '"新"');
    assert.equal(translateTextNode('New', { closest: () => null, parentElement: null }), '新建');
    assert.match(ruleFor('`,"data-testid":"sidecar-new-button"'), /"新建"\)$/);

    // Verify no stale reference to removed regex variable lW in model row / trigger rules
    const oddRule = ruleFor('{className:"truncate text-sm text-left"},a.label),N&&E.createElement(Mdd');
    assert.doesNotMatch(oddRule, /\blW\.test/);
    const oddExpr = oddRule.slice('{className:"truncate text-sm text-left"},'.length, -'),N&&E.createElement(Mdd'.length);
    const oddLabel = vm.runInNewContext(
        '(' + oddExpr + ')',
        {
            a: { label: 'Gemini 3.1 Pro (High)', modelId: 'gemini-3-1-pro-high', isCustom: false },
            __agFrontendText2290: helper,
        },
    );
    assert.equal(oddLabel, 'Gemini 3.1 Pro (高)');
    const customLabel = vm.runInNewContext(
        '(' + oddExpr + ')',
        {
            a: { label: 'Custom High', modelId: 'custom-high', isCustom: true },
            __agFrontendText2290: helper,
        },
    );
    assert.equal(customLabel, 'Custom High');
});

test('2.35.1 migrated GenericTool, permissions note, slash command and catalog consumers bind valid identifiers', () => {
    const helper = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n__agFrontendText2290');
    const slash = ruleFor('v=n?DJb(n.text,k?.description):');
    const runSlash = (type, text) => vm.runInNewContext('(' + slash.slice(2) + 'null)', {
        a: { item: { scopeItem: { case: 'slashCommand', value: { info: { type } } } } },
        G: { SlashCommandType: { SYSTEM: 1, SKILL: 2 } },
        n: { text }, k: { description: [1, 2] },
        DJb: (value, ranges) => ({ value, ranges }),
        __agFrontendText2290: value => value === 'Search the web' ? '搜索网络' : value,
    });
    assert.deepEqual(runSlash(1, 'Search the web'), { value: '搜索网络', ranges: undefined });
    assert.deepEqual(runSlash(2, 'Search the web'), { value: 'Search the web', ranges: [1, 2] });

    const note = ruleFor('qe=E.createElement(E.Fragment,null,"Also includes"');
    const open = () => {};
    const outSide = vm.runInNewContext('var ' + note + 'null);qe', {
        B: 'outside-of-project', I: 'globally', Ac: open,
        E: { Fragment: 'fragment', createElement: (t, p, ...c) => ({ t, p, c }) },
    });
    assert.equal(outSide.c[0], '处理这些会话时，还会应用');
    assert.equal(outSide.c[1].p.onClick, open);

    const status = ruleFor('l=(A?"Rejected":q?"Canceled":D?"Interrupted":void 0)');
    const runStatus = (p, statusVal, isDone, titlePrefix) => vm.runInNewContext(
        'let l=' + JSON.stringify(isDone) + ';' + status + ';l',
        { A: false, q: false, D: false, I: titlePrefix, p, c: statusVal, K: { CortexStepStatus: { RUNNING: 2, DONE: 4 } } },
    );
    assert.equal(runStatus('run_command', 2, false, 'Running'), '正在运行');
    assert.equal(runStatus('run_command', 4, true, 'Running'), '已运行');
    assert.equal(runStatus('read_file', 4, true, 'Analyzed'), '已分析');

    const exitRule = ruleFor('B=M??I;J=N7c(n,h);');
    const exitResult = vm.runInNewContext('let B,J;' + exitRule + ';B', { M: 'Ran command · Exited with code 2', I: '', n: null, h: null, N7c: () => null });
    assert.equal(exitResult, 'Ran command · 退出代码为 2');

    const catalog = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n__agFrontendCatalog2290');
    const gdocs = {
        id: 'antigravity-plugins-official/plugin/gdocs',
        marketplace: 'antigravity-plugins-official',
        displayName: 'Google Docs',
        description: 'Read, draft, and edit docs.',
        kind: { case: 'plugin' },
    };
    assert.equal(catalog.description(gdocs, gdocs.description), '阅读、起草和编辑文档。');
});

test('2.35.1 G5 model badge and tooltip description route through Native helper', () => {
    const helper = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n__agFrontendText2290');
    const G5 = vm.runInNewContext(
        ruleFor('var G5=({option:a,iconOnly:b=!1})=>{') + ';G5',
        {
            E: { Fragment: 'fragment', createElement: (type, props, ...children) => ({ type, props, children }) },
            NL: () => 'tip-id',
            sx: 'icon',
            jJ: 'tooltip',
            __agFrontendModelBadgeLabels2290: { New: '新', Notice: '提示', Unavailable: '不可用' },
            __agFrontendText2290: helper,
        },
    );
    const paid = G5({
        option: {
            tagTitle: 'Paid Pro',
            tagDescription: 'Available on paid Google AI Pro and Ultra plans. Not included with your current plan.',
        },
    });
    assert.equal(paid.children[0].children[0].children[0], '付费 Pro');
    assert.equal(paid.children[1].children[0].children[0], '向付费 Google AI Pro 和 Ultra 计划开放。您当前的计划未包含。');

    const leaving = G5({
        option: {
            tagTitle: 'Leaving Soon',
            tagDescription: 'Use Hydrogen for better quality with lower quota usage. Leaving on Nov 30.',
        },
    });
    assert.equal(leaving.children[0].children[0].children[0], '即将下线');
    assert.equal(leaving.children[1].children[0].children[0], '改用 Hydrogen 可获得更佳质量且配额消耗更低。将于 11 月 30 日下线。');

    const argon = 'The original Gemini 4 model for advanced workflows';
    for (const [description, expected] of [
        ['For your hardest, long-horizon tasks', '适合最棘手、需要长时间推进的任务'],
        [argon + '. Leaving on Nov 30.', '适用于高级工作流的原版 Gemini 4 模型。将于 11 月 30 日下线。'],
        [argon + '. Leaving on Dec 1.', '适用于高级工作流的原版 Gemini 4 模型。将于 12 月 1 日下线。'],
        [argon + '. Leaving on Feb 30.', argon + '. Leaving on Feb 30.'],
        ['Vendor model preview. Leaving on Nov 30.', 'Vendor model preview. Leaving on Nov 30.'],
    ]) {
        const rendered = G5({ option: { tagTitle: 'Leaving Soon', tagDescription: description } });
        assert.equal(rendered.children[1].children[0].children[0], expected);
        assert.equal(translateTextNode(description), expected);
    }

    const badgeOnly = G5({ option: { tagTitle: 'Paid Pro' } });
    assert.equal(badgeOnly.children[0], '付费 Pro');
});

test('2.35.1 sidebar hover task running status translates Canceling, N task running, and Unread', () => {
    assert.equal(ruleFor('`${A} task${A===1?"":"s"} running`'), '`${A} 个任务正在运行`');
    assert.equal(vm.runInNewContext('`' + '${A} 个任务正在运行`', { A: 1 }), '1 个任务正在运行');
    assert.equal(vm.runInNewContext('`' + '${A} 个任务正在运行`', { A: 3 }), '3 个任务正在运行');
    assert.ok(manifest.rules.some(r => r.start > 8830600 && r.start < 8830800 && r.before === '"Canceling"' && r.after === '"正在取消"'));
    assert.ok(manifest.rules.some(r => r.start > 8830600 && r.start < 8830800 && r.before === '"Unread"' && r.after === '"未读"'));
});

test('2.35.1 environment switcher and sidebar project tooltip translate This Computer, SSH Host, and New Conversation in Project', () => {
    assert.ok(manifest.rules.some(r => r.start > 8877500 && r.start < 8877600 && r.before === '"SSH Host"' && r.after === '"SSH 主机"'));
    assert.ok(manifest.rules.some(r => r.before === 'q=d.name??"This Computer",r=a.kind==="local"?q:"Remote"' && r.after.includes('"此计算机"') && r.after.includes('"远程"')));
    assert.ok(manifest.rules.some(r => r.before === '"Runs on this machine"' && r.after === '"在此计算机上运行"'));
    assert.ok(manifest.rules.some(r => r.before === '"Runs in a cloud environment"' && r.after === '"在云环境中运行"'));
    assert.ok(manifest.rules.some(r => r.start > 9760280 && r.start < 9760400 && r.before === '"New Conversation in Project"' && r.after === '"在此项目中新建会话"'));
    assert.ok(manifest.rules.some(r => r.start > 9760280 && r.start < 9760400 && r.before === '"New Conversation in Workspace"' && r.after === '"在工作区中新建会话"'));
    assert.ok(manifest.rules.some(r => r.before === '"Permissions cannot be changed while the agent is running"' && r.after === '"智能体正在运行时无法更改权限"'));
    assert.ok(manifest.rules.some(r => r.before === '"Model cannot be changed while the agent is running"' && r.after === '"智能体正在运行时无法更改模型"'));
});
