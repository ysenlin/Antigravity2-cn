const test = require('node:test');
const {
    assert, translateTextNode, translateAttribute,
} = require('./helpers/localization-fixtures');

const staticVoiceLabels = [
    // 快捷键设置
    ['Mute Voice Mic', '静音语音麦克风'],
    ['Mute Voice Speaker', '静音语音扬声器'],
    ['Start Voice mode', '开始语音模式'],
    ['End Voice mode', '结束语音模式'],

    // 外观字体设置
    ['System UI', '系统默认'],

    // 语音通话浮层及面板
    ['Voice speed', '语音速度'],
    ['Listening. Ask anything.', '正在聆听，请随时提问。'],
    ['End', '结束'],
    ['Voice volume', '语音音量'],
    ['Dismiss microphone warning', '关闭麦克风警告'],
    ['Unmute mic', '取消静音麦克风'],
    ['Mute mic', '静音麦克风'],
    ['Back to chat', '返回到聊天'],
    ['Drag to move', '拖动以移动'],
    ['Write a message', '编写消息'],
    ['Couldn’t send. Try again.', '无法发送。请重试。'],
    ['Voice mode in progress', '正在进行语音通话'],

    // 语音音色
    ['Clear and friendly', '清晰友好'],
    ['Confident and clear', '自信清晰'],
    ['Warm and engaging', '温暖生动'],
    ['Warm and approachable', '温和亲切'],
    ['Deep and velvety', '深沉醇厚'],
    ['Light and precise', '轻快准确'],
];

test('translates 2.29.0 macOS voice and appearance omission labels across text nodes and attributes', () => {
    for (const [english, expected] of staticVoiceLabels) {
        assert.equal(translateTextNode(english), expected, `Text node: ${english}`);
        assert.equal(translateAttribute(english), expected, `Attribute: ${english}`);
    }
});

test('translates dynamic voice chat timeline events and preserves unknown fallback', () => {
    // 动态语音事件
    assert.equal(translateTextNode('Started voice chat · 18:32'), '已开始语音通话 · 18:32');
    assert.equal(translateTextNode('Started voice chat \u00b7 09:15'), '已开始语音通话 · 09:15');
    assert.equal(translateTextNode('Stopped voice chat · 1m 32s'), '已结束语音通话 · 1 分钟 32 秒');
    assert.equal(translateTextNode('Stopped voice chat · 45s'), '已结束语音通话 · 45 秒');
    assert.equal(translateTextNode('Voice chat · 18:32 · 1m 32s'), '语音通话 · 18:32 · 1 分钟 32 秒');

    // 未知时长或未识别结构回退
    assert.equal(translateTextNode('Stopped voice chat · some_unknown_time'), '已结束语音通话 · some_unknown_time');
    assert.equal(translateTextNode('Started voice chat without dot'), 'Started voice chat without dot');
    assert.equal(translateTextNode('Stopped voice chat'), 'Stopped voice chat');
});
