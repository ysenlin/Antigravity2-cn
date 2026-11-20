const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const vm = require('node:vm');
const manifest = require('../lib/frontend-rules-2330.json');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const ruleFor = needle => {
    const rules = manifest.rules.filter(rule => rule.before.includes(needle));
    assert.equal(rules.length, 1, needle);
    return rules[0];
};

test('2.33.0 model badge tooltips translate the reported values and preserve unknown descriptions', () => {
    const badge = vm.runInNewContext(
        buildFrontendTextSource(manifest.catalogDisplay) + ruleFor('var a3=({option:a,iconOnly:').after + ';a3',
        {
            D: { Fragment: 'fragment', createElement: (type, props, ...children) => ({ type, children }) },
            NC: () => 'tooltip-id', Nq: 'icon', Oz: 'tooltip',
        },
    );
    for (const [tagDescription, expected] of [
        ['For most deep reasoning and complex problems', '适合大多数深度推理和复杂问题'],
        ['The original Gemini 4 model for advanced workflows', '适用于高级工作流的原版 Gemini 4 模型'],
        ['For speed and efficiency in execution tasks', '适合需要快速、高效执行的任务'],
        ['Neon that may offload routine steps to Hydrogen. Same Neon-level quality, fewer tokens used.', 'Neon 可将常规步骤交给 Hydrogen 处理，在保持 Neon 级别质量的同时减少 Token 用量。'],
        ['Custom  model description', 'Custom  model description'],
    ]) {
        const rendered = badge({ option: { tagTitle: 'New', tagDescription } });
        const tooltip = rendered.children.find(child => child.type === 'tooltip');
        assert.equal(tooltip.children[0].children[0], expected, tagDescription);
    }
});

test('2.33.0 completed question card renders singular and plural counts through the shared helper', () => {
    const helper = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n__agFrontendText2290');
    const header = 'D.createElement("span",null,g.length," question",g.length===1?"":"s")';
    const expression = ruleFor(header).after;
    for (const count of [1, 3]) {
        const result = vm.runInNewContext(expression, {
            D: { createElement: (type, props, ...children) => children.join('') },
            g: { length: count }, __agFrontendText2290: helper,
        });
        assert.equal(result, `${count} 个问题`);
    }
    assert.equal(helper('Asked 3 questions'), '已询问 3 个问题');
    assert.equal(helper('1 question'), '1 question');
    assert.equal(helper.questionCount('3 questions about code'), '3 questions about code');
});

test('2.33.0 routes onboarding and shortcut labels through the shared text helper', () => {
    assert.match(ruleFor('style:$3c(0)},a)').after, /__agFrontendText2290\.onboardingGreeting\(a\)/);
    assert.match(ruleFor('line-clamp-2"},t.label)').after, /__agFrontendText2290\(t.label\)/);
    assert.match(ruleFor('nextLabel:C===10?').after, /__agFrontendText2290\(xc\?"Continue":"Skip"\)/);
    for (const template of ['ariaLabel:`Shortcut ${L} for ${b}`', '"aria-label":`Remove shortcut ${L} for ${b}`']) {
        assert.match(ruleFor(template).after, /__agFrontendText2290\(/);
    }
    const helper = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n__agFrontendText2290');
    assert.equal(helper.onboardingGreeting('Hey O’Neil!'), '你好，O’Neil！');
    assert.equal(helper.onboardingGreeting('Another  greeting'), 'Another  greeting');
    assert.equal(helper('Shortcut Ctrl+[ for Back'), '返回的快捷键：Ctrl+[');
    assert.match(ruleFor('},y.label)),C?D.createElement(jv').after, /__agFrontendText2290\(y\.label\)/);
    assert.match(ruleFor('},c||"Not set")').after, /c\|\|__agFrontendText2290\("Not set"\)/);
    assert.equal(helper('Build me a web app'), '帮我构建一个 Web 应用');
    assert.equal(helper('Not set'), '未设置');
});

test('2.33.0 verifies the observed official Robotics listing before localizing the shelf', () => {
    const catalog = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n__agFrontendCatalog2290');
    const description = 'Robotics skills for any robot: 3D perception, collision-free motion planning, visual servoing, robot bring-up, sim2real, agent iteration, MuJoCo simulation, SimReady 3D asset authoring and physics auditing, and a live MuJoCo Studio 3D web sidecar.';
    const item = { id: 'antigravity-plugins-official/plugin/robotics', marketplace: 'antigravity-plugins-official', displayName: 'Robotics', description, kind: { case: 'plugin' } };
    const group = {
        displayName: 'Build with Google',
        description: "Build on Google's developer platforms, including Android, Chrome, Gemini, and Google Cloud.",
        items: [item],
    };
    assert.match(catalog.description(item, description), /^适用于各种机器人的技能/);
    assert.equal(catalog.group(group, 'displayName'), '使用 Google 平台开发');
    assert.equal(catalog.group({ ...group, items: [{ ...item, marketplace: 'other' }] }, 'displayName'), group.displayName);
    assert.equal(catalog.description({ ...item, description: description + ' Updated.' }, description), description);
});

test('2.33.0 Native rules freeze the official source, shared helper and ordered replacements', () => {
    assert.equal(manifest.inputSha256, 'f066a497c9c61198394cb3218e42ff61d85b03910d81282589c3ef066905f347');
    assert.equal(manifest.helperSha256, sha(buildFrontendTextSource(manifest.catalogDisplay)));
    let end = 0;
    for (const rule of manifest.rules) {
        assert.ok(Number.isSafeInteger(rule.start) && rule.start >= end);
        assert.ok(rule.before.length > 0);
        assert.notEqual(rule.before, rule.after);
        end = rule.start + rule.before.length;
    }
});

test('2.33.0 slash command description uses the current protobuf enum and preserves custom skills', () => {
    const rule = ruleFor('v=n?xDb(n.text,k?.description):');
    const run = (kind, text) => vm.runInNewContext('(' + rule.after.slice(2) + 'null)', {
        a: { item: { scopeItem: { case: 'slashCommand', value: { info: { type: kind } } } } },
        F: { SlashCommandType: { SYSTEM: 1, SKILL: 2 } }, n: { text }, k: { description: [1, 2] },
        xDb: (value, ranges) => ({ value, ranges }),
        __agFrontendText2290: value => value === 'Search the web' ? '搜索网络' : value,
    });
    assert.deepEqual(run(1, 'Search the web'), { value: '搜索网络', ranges: undefined });
    assert.deepEqual(run(2, 'Search the web'), { value: 'Search the web', ranges: [1, 2] });
    assert.deepEqual(run(1, 'Custom  C:\\Work\\file.txt'), { value: 'Custom  C:\\Work\\file.txt', ranges: [1, 2] });
});

test('2.33.0 bundle summary routes every original sentence through the shared text dispatcher', () => {
    const rule = ruleFor('function ZOc(');
    const seen = [];
    const summarize = vm.runInNewContext(rule.after + ';ZOc', {
        YOc: count => `${count} ${count === 1 ? 'plugin' : 'plugins'}`,
        __agFrontendText2290: text => { seen.push(text); return '译文：' + text; },
    });
    for (const input of [
        { memberCount: 3, remainingCount: 0, allInstalled: true },
        { memberCount: 3, remainingCount: 0, allInstalled: false },
        { memberCount: 1, remainingCount: 1, allInstalled: false },
        { memberCount: 3, remainingCount: 3, allInstalled: false },
        { memberCount: 3, remainingCount: 2, allInstalled: false },
    ]) assert.equal(summarize(input), '译文：' + seen.at(-1));
    assert.equal(new Set(seen).size, 5);
    assert.ok(seen[4].includes('installs 2;'));
});

test('2.33.0 work summary translates active and completed labels at the same display output', () => {
    const rule = ruleFor('headerText:a.liveLabel??');
    const translate = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + ';__agFrontendText2290');
    const duration = vm.runInNewContext('var ' + ruleFor('Ct=a=>{a=Math.max(1,Math.floor(a/1E3));').after + ';Ct');
    const run = liveLabel => vm.runInNewContext('({' + rule.after + '})', {
        a: { liveLabel }, b: [], Ct: duration, JYb: () => 600000,
        __agFrontendText2290: translate,
    }).headerText;
    assert.equal(run(undefined), '已工作 10 分钟');
    assert.equal(run('Worked for 1 小时 30 分钟 ›'), '已工作 1 小时 30 分钟 ›');
    assert.equal(run('Worked for 10 分钟 in review'), 'Worked for 10 分钟 in review');
    assert.equal(run('Custom  task title'), 'Custom  task title');
});

test('2.33.0 translates Pull Requests in both the column menu and overview', () => {
    const translate = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + ';__agFrontendText2290');
    const option = ruleFor('displayOption:{label:"Pull Requests"').after;
    const overview = ruleFor('overview:{header:"Pull Requests"').after;
    const result = vm.runInNewContext('({' + option + ',' + overview + '})', {
        __agFrontendText2290: translate,
        Jt: url => url === 'known-pr-url' ? {} : undefined,
    });
    assert.equal(result.displayOption.label, '拉取请求');
    assert.equal(result.displayOption.persistentKey, 'conversationDecorationPullRequests');
    assert.equal(result.displayOption.defaultOn, false);
    assert.equal(result.overview.header, '拉取请求');
    assert.equal(result.overview.ownsUrl('known-pr-url'), true);
    assert.equal(result.overview.ownsUrl('other-url'), false);
});

test('2.33.0 preserves the latest model retry, compression and duration fixes at the actual rules', () => {
    const translate = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + ';__agFrontendText2290');
    const retryRule = ruleFor('if(a?.status.case==="modelRequest")');
    const retry = vm.runInNewContext('function retry(a,b,c){' + retryRule.after + ';retry', { __agFrontendText2290: translate });
    const status = { status: { case: 'modelRequest', value: { attempt: 2, maxAttempts: 5 } } };
    assert.equal(retry(status, 6000, 1000), '模型暂不可用，5 秒后重试（第 2/5 次）');
    assert.equal(retry(status, undefined, 1000), '模型暂不可用，正在重试（第 2/5 次）');
    assert.equal(translate('Model unavailable, retrying eventually'), 'Model unavailable, retrying eventually');
    const compression = ruleFor('"Compacting":b??"Working"').after;
    assert.equal(vm.runInNewContext('c?' + compression, { c: true, b: undefined }), '正在压缩');
    assert.equal(vm.runInNewContext('c?' + compression, { c: false, b: undefined }), '正在运行');
    assert.equal(vm.runInNewContext('c?' + compression, { c: false, b: 'Custom  title' }), 'Custom  title');
    const duration = vm.runInNewContext('var ' + ruleFor('Ct=a=>{a=Math.max(1,Math.floor(a/1E3));').after + ';Ct');
    for (const [input, expected] of [[500, '1 秒'], [60000, '1 分钟'], [5400000, '1 小时 30 分钟'], [90900000, '1 天 1 小时 15 分钟']]) {
        assert.equal(duration(input), expected);
    }
});

test('2.33.0 owned bundle actions preserve arbitrary names without sending them through generic translation', () => {
    const name = 'Model unavailable, retrying  C:\\Work\\ExactCase';
    for (const variable of ['Q', 'v']) {
        const rule = ruleFor('`Add bundle ${' + variable + '}`');
        const seen = [];
        assert.equal(vm.runInNewContext(rule.after, {
            [variable]: name, __agFrontendText2290: text => { seen.push(text); return text === 'Add bundle' ? '添加插件包' : text; },
        }), '添加插件包 ' + name);
        assert.deepEqual(seen, ['Add bundle']);
    }
    const installed = ruleFor('`Added ${u} and installed ${YOc(v.memberInstallDirs.length)}.`');
    assert.equal(vm.runInNewContext(installed.after, { u: name, v: { memberInstallDirs: ['a', 'b'] } }), '已添加 ' + name + '，并安装了 2 个插件。');
    assert.equal(vm.runInNewContext(ruleFor('`Added ${u}.`').after, { u: name }), '已添加 ' + name + '。');
    assert.equal(vm.runInNewContext(ruleFor('`Removed ${u}.`').after, { u: name }), '已移除 ' + name + '。');
});

test('2.33.0 cookie errors preserve site/query and the protocol preference preserves its original scheme', () => {
    const raw = 'Read  example.test/ExactCase';
    const error = ruleFor('"Couldn\'t delete cookies for ",u,". Try again."');
    assert.equal(vm.runInNewContext('[' + error.after + '].join("")', { u: raw }), '无法删除 ' + raw + ' 的 Cookie。请重试。');
    const empty = ruleFor('"No sites match \\u201c",n.trim(),"\\u201d."');
    assert.equal(vm.runInNewContext('[' + empty.after + '].join("")', { n: '  ' + raw + '  ' }), '没有匹配“' + raw + '”的站点。');
    const protocol = ruleFor('D.createElement("span",null,"Always open"');
    const tree = vm.runInNewContext(protocol.after, { p: 'Custom+SCHEME', D: { createElement: (type, props, ...children) => ({ type, props, children }) } });
    assert.equal(tree.children[1].children.join(''), 'Custom+SCHEME:');
    assert.equal(tree.children[0] + tree.children[2], '始终打开  链接，不再询问');
});

test('2.33.0 new dynamic displays retain host, port, count and protocol values', () => {
    const raw = 'Read  Example.test/ExactCase';
    assert.equal(vm.runInNewContext(ruleFor('`Delete cookies for ${E.site}`').after, { E: { site: raw } }), '删除 ' + raw + ' 的 Cookie');
    assert.equal(vm.runInNewContext(ruleFor('`The preview did not respond on port ${c}.`').after, { c: 4173 }), '预览未在端口 4173 上响应。');
    assert.equal(vm.runInNewContext(ruleFor('`You\'re signing in on ${a}. Your sign-in stays on that machine.`').after, { a: raw }), '你正在 ' + raw + ' 上登录。登录状态会保留在该计算机上。');
    assert.equal(vm.runInNewContext(ruleFor('`Plan, ${b} of ${c} steps done`').after, { b: 2, c: 5 }), '计划，已完成 2/5 步');
    const review = ruleFor('`Review ${k} before installing`');
    assert.equal(vm.runInNewContext(review.after, { k: 'skill' }), '安装前查看技能');
    assert.equal(vm.runInNewContext(review.after, { k: 'plugin' }), '安装前查看插件');
    assert.equal(vm.runInNewContext(ruleFor('`Retrying transcription (attempt ${Tc})\\u2026`').after, { Tc: 3 }), '正在重试转写（第 3 次）…');
});

test('2.33.0 real error renderer translates before link splitting and preserves unknown text and URL',
    { skip: !process.env.AG_FRONTEND_2330_SOURCE }, () => {
        const source = fs.readFileSync(process.env.AG_FRONTEND_2330_SOURCE, 'utf8');
        assert.equal(sha(source), manifest.inputSha256);
        const start = source.indexOf('function Z8b('), end = source.indexOf('\nconst $8b=', start);
        assert.ok(start >= 0 && end > start);
        let snippet = source.slice(start, end);
        for (const rule of manifest.rules.filter(rule => rule.start >= start && rule.start < end).reverse()) {
            const offset = rule.start - start;
            assert.equal(snippet.slice(offset, offset + rule.before.length), rule.before);
            snippet = snippet.slice(0, offset) + rule.after + snippet.slice(offset + rule.before.length);
        }
        const render = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + snippet + ';Z8b', {
            D: { Fragment: 'fragment', createElement: (type, props, ...children) => ({ type, props, children }) }, Y8b: 'link',
        });
        const expected = '模型暂不可用，5 秒后重试（第 2/5 次）';
        assert.equal(render('Model unavailable, retrying in 5s (attempt 2/5)').children[0], expected);
        const unknown = 'Custom  C:\\Work\\file.txt / Model-X';
        assert.equal(render(unknown).children[0], unknown);
        let splitText;
        const url = 'https://example.test/ExactCase?x=1';
        const tree = render(unknown, text => { splitText = text; return [{ text, url }]; });
        assert.equal(splitText, unknown);
        assert.equal(tree.children[0][0].props.href, url);
        assert.equal(tree.children[0][0].children[0], unknown);
    });

test('2.33.0 actual shortcut scheme providers translate labels and descriptions while retaining values and chords',
    { skip: !process.env.AG_FRONTEND_2330_SOURCE }, () => {
        const source = fs.readFileSync(process.env.AG_FRONTEND_2330_SOURCE, 'utf8');
        assert.equal(sha(source), manifest.inputSha256);
        const start = source.indexOf('const XQb='), end = source.indexOf(';\nfunction YQb', start);
        assert.ok(start >= 0 && end > start);
        let snippet = source.slice(start, end);
        const original = vm.runInNewContext(snippet + ';XQb');
        for (const rule of manifest.rules.filter(rule => rule.start >= start && rule.start < end).reverse()) {
            const offset = rule.start - start;
            assert.equal(snippet.slice(offset, offset + rule.before.length), rule.before);
            snippet = snippet.slice(0, offset) + rule.after + snippet.slice(offset + rule.before.length);
        }
        const translated = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + snippet + ';XQb');
        const dict = require('../lib/dictionary').loadDictionary();
        assert.deepEqual(Array.from(translated, row => row.value), ['vscode', 'agy']);
        for (const [index, row] of translated.entries()) {
            assert.equal(row.label, dict[original[index].label]);
            for (const isMac of [false, true]) {
                const before = original[index].description(isMac), after = row.description(isMac);
                assert.equal(after, dict[before]);
                for (const chord of ['Ctrl+L', 'Ctrl+Shift+L', 'Ctrl+Shift+A', 'Ctrl+Shift+,', 'Ctrl+I', 'Ctrl+Shift+O', 'Ctrl+K', 'Ctrl+,', 'Ctrl+[/]', 'Ctrl+Alt+,', '⌘L', '⌘⇧L', '⌘⇧A', '⌘⇧,', '⌘I', '⌘⇧O', '⌘K', '⌘,', '⌘[/]', '⌘⌥,']) {
                    assert.equal(after.split(chord).length, before.split(chord).length, chord);
                }
            }
        }
    });

test('2.33.0 live tool group translates its separate elapsed counter on every tick',
    { skip: !process.env.AG_FRONTEND_2330_SOURCE }, () => {
        const source = fs.readFileSync(process.env.AG_FRONTEND_2330_SOURCE, 'utf8');
        const output = patchFrontendSource2290(source);
        const start = output.indexOf('function KMc(');
        const end = output.indexOf('var MMc=', start);
        assert.ok(start >= 0 && end > start);
        let now = 362000;
        let elapsedState;
        let tick;
        const context = vm.createContext({
            Date: { now: () => now },
            D: {
                useState: init => [elapsedState ?? init(), value => { elapsedState = value; }],
                createElement: (type, props, text) => ({ type, props, text }),
            },
            GV: (callback, interval) => { assert.equal(interval, 1000); tick = callback; },
        });
        const render = vm.runInContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n'
            + output.slice(start, end) + '\nLMc', context);
        const elapsed = () => render({ startedAtMs: 0 });
        assert.equal(elapsed().props['data-testid'], 'tool-group-elapsed');
        assert.equal(elapsed().text, '6 分钟 2 秒');
        for (const [time, label] of [[363000, '6 分钟 3 秒'], [59999, '59 秒'], [60000, '1 分钟 0 秒'],
            [3600000, '1 小时 0 分钟 0 秒'], [3662000, '1 小时 1 分钟 2 秒'], [-1, '0 秒']]) {
            now = time;
            tick();
            assert.equal(elapsed().text, label);
        }
        const original = source.slice(source.indexOf('function KMc('), source.indexOf('const LMc='));
        assert.equal(render({ startedAtMs: undefined }).text, vm.runInNewContext(original + ';KMc(NaN)'));
    });

test('2.33.0 official source builds through the shared Native entry and rejects source drift',
    { skip: !process.env.AG_FRONTEND_2330_SOURCE }, () => {
        const source = fs.readFileSync(process.env.AG_FRONTEND_2330_SOURCE, 'utf8');
        assert.equal(sha(source), manifest.inputSha256);
        const output = patchFrontendSource2290(source);
        assert.equal(sha(output), manifest.outputSha256);
        assert.equal(patchFrontendSource2290(output), output);
        assert.throws(() => patchFrontendSource2290(source + ' '), /identity/);
        new vm.Script(output);
        assert.ok(output.includes('D.createElement(Zad,{label:"公告与提示"}'), 'localized announcement region label');
        for (const rule of manifest.rules) assert.equal(source.slice(rule.start, rule.start + rule.before.length), rule.before);
    });
