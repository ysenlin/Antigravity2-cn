const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const crypto = require('node:crypto');
const { requiredNativeOwnerSha256 } = require('../lib/frontend-assets');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { materializeFrontendRules, patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const archive = require('../lib/tool-card-archive');
const prompts = require('../lib/title-prompt');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');

for (const [version, buildId] of [['2.41.1', archive.WINDOWS_2411_BUILD_ID], ['2.41.2', archive.WINDOWS_2412_BUILD_ID], ['2.42.0', archive.WINDOWS_2420_BUILD_ID], ['2.43.0', archive.WINDOWS_2430_BUILD_ID], ['2.43.1', archive.WINDOWS_2431_BUILD_ID]]) {
    test(`${version} binds each official owner and rejects a modified Windows build`, () => {
        const win = requiredNativeOwnerSha256(version, 'win32');
        const mac = requiredNativeOwnerSha256(version, 'darwin');
        assert.ok(prompts.SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256.has(win));
        assert.ok(prompts.SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256.has(mac));
        assert.notEqual(win, mac);
        assert.equal(archive.isModifiedToolCardBuild(buildId, win), false);
        assert.equal(archive.isModifiedToolCardBuild(buildId, mac), true);
    });
}

test('locale materialization binds the exact catalog and preserves substitution metadata', () => {
    const bytes = Buffer.from(JSON.stringify({123: {message: 'Open $APP$', placeholders: {APP: {content: '$1'}}}}));
    const manifest = {
        i18n: {localeSha256: sha(bytes), overrides: {123: '打开 $APP$'}},
        rules: [{after: '__AG_ZH_CN_CATALOG__'}],
    };
    const [rule] = materializeFrontendRules(manifest, bytes);
    assert.deepEqual(JSON.parse(rule.after)[123], {message: '打开 $APP$', placeholders: {APP: {content: '$1'}}});
    assert.throws(() => materializeFrontendRules(manifest), /catalog/);
    assert.throws(() => materializeFrontendRules(manifest, Buffer.from('{}')), /catalog/);
    manifest.i18n.overrides[123] = '打开';
    assert.throws(() => materializeFrontendRules(manifest, bytes), /placeholder/);
    delete manifest.i18n.overrides[123];
    manifest.rules.push({after: '__AG_ZH_CN_CATALOG__'});
    assert.throws(() => materializeFrontendRules(manifest, bytes), /marker/);
});

test('2.41.1 keeps command routing, survey answers, telemetry and new-tab group identities intact', () => {
    const manifest = require('../lib/frontend-rules-2411.json');
    const before = manifest.rules.map(rule => rule.before).join('\n');
    const after = manifest.rules.map(rule => rule.after).join('\n');
    assert.doesNotMatch(before, /\b(?:telemetryKey:|dataTitle:|screen:"|uV\(")/);
    assert.match(after, /da\.groupLabel\?\?da\.group/);
    assert.ok(manifest.rules.some(rule => rule.before.includes('hover:bg-secondary")},x)')
        && rule.after.includes('hover:bg-secondary")},__agFrontendText2290(x))')));
    assert.match(after, /I\.SlashCommandType\.SYSTEM/);
    assert.match(after, /O\.CortexStepStatus\.CANCELED/);
    assert.doesNotMatch(after, /H\.SlashCommandType|L\.CortexStepStatus/);
    assert.match(after, /__agFrontendCatalog2290\.group\(mb,"description"\)/);
    assert.ok(!before.includes('grepSearch:a=>a.query'), 'side-question insertion serializes content into the prompt');
    assert.doesNotMatch(before, /Audio transcription .*timed out|Request timed out/);
    assert.ok(!manifest.rules.some(r => [7565365, 7565579, 7567520].includes(r.start)), 'settings test IDs');
    const breadcrumb = manifest.rules.find(r => r.before.includes('function sOc('));
    const labels = (workspace, project) => vm.runInNewContext(breadcrumb.after + ';sOc()', {
        kD: 0, lD: 1, nD: 2, mD: 3, vl: n => [null, workspace, null, project][n],
        gOc: () => () => '常规', Yn: x => x, My: x => x,
    }).join('/');
    assert.equal(labels('My WS', null), '工作区/My WS');
    assert.equal(labels(null, 'Settings'), '项目/Settings');
    assert.equal(labels(null, 'outside-of-project'), '不在项目中/会话');
});

test('marketplace and bundle member cards translate verified descriptions without mutating search data', () => {
    const manifest = require('../lib/frontend-rules-2411.json');
    const catalog = manifest.catalogDisplay;
    const runtime = vm.createContext({});
    vm.runInContext(buildFrontendTextSource(catalog), runtime);
    for (const name of ['mb', 'Za']) {
        const rule = manifest.rules.find(r => r.before === 'description:' + name + '.description,logo:' + name + '.logo');
        assert.ok(rule, 'Missing marketplace card consumer ' + name);
        const render = vm.runInContext('(' + name + ')=>({' + rule.after + '}).description', runtime);
        const card = { id: 'antigravity-plugins-official/plugin/gdocs', marketplace: 'antigravity-plugins-official',
            kind: { case: 'plugin' }, displayName: 'Google Docs', description: 'Read, draft, and edit docs.' };
        assert.equal(render(Object.freeze(card)), '阅读、起草和编辑文档。');
        for (const change of [{marketplace: 'custom'}, {kind: {case: 'skill'}}, {displayName: 'User plugin'}, {description: 'Custom text'}]) {
            const other = {...card, ...change};
            assert.equal(render(other), other.description);
        }
        for (const item of catalog.items) {
            assert.equal(render({...item, kind: {case: 'plugin'}}), item.translatedDescription, item.id);
        }
    }
    const group = { id: 'more', displayName: 'More Plugins', description: 'Explore other marketplace plugins' };
    const label = vm.runInContext('__agFrontendCatalog2290.group', runtime);
    assert.equal(label(group, 'displayName'), '更多插件');
    assert.equal(label({...group, description: 'Custom text'}, 'description'), 'Custom text');
    const remote = manifest.rules.find(r => r.before.includes('logo:a.logoUri'));
    const renderRemote = vm.runInContext('(a,d)=>({' + remote.after + '}).description', runtime);
    const github = {pluginId: 'github', displayName: 'GitHub', description: 'Access and clone GitHub repositories in remote projects'};
    assert.equal(renderRemote(github), '在远程项目中访问和克隆 GitHub 仓库');
    assert.equal(renderRemote({...github, pluginId: 'custom'}), github.description);
    assert.equal(renderRemote({...github, description: 'Private'}), 'Private');
});

test('2.41.2 localizes schedule cron descriptions, run timestamps, month ordinals, and snooze labels in 24-hour Chinese', () => {
    const manifest = require('../lib/frontend-rules-2411.json');
    const cronRule = manifest.rules.find(r => r.before.startsWith('var Mre="Sunday Monday'));
    const runTimeRule = manifest.rules.find(r => r.before.startsWith('function Xre('));
    const ordinalRule = manifest.rules.find(r => r.before.startsWith('function hse('));
    const snoozeRule = manifest.rules.find(r => r.before.startsWith('function Ncd('));
    assert.ok(cronRule, 'Missing cron schedule formatter rule (Mre..Tre)');
    assert.ok(runTimeRule, 'Missing schedule run-time formatter rule (Xre..Yre)');
    assert.ok(ordinalRule, 'Missing schedule day-of-month ordinal rule (hse)');
    assert.ok(snoozeRule, 'Missing conversation snooze formatter rule (Ncd..Scd)');

    // Minimal deterministic cron parser matching Lre/r5 contract
    const parseCron = expr => {
        const parts = expr.trim().split(/\s+/);
        if (parts.length !== 5) return undefined;
        const [minS, hrS, domS, monS, dowS] = parts;
        const expand = (raw, max) => {
            if (raw === '*') return Array.from({length: max}, (_, i) => i);
            const step = raw.match(/^(?:\*|0-23)\/(\d+)$/);
            if (step) {
                const n = Number(step[1]);
                return Array.from({length: Math.ceil(max / n)}, (_, i) => i * n).filter(v => v < max);
            }
            if (raw === '1-5') return [1, 2, 3, 4, 5];
            return raw.split(',').map(Number);
        };
        return {
            minutes: expand(minS, 60),
            hours: expand(hrS, 24),
            daysOfMonth: domS === '*' ? [] : [Number(domS)],
            months: [1],
            daysOfWeek: dowS === '*' ? [0, 1, 2, 3, 4, 5, 6] : expand(dowS, 7),
            anyDayOfMonth: domS === '*',
            anyDayOfWeek: dowS === '*',
            raw: parts,
        };
    };

    const schedCtx = vm.createContext({
        r5: s => ({cron: s, timeZone: undefined}),
        Lre: parseCron,
        Wre: d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(),
        Ure: d => ({year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: d.getHours(), minute: d.getMinutes()}),
        U5d: tz => tz,
    });
    vm.runInContext(cronRule.after + '\n' + runTimeRule.after + '\n' + ordinalRule.after, schedCtx);

    assert.equal(schedCtx.l6(9, 0), '09:00');
    assert.equal(schedCtx.l6(14, 30), '14:30');
    assert.equal(schedCtx.l6(0, 5), '00:05');
    assert.equal(schedCtx.hse(1), '1日');
    assert.equal(schedCtx.hse(22), '22日');

    assert.equal(schedCtx.Tre('invalid'), '自定义计划');
    assert.equal(schedCtx.Tre('*/15 * * * *'), '每 15 分钟');
    assert.equal(schedCtx.Tre('*/15 * * * 1-5'), '工作日每 15 分钟');
    assert.equal(schedCtx.Tre('0 * * * *'), '每小时');
    assert.equal(schedCtx.Tre('30 * * * *'), '每小时 :30');
    assert.equal(schedCtx.Tre('0 */2 * * *'), '每 2 小时');
    assert.equal(schedCtx.Tre('0 9,10,11 * * 1-5'), '工作日 09:00 至 11:00 每小时');
    assert.equal(schedCtx.Tre('0 9 * * *'), '每天 09:00');
    assert.equal(schedCtx.Tre('30 9,18 * * *'), '每天 09:30、18:30');
    assert.equal(schedCtx.Tre('0 9 * * 1-5'), '工作日 09:00');
    assert.equal(schedCtx.Tre('0 9 * * 0,6'), '周末 09:00');
    assert.equal(schedCtx.Tre('0 9 * * 1'), '每周一 09:00');
    assert.equal(schedCtx.Tre('0 9 * * 1,3,5'), '周一、周三、周五 09:00');
    assert.equal(schedCtx.Tre('0 9 1 * *'), '每月1日 09:00');

    const base = new Date(2026, 11, 17, 10, 0, 0); // 2026-12-17 Thu
    assert.equal(schedCtx.Xre(new Date(2026, 11, 17, 14, 30), base), '今天 14:30');
    assert.equal(schedCtx.Xre(new Date(2026, 11, 18, 9, 0), base), '明天 09:00');
    assert.equal(schedCtx.Xre(new Date(2026, 11, 16, 8, 5), base), '昨天 08:05');
    assert.equal(schedCtx.Xre(new Date(2026, 11, 21, 9, 0), base), '周一 09:00');
    assert.doesNotMatch(schedCtx.Xre(new Date(2026, 11, 28, 9, 0), base, {withTime: true}), /\b(?:Jan|Feb|Dec|AM|PM)\b/);
    assert.equal(schedCtx.Yre(new Date(2026, 11, 17, 14, 30), base), '下次运行：今天 14:30');
    assert.equal(schedCtx.Yre(new Date(2026, 11, 18, 9, 0), base, 'GMT+8'), '下次运行：明天 09:00 GMT+8');
    assert.equal(schedCtx.Yre(new Date(2026, 11, 21, 9, 0), base), '下次运行：周一 09:00');
    assert.doesNotMatch(schedCtx.Yre(new Date(2026, 11, 28, 9, 0), base), /Next run|around|AM|PM/);

    const msgs = {
        '9137737858901958650': '1 小时后',
        '3028364430796018674': '3 小时后',
        '8101373821124012015': '下周',
        '1028039008175757456': '现在',
    };
    const snoozeCtx = vm.createContext({
        chrome: {i18n: {getMessage: id => msgs[id] || id}},
        Mcd: () => '明天',
        Date,
    });
    vm.runInContext(snoozeRule.after, snoozeCtx);
    const presets = snoozeCtx.Ncd(base.getTime());
    assert.equal(presets.find(p => p.id === 'tomorrow').hint, '09:00');
    assert.equal(presets.find(p => p.id === 'next_week').hint, '周一 09:00');
    assert.doesNotMatch(presets.find(p => p.id === 'one_hour').hint, /AM|PM/i);
    assert.equal(snoozeCtx.Scd(Date.now() - 1000), '现在');
    assert.match(snoozeCtx.Scd(Date.now() + 10 * 60 * 1000), /^\d+分钟$/);
    assert.match(snoozeCtx.Scd(Date.now() + 2 * 3600 * 1000), /^\d+小时$/);
    assert.match(snoozeCtx.Scd(Date.now() + 10 * 86400 * 1000), /^\d+月\d+日$/);
});

test('2.41.2 localizes background timer task titles and systemMessage Status lines without mutating terminals or user prompts', () => {
    const manifest = require('../lib/frontend-rules-2411.json');
    const bgTaskRule = manifest.rules.find(r => r.before.includes('a.title),a.kind==="task"'));
    const statusRule = manifest.rules.find(r => r.before === 'H.createElement(K4,{renderInfo:g,fallbackMarkdown:h,debugMode:c,disableMath:!fSd(a)})');
    assert.ok(bgTaskRule, 'Missing background task title rule');
    assert.ok(statusRule, 'Missing systemMessage K4 status line rule');

    const runtime = vm.createContext({});
    vm.runInContext(buildFrontendTextSource(manifest.catalogDisplay), runtime);
    const renderTitle = vm.runInContext(
        '(a)=>{const H={createElement:(t,p,c)=>c};return [' + bgTaskRule.after + '][0];}',
        runtime
    );
    assert.equal(renderTitle({kind: 'task', title: '15s timer'}), '15 秒定时器');
    assert.equal(renderTitle({kind: 'task', title: 'CustomTask'}), 'CustomTask');
    assert.equal(renderTitle({kind: 'terminal', title: '15s timer'}), '15s timer');

    const renderK4 = vm.runInContext(
        '(g,h)=>{const H={createElement:(t,p)=>p},K4="K4",c=!1,a={},fSd=()=>!0;return ' + statusRule.after + ';}',
        runtime
    );
    const inputMd = '> 汉化验收测试定时器已触发，请简短告知用户定时触发成功。\n\n**Status:** Fired';
    const res1 = renderK4(
        {markdown: inputMd, contentBlocks: [{block: {case: 'markdown', value: '**Status**: Cancelled\n**Status:** CustomState'}}]},
        'Status: Expired'
    );
    assert.equal(res1.renderInfo.markdown, '> 汉化验收测试定时器已触发，请简短告知用户定时触发成功。\n\n**状态：** 已触发');
    assert.equal(res1.renderInfo.contentBlocks[0].block.value, '**状态：** 已取消\n**Status:** CustomState');
    assert.equal(res1.fallbackMarkdown, '状态：已到期');

    const countdownRule = manifest.rules.find(r => r.before.startsWith('function aFd(a,b){'));
    const sidebarRowRule = manifest.rules.find(r => r.before === 'label:v,detail:r.isRunning&&r.deadlineMs!==void 0&&H.createElement(V8d,{deadlineMs:r.deadlineMs})');
    assert.ok(countdownRule, 'Missing task countdown formatter rule (aFd)');
    assert.ok(sidebarRowRule, 'Missing sidebar background-task-row label rule (Y8d)');

    const countdownCtx = vm.createContext({});
    vm.runInContext(countdownRule.after, countdownCtx);
    assert.equal(countdownCtx.aFd(2500, 0), '剩余 2 秒');
    assert.equal(countdownCtx.aFd(5 * 60 * 1000, 0), '剩余 5 分钟');
    assert.equal(countdownCtx.aFd(2 * 3600 * 1000, 0), '剩余 2 小时');
    assert.equal(countdownCtx.aFd((2 * 60 + 30) * 60 * 1000, 0), '剩余 2 小时 30 分钟');
    assert.equal(countdownCtx.aFd(((24 + 2) * 60 + 5) * 60 * 1000, 0), '剩余 1 天 2 小时 5 分钟');

    const renderSidebarRow = vm.runInContext(
        '(v,r)=>{const H={createElement:()=>null},V8d="V8d";return {' + sidebarRowRule.after + '}.label;}',
        runtime
    );
    assert.equal(renderSidebarRow('15s timer', {isRunning: true}), '15 秒定时器');
    assert.equal(renderSidebarRow('node --test', {isRunning: false}), 'node --test');
});

for (const [version, platform, filename] of [
    ['2.41.1', 'darwin', process.env.AG_DARWIN_2411_BINARY],
    ['2.41.1', 'win32', process.env.AG_WINDOWS_2411_BINARY],
    ['2.41.2', 'darwin', process.env.AG_DARWIN_2412_BINARY],
    ['2.41.2', 'win32', process.env.AG_WINDOWS_2412_BINARY],
    ['2.42.0', 'darwin', process.env.AG_DARWIN_2420_BINARY],
    ['2.42.0', 'win32', process.env.AG_WINDOWS_2420_BINARY],
]) {
    test(`${version} ${platform} replays official prompts, frontend and locale initialization offline`, {skip: !filename}, async () => {
        const binary = fs.readFileSync(filename);
        assert.equal(sha(binary), requiredNativeOwnerSha256(version, platform));
        const patched = prompts.patchConversationTitlePromptBuffer(binary);
        assert.ok(patched.changed);
        assert.equal(patched.buffer.length, binary.length);
        assert.equal(prompts.patchConversationTitlePromptBuffer(patched.buffer).changed, false);
        const {main, entries} = archive.readEmbeddedMainJs(patched.buffer);
        const member = name => entries.find(entry => entry.name === name).bytes;
        const latest = version === '2.42.0';
        const manifest = latest ? require('../lib/frontend-rules-2420.json') : require('../lib/frontend-rules-2411.json');
        assert.equal(sha(main.bytes), manifest.inputSha256);
        assert.ok(member('index.html').includes('/main.js?v=' + manifest.inputSha256.slice(0, 8)));
        const locale = member('i18n/zh-CN.json');
        const source = patchFrontendSource2290(main.bytes.toString(), locale);
        assert.equal(patchFrontendSource2290(source), source);
        assert.equal(sha(source), manifest.outputSha256);
        new vm.Script(source);
        const init = latest
            ? source.slice(source.indexOf('var X5e='), source.indexOf('var c6e='))
                + source.slice(source.indexOf('var c7e='), source.indexOf('function y7e('))
            : source.slice(source.indexOf('var NQe='), source.indexOf('function eRe('));
        const call = latest
            ? source.slice(source.indexOf('fa=x7e({') + 3, source.indexOf(',ka=b.getAppVariant('))
            : source.slice(source.indexOf('X=dRe({') + 2, source.indexOf(',W=d(await c(U))'));
        const window = {location: {search: '?locale=en', href: 'http://localhost/'}};
        const document = {documentElement: {}, scripts: []};
        const api = vm.runInNewContext('const e=x=>x;' + init + '\n' + call, {window, document, URL, URLSearchParams});
        assert.equal(await api.ready, 'zh-CN');
        assert.equal(document.documentElement.lang, 'zh-CN');
        const {getMessage} = window.chrome.i18n;
        const english = JSON.parse(member('i18n/en.json'));
        if (latest) {
            const official = JSON.parse(locale);
            const previous = require('../lib/frontend-rules-2411.json').i18n.overrides;
            let adopted = 0, absent = 0;
            for (const [id, expected] of Object.entries(previous)) {
                if (!Object.hasOwn(english, id)) {
                    assert.ok(!Object.hasOwn(official, id) && !source.includes('getMessage("' + id + '"'), id);
                    absent++;
                } else if (!Object.hasOwn(manifest.i18n.overrides, id)) {
                    assert.equal(official[id].message, expected, id);
                    adopted++;
                }
            }
            assert.deepEqual({ adopted, absent }, { adopted: 223, absent: 15 });
        }
        const preserved = new Set(manifest.i18n.preserved);
        const calledIds = new Set(Array.from(source.matchAll(/chrome\.i18n\.getMessage\("(\d+)"/g), m => m[1]));
        for (const id of calledIds) assert.ok(Object.hasOwn(english, id), id);
        for (const id of Object.keys(english)) {
            const message = getMessage(id, Array(20).fill('TEST'));
            assert.ok(message, id);
            if (!preserved.has(id)) assert.match(message, /\p{Script=Han}/u, id);
        }
        // F17: a single locale key now serves several distinct renderers.
        for (const [name, id] of latest
            ? [['Qac', '8407347946672734509'], ['bHd', '5634975574107143389'], ['cHd', '8031747818820400465']]
            : [['U7b', '8407347946672734509'], ['idd', '5634975574107143389'], ['jdd', '8031747818820400465']]) {
            const start = source.indexOf('function ' + name + '(');
            assert.ok(start > 0 && source.slice(start, start + 110).includes(id), name);
            assert.equal(source.match(new RegExp('\\b' + name + '\\(', 'g')).length, 3, name);
        }
        assert.equal(getMessage('5634975574107143389', ['17']), '再显示 17 项');
        assert.match(getMessage('8407347946672734509'), /=1 \{另有 # 行\} other \{另有 # 行\}/);
        assert.match(getMessage('9130861704391278828', ['Esc']), /取消问卷.*Esc/);
        assert.match(getMessage('8030093127354743565', ['Tab', 'Esc']), /跳过.*全部跳过/);
        assert.match(getMessage('4533954514080792877', ['Product-X']), /Product-X/);
        assert.match(getMessage('915549617286448264', ['<end>', '<start>']), /<start>.*常见问题.*<end>/);
        assert.equal(getMessage('1392667019083867050'), '重新登录');
        assert.equal(getMessage('6138465673121985042', ['antigravity2-cn']), '此文件夹已存在项目“antigravity2-cn”。您想继续使用该项目，还是新建一个？');
        assert.equal(getMessage('8078035576604334139', ['antigravity2-cn']), '这组文件夹已存在项目“antigravity2-cn”。您想继续使用该项目，还是新建一个？');
        // LLM context token counts keep "tokens" instead of mistranslating as "令牌", while auth tokens keep "令牌".
        for (const id of ['2058875772315503483', '3269803555599855142', '4270707846981185281', '805863940136182174', '8842549026033332894', '8971303829278618206']) {
            assert.match(getMessage(id), latest ? /# 个 token/ : /tokens/);
            assert.doesNotMatch(getMessage(id), /令牌/);
        }
        for (const id of ['158169297641381102', '3112354207266497209', '6618146428384578781', '8537580020624595784', '8613606527641036407']) {
            assert.match(getMessage(id), /tokens/);
            assert.doesNotMatch(getMessage(id), /令牌/);
        }
        assert.equal(getMessage('4544809078537414026'), 'GitHub 个人访问令牌');
        assert.equal(getMessage('unknown'), '');
        if (latest) {
            assert.equal(getMessage('1067247942650467297'), '正在检查远程控制…');
            const termsButton = source.indexOf('"data-testid":"post-onboarding-terms-continue"');
            assert.ok(termsButton >= 0);
            assert.match(source.slice(termsButton, termsButton + 300), /POST_ONBOARDING_TERMS_ACCEPTED.*?d\(\)\}\},"继续"\)/s);
            assert.ok(source.includes('chunk:{case:"text",value:"Continue"}'), 'preserve the MCP follow-up message');
            const picker = source.slice(source.indexOf('function Vbe('), source.indexOf('var Xbe='));
            const context = vm.createContext({
                chrome: window.chrome, H: { createElement: (type, props, ...children) => ({ type, props, children }) },
                p2: () => ({}), qvd: () => ({}), pM: 'group', qM: 'header', kM: 'row',
                n2: 'icon', Ix: 'link', vo: 'hint', q4: 'badge',
                vJ: () => true, Fpd: 'upgrade', ha: 'Google AI Pro · Trial', u: 'Google AI Pro · Trial',
            });
            vm.runInContext(buildFrontendTextSource(manifest.catalogDisplay, version), context);
            const render = vm.runInContext(picker + ';Wbe', context);
            const planLocked = ['Gemini 4 Carbon', 'Gemini 4 Neon', 'Claude Opus 5.5', 'Claude Sonnet 5.5']
                .map((label, modelId) => ({ label, modelId, tagTitle: 'Paid plan',
                    tagDescription: 'Available on paid plans. Not included with your current plan.' }));
            const actions = [];
            const upgrade = { openUpgrade: (...args) => actions.push(args) };
            const [header, rows] = render({ planLocked, upgrade }).children;
            assert.match(header.children[0], /仅限付费套餐使用/);
            rows.forEach((row, index) => {
                assert.equal(row.children[1].children[0], planLocked[index].label);
                assert.equal(row.children[2].children[0].children[0], '付费套餐');
                row.props.onClick();
                assert.deepEqual(actions[index], ['plan_locked_model', index]);
            });
            planLocked[0].tagDescription = 'Unknown offer';
            const [fallback, mixed] = render({ planLocked, upgrade }).children;
            assert.equal(fallback.children[0], '您的方案不支持');
            assert.equal(mixed[0].children[2].children[0].props.option, planLocked[0]);
            for (const id of ['2124384103176573566', '6145760431395049057']) {
                const rule = manifest.rules.find(r => r.before.startsWith('chrome.i18n.getMessage("' + id + '"'));
                const title = vm.runInContext(rule.after, context);
                assert.equal(title, '您的方案：Google AI Pro · 试用版');
            }
            const card = vm.runInContext(
                source.slice(source.indexOf('function xpd('), source.indexOf('function Cpd('))
                + source.slice(source.indexOf('function Gpd('), source.indexOf('function Hpd(')) + ';Gpd', context);
            const plan = Object.freeze({
                kind: 1, tierDisplayName: 'Google AI Pro · Trial', userTier: 'g1-pro-tier',
                upgradeUri: 'https://example.com/upgrade', upgradeButtonText: 'Upgrade',
                upgradeText: 'Your Google AI Pro trial has lower rate limits and fewer models than paid Pro. You can upgrade to a paid Google AI Pro or Ultra plan for full access.',
            });
            const [choice, explanation] = card({ plan, isSelected: true }).children;
            const [radio, action] = choice.children;
            assert.equal(radio.props['aria-checked'], true);
            assert.equal(radio.children[1].children[0].children[0].children[0], 'Google AI Pro · 试用版');
            assert.match(explanation.children[0], /请求速率上限更低，可用模型更少/);
            assert.equal(action.children[0].props.href, plan.upgradeUri);
            assert.equal(action.children[0].children[0], '升级');
            Object.assign(context, { TH: 'button', nE: 'spinner' });
            const lookup = vm.runInContext(source.slice(source.indexOf('function Hpd('),
                source.indexOf('function Ipd(')) + ';Hpd', context);
            const retry = () => {};
            const appeal = Object.freeze({ label: 'Submit Appeal', url: 'https://example.org/appeal?lang=en' });
            const [, body, buttons] = lookup({ error: { message: 'Authentication failed', action: appeal },
                onRetry: retry }).children;
            assert.equal(body.children[0].children[0], '身份验证失败');
            assert.equal(buttons.children[0].children[0], '提交申诉');
            assert.equal(buttons.children[0].props.href, appeal.url);
            assert.equal(buttons.children[1].props.onClick, retry);
            const unknown = 'Project  X: grpc/UNKNOWN';
            assert.equal(lookup({ error: { message: unknown } }).children[1].children[0].children[0], unknown);
            Object.assign(context, { lMd: 'ineligible', kMd: 'error', ZDd: () => 'quota' });
            const loginStart = source.indexOf('case "loginError":return a.verificationUrl');
            const login = vm.runInContext('(a,b,p,q,Z)=>{' + source.slice(loginStart + 'case "loginError":'.length,
                source.indexOf('case "licensePicker":', loginStart)) + '}', context);
            const auth = login({ ineligibleMessage: 'Please verify your account to continue using Antigravity.',
                appealUrl: appeal.url, appealLinkText: appeal.label }, 'Antigravity', retry);
            assert.equal(auth.props.ineligibleReason, '请验证您的账号以继续使用 Antigravity。');
            assert.equal(auth.props.appealInfo.linkText, '提交申诉');
            assert.equal(auth.props.appealInfo.url, appeal.url);
            assert.equal(auth.props.onRetryAuth, retry);
            assert.equal(login({ errorMessage: 'Something went wrong.' }).props.errorMessage, '出了点问题。');
            const quota = vm.runInContext(source.slice(source.indexOf('var fEd='), source.indexOf('function oEd(')) + ';fEd', context);
            const opened = [];
            const notice = quota({ notificationId: 'quota-42', message: 'Authentication failed',
                upgradeSubscriptionUri: appeal.url, upgradeButtonText: 'Request access',
                recordExternalUpgradeOpened: () => {}, openUrlInSystemBrowser: url => opened.push(url), logEvent: () => {} });
            assert.equal(notice.id, 'quota-42');
            assert.equal(notice.message, '身份验证失败');
            assert.equal(notice.primaryAction.label, '请求访问权限');
            notice.primaryAction.onClick();
            assert.deepEqual(opened, [appeal.url]);
            assert.equal(getMessage('1055153798355752827', ['App  X', '17', '打开文件']), '正在使用电脑 · App  X · 打开文件（17 秒）');
            assert.match(getMessage('4093077312413710520'), /# 个 Cookie 并重新加载 \{host\}/);
            assert.ok(source.includes('J.SlashCommandType.SYSTEM?__agFrontendText2290'));
            assert.ok(!source.includes('I.SlashCommandType.SYSTEM?__agFrontendText2290'));
            assert.ok(source.includes('__agFrontendText2290(Q.progressMessage)'));
        }
        const methodStart = source.indexOf(latest ? 'getSections(a){var b=rQ(this.commandsService)' : 'getSections(a){var b=tS(this.commandsService)');
        const methodEnd = source.indexOf(latest ? '};var WEd=class' : '};var f9c=class', methodStart);
        assert.ok(methodStart > 0 && methodEnd > methodStart);
        const calls = [];
        const commands = [{id: 'openWorkspaceSelector'}, {id: 'other', label: 'Custom name'}];
        const palette = vm.runInNewContext('({' + source.slice(methodStart, methodEnd) + '})', {
            chrome: window.chrome,
            ...(latest ? {
                rQ: () => commands, u2: {}, UEd: new Set(), Xqa: () => '', TEd: () => [],
            } : {
                tS: () => commands, tV: {}, d9c: new Set(),
                Dqa: () => '', c9c: () => [],
            }),
        });
        palette.commandsService = {executeCommand: id => calls.push(id)};
        for (const query of ['open project picker', getMessage('5502465055936401814')]) {
            const [item] = palette.getSections(query)[0].items;
            assert.equal(item.label, getMessage('5502465055936401814'));
            item.onSelect();
        }
        assert.deepEqual(calls, ['openWorkspaceSelector', 'openWorkspaceSelector']);
        assert.equal(palette.getSections('no match').length, 0);
        assert.equal(palette.getSections('custom')[0].items[0].label, 'Custom name');
    });
}
