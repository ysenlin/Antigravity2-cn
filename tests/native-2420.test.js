const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const manifest = require('../lib/frontend-rules-2420.json');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { translateTextNode, translateAttribute } = require('./helpers/localization-fixtures');

const planMessages = [
    ['Paid plan', '付费套餐'],
    ['Available on paid plans. Not included with your current plan.', '以下模型仅限付费套餐使用，您当前的套餐不包含这些模型。'],
    ['Google AI Pro · Trial', 'Google AI Pro · 试用版'],
    ['Your Google AI Pro trial has lower rate limits and fewer models than paid Pro. You can upgrade to a paid Google AI Pro or Ultra plan for full access.',
        '与付费版 Pro 相比，Google AI Pro 试用版的请求速率上限更低，可用模型更少。升级到付费版 Google AI Pro 或 Ultra 即可获得完整访问权限。'],
];

test('model picker and both settings pages translate plan text without touching model names', () => {
    const translate = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay, manifest.version) + ';__agFrontendText2290');
    for (const [source, expected] of planMessages) {
        assert.equal(translate(source), expected);
        assert.equal(translateTextNode(source), expected);
        assert.equal(translateAttribute(source), expected);
    }
    for (const name of ['Gemini 4 Carbon', 'Claude Opus 5.5', 'Custom · Trial', 'Paid plan X']) {
        assert.equal(translate(name), name);
    }
});

test('server account messages and access actions agree in Native and DOM fallback', () => {
    const translate = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay, manifest.version) + ';__agFrontendText2290');
    for (const [source, expected] of [
        ['Submit Appeal', '提交申诉'], ['Verify', '验证'], ['Request access', '请求访问权限'],
        ['Please verify your account to continue using Antigravity.', '请验证您的账号以继续使用 Antigravity。'],
        ['Something went wrong.', '出了点问题。'],
        ['We apologize for the inconvenience. Please try again later.', '由此给您带来不便，我们深表抱歉。请稍后重试。'],
        ['Contact your administrator to set up Gemini Enterprise for this project', '请联系管理员为此项目设置 Gemini Enterprise'],
    ]) {
        assert.equal(translate(source), expected);
        assert.equal(translateTextNode(source), expected);
        assert.equal(translateAttribute(source), expected);
    }
    // Service actions must not enter the task-summary parser for "Verify <target>".
    assert.equal(translate.serviceLabel('Verify  example.org/path'), 'Verify  example.org/path');
    assert.equal(translate.serviceLabel('Verify'), '验证');
    assert.equal(translate.serviceLabel(undefined), undefined);
});

test('disabled plugin hints and accessible names use the same reason and preserve unknown text', () => {
    const runtime = vm.createContext({ chrome: { i18n: { getMessage: (_, [reason]) => reason } } });
    vm.runInContext(buildFrontendTextSource(manifest.catalogDisplay, manifest.version), runtime);
    const hint = manifest.rules.find(r => r.before.startsWith('title:a.disabledReason,"aria-label"'));
    const reason = manifest.rules.find(r => r.before.startsWith('getMessage("7892898625873248114"'));
    const render = vm.runInContext('a=>{const p=chrome.i18n.' + reason.after + ';return({' + hint.after + '})}', runtime);
    for (const [disabledReason, expected] of [
        ['Disabled by your organization', '已被您的组织禁用'],
        ['Policy  X: grpc/UNKNOWN', 'Policy  X: grpc/UNKNOWN'],
    ]) {
        const props = render({ disabledReason });
        assert.equal(props.title, expected);
        assert.equal(props['aria-label'], expected);
    }
});

test('plan-locked rows, account and usage insert translated labels at the display boundary', () => {
    const changes = manifest.rules.map(r => r.after).join('\n');
    assert.ok(changes.includes('H.createElement("span",null,__agFrontendText2290(l.tagTitle))'));
    for (const id of ['2124384103176573566', '6145760431395049057']) {
        assert.ok(changes.includes('getMessage("' + id + '",[__agFrontendText2290('), id);
    }
    assert.ok(changes.includes('__agFrontendText2290(a.planName)'));
    assert.ok(changes.includes('__agFrontendText2290(a.buttonText)'));
});

test('2.42.0 keeps settings identifiers separate from translated display labels', () => {
    const before = manifest.rules.map(r => r.before).join('\n');
    const after = manifest.rules.map(r => r.after).join('\n');
    assert.doesNotMatch(before, /\b(?:telemetryKey:|dataTitle:|screen:")/);
    assert.match(after, /da\.groupLabel\?\?da\.group/);
    assert.match(after, /O\.CortexStepStatus\.CANCELED/);
    assert.equal(manifest.rules.filter(r => r.after.includes('scheduleClock(')).length, 2);
});

test('2.42.0 preserves plugin names, version strings and notification tags', () => {
    const rule = manifest.rules.find(r => r.before.startsWith('function NRc('));
    assert.ok(rule);
    const { success, failure } = vm.runInNewContext(rule.after + ';({success:NRc,failure:ORc})', { jZ: () => false });
    const plugin = { displayName: 'Update  X', installDir: '/dir X', catalogVersion: 'v1.2', owningBundleNames: [] };
    assert.equal(success(plugin).title, '已将 Update  X 更新至 v1.2');
    assert.equal(success(plugin).tag, 'plugin-updated-/dir X');
    const bundle = success({ ...plugin, isBundle: true, addedMemberNames: ['Git'], removedMemberNames: ['A  B'] }, { parkedForReview: true });
    assert.equal(bundle.title, '已更新 Update  X。已暂停，请审核更改。');
    assert.equal(bundle.message, '新增 Git · 移除 A  B');
    assert.equal(failure(plugin, 'X  unknown').message, 'X  unknown');
    assert.equal(failure(plugin).tag, 'plugin-update-failed-/dir X');
});

test('2.42.0 translates memory activity alone and alongside existing actions', () => {
    const rule = manifest.rules.find(r => r.before.includes('"Checked":"checked"'));
    const render = vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay)
        + '\n(a,h,d)=>{let b,f=[],g=[];' + rule.after + ':"fallback"}');
    assert.equal(render([1], [], []), '已查看记忆');
    assert.equal(render([], [1, 2], []), '已更新记忆');
    assert.match(render([1], [1], [1]), /^已.*，已查看记忆，已更新记忆$/);
    assert.equal(render([], [], []), 'fallback');
});
