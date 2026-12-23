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

test('2.43.0 Gemini Hydrogen info tooltip translates the description and preserves model names', () => {
    const { rules } = require('../lib/frontend-rules-2430.json');
    const rule = rules.find(r => r.before.startsWith('d=d?sBd(d):void 0;'));
    const tooltip = vm.runInNewContext(buildFrontendTextSource(undefined, '2.43.0')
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

test('2.43.0 onboarding and workspace actions agree in both renderers', () => {
    const translate = vm.runInNewContext(buildFrontendTextSource(undefined, '2.43.0') + ';__agFrontendText2290');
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

test('2.43.0 uses current enum hosts and preserves plugin identity and unknown errors', () => {
    const { rules, i18n } = require('../lib/frontend-rules-2430.json');
    const changes = rules.map(r => r.after).join('\n');
    assert.match(changes, /J\.SlashCommandType\.SYSTEM\?__agFrontendText2290/);
    assert.match(changes, /N\.CortexStepStatus\.CANCELED/);
    assert.doesNotMatch(changes, /O\.CortexStepStatus|I\.SlashCommandType|telemetryKey:|value:"继续"/);
    assert.ok(changes.includes('__agFrontendText2290(Y.progressMessage)'));
    assert.equal(i18n.overrides['7072350813146782051'], '您的 Gemini 用量限额已重置！');
    assert.match(i18n.overrides['8537580020624595784'], /tokens/);
    assert.equal(i18n.overrides['8943846446386030435'], '打开技能页面');
    assert.match(i18n.overrides['1946202850892228226'], /=1 \{已启用 # 个工具\}/);
    assert.ok(!Object.hasOwn(i18n.overrides, '1055153798355752827'));
    const plugin = { displayName: 'X  Y', installDir: '/A B', catalogVersion: 'v3', owningBundleNames: [] };
    const rule = rules.find(r => r.before.startsWith('function XGd('));
    const api = vm.runInNewContext(rule.after + ';({success:XGd,failure:YGd})', { O1: () => false });
    assert.equal(api.success(plugin).title, '已将 X  Y 更新至 v3');
    assert.equal(api.success(plugin).tag, 'plugin-updated-/A B');
    assert.equal(api.failure(plugin, 'grpc/UNKNOWN  X').message, 'grpc/UNKNOWN  X');
});

test('2.43.0 home error cards keep their line breaks and dismiss action', () => {
    const { rules } = require('../lib/frontend-rules-2430.json');
    const rule = rules.find(r => r.before.startsWith('message:b.message.includes('));
    const render = vm.runInNewContext(buildFrontendTextSource(undefined, '2.43.0')
        + '\n(b,c)=>({' + rule.after + '})', { I: {createElement: (tag, props, text) => ({tag, props, text})} });
    const dismiss = () => {};
    const input = Object.freeze({message: 'Authentication failed'});
    assert.equal(render(input, dismiss).message, '身份验证失败');
    const raw = 'Custom backend  42\nGET /a?x=B';
    const card = render({message: raw}, dismiss);
    assert.equal(card.message.text, raw);
    assert.equal(card.message.props.className, 'whitespace-pre-wrap');
    assert.equal(card.onDismiss, dismiss);
});

for (const [platform, file] of [['win32', process.env.AG_WINDOWS_2430_BINARY], ['darwin', process.env.AG_DARWIN_2430_BINARY]]) {
    test(`2.43.0 ${platform} replays official prompts, locale startup and late experiment changes`, { skip: !file }, async () => {
        const manifest = require('../lib/frontend-rules-2430.json');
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
        const init = section('var P5e=', 'var S5e=') + section('var W6e=', 'function r7e(');
        const call = section('let ua=q7e({', ',qa=!1,ma=ua.setAutoSwitchReady');
        const api = vm.runInContext('const e=x=>x;' + init + call + ';ua', context);
        assert.equal(await api.ready, 'zh-CN');
        const late = section('ua.setEnabled(', '):ta=()=>{');
        await vm.runInContext('(bb,rb)=>' + late, context)(false, { get: () => 'en' });
        const deferred = section('ta=()=>{ua.setEnabled(', '},fa),Ba=ua.dispose');
        await vm.runInContext('let ' + deferred + ';ta', context)();
        assert.equal(api.locale, 'zh-CN');
        assert.equal(document.documentElement.lang, 'zh-CN');
        assert.equal(api.enabled, true);
        // The locale engine stays enabled, but the fixed catalog cannot honor a language change.
        const controls = [];
        const I = {
            useContext: () => api, useCallback: fn => fn, useMemo: fn => fn(),
            createElement: (tag, props) => {
                if (props?.['data-testid']) controls.push(props['data-testid']);
                return tag;
            },
        };
        const languageRow = vm.runInNewContext(section('function $5e()', 'function a6e(') + ';$5e()', {
            I, rW: {}, a6e: 'appearance-language',
        });
        vm.runInNewContext(section('function JHe(', 'function KHe(') + ';JHe({locale:"zh-CN"})', {
            I, chrome: window.chrome, On: () => {}, EHe: x => x, hP: {}, dy: 'icon', IHe: 'link', XI: 'button',
        });
        const results = [];
        vm.runInNewContext(section('function MY(a,b,c,d)', 'function NY(a,b,c)')
            + section('var WFc=[', 'function XFc(')
            + 'var ' + section('JFc={id:"dictation"', ',KFc=') + ';L0c(results,WFc,flags);MY(results,JFc,flags)', {
            chrome: window.chrome, results, GW: () => 'Appearance',
            flags: {hasThemeCustomizer: true, showLanguage: true, isThemeModeVisible: true, showDictationLanguages: true},
            QFc: null, RFc: null, SFc: null, TFc: null, UFc: null, VFc: null, OFc: () => false, PFc: () => false,
        });
        assert.deepEqual({
            languageRow, search: results.map(r => r.targetSection), controls,
        }, {
            languageRow: null, search: ['theme', 'appearance-font', 'dictation'],
            controls: ['auto-locale-butter-bar-dismiss', 'auto-locale-butter-bar'],
        });
        const { getMessage } = window.chrome.i18n;
        const english = JSON.parse(member('i18n/en.json'));
        const official = JSON.parse(member('i18n/zh-CN.json'));
        const previous = require('../lib/frontend-rules-2420.json').i18n.overrides;
        const preserved = new Set(manifest.i18n.preserved);
        for (const id of Object.keys(english)) {
            const value = getMessage(id, Array(20).fill('TEST'));
            assert.ok(value, id);
            if (!preserved.has(id)) assert.match(value, /\p{Script=Han}/u, id);
            if (Object.hasOwn(previous, id) && !Object.hasOwn(manifest.i18n.overrides, id)) {
                assert.match(official[id].message, /\p{Script=Han}/u, id);
            }
        }
        for (const [, id] of source.matchAll(/chrome\.i18n\.getMessage\("(\d+)"/g)) {
            assert.ok(Object.hasOwn(english, id), id);
        }
        assert.equal(getMessage('1055153798355752827', ['App  X', '17', '打开文件']), '正在使用电脑 · App  X · 打开文件（17 秒）');
        assert.equal(getMessage('5198712109435956956', ['12']), '技能（12）');
        assert.ok(getMessage('3960601432440575749', ['https://example.org/Bill']).includes('https://example.org/Bill'));
        assert.equal(getMessage('4394015998623934741'), '正在加载 PDF 查看器');
        // mOc compares raw suffixes against model names. Only sX should localize the label.
        const model = vm.runInNewContext(
            section('function mOc(', 'var oOc=') + section('function sX(', 'function zOc(')
            + section('function BOc(', 'function EOc(') + ';DOc', {
                chrome: window.chrome, mX: new Map(), xOc: a => ({ name: a.label }),
                yOc: () => null, lX: () => ({effort: 'high'}),
                __agFrontendText2290: vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay, manifest.version)
                    + ';__agFrontendText2290'),
            });
        assert.equal(model({label: 'Model X (High)'}), 'Model X 高');
        assert.equal(model({label: 'Model X (High)'}, null, true), 'Model X');
        assert.equal(model({label: 'Model High Performance'}), 'Model High Performance 高');
        const calls = [];
        const palette = vm.runInNewContext('({' + section('getSections(a){var b=lU(this.commandsService)', '};var tZd=class') + '})', {
            chrome: window.chrome, lU: () => [{id: 'openWorkspaceSelector'}], DX: {}, rZd: new Set(), hra: () => '', qZd: () => [],
        });
        palette.commandsService = {executeCommand: id => calls.push(id)};
        for (const query of ['open project picker', getMessage('5502465055936401814')]) {
            const [item] = palette.getSections(query)[0].items;
            assert.equal(item.label, getMessage('5502465055936401814'));
            item.onSelect();
        }
        assert.deepEqual(calls, ['openWorkspaceSelector', 'openWorkspaceSelector']);
    });
}
