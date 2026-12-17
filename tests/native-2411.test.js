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

for (const [version, buildId] of [['2.41.1', archive.WINDOWS_2411_BUILD_ID], ['2.41.2', archive.WINDOWS_2412_BUILD_ID]]) {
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

for (const [version, platform, filename] of [
    ['2.41.1', 'darwin', process.env.AG_DARWIN_2411_BINARY],
    ['2.41.1', 'win32', process.env.AG_WINDOWS_2411_BINARY],
    ['2.41.2', 'darwin', process.env.AG_DARWIN_2412_BINARY],
    ['2.41.2', 'win32', process.env.AG_WINDOWS_2412_BINARY],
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
        const manifest = require('../lib/frontend-rules-2411.json');
        assert.equal(sha(main.bytes), manifest.inputSha256);
        assert.ok(member('index.html').includes('/main.js?v=' + manifest.inputSha256.slice(0, 8)));
        const locale = member('i18n/zh-CN.json');
        const source = patchFrontendSource2290(main.bytes.toString(), locale);
        assert.equal(patchFrontendSource2290(source), source);
        assert.equal(sha(source), manifest.outputSha256);
        new vm.Script(source);
        const init = source.slice(source.indexOf('var NQe='), source.indexOf('function eRe('));
        const call = source.slice(source.indexOf('X=dRe({') + 2, source.indexOf(',W=d(await c(U))'));
        const window = {location: {search: '?locale=en', href: 'http://localhost/'}};
        const document = {documentElement: {}, scripts: []};
        const api = vm.runInNewContext('const e=x=>x;' + init + '\n' + call, {window, document, URL, URLSearchParams});
        assert.equal(await api.ready, 'zh-CN');
        assert.equal(document.documentElement.lang, 'zh-CN');
        const {getMessage} = window.chrome.i18n;
        const english = JSON.parse(member('i18n/en.json'));
        const preserved = new Set(manifest.i18n.preserved);
        const calledIds = new Set(Array.from(source.matchAll(/chrome\.i18n\.getMessage\("(\d+)"/g), m => m[1]));
        for (const id of calledIds) assert.ok(Object.hasOwn(english, id), id);
        for (const id of Object.keys(english)) {
            const message = getMessage(id, Array(20).fill('TEST'));
            assert.ok(message, id);
            if (!preserved.has(id)) assert.match(message, /\p{Script=Han}/u, id);
        }
        // F17: a single locale key now serves several distinct renderers.
        for (const [name, id] of [['U7b', '8407347946672734509'], ['idd', '5634975574107143389'], ['jdd', '8031747818820400465']]) {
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
            assert.match(getMessage(id), /tokens/);
            assert.doesNotMatch(getMessage(id), /令牌/);
        }
        for (const id of ['158169297641381102', '3112354207266497209', '6618146428384578781', '8537580020624595784', '8613606527641036407']) {
            assert.match(getMessage(id), /tokens/);
            assert.doesNotMatch(getMessage(id), /令牌/);
        }
        assert.equal(getMessage('4544809078537414026'), 'GitHub 个人访问令牌');
        assert.equal(getMessage('unknown'), '');
        const methodStart = source.indexOf('getSections(a){var b=tS(this.commandsService)');
        const methodEnd = source.indexOf('};var f9c=class', methodStart);
        assert.ok(methodStart > 0 && methodEnd > methodStart);
        const calls = [];
        const commands = [{id: 'openWorkspaceSelector'}, {id: 'other', label: 'Custom name'}];
        const palette = vm.runInNewContext('({' + source.slice(methodStart, methodEnd) + '})', {
            chrome: window.chrome, tS: () => commands, tV: {}, d9c: new Set(),
            Dqa: () => '', c9c: () => [],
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
