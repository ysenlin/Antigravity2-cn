const test = require('node:test');
const { assert, translateTextNode, translateAttribute } = require('./helpers/localization-fixtures');

test('2.35.1 inbox, permission, dictation, orchestrator and plugin labels agree in text and attributes', () => {
    for (const [source, translation] of [
        ['Inbox Mode', '收件箱模式'],
        ['Working Section', '进行中分组'],
        ['Auto-Resolve', '自动归入已处理'],
        ['All caught up', '已全部处理'],
        ['Resolve conversation', '标记会话为已处理'],
        ['Continue as a New Conversation', '转为新会话继续'],
        ['Permission decision', '权限决策'],
        ['Yes, allow for this task', '是，允许用于此任务'],
        ['No longer active', '已不再有效'],
        ['Answered in chat', '已在聊天中回答'],
        ['Type your own answer', '输入您自己的回答'],
        ['Dictation languages', '听写语言'],
        ['Auto-detect (browser defaults)', '自动检测（浏览器默认）'],
        ['#1 Primary', '#1 首选'],
        ['Model selection', '模型选择'],
        ['Orchestrator model selection', '编排器模型选择'],
        ['Default (Gemini Pro)', '默认 (Gemini Pro)'],
        ['Plugin permissions', '插件权限'],
        ['Allowed by you', '已由您允许'],
        ['Included with plugin', '随插件附带'],
        ['Open Appearance', '打开外观设置'],
        ['Agent finished. Queued messages send after background work finishes.', '智能体已完成。排队消息将在后台任务结束后发送。'],
        ['Google One referral', 'Google One 推荐'],
        ['Invite a Friend', '邀请好友'],
        ['Clone from Remote', '从远程克隆'],
        ['Clone from This Computer', '从此计算机克隆'],
        ['For Me', '仅自己使用'],
        ['For My Team', '供团队使用'],
        ['Switch to RTL text direction', '切换为从右到左文本方向'],
        ['Paid Pro', '付费 Pro'],
        ['Available on paid Google AI Pro and Ultra plans. Not included with your current plan.', '向付费 Google AI Pro 和 Ultra 计划开放。您当前的计划未包含。'],
        ['Use Hydrogen for better quality with lower quota usage. Leaving on Nov 30.', '改用 Hydrogen 可获得更佳质量且配额消耗更低。将于 11 月 30 日下线。'],
        ['Use Argon for better quality with lower quota usage. Leaving on Dec 15.', '改用 Argon 可获得更佳质量且配额消耗更低。将于 12 月 15 日下线。'],
        ['Use Argon for better quality with lower quota usage. Leaving on Feb 30.', 'Use Argon for better quality with lower quota usage. Leaving on Feb 30.'],
        ['1 task running', '1 个任务正在运行'],
        ['2 tasks running', '2 个任务正在运行'],
        ['12 tasks running', '12 个任务正在运行'],
        ['Message queued. Sends after background work finishes. Actions available: Send Now, Edit, Delete.', '消息已排队。将在后台任务结束后发送。可用操作：立即发送、编辑、删除。'],
        ['Message queued. 3 messages in queue. Sends after background work finishes. Actions available: Send Now, Edit, Delete.', '消息已排队。队列中有 3 条消息。将在后台任务结束后发送。可用操作：立即发送、编辑、删除。'],
        ['card_decision:in_chat', 'card_decision:in_chat'],
        ['dictationLanguages', 'dictationLanguages'],
    ]) {
        assert.equal(translateTextNode(source), translation, source);
        assert.equal(translateAttribute(source), translation, source);
    }
});
