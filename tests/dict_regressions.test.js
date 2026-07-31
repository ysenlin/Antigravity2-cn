const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

const dictionary = {
    ...require('../dicts/common.json'),
    ...require('../dicts/page_settings.json'),
};

test('translates only the macOS send-message text and preserves platform key symbols', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');

    assert.equal(dictionary['Send message'], '发送消息');
    assert.equal(dictionary['Send message ↵'], '发送消息 ↵');
    assert.equal(dictionary['Send message ↩'], '发送消息 ↩');
    assert.ok(engineSource.includes('/^(Send message|Skills Used|Cancel)\\\\b/i'));
});

test('translates the skills-used section heading without changing skill names', () => {
    assert.equal(dictionary['Skills Used'], '已使用技能');
    assert.equal(dictionary['Cancel'], '取消');
});

test('translates Antigravity 2.5.0 queued-message controls and tooltips', () => {
    const engineSource = fs.readFileSync(require.resolve('../localization_engine.js'), 'utf8');
    const cases = [
        ['Queue', '排队发送'],
        ['Sends immediately', '立即发送'],
        ['↩ Sends immediately', '↩ 立即发送'],
        ['Queues after the turn', '本轮结束后排队发送'],
        ['⌥↩ Queues after the turn', '⌥↩ 本轮结束后排队发送'],
        ['On empty prompt, sends next in queue', '输入为空时，发送队列中的下一条消息'],
        ['⌥↩ On empty prompt, sends next in queue', '⌥↩ 输入为空时，发送队列中的下一条消息'],
        ['Queue until after the current turn.', '排队至当前轮次结束后发送。'],
        ['Interrupt the agent and send immediately.', '中断智能体并立即发送。'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
    }

    assert.ok(engineSource.includes("[/Sends immediately$/i, 'Sends immediately']"));
    assert.ok(engineSource.includes("return str.replace(pattern, translated)"));
});

test('translates Antigravity 2.5.0 model, feedback, error, and archive text', () => {
    const cases = [
        ['Models within this group:', '此组包含的模型：'],
        ['Claude and GPT models', 'Claude 与 GPT 模型'],
        ['Low', '低'],
        ['Medium', '中'],
        ['High', '高'],
        ['Attaching logs requires an email address', '附加日志需要填写电子邮箱地址'],
        ['Missing Folder', '文件夹不存在'],
        ['does not exist.', '不存在。'],
        ['View archived conversations in', '前往'],
        ['Updated', '更新于'],
    ];

    for (const [source, expected] of cases) {
        assert.equal(dictionary[source], expected, source);
    }
});
