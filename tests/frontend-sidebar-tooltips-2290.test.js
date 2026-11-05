const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fixtures = require('./fixtures/frontend-sidebar-tooltips-2290.json');
const badge = require('./fixtures/frontend-screenshots-2290.json').find(row => row.id === 'model-badge-renderer');
const manifest = require('../lib/frontend-rules-2290.json');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const A = { useMemo: fn => fn(), createElement: (type, props, ...children) => ({ type, props, children }) };
const text = node => node == null || node === false ? '' : typeof node === 'object' ? node.children.map(text).join('') : String(node);
function consumer(id, context = {}) {
    const fixture = id === badge.id ? badge : fixtures.find(row => row.id === id);
    let source = fixture.source;
    for (const rule of manifest.rules.filter(row => row.start >= fixture.start && row.start < fixture.start + fixture.source.length).reverse()) {
        const offset = rule.start - fixture.start;
        assert.equal(source.slice(offset, offset + rule.before.length), rule.before);
        source = source.slice(0, offset) + rule.after + source.slice(offset + rule.before.length);
    }
    return vm.runInNewContext(buildFrontendTextSource() + ';(' + source + ')', { A, ...context });
}

test('sidebar archive and pin labels translate with and without shortcut nodes while retaining keycaps', () => {
    for (const shortcut of [undefined, '', 'Ctrl+E', A.createElement('kbd', null, '⌘E')]) {
        const archive = consumer('cb', { Va: shortcut });
        assert.equal(text(archive), '归档会话' + text(shortcut));
        if (shortcut) assert.equal(archive.children[1].children[0], shortcut);
        for (const db of [false, true]) {
            const pin = consumer('pb', { Qa: shortcut, db });
            assert.equal(text(pin), (db ? '取消置顶' : '置顶') + text(shortcut));
            if (shortcut) assert.equal(pin.children[1].children[0], shortcut);
        }
    }
});

test('sidebar Updated timestamps translate both date branches without changing locale formatting or input', () => {
    for (const today of [true, false]) {
        const d = { lastUserInputTime: 'timestamp', trajectoryMetadata: { createdAt: 'fallback' } }, saved = JSON.stringify(d);
        const value = consumer('z', { d, Date: class { toDateString() { return 'today'; } }, ef: input => {
            assert.equal(input, 'timestamp');
            return { getTime: () => 1, toDateString: () => today ? 'today' : 'earlier',
                toLocaleTimeString: (locale, options) => { assert.equal(locale, undefined); assert.equal(JSON.stringify(options), '{"hour":"numeric","minute":"2-digit"}'); return '09:26'; },
                toLocaleDateString: (locale, options) => { assert.equal(locale, undefined); assert.equal(JSON.stringify(options), '{"month":"short","day":"numeric"}'); return '11月3日'; } };
        } });
        assert.equal(value, today ? '更新于 09:26' : '更新于 11月3日, 09:26');
        assert.equal(JSON.stringify(d), saved);
    }
    assert.equal(consumer('z', { d: undefined }), undefined);
    assert.equal(consumer('z', { d: { trajectoryMetadata: { createdAt: 'invalid' } }, ef: () => ({ getTime: () => NaN }) }), undefined);
});

test('actual model badge tooltip translates complete known notices and preserves unknown text and model records', () => {
    const helper = vm.runInNewContext(buildFrontendTextSource() + ';__agFrontendText2290');
    const opaque = { children: 'Read' };
    assert.equal(helper.announcement(opaque), opaque);
    assert.equal(helper.announcement(undefined), undefined);
    const render = consumer(badge.id, { PD: () => 'tooltip', lt: 'icon', ZA: 'tooltip' });
    const notices = [
        ['GPT-OSS will be removed from Antigravity on November 18, 2026.', 'GPT-OSS 将于 2026 年 11 月 18 日从 Antigravity 中移除。'],
        ['Opus 5.5 is now available on paid Pro and Ultra plans. Third-party model access will no longer be available on your current plan starting on November 18, 2026.', 'Opus 5.5 现已向付费 Pro 和 Ultra 计划开放。自 2026 年 11 月 18 日起，您当前的计划将不再支持访问第三方模型。'],
        ['GPT-OSS will be removed from Antigravity on December 31, 2026.', 'GPT-OSS 将于 2026 年 12 月 31 日从 Antigravity 中移除。'],
    ];
    for (const input of ['Settings', 'Read  C:\\Work\\Notice',
        '  GPT-OSS will be removed from Antigravity on February 30, 2026.  ',
        'Unknown Model will be removed from Antigravity on November 18, 2026.',
        'Opus 5.5 is now available on paid Pro and Ultra plans. Unknown trailing sentence.']) notices.push([input, input]);
    for (const [tagDescription, expected] of notices) {
        const option = { tagTitle: 'Notice', tagDescription, value: 'model/opaque', label: 'Claude Opus 4.6 (Thinking)' }, saved = JSON.stringify(option);
        assert.equal(text(render({ option })), '提示' + expected);
        assert.equal(JSON.stringify(option), saved);
        const iconOnly = render({ option, iconOnly: true });
        assert.equal(text(iconOnly), expected);
        assert.equal(iconOnly.children[1].props.id, 'tooltip');
    }
});

test('Argon availability badge consumes exact announcement copy without translating arbitrary descriptions', () => {
    const helper = vm.runInNewContext(buildFrontendTextSource() + ';__agFrontendText2290');
    const render = consumer(badge.id, { PD: () => 'tooltip', lt: 'icon', ZA: 'tooltip' });
    const source = 'Gemini 4 Argon is currently available to Ultra and paid Pro plan subscribers.';
    const expected = 'Gemini 4 Argon 目前向 Ultra 和付费 Pro 计划订阅者开放。';
    for (const [tagDescription, translated] of [
        [source, expected],
        ['Gemini 4 Argon is now available to paid Pro plan subscribers.', 'Gemini 4 Argon 现已向付费 Pro 计划订阅者开放。'],
        [source + ' More details soon.', source + ' More details soon.'],
        [source.replace('Ultra', 'Research'), source.replace('Ultra', 'Research')],
        ['Settings', 'Settings'],
    ]) {
        assert.equal(helper.announcement(tagDescription), translated);
        const option = { tagTitle: 'Unavailable', tagDescription, disabled: true, label: 'Gemini 4 Argon', value: 'gemini4-argon' };
        const saved = JSON.stringify(option);
        assert.equal(text(render({ option })), '不可用' + translated);
        assert.equal(JSON.stringify(option), saved);
    }
});
