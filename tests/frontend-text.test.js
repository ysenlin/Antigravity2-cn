const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { buildFrontendTextSource } = require('../lib/frontend-text');

test('frontend pure translator reuses full time/count/shortcut rules without browser hooks', () => {
    const context = {};
    assert.ok(buildFrontendTextSource().startsWith("'use strict';"));
    vm.runInNewContext(buildFrontendTextSource() + ';globalThis.translate=__agFrontendText2290;', context);
    for (const [before, after] of [
        ['Settings', '设置'], ['Worked for 11m', '已工作 11 分钟'],
        ['Resets in 2h 5m', '2 小时 5 分钟后重置'], ['Show 3 more...', '再显示 3 项...'],
        ['2 tools disabled', '2 个工具已禁用'], ['Load older messages, showing 3 of 10', '加载更早的消息，当前显示 3 / 10'],
        ['Waiting for command completion (up to 15 seconds)', '正在等待命令完成（最多 15 秒）'],
    ]) assert.equal(context.translate(before), after, before);
    for (const value of ['Unknown new status 7x', 'file:///C:/Read', 'Model-X', 'Resets in an unknown interval']) assert.equal(context.translate(value), value);
    assert.equal(context.translate(null), null);
    assert.equal(context.translate(7), 7);
    for (const forbidden of ['new MutationObserver', 'attachShadow =', 'setTimeout(startEngine', 'translateNode(target)']) assert.equal(buildFrontendTextSource().includes(forbidden), false);
});

test('known static labels bypass dynamic rules while true templates retain their parameters', () => {
    const signature = 'function translateDynamicText(valNorm, originalVal) {';
    const source = buildFrontendTextSource();
    assert.ok(source.includes(signature));
    const context = { dynamicCalls: 0 };
    vm.runInNewContext(source.replace(signature, signature + '\n globalThis.dynamicCalls++;') + ';globalThis.translate=__agFrontendText2290;', context);
    assert.equal(context.translate('Execution'), '执行');
    assert.equal(context.translate('Voice'), '语音');
    assert.equal(context.dynamicCalls, 0);
    assert.equal(context.translate('Worked for 11m'), '已工作 11 分钟');
    assert.equal(context.translate('2 tools disabled'), '2 个工具已禁用');
    assert.ok(context.dynamicCalls >= 2);
    for (const value of ['file:///C:/Read  Space', 'Model-X/Medium', 'Unknown state 99x']) assert.equal(context.translate(value), value);
});
