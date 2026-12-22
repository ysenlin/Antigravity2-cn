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

    // Role name ending in 'v' without trailing arrows & prose protection in native mode
    assert.equal(context.translate('Message from dev'), '来自 dev 的消息');
    assert.equal(context.translate('Message from dev v'), '来自 dev v 的消息');
    assert.equal(context.translate('Message from env'), '来自 env 的消息');
    assert.equal(context.translate('Send feedback as fast as possible'), 'Send feedback as fast as possible');
    assert.equal(context.translate('Send feedback as user@example.com'), '以 user@example.com 身份发送反馈');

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

test('frontend translate.quotaLabel supports dictionary lookups and dynamic model quota breakdown', () => {
    const context = {};
    vm.runInNewContext(buildFrontendTextSource() + ';globalThis.translate=__agFrontendText2290;', context);
    const { quotaLabel } = context.translate;
    assert.equal(typeof quotaLabel, 'function');

    // 1. Static dictionary lookups
    assert.equal(quotaLabel('Gemini Models'), 'Gemini 模型');
    assert.equal(quotaLabel('Claude and GPT models'), 'Claude 与 GPT 模型');
    assert.equal(quotaLabel('Weekly Limit Remaining'), '每周限额剩余');
    assert.equal(quotaLabel('Five Hour Limit Remaining'), '5 小时限额剩余');

    // 2. Generic dynamic decomposition
    assert.equal(quotaLabel('Gemini 2.5 Flash Weekly Limit Remaining'), 'Gemini 2.5 Flash 每周限额剩余');
    assert.equal(quotaLabel('Claude 3.5 Sonnet Weekly Limit'), 'Claude 3.5 Sonnet 每周限额');
    assert.equal(quotaLabel('GPT-4o 5-Hour Limit Remaining'), 'GPT-4o 5 小时限额剩余');
    assert.equal(quotaLabel('5-Hour Limit Remaining'), '5 小时限额剩余');
    assert.equal(quotaLabel('DeepSeek-V3 5-Hour Limit'), 'DeepSeek-V3 5 小时限额');
    assert.equal(quotaLabel('5-Hour Limit'), '5 小时限额');
    assert.equal(quotaLabel('Claude Opus Limit Remaining'), 'Claude Opus 限额剩余');
    assert.equal(quotaLabel('Limit Remaining'), '限额剩余');

    // 3. Fallback, non-string inputs and custom metadata preservation (Anti-Regression Guards)
    assert.equal(quotaLabel('Read'), 'Read'); // CRITICAL: preserve custom metadata against global dict collision
    assert.equal(quotaLabel('Write'), 'Write');
    assert.equal(quotaLabel('Search'), 'Search');
    assert.equal(quotaLabel('Custom Unmatched Enterprise Quota'), 'Custom Unmatched Enterprise Quota');
    assert.equal(quotaLabel(''), '');
    assert.equal(quotaLabel(null), null);
    assert.equal(quotaLabel(undefined), undefined);
    assert.equal(quotaLabel(42), 42);
});
test('localizes the observed model availability and preserves model names', () => {
    const translate = vm.runInNewContext(buildFrontendTextSource() + ';__agFrontendText2290');
    const { translateTextNode } = require('./helpers/localization-fixtures');
    for (const localize of [translate, translateTextNode]) {
        assert.equal(localize('Gemini 4 Hydrogen is currently available to paid Pro and Ultra subscribers.'),
            'Gemini 4 Hydrogen 目前向付费 Pro 和 Ultra 订阅者开放。');
        assert.equal(localize('Claude Opus 4.6 (Thinking)'), 'Claude Opus 4.6 (思考)');
        assert.equal(localize('Unknown Model (Thinking)'), 'Unknown Model (Thinking)');
    }
    assert.equal(translate.scheduleClock('9:00 AM'), '上午 9:00');
    assert.equal(translate.scheduleClock('12:30 PM'), '下午 12:30');
    assert.equal(translate.scheduleClock('13:00 PM'), '13:00 PM');
});

test('helper translates Swarm builtin plugin, Upload all local (N), XHigh tiers, and Updated timestamps with safe fallback', () => {
    const runtime = vm.createContext({});
    vm.runInContext(buildFrontendTextSource(), runtime);
    const evaluate = expr => vm.runInContext(expr, runtime);

    assert.equal(
        evaluate('__agFrontendCatalog2290.description({name:"swarm",displayName:"Swarm",description:"Unlock the power of agent swarms."},"Unlock the power of agent swarms.")'),
        '释放智能体集群的强大能力。',
    );
    assert.equal(
        evaluate('__agFrontendCatalog2290.description({name:"custom",displayName:"Custom",description:"Custom team tool."},"Custom team tool.")'),
        'Custom team tool.',
    );
    assert.equal(evaluate('__agFrontendText2290("Upload all local (3)")'), '上传全部本地项 (3)');
    assert.equal(evaluate('__agFrontendText2290("Upload all local (12)")'), '上传全部本地项 (12)');
    assert.equal(evaluate('__agFrontendText2290("Upload all local (abc)")'), 'Upload all local (abc)');
    assert.equal(evaluate('__agFrontendText2290("Updated 12月4日, 18:34")'), '更新于 12月4日, 18:34');
    assert.equal(evaluate('__agFrontendText2290("Updated 18:34")'), '更新于 18:34');
    assert.equal(evaluate('__agFrontendText2290("Worked for 2 分钟")'), '已工作 2 分钟');
    assert.equal(evaluate('__agFrontendText2290("No automations yet")'), '暂无自动化');
    assert.equal(
        evaluate('__agFrontendText2290("Run commands in sandbox; ask before sensitive operations.")'),
        '在沙箱中运行命令；执行敏感操作前询问。',
    );
    assert.equal(evaluate('__agFrontendText2290.modelLabel("Gemini 4 Neon (XHigh)", "model")'), 'Gemini 4 Neon (超高)');
    assert.equal(evaluate('__agFrontendText2290.modelLabel("Gemini 4 Neon (XHigh)")'), 'Gemini 4 Neon (超高)');
    assert.equal(evaluate('__agFrontendText2290.modelLabel("Gemini 4 Neon (UnknownTier)", "model")'), 'Gemini 4 Neon (UnknownTier)');
    assert.equal(evaluate('__agFrontendText2290("Send feedback as user@example.com")'), '以 user@example.com 身份发送反馈');
    assert.equal(evaluate('__agFrontendText2290("Send feedback as plain prose")'), 'Send feedback as plain prose');
    assert.equal(
        evaluate('__agFrontendText2290.quota("You have used some of your 5-hour limit, it will fully refresh in less than a minute.")'),
        '您已使用部分 5 小时限额，将在 不到 1 分钟 后完全刷新。',
    );
    assert.equal(
        evaluate('__agFrontendText2290.quota("You have used some of your 5-hour limit, it will fully refresh in unknown span.")'),
        'You have used some of your 5-hour limit, it will fully refresh in unknown span.',
    );
});
