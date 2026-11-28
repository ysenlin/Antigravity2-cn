const test = require('node:test');
const vm = require('node:vm');
const { assert, translateTextNode, translateAttribute } = require('./helpers/localization-fixtures');
const { buildFrontendTextSource } = require('../lib/frontend-text');

test('2.36.0 feature labels agree in DOM text, attributes and the Native helper', () => {
    const native = vm.runInNewContext(buildFrontendTextSource() + '\n__agFrontendText2290;');
    for (const [source, translation] of [
        ['Feeds', '动态'],
        ['Credentials', '凭据'],
        ['Network Secret', '网络密钥'],
        ['Show matching messages list', '显示匹配的消息列表'],
        ['Waiting for attachments to finish uploading…', '正在等待附件上传完成…'],
        ['Plugins are disabled by your organization.', '您的组织已禁用插件。'],
        ['Waiting on you', '等待您处理'],
        ['View plan', '查看方案'],
        ['Scheduled automation is running now.', '计划自动化正在运行。'],
        ['Not available on your plan', '您的订阅方案不支持'],
        ['Fork in New Git Worktree', '在新 Git 工作树中分叉'],
        ['MY_API_KEY=secret_...', 'MY_API_KEY=secret_...'],
        ['Authorization', 'Authorization'],
        ['X-API-Key', 'X-API-Key'],
    ]) {
        assert.equal(translateTextNode(source), translation, source);
        assert.equal(translateAttribute(source), translation, source);
        assert.equal(native(source), translation, source);
    }
});

test('2.36.0 dynamic labels retain filenames, identifiers and user-entered spaces', () => {
    const native = vm.runInNewContext(buildFrontendTextSource() + '\n__agFrontendText2290;');
    for (const [source, translation] of [
        ['Maximum 3 attachments reached', '已达到 3 个附件的上限'],
        ['Maximum 1 attachments reached', '已达到 1 个附件的上限'],
        ['Retry uploading notes  final.png', '重新上传 notes  final.png'],
        ['Environment variable "NODE_OPTIONS" is reserved by the system and cannot be used. Choose a different name.', '环境变量 “NODE_OPTIONS” 已被系统保留，无法使用。请选择其他名称。'],
        ['1 reply', '1 条回复'],
        ['4 replies', '4 条回复'],
        ['Reply in thread to Lin  Kai', '在讨论串中回复 Lin  Kai'],
        ['2 agents are working quietly in the background. Anything that needs your input will show up here.', '2 个智能体正在后台运行。需要您处理的事项会显示在此处。'],
        ['1 agent is working quietly in the background. Anything that needs your input will show up here.', '1 个智能体正在后台运行。需要您处理的事项会显示在此处。'],
        ['Your quota for Gemini 4 Carbon has been reached.', '您已达到 Gemini 4 Carbon 的配额上限。'],
        ['Maximum several attachments reached', 'Maximum several attachments reached'],
        ['Environment variable "NODE_OPTIONS" is defined but unused.', 'Environment variable "NODE_OPTIONS" is defined but unused.'],
    ]) {
        assert.equal(translateTextNode(source), translation, source);
        assert.equal(translateAttribute(source), translation, source);
        assert.equal(native(source), translation, source);
    }
});
