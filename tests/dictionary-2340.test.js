const test = require('node:test');
const { assert, translateTextNode, translateAttribute } = require('./helpers/localization-fixtures');

test('2.34 sidebar, composer and inline permission labels agree in text and attributes', () => {
    for (const [source, translation] of [
        ['Select Sidebar Item 9', '选择侧边栏第 9 项'],
        ['Customize Sidebar', '自定义侧边栏'],
        ['Filter and Sort', '筛选和排序'],
        ['Orchestrator Settings', '编排器设置'],
        ['Press Cmd+Enter to send, Enter for a new line.', '按 Cmd+Enter 发送，按 Enter 换行。'],
        ['Permission approval scope', '权限批准范围'],
        ['Deny with note', '拒绝并附上说明'],
        ['Select one or more options', '请选择一项或多项'],
        ['Unsent draft', '未发送的草稿'],
        ['sidebar.selectItem9', 'sidebar.selectItem9'],
        ['card_decision:deny', 'card_decision:deny'],
    ]) {
        assert.equal(translateTextNode(source), translation, source);
        assert.equal(translateAttribute(source), translation, source);
    }
});
