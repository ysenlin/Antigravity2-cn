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

test('2.43.1 uses current enum hosts, preserves plugin identity, and hands locale controls back to official i18n', () => {
    const { rules, i18n } = require('../lib/frontend-rules-2431.json');
    const changes = rules.map(r => r.after).join('\n');
    assert.match(changes, /J\.SlashCommandType\.SYSTEM\?__agFrontendText2290/);
    assert.match(changes, /N\.CortexStepStatus\.CANCELED/);
    assert.doesNotMatch(changes, /O\.CortexStepStatus|I\.SlashCommandType|telemetryKey:|value:"继续"/);
    assert.ok(changes.includes('__agFrontendText2290(Y.progressMessage)'));
    assert.ok(changes.includes('className:"text-[10px] text-muted-foreground font-mono shrink-0"},__agFrontendText2290(wa))'));
    assert.ok(changes.includes('className:"ml-auto shrink-0 whitespace-nowrap text-sm text-muted-foreground"},__agFrontendText2290(wB(q)))'));
    assert.ok(changes.includes('className:"text-sm text-muted-foreground min-w-4 shrink-0 ml-4 text-right select-text"},__agFrontendText2290(A))'));
    assert.ok(changes.includes('function __agToolTitleText('));
    assert.ok(!rules.some(r => r.before.startsWith('function wB(')));
    assert.ok(!rules.some(r => r.before.startsWith('function y6e()')));
    assert.ok(!rules.some(r => r.before.startsWith('a.setEnabled(!0,C))')));
    assert.ok(!rules.some(r => r.before.includes('a.showLanguage')));
    assert.ok(!rules.some(r => r.before.includes('auto-locale-butter-bar-revert')));
    assert.match(changes, /fetchFn:\(u,o\)=>\/\(\?:[\^]|\\\/\)i18n\\\/zh-CN\\\.json/);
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
    test(`2.43.1 ${platform} replays official prompts, zh-CN-only catalog override and async locale switching`, { skip: !file }, async () => {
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
        const fetchedUrls = [];
        const fetch = async url => {
            fetchedUrls.push(String(url));
            const match = String(url).match(/i18n\/([^/?#]+\.json)/);
            if (!match) return { ok: false, status: 404 };
            const bytes = entries.find(entry => entry.name === `i18n/${match[1]}`)?.bytes;
            if (!bytes) return { ok: false, status: 404 };
            return { ok: true, json: async () => JSON.parse(bytes.toString('utf8')) };
        };
        const storageData = new Map();
        const storage = {
            get: key => storageData.get(key),
            store: (key, value) => storageData.set(key, value),
            remove: key => storageData.delete(key),
            onDidChange: () => () => {},
        };
        const window = { location: { search: '', href: 'http://localhost/' }, __APP_CONFIG__: { locale: 'zh-CN' } };
        const document = { documentElement: {}, scripts: [] };
        const context = vm.createContext({
            window, document, URL, URLSearchParams, fetch, AbortController, setTimeout, clearTimeout, console,
            fa: true, aa: () => storage,
        });
        const init = section('var R5e=', 'function U5e(') + section('var V5e=', 'function r6e(');
        const call = section('ha=p6e({', ';\nv7e({');
        const api = vm.runInContext('const e=x=>x;' + init + 'let ' + call + ';ha', context);
        assert.equal(await api.ready, 'zh-CN');
        assert.equal(api.locale, 'zh-CN');
        assert.equal(document.documentElement.lang, 'zh-CN');
        assert.equal(fetchedUrls.length, 0, 'zh-CN should resolve from the embedded patched catalog without fetching');

        const { getMessage } = window.chrome.i18n;
        // Verify full zh-CN catalog integrity & overrides before switching away.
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
        assert.equal(getMessage('5561044118081821131'), '语言');
        assert.equal(getMessage('1055153798355752827', ['App  X', '17', '打开文件']), '正在使用电脑 · App  X · 打开文件（17 秒）');
        assert.equal(getMessage('5198712109435956956', ['12']), '技能（12）');
        assert.ok(getMessage('3960601432440575749', ['https://example.org/Bill']).includes('https://example.org/Bill'));
        assert.equal(getMessage('4394015998623934741'), '正在加载 PDF 查看器');

        // Switching to en and ja must load official catalogs rather than returning zh-CN.
        await api.setLocale('en');
        assert.equal(api.locale, 'en');
        assert.equal(document.documentElement.lang, 'en');
        assert.equal(getMessage('5561044118081821131'), 'Language');

        await api.setLocale('ja');
        assert.equal(api.locale, 'ja');
        assert.equal(document.documentElement.lang, 'ja');
        assert.equal(getMessage('5561044118081821131'), JSON.parse(member('i18n/ja.json').toString('utf8'))['5561044118081821131'].message);

        await api.setLocale('zh-CN');
        assert.equal(api.locale, 'zh-CN');
        assert.equal(getMessage('5561044118081821131'), '语言');

        // Replay v7e callback path: late experiment disabled must asynchronously settle to en + official English messages.
        const v7eFn = section('function u7e(', 'function w7e(');
        let experimentCb;
        const fakeAuth = { getState: () => 'signedIn', onDidChange: () => ({ dispose() {} }) };
        const fakeMendel = {
            signedInFetch: Promise.resolve(),
            initPromise: Promise.resolve(),
            getExperimentEnabled: () => false,
            getExperimentEnabledProvider: () => ({ onDidChange: () => ({ dispose() {} }) }),
        };
        const pendingSetEnabled = [];
        const origSetEnabled = api.setEnabled.bind(api);
        api.setEnabled = (enabled, store) => {
            const promise = origSetEnabled(enabled, store);
            pendingSetEnabled.push(promise);
            return promise;
        };
        const v7eCtx = vm.createContext({
            i18n: api,
            mendelProvider: fakeMendel,
            authStateProvider: fakeAuth,
            loadStorage: async () => storage,
            devModeEnabled: false,
            bootEnabledPromise: Promise.resolve(true),
            t7e: (_b, _d, _f, cb) => { experimentCb = cb; return () => {}; },
        });
        vm.runInContext(v7eFn + ';v7e({i18n,mendelProvider,authStateProvider,loadStorage,devModeEnabled,bootEnabledPromise});', v7eCtx);
        await api.setAutoSwitchReady(true);
        experimentCb(false, storage, false, false, false);
        await Promise.all(pendingSetEnabled.splice(0));
        assert.equal(api.enabled, false);
        assert.equal(api.locale, 'en');
        assert.equal(document.documentElement.lang, 'en');
        assert.equal(getMessage('5561044118081821131'), 'Language');

        experimentCb(true, storage, false, false, false);
        await Promise.all(pendingSetEnabled.splice(0));
        assert.equal(api.enabled, true);
        assert.equal(api.locale, 'zh-CN');
        assert.equal(document.documentElement.lang, 'zh-CN');
        assert.equal(getMessage('5561044118081821131'), '语言');

        // Language selector row, settings search entry, and auto-locale revert button all remain intact.
        const I = {
            useContext: () => api, useCallback: fn => fn, useMemo: fn => fn(),
            createElement: tag => tag,
        };
        const languageRow = vm.runInNewContext(section('function y6e()', 'function z6e(') + ';y6e()', {
            I, qW: {}, z6e: 'appearance-language',
        });
        assert.equal(languageRow, 'appearance-language');
        assert.ok(source.includes('isVisible:a=>a.hasThemeCustomizer&&a.showLanguage'));
        assert.ok(source.includes('"data-testid":"auto-locale-butter-bar-revert"'));

        // Verify the 3 previously unwrapped wB() compact-time display exits localize without altering URLs or payloads.
        const helperTranslate = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay, manifest.version) + ';__agFrontendText2290');
        const samples = [
            ['now', '刚刚'],
            ['22h', '22小时前'],
            ['2d', '2天前'],
            ['https://example.org/22h', 'https://example.org/22h'],
            ['custom-event-2d', 'custom-event-2d'],
        ];
        const wrappedExits = [
            ['className:"text-[10px] text-muted-foreground font-mono shrink-0"},__agFrontendText2290(wa))', 'wa'],
            ['className:"ml-auto shrink-0 whitespace-nowrap text-sm text-muted-foreground"},__agFrontendText2290(wB(q)))', 'wB(q)'],
            ['className:"text-sm text-muted-foreground min-w-4 shrink-0 ml-4 text-right select-text"},__agFrontendText2290(A))', 'A'],
        ];
        for (const [snippet, expr] of wrappedExits) {
            const idx = source.indexOf(snippet);
            assert.ok(idx >= 0, `Expected wrapped compact-time exit for ${expr}`);
            const wrappedExpr = snippet.slice(snippet.indexOf('},') + 2, -1);
            for (const [input, expected] of samples) {
                const rendered = vm.runInNewContext(wrappedExpr, {
                    __agFrontendText2290: helperTranslate,
                    wa: input,
                    A: input,
                    q: input,
                    wB: x => x,
                });
                assert.equal(rendered, expected, `${expr}: ${input}`);
            }
        }
        // Documented scope boundary: this Simplified Chinese supplement only hands official i18n
        // catalogs back to en/ja; hardcoded Chinese supplement rules (e.g. aBa) remain Chinese
        // even when official messages switch to English or Japanese.
        const aBaFn = vm.runInNewContext(
            section('function YAa(', 'function bBa(') + ';aBa',
            { __agFrontendText2290: helperTranslate, chrome: window.chrome },
        );
        assert.equal(aBaFn({ window: 'weekly' }), '每周限额');
        await api.setLocale('en');
        assert.equal(getMessage('5561044118081821131'), 'Language');
        assert.equal(aBaFn({ window: 'weekly' }), '每周限额');
        await api.setLocale('zh-CN');

        // Confirm browser page URL node before wB(q) remains unwrapped and untouched.
        assert.ok(source.includes('text-right text-sm text-secondary-foreground"},a.url),q&&I.createElement("div",{className:"ml-auto shrink-0 whitespace-nowrap text-sm text-muted-foreground"},__agFrontendText2290(wB(q)))'));

        // Replay real XQd -> OQd/PQd -> fQd/M0 flow: only manage_task(list) and run_command display exits translate;
        // shared OQd without mode, non-target tools, fQd rawTarget and input stepRenderInfo stay untouched.
        const cardHarness = (() => {
            const createEl = (type, props, ...children) => ({ type, props: props || {}, children });
            const renderNode = node => {
                if (node == null || typeof node !== 'object') return node;
                if (Array.isArray(node)) return node.map(renderNode);
                if (typeof node.type === 'function') {
                    return renderNode(node.type({ ...(node.props || {}), children: node.children }));
                }
                return { ...node, children: (node.children || []).map(renderNode) };
            };
            const oqdSection = section('function __agToolTitleText(', 'function QQd(');
            const xqdSection = section('function XQd(', 'var YQd=');
            const fQdCalls = [];
            const m0Calls = [];
            const ctx = {
                I: {
                    createElement: createEl,
                    useContext: () => null,
                    useState: init => [typeof init === 'function' ? init() : init, () => {}],
                    useCallback: fn => fn,
                },
                N: { CortexStepStatus: { DONE: 'DONE', ERROR: 'ERROR', CANCELED: 'CANCELED', INTERRUPTED: 'INTERRUPTED', RUNNING: 'RUNNING', WAITING: 'WAITING' } },
                chrome: window.chrome,
                __agFrontendText2290: helperTranslate,
                wk: () => ({ get: () => ({ hideDiffViewsInConversation: false }) }),
                jK: () => ({ stepHandler: { isViewOnlyMode: () => false }, isHostReadOnly: false }),
                dA: {},
                DO: () => 'cascade-1',
                Brd: () => false,
                OP: () => false,
                NQd: () => false,
                LQd: () => false,
                MQd: () => false,
                XC: () => () => {},
                ERc: () => false,
                DRc: () => false,
                CRc: () => null,
                VQd: () => null,
                gq: () => false,
                d1: () => false,
                WQd: () => void 0,
                OGa: () => void 0,
                O0: ({ toolSummary, toolName }) => toolSummary || toolName,
                fQd: args => { fQdCalls.push(args); return null; },
                MGa: () => void 0,
                Y0: () => false,
                Jsd: () => false,
                Gsd: () => false,
                Nrd: false,
                xB: () => 0,
                bh: { RUNNING_ITEMS_STOP_FAILED: 'RUNNING_ITEMS_STOP_FAILED' },
                dE: Error,
                TL: ({ fileUri }) => ({ kind: 'file', fileUri }),
                QQd: () => ({ kind: 'fileDiff' }),
                isd: ({ title }) => ({ kind: 'agent', title }),
                Pwd: ({ diffStats }) => ({ kind: 'diffStats', diffStats }),
                kab: () => ({ kind: 'githubIcon' }),
                cy: ({ name }) => ({ kind: 'icon', name }),
                W2a: [],
                L0: ({ title }) => renderNode(title),
                M0: props => { const rendered = { prefix: props.prefix, content: renderNode(props.content) }; m0Calls.push(rendered); return rendered; },
                iQd: () => null,
                QPd: () => null,
                EPd: () => null,
                VPd: () => null,
                Grd: () => null,
                Yrd: () => null,
                yQd: () => null,
                u2: () => null,
                jQd: () => null,
                UQd: () => null,
            };
            const { OQd, PQd, XQd } = vm.runInNewContext(oqdSection + '\n' + xqdSection + ';({OQd,PQd,XQd})', ctx);
            return {
                OQd,
                runXQd({ toolName, args = {}, renderInfo }) {
                    fQdCalls.length = 0;
                    m0Calls.length = 0;
                    const snapshot = JSON.stringify(renderInfo);
                    const step = { args, result: { stepRenderInfo: renderInfo, metadata: {} } };
                    renderNode(XQd({
                        step,
                        status: 'DONE',
                        metadata: { toolCall: { name: toolName } },
                        completedInteractions: [],
                    }));
                    assert.equal(JSON.stringify(renderInfo), snapshot, `${toolName}: stepRenderInfo must not be mutated`);
                    return { fQd: fQdCalls[0], m0: m0Calls[0] };
                },
            };
        })();

        // Shared OQd without explicit mode must stay untouched for all other callers.
        assert.equal(cardHarness.OQd({ titlePrefix: 'Listed', title: '2 tasks' }), '2 tasks');
        assert.equal(cardHarness.OQd({ titlePrefix: 'Ran', title: 'QA  · Exited with code 2' }), 'QA  · Exited with code 2');

        // Positive: manage_task(Action:"list") counts under titlePrefix:"Listed"
        for (const [raw, expected] of [['0 tasks', '0 个任务'], ['1 task', '1 个任务'], ['2 tasks', '2 个任务']]) {
            const { m0 } = cardHarness.runXQd({
                toolName: 'manage_task',
                args: { Action: 'list' },
                renderInfo: { titlePrefix: 'Listed', title: raw },
            });
            assert.equal(m0.prefix, '已列出');
            assert.equal(m0.content, expected);
        }
        assert.equal(cardHarness.runXQd({
            toolName: 'manage_task',
            args: { Action: 'list' },
            renderInfo: { titlePrefix: 'Listed', titleParts: [{ part: { case: 'text', value: '2 tasks' } }] },
        }).m0.content, '2 个任务');

        // Positive: run_command trailing "· Exited with code N" across text, all-text parts and mixed text+file+badge parts
        assert.equal(cardHarness.runXQd({
            toolName: 'run_command',
            renderInfo: { titlePrefix: 'Ran', title: '执行失败脚本 · Exited with code 1' },
        }).m0.content, '执行失败脚本 · 退出码 1');
        assert.equal(cardHarness.runXQd({
            toolName: 'run_command',
            renderInfo: {
                titlePrefix: 'Ran',
                titleParts: [
                    { part: { case: 'text', value: 'echo EXPECTED_FAIL' } },
                    { part: { case: 'text', value: '· Exited with code 2' } },
                ],
            },
        }).m0.content, 'echo EXPECTED_FAIL · 退出码 2');
        const mixedRun = cardHarness.runXQd({
            toolName: 'run_command',
            renderInfo: {
                titlePrefix: 'Ran',
                titleParts: [
                    { part: { case: 'file', value: { uri: 'file:///tmp/run.sh', startLine: 0, endLine: 0 } } },
                    { part: { case: 'text', value: '· Exited with code 1' } },
                    { part: { case: 'badge', value: { label: '· Exited with code 2' } } },
                ],
            },
        });
        assert.equal(mixedRun.m0.content.children[0][1].children[0], '· 退出码 1');
        assert.equal(mixedRun.m0.content.children[0][2].children[1].children[0], '· 退出码 2');

        // Negative: non-target tools, fQd rawTarget, non-list manage_task actions, directory/file names & outputs stay untouched
        const sent = cardHarness.runXQd({
            toolName: 'send_message',
            renderInfo: { titlePrefix: 'Sent', title: 'QA  · Exited with code 2' },
        });
        assert.equal(sent.fQd.rawTarget, 'QA  · Exited with code 2');
        assert.equal(sent.m0.content, 'QA  · Exited with code 2');

        assert.equal(cardHarness.runXQd({
            toolName: 'list_directory',
            renderInfo: { titlePrefix: 'Listed', title: '2 tasks' },
        }).m0.content, '2 tasks');
        assert.equal(cardHarness.runXQd({
            toolName: 'read_file',
            renderInfo: { titlePrefix: 'Analyzed', title: 'report · Exited with code 1' },
        }).m0.content, 'report · Exited with code 1');
        assert.equal(cardHarness.runXQd({
            toolName: 'manage_task',
            args: { Action: 'status' },
            renderInfo: { titlePrefix: 'Checked', title: 'QA · Exited with code 2' },
        }).m0.content, 'QA · Exited with code 2');
        assert.equal(cardHarness.runXQd({
            toolName: 'manage_task',
            args: { Action: 'status' },
            renderInfo: { titlePrefix: 'Listed', title: '2 tasks' },
        }).m0.content, '2 tasks');
        assert.equal(cardHarness.runXQd({
            toolName: 'manage_task',
            args: { Action: 'list' },
            renderInfo: { titlePrefix: 'Listed', title: 'Fix 2 tasks' },
        }).m0.content, 'Fix 2 tasks');
        assert.equal(cardHarness.runXQd({
            toolName: 'run_command',
            renderInfo: { titlePrefix: 'Ran', title: '1 task' },
        }).m0.content, '1 task');
        assert.equal(cardHarness.runXQd({
            toolName: 'run_command',
            renderInfo: { titlePrefix: 'Ran', title: 'EXPECTED_FAIL' },
        }).m0.content, 'EXPECTED_FAIL');
        assert.equal(cardHarness.runXQd({
            toolName: 'run_command',
            renderInfo: { titlePrefix: 'Ran', title: 'RECOVERED' },
        }).m0.content, 'RECOVERED');
        assert.equal(cardHarness.runXQd({
            toolName: 'run_command',
            renderInfo: { titlePrefix: 'Ran', title: 'Exited with code 1 in logs' },
        }).m0.content, 'Exited with code 1 in logs');
        assert.equal(cardHarness.runXQd({
            toolName: 'run_command',
            renderInfo: { titlePrefix: 'Ran', title: 'check · Exited with code abc' },
        }).m0.content, 'check · Exited with code abc');
    });
}
