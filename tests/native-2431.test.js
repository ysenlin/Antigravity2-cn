const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const { requiredNativeOwnerSha256 } = require('../lib/frontend-assets');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { readEmbeddedMainJs } = require('../lib/tool-card-archive');
const { patchConversationTitlePromptBuffer } = require('../lib/title-prompt');
const { translateTextNode, translateAttribute } = require('./helpers/localization-fixtures');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');

test('2.43.1 Gemini Hydrogen info tooltip translates the description and preserves model names', () => {
    const { rules } = require('../lib/frontend-rules-2431.json');
    const rule = rules.find(r => r.before.startsWith('d=d?uBd(d):void 0;'));
    assert.ok(rule, 'Expected Gemini Hydrogen tooltip rule');
    const tooltip = vm.runInNewContext(buildFrontendTextSource(undefined, '2.43.1')
        + '\n(a,d)=>{' + rule.after + 'return a}');
    const text = 'The precursor to Helium for speed and efficiency';
    const expected = 'Helium 的前身，注重速度与效率';
    for (const translate of [tooltip, translateTextNode, translateAttribute]) {
        assert.equal(translate(text), expected);
        const unknown = 'The precursor to Xenon for speed and efficiency';
        assert.equal(translate(unknown), unknown);
        assert.equal(translate('Gemini Hydrogen'), 'Gemini Hydrogen');
    }
});

test('2.43.1 onboarding and workspace actions agree in both renderers', () => {
    const translate = vm.runInNewContext(buildFrontendTextSource(undefined, '2.43.1') + ';__agFrontendText2290');
    for (const [text, expected] of [
        ['Before you get started', '开始之前'],
        ['Know the security risks', '了解安全风险'],
        ['Do not use for PII/NTK data.', '请勿用于处理 PII/NTK 数据。'],
        ['Verify agent actions', '核实智能体的操作'],
        ['New Custom Workspace', '新建自定义工作区'],
        ['Create a custom workspace from one or more folders.', '使用一个或多个文件夹创建自定义工作区。'],
    ]) {
        assert.equal(translate(text), expected);
        assert.equal(translateTextNode(text), expected);
        assert.equal(translateAttribute(text), expected);
    }
    assert.equal(translate.serviceLabel('Verify'), '验证');
    assert.equal(translate.serviceLabel('Verify  example.org/API'), 'Verify  example.org/API');
});

test('2.43.1 uses current enum hosts, preserves plugin identity, and leaves y6e/v7e untouched', () => {
    const { rules, i18n } = require('../lib/frontend-rules-2431.json');
    const changes = rules.map(r => r.after).join('\n');
    assert.match(changes, /J\.SlashCommandType\.SYSTEM\?__agFrontendText2290/);
    assert.match(changes, /N\.CortexStepStatus\.CANCELED/);
    assert.doesNotMatch(changes, /O\.CortexStepStatus|I\.SlashCommandType|telemetryKey:|value:"继续"/);
    assert.ok(changes.includes('__agFrontendText2290(Y.progressMessage)'));
    assert.ok(!rules.some(r => r.before.startsWith('function y6e()')));
    assert.ok(!rules.some(r => r.before.startsWith('a.setEnabled(!0,C))')));
    assert.equal(i18n.overrides['7072350813146782051'], '您的 Gemini 用量限额已重置！');
    assert.match(i18n.overrides['8537580020624595784'], /tokens/);
    assert.equal(i18n.overrides['8943846446386030435'], '打开技能页面');
    assert.match(i18n.overrides['1946202850892228226'], /=1 \{已启用 # 个工具\}/);
    assert.ok(!Object.hasOwn(i18n.overrides, '1055153798355752827'));
    const plugin = { displayName: 'X  Y', installDir: '/A B', catalogVersion: 'v3', owningBundleNames: [] };
    const rule = rules.find(r => r.before.startsWith('function ZGd('));
    assert.ok(rule, 'Expected plugin update notification rule');
    const api = vm.runInNewContext(rule.after + ';({success:ZGd,failure:$Gd})', { O1: () => false });
    assert.equal(api.success(plugin).title, '已将 X  Y 更新至 v3');
    assert.equal(api.success(plugin).tag, 'plugin-updated-/A B');
    assert.equal(api.failure(plugin, 'grpc/UNKNOWN  X').message, 'grpc/UNKNOWN  X');
});

for (const [platform, file] of [['win32', process.env.AG_WINDOWS_2431_BINARY], ['darwin', process.env.AG_DARWIN_2431_BINARY]]) {
    test(`2.43.1 ${platform} replays official prompts, untouched y6e/v7e and full catalog`, { skip: !file }, async () => {
        const manifest = require('../lib/frontend-rules-2431.json');
        const binary = fs.readFileSync(file);
        assert.equal(sha(binary), requiredNativeOwnerSha256(manifest.version, platform));
        const patched = patchConversationTitlePromptBuffer(binary);
        assert.ok(patched.changed);
        assert.equal(patched.buffer.length, binary.length);
        assert.equal(patchConversationTitlePromptBuffer(patched.buffer).changed, false);
        const { main, entries, base, end } = readEmbeddedMainJs(patched.buffer);
        assert.ok(binary.subarray(base, end + 22).equals(patched.buffer.subarray(base, end + 22)));
        assert.equal(sha(main.bytes), manifest.inputSha256);
        const member = name => entries.find(entry => entry.name === name).bytes;
        assert.ok(member('index.html').includes('/main.js?v=' + manifest.inputSha256.slice(0, 8)));
        const source = patchFrontendSource2290(main.bytes.toString(), member('i18n/zh-CN.json'));
        assert.equal(sha(source), manifest.outputSha256);
        assert.equal(patchFrontendSource2290(source), source);
        new vm.Script(source);
        const section = (start, stop) => {
            const from = source.indexOf(start), to = source.indexOf(stop, from);
            assert.ok(from >= 0 && to > from, start);
            return source.slice(from, to);
        };
        const window = { location: { search: '?locale=en', href: 'http://localhost/' } };
        const document = { documentElement: {}, scripts: [] };
        const context = vm.createContext({ window, document, URL, URLSearchParams });
        const init = section('var R5e=', 'function U5e(') + section('var V5e=', 'function r6e(');
        const call = section('ha=p6e({', ';\nv7e({');
        const api = vm.runInContext('const e=x=>x;' + init + 'let ' + call + ';ha', context);
        assert.equal(await api.ready, 'zh-CN');
        // Replay v7e callback path: official experiment toggle is no longer overridden.
        const v7eFn = section('function u7e(', 'function w7e(');
        let experimentCb;
        const fakeAuth = { getState: () => 'signedIn', onDidChange: () => ({ dispose() {} }) };
        const fakeMendel = {
            signedInFetch: Promise.resolve(),
            initPromise: Promise.resolve(),
            getExperimentEnabled: () => false,
            getExperimentEnabledProvider: () => ({ onDidChange: () => ({ dispose() {} }) }),
        };
        const calls = [];
        const fakeStorage = { get: () => 'en', onDidChange: () => ({ dispose() {} }) };
        const origSetEnabled = api.setEnabled.bind(api);
        api.setEnabled = (enabled, storage) => {
            calls.push(enabled);
            return origSetEnabled(enabled, storage);
        };
        const v7eCtx = vm.createContext({
            i18n: api,
            mendelProvider: fakeMendel,
            authStateProvider: fakeAuth,
            loadStorage: async () => fakeStorage,
            devModeEnabled: false,
            bootEnabledPromise: Promise.resolve(true),
            t7e: (_b, _d, _f, cb) => { experimentCb = cb; return () => {}; },
        });
        vm.runInContext(v7eFn + ';v7e({i18n,mendelProvider,authStateProvider,loadStorage,devModeEnabled,bootEnabledPromise});', v7eCtx);
        experimentCb(false, fakeStorage, false, false, false);
        experimentCb(true, fakeStorage, false, false, false);
        assert.deepEqual(calls, [false, true]);
        // Language selector row follows official i18n enabled state.
        const I = {
            useContext: () => api, useCallback: fn => fn, useMemo: fn => fn(),
            createElement: tag => tag,
        };
        const languageRow = vm.runInNewContext(section('function y6e()', 'function z6e(') + ';y6e()', {
            I, qW: {}, z6e: 'appearance-language',
        });
        assert.equal(languageRow, 'appearance-language');
        // Verify full zh-CN catalog integrity & message lookup.
        const { getMessage } = window.chrome.i18n;
        const english = JSON.parse(member('i18n/en.json'));
        const preserved = new Set(manifest.i18n.preserved);
        for (const id of Object.keys(english)) {
            const value = getMessage(id, Array(20).fill('TEST'));
            assert.ok(value, id);
            if (!preserved.has(id)) assert.match(value, /\p{Script=Han}/u, id);
        }
        for (const [, id] of source.matchAll(/chrome\.i18n\.getMessage\("(\d+)"/g)) {
            assert.ok(Object.hasOwn(english, id), id);
        }
        assert.equal(getMessage('1055153798355752827', ['App  X', '17', '打开文件']), '正在使用电脑 · App  X · 打开文件（17 秒）');
        assert.equal(getMessage('5198712109435956956', ['12']), '技能（12）');
        assert.ok(getMessage('3960601432440575749', ['https://example.org/Bill']).includes('https://example.org/Bill'));
        assert.equal(getMessage('4394015998623934741'), '正在加载 PDF 查看器');
    });
}
