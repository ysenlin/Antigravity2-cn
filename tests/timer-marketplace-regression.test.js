const test = require('node:test');
const vm = require('node:vm');
const { assert, translateTextNode, translateAttribute } = require('./helpers/localization-fixtures');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const manifest = require('../lib/frontend-rules-2290.json');

test('existing timer descriptions and wait durations share text, attribute and native consumers', () => {
    const context = {};
    vm.runInNewContext(buildFrontendTextSource() + ';globalThis.translate=__agFrontendText2290', context);
    for (const [before, after] of [
        ['8s timer', '8 秒定时器'], ['5m timer >', '5 分钟定时器 >'],
        ['Schedule wake-up timer', '设置唤醒定时器'],
        ['Schedule 15s timer', '设置 15 秒定时器'],
        ['Schedule 8s timer for tests', '为测试设置 8 秒定时器'],
        ['Wait for 8s', '等待 8 秒'], ['Waiting for 5m >', '正在等待 5 分钟 >'],
        ['Wait on 1h 2m', '等待 1 小时 2 分钟'],
        ['Timer set for 5 minutes', '定时器已设置为 5 分钟'],
        ['Timer set for subagents: Timer expired >', '为子智能体设置的定时器：定时器已到期 >'],
    ]) {
        assert.equal(translateTextNode(before), after, 'text: ' + before);
        assert.equal(translateAttribute(before), after, 'attribute: ' + before);
        assert.equal(context.translate(before), after, 'native: ' + before);
    }
    for (const before of ['Schedule violet timer', '8x timer', '8s timer unknown',
        'Schedule violet timer for tests', 'Timer set for next Tuesday']) {
        assert.equal(translateTextNode(before), before, before);
        assert.equal(translateAttribute(before), before, before);
        assert.equal(context.translate(before), before, before);
    }
});

test('the actual 2.29 wait tool title translates its split label and unit while preserving durationMs', () => {
    const before = 'title:A.createElement("span",null,"Wait for"," ",A.createElement("span",\n{className:"font-medium"},Math.round(Number(a.durationMs)/1E3).toString(),"s"))';
    const rule = manifest.rules.find(row => row.before === before);
    assert.ok(rule, 'the official wait renderer must have an owned display rule');
    const A = { createElement: (type, props, ...children) => ({ type, props, children }) };
    const text = node => typeof node === 'object' ? node.children.map(text).join('') : String(node);
    for (const durationMs of ['8000', '15000', '65000']) {
        const a = { durationMs }, saved = JSON.stringify(a);
        const original = vm.runInNewContext('({' + before + '})', { A, a });
        const patched = vm.runInNewContext('({' + rule.after + '})', { A, a });
        assert.equal(text(original.title), 'Wait for ' + Math.round(Number(durationMs) / 1E3) + 's');
        assert.equal(text(patched.title), '等待 ' + Math.round(Number(durationMs) / 1E3) + ' 秒');
        assert.equal(JSON.stringify(a), saved);
        assert.equal(patched.title.children[2].props.className, 'font-medium');
    }
});

test('the split marketplace privacy prefix translates without adding a duplicate whitespace key', () => {
    const before = 'Google does not control the availability or functionality of third party developer tools. Your data from third party developer tools connected to your Antigravity instance may be shared with Google. Google will protect any such data in accordance with the Google Privacy Policy, found here:';
    const after = 'Google 不控制第三方开发者工具的可用性或功能。连接到您 Antigravity 实例的第三方开发者工具中的数据可能会与 Google 共享。Google 将根据 Google 隐私政策保护任何此类数据，详见：';
    assert.equal(translateTextNode(before + ' '), after);
    assert.equal(translateAttribute(before), after);
});
