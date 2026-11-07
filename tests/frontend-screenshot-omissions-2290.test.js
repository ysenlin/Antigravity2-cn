const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const manifest = require('../lib/frontend-rules-2290.json');
const { buildFrontendTextSource } = require('../lib/frontend-text');

test('covers 2.29.0 voice mode action labels and cancel shortcuts across platforms', () => {
    // 验证语音模式各规则存在且翻译准确
    const voiceStart = manifest.rules.find(r => r.before === '"Start Voice mode"');
    assert.ok(voiceStart, 'Start Voice mode rule must exist');
    assert.equal(voiceStart.after, '"开始语音模式"');

    const voiceEnds = manifest.rules.filter(r => r.before === '"End Voice mode"');
    assert.ok(voiceEnds.length >= 3, 'End Voice mode rules must cover all call points');
    for (const r of voiceEnds) {
        assert.equal(r.after, '"结束语音模式"');
    }

    const voiceProgress = manifest.rules.find(r => r.before === '"Voice mode in progress"');
    assert.ok(voiceProgress, 'Voice mode in progress rule must exist');
    assert.equal(voiceProgress.after, '"正在进行语音通话"');

    // 取消快捷键
    const cancelWin = manifest.rules.find(r => r.before === '"Cancel (Ctrl+D)"');
    assert.ok(cancelWin, 'Cancel (Ctrl+D) rule must exist');
    assert.equal(cancelWin.after, '"取消 (Ctrl+D)"');

    const cancelMac = manifest.rules.find(r => r.before === '"Cancel (\\u2303C)"');
    assert.ok(cancelMac, 'Cancel (\\u2303C) rule must exist');
    assert.equal(cancelMac.after, '"取消 (\\u2303C)"');

    // 语音动作命令与设置
    const muteMicAction = manifest.rules.find(r => r.before === 'label:"Mute Voice Mic"');
    assert.ok(muteMicAction, 'Mute Voice Mic action rule must exist');
    assert.equal(muteMicAction.after, 'label:"静音语音麦克风"');

    const muteSpeakerAction = manifest.rules.find(r => r.before === 'label:"Mute Voice Speaker"');
    assert.ok(muteSpeakerAction, 'Mute Voice Speaker action rule must exist');
    assert.equal(muteSpeakerAction.after, 'label:"静音语音扬声器"');

    const voiceDesc = manifest.rules.find(r => r.start === 4778046);
    assert.ok(voiceDesc, 'Voice settings description rule must exist at 4778046');
    assert.match(voiceDesc.after, /由 Gemini Live 提供支持/);

    const voiceVol = manifest.rules.find(r => r.before === '"aria-label":"Voice volume"');
    assert.ok(voiceVol, 'Voice volume rule must exist');
    assert.equal(voiceVol.after, '"aria-label":"语音音量"');

    // 麦克风异常警告关闭
    const micWarningDismiss = manifest.rules.find(r => r.before === '"aria-label":"Dismiss microphone warning"');
    assert.ok(micWarningDismiss, 'Dismiss microphone warning rule must exist');
    assert.equal(micWarningDismiss.after, '"aria-label":"关闭麦克风警告"');

    // 语音通话浮动底座 (Voice Dock) 控件
    const unmuteMute = manifest.rules.find(r => r.before === 'h=d?"Unmute mic":"Mute mic"');
    assert.ok(unmuteMute, 'Unmute/Mute mic rule must exist');
    assert.equal(unmuteMute.after, 'h=d?"取消静音麦克风":"静音麦克风"');

    const backToChat = manifest.rules.find(r => r.before === 'a=a?`Back to ${a}`:"Back to chat"');
    assert.ok(backToChat, 'Back to chat rule must exist');
    assert.equal(backToChat.after, 'a=a?`返回到 ${a}`:"返回到聊天"');

    const dragToMove = manifest.rules.find(r => r.before === '"Drag to move"');
    assert.ok(dragToMove, 'Drag to move rule must exist');
    assert.equal(dragToMove.after, '"拖动以移动"');

    const sendBtn = manifest.rules.find(r => r.start === 8533174);
    assert.ok(sendBtn, 'Send button rule must exist at 8533174');
    assert.equal(sendBtn.after, '"aria-label":"发送"');

    const writeMsgs = manifest.rules.filter(r => (r.start === 8534093 || r.start === 8534771) && r.before === '"Write a message"');
    assert.equal(writeMsgs.length, 2, 'Write a message rules must exist at both call points');
    for (const r of writeMsgs) {
        assert.equal(r.after, '"编写消息"');
    }

    const sendError = manifest.rules.find(r => r.before === '"Couldn\\u2019t send. Try again."');
    assert.ok(sendError, 'Could not send error rule must exist');
    assert.equal(sendError.after, '"无法发送。请重试。"');
});

test('covers 2.29.0 message revert tooltip and cannot-revert constraints', () => {
    const undo = manifest.rules.find(r => r.before === '"Undo to this point"');
    assert.ok(undo, 'Undo to this point rule must exist');
    assert.equal(undo.after, '"撤销到此处"');

    const cannotRevertList = [
        ['"Cannot revert this message"', '"无法撤销此消息"'],
        ['"Cannot revert to a message that was cleared to save space"', '"无法撤销已清理以节省空间的消息"'],
        ['"Cannot revert a message sent while the agent was running"', '"无法撤销智能体运行时发送的消息"'],
        ['"Cannot revert messages before or at the point where Best of N mode was triggered"', '"无法撤销触发 Best of N 模式之前或当时的消息"'],
        ['"Cannot revert messages with artifact comments"', '"无法撤销带有制品评论的消息"'],
        ['"Cannot revert messages with file diff comments"', '"无法撤销带有文件差异评论的消息"'],
        ['"Cannot revert messages with file comments"', '"无法撤销带有文件评论的消息"'],
    ];

    for (const [before, expectedAfter] of cannotRevertList) {
        const rule = manifest.rules.find(r => r.before === before);
        assert.ok(rule, `Rule for ${before} must exist`);
        assert.equal(rule.after, expectedAfter);
    }
});

test('covers 2.29.0 section header translation for Skills Used and custom sections', () => {
    const helperSource = buildFrontendTextSource();
    const rule = manifest.rules.find(r => r.start === 7214425);
    assert.ok(rule, 'Section title consumer rule must exist at 7214425');
    assert.match(rule.after, /__agFrontendText2290\(a\)/);

    // 运行此 JSX 渲染片段
    const A = {
        createElement: (type, props, ...children) => ({ type, props, children: children.flat() })
    };
    const dj = (...args) => args.filter(Boolean).join(' ');

    const context = { A, dj, h: true };
    vm.runInNewContext(helperSource, context);
    const renderFn = vm.runInNewContext(
        '(function(a){ return ' + rule.after + '; })',
        context
    );

    const skillsNode = renderFn('Skills Used');
    assert.equal(skillsNode.children[0], '已使用技能');

    const unknownNode = renderFn('Custom Unrecognized Section');
    assert.equal(unknownNode.children[0], 'Custom Unrecognized Section');
});

test('covers 2.29.0 session list and step status Working labels', () => {
    const workingRules = manifest.rules.filter(r => r.before === '"Working"');
    assert.ok(workingRules.length >= 7, 'Working rules must cover all active UI points');
    for (const r of workingRules) {
        assert.equal(r.after, '"正在运行"');
    }

    // 验证会话列表 cascade 状态处的 Working 规则 (7639072)
    const sessionCardRule = manifest.rules.find(r => r.start === 7639072);
    assert.ok(sessionCardRule, 'Session card status Working rule must exist at 7639072');
    assert.equal(sessionCardRule.after, '"正在运行"');
});

test('covers 2.29.0 quota reached banners and dynamic notification templates', () => {
    // 标题
    const baselineQuota = manifest.rules.find(r => r.before === '"Baseline model quota reached"');
    assert.ok(baselineQuota, 'Baseline model quota reached rule must exist');
    assert.equal(baselineQuota.after, '"基准模型配额已用完"');

    const modelQuota = manifest.rules.find(r => r.before === '"Model quota reached"');
    assert.ok(modelQuota, 'Model quota reached rule must exist');
    assert.equal(modelQuota.after, '"模型配额已用完"');

    const aiCredits = manifest.rules.find(r => r.before === '"Insufficient AI Credits"');
    assert.ok(aiCredits, 'Insufficient AI Credits rule must exist');
    assert.equal(aiCredits.after, '"AI 额度不足"');

    // 动态模板片段
    const refreshRule = manifest.rules.find(r => r.before.includes("Your plan's baseline quota will refresh on"));
    assert.ok(refreshRule, 'Baseline quota refresh template must exist');
    assert.match(refreshRule.after, /您计划的基准配额将于/);

    const enableOverages = manifest.rules.find(r => r.before.includes('To continue using this model now, enable AI Credit overages.'));
    assert.ok(enableOverages, 'Enable overages hint must exist');
    assert.match(enableOverages.after, /如需立即继续使用此模型，请启用超量使用。/);

    const needCredits = manifest.rules.find(r => r.before.includes('AI Credits to send messages'));
    assert.ok(needCredits, 'Need AI credits template must exist');
    assert.match(needCredits.after, /AI 额度才能发送消息/);
});

test('covers 2.29.0 voice selector subtitle, tone labels, and use button', () => {
    // 副标题拆分子节点
    const poweredBy = manifest.rules.find(r => r.before === '"Powered by Gemini Live \\u00b7 "');
    assert.ok(poweredBy, 'Powered by Gemini Live prefix rule must exist');
    assert.equal(poweredBy.after, '"由 Gemini Live 提供支持 \\u00b7 "');

    const changeIn = manifest.rules.find(r => r.before === '"You can change this in"');
    assert.ok(changeIn, 'You can change this in rule must exist');
    assert.equal(changeIn.after, '"您可以稍后在"');

    const later = manifest.rules.find(r => r.before === '"later."');
    assert.ok(later, 'later suffix rule must exist');
    assert.equal(later.after, '"中更改。"');

    // 发音人音调 (Tone)
    const tones = [
        ['"Clear and friendly"', '"清晰友好"'],
        ['"Confident and clear"', '"自信清晰"'],
        ['"Warm and engaging"', '"温暖生动"'],
        ['"Warm and approachable"', '"温和亲切"'],
        ['"Deep and velvety"', '"深沉醇厚"'],
        ['"Light and precise"', '"轻快准确"'],
    ];
    for (const [before, expectedAfter] of tones) {
        const rule = manifest.rules.find(r => r.before === before);
        assert.ok(rule, `Tone rule for ${before} must exist`);
        assert.equal(rule.after, expectedAfter);
    }

    // 底部“使用”按钮
    const useBtn = manifest.rules.find(r => r.before === '"Use "');
    assert.ok(useBtn, 'Use voice button rule must exist');
    assert.equal(useBtn.after, '"使用 "');
});

test('covers 2.29.0 project item actions, empty states, and automation scheduling copy', () => {
    // 项目新建会话 tooltip
    const newConvProject = manifest.rules.find(r => r.before.includes('New Conversation in Project'));
    assert.ok(newConvProject, 'New Conversation in Project rule must exist');
    assert.match(newConvProject.after, /在项目中新建会话/);

    // 空会话状态
    const noConv = manifest.rules.find(r => r.start === 5681444 && r.before === '"No conversations yet"');
    assert.ok(noConv, 'Project empty conversations rule must exist at 5681444');
    assert.equal(noConv.after, '"暂无会话"');

    // Automation 调度与模式说明
    const localSchedules = manifest.rules.find(r => r.before.includes('Uses your local files and tools. Schedules only.'));
    assert.ok(localSchedules, 'Automation local schedules description must exist');
    assert.match(localSchedules.after, /使用本地文件和工具。仅支持定时计划。/);

    const scheduledTrigger = manifest.rules.find(r => r.before.includes('rb==="cron"?"Scheduled":fc?.displayName||rb'));
    assert.ok(scheduledTrigger, 'Scheduled trigger label rule must exist');
    assert.match(scheduledTrigger.after, /定时计划/);

    // 时间介词
    const atPrep = manifest.rules.find(r => r.before.includes('"at"') && r.start === 8579945);
    assert.ok(atPrep, 'at preposition rule must exist');
    assert.match(atPrep.after, /"于"/);

    const onPrep = manifest.rules.find(r => r.before.includes('"on"') && r.start === 8582468);
    assert.ok(onPrep, 'on preposition rule must exist');
    assert.match(onPrep.after, /"在"/);

    const onThePrep = manifest.rules.find(r => r.before.includes('"on the"') && r.start === 8582026);
    assert.ok(onThePrep, 'on the preposition rule must exist');
    assert.match(onThePrep.after, /"在第"/);
});

test('covers 2.29.0 subagent activity labels, running status, and browser action labels', () => {
    // 1. 打开子智能体悬浮提示
    const openSubagent = manifest.rules.find(r => r.start === 6498730);
    assert.ok(openSubagent, 'Open Subagent tooltip rule must exist at 6498730');
    assert.match(openSubagent.after, /打开子智能体：/);

    // 2. 步骤折叠头：正在启动 / 已启动 子智能体
    const startingStarted = manifest.rules.find(r => r.start === 6686151);
    assert.ok(startingStarted, 'Starting/Started rule must exist at 6686151');
    assert.equal(startingStarted.after, 'h?"正在启动":"已启动"');

    const subagentsNoun = manifest.rules.find(r => r.start === 6686230);
    assert.ok(subagentsNoun, 'subagents plural noun rule must exist at 6686230');
    assert.match(subagentsNoun.after, /子智能体/);

    // 3. 运行指示器：X 个子智能体正在运行
    const subagentsRunning = manifest.rules.find(r => r.start === 6703567);
    assert.ok(subagentsRunning, 'subagents running indicator rule must exist at 6703567');
    assert.match(subagentsRunning.after, /正在运行/);

    // 4. 浏览器标签
    const browserAction = manifest.rules.find(r => r.start === 7899373);
    assert.ok(browserAction, 'Browser action label rule must exist at 7899373');
    assert.equal(browserAction.after, '"浏览器"');
});

test('covers 2.29.0 step title prefixes and subagent counts in frontend t_ component', () => {
    const tRule = manifest.rules.find(r => r.start === 6371037);
    assert.ok(tRule, 't_ step title translator rule must exist at 6371037');
    assert.match(tRule.after, /__agFrontendText2290\(a\)/);
    assert.match(tRule.after, /__agFrontendText2290\(b\)/);
    assert.match(tRule.after, /__agFrontendText2290\(d\)/);
    assert.match(tRule.after, /__agFrontendText2290\(f\)/);

    const mRule = manifest.rules.find(r => r.start === 6507384);
    assert.ok(mRule, 'M_ tool summary extractor rule must exist at 6507384');
    assert.match(mRule.after, /__agFrontendText2290\(res\)/);
});

test('covers 2.29.0 voice mode callbar and menu rules for repo and remote', () => {
    const repoRule = manifest.rules.find(r => r.start === 8117169);
    assert.ok(repoRule, 'Repo menu rule must exist at 8117169');
    assert.equal(repoRule.after, '"仓库"');

    const remoteRule = manifest.rules.find(r => r.start === 8116119);
    assert.ok(remoteRule, 'Remote menu rule must exist at 8116119');
    assert.equal(remoteRule.after, '"远程"');

    const voiceStatus = manifest.rules.find(r => r.start === 5102274);
    assert.ok(voiceStatus, 'Voice status rule must exist at 5102274');
    assert.match(voiceStatus.after, /已开始语音通话/);
    assert.match(voiceStatus.after, /已结束语音通话/);

    const muteMic = manifest.rules.find(r => r.start === 7870771);
    assert.ok(muteMic, 'Mute mic rule must exist at 7870771');
    assert.match(muteMic.after, /静音麦克风/);

    const muteAgent = manifest.rules.find(r => r.start === 7877376);
    assert.ok(muteAgent, 'Mute Antigravity rule must exist at 7877376');
    assert.match(muteAgent.after, /静音 \$\{c\}/);

    const endBtn = manifest.rules.find(r => r.start === 7881959);
    assert.ok(endBtn, 'End button rule must exist at 7881959');
    assert.equal(endBtn.after, '"结束"');

    const listening = manifest.rules.find(r => r.start === 7927580);
    assert.ok(listening, 'Listening rule must exist at 7927580');
    assert.equal(listening.after, '"正在聆听，请随时提问。"');
});

test('covers 2.29.0 completed thought duration copy across conversation renderers', () => {
    const r1 = manifest.rules.find(r => r.start === 6626424);
    assert.ok(r1, 'Thought for duration rule must exist at 6626424');
    assert.equal(r1.after, '`已思考 ${Math.max(1,Number(b.seconds))} 秒`');

    const r2 = manifest.rules.find(r => r.start === 7714412);
    assert.ok(r2, 'Thought for duration rule must exist at 7714412');
    assert.equal(r2.after, '`已思考 ${Math.max(1,Number(O.seconds))} 秒`');
});

test('covers 2.29.0 custom sections Skills Used, volume description, font, themes, attachments and diff fold copy', () => {
    // 1. Skills Used in Gzc and sBc
    const gzc = manifest.rules.find(r => r.start === 8141606);
    assert.ok(gzc, 'Gzc header translation rule must exist at 8141606');
    assert.match(gzc.after, /__agFrontendText2290\(a\.title/);

    const sbc = manifest.rules.find(r => r.start === 8182358);
    assert.ok(sbc, 'sBc menu item translation rule must exist at 8182358');
    assert.match(sbc.after, /__agFrontendText2290\(f\.title\)/);

    // 2. Volume description
    const vol = manifest.rules.find(r => r.start === 4782147);
    assert.ok(vol, 'Volume description rule must exist at 4782147');
    assert.match(vol.after, /Antigravity 语音音量/);

    // 3. Font System UI
    const font = manifest.rules.find(r => r.start === 5649673);
    assert.ok(font, 'System font rule must exist at 5649673');
    assert.equal(font.after, 'case "system":return"系统默认";');

    // 4. Themes: Legacy Light & Dark
    const themeProps = manifest.rules.find(r => r.start === 10457956);
    assert.ok(themeProps, 'Theme resolver whitelist must exist at 10457956');
    assert.match(themeProps.after, /Legacy Light/);
    assert.match(themeProps.after, /Legacy Dark/);

    // 5. Attachments limit (5 points)
    const attRules = manifest.rules.filter(r => r.before === '"Maximum number of attachments reached"');
    assert.equal(attRules.length, 5, 'All 5 attachment limit calls must be covered');
    for (const r of attRules) {
        assert.equal(r.after, '"已达到附件数量上限"');
    }

    // 6. Diff more lines (2 points)
    const diff1 = manifest.rules.find(r => r.start === 5898491);
    assert.ok(diff1, 'Diff 1 more lines rule must exist at 5898491');
    assert.match(diff1.after, /a\.collapsedCount," 行"/);

    const diff2 = manifest.rules.find(r => r.start === 7476974);
    assert.ok(diff2, 'Diff 2 more lines rule must exist at 7476974');
    assert.match(diff2.after, /Na\.count," 行"/);
});

test('covers 2.29.0 remote project selector, overview nzc renderer, and activity raw dispatcher', () => {
    // 1. Remote project selector rules
    const newRemote = manifest.rules.find(r => r.start === 7668158);
    assert.ok(newRemote, 'New Remote Project rule must exist');
    assert.equal(newRemote.after, '"新建远程项目"');

    const connectGithub = manifest.rules.find(r => r.start === 7669035);
    assert.ok(connectGithub, 'Connect GitHub rule must exist');
    assert.equal(connectGithub.after, '"连接 GitHub"');

    const ghRepos = manifest.rules.find(r => r.start === 7669857);
    assert.ok(ghRepos, 'GitHub Repositories rule must exist');
    assert.equal(ghRepos.after, '"GitHub 仓库"');

    const loadingRepos = manifest.rules.find(r => r.start === 7670061);
    assert.ok(loadingRepos, 'Loading Repositories rule must exist');
    assert.equal(loadingRepos.after, '"正在加载仓库\\u2026"');

    const remoteMenu = manifest.rules.find(r => r.start === 7690353);
    assert.ok(remoteMenu, 'Remote menu rule must exist');
    assert.equal(remoteMenu.after, '"远程"');

    const searchRemote = manifest.rules.find(r => r.start === 7690485);
    assert.ok(searchRemote, 'Search Remote rule must exist');
    assert.equal(searchRemote.after, '"搜索远程\\u2026"');

    const remoteProjects = manifest.rules.find(r => r.start === 7690645);
    assert.ok(remoteProjects, 'Remote Projects header rule must exist');
    assert.equal(remoteProjects.after, '"远程项目"');

    const noFound = manifest.rules.find(r => r.start === 7691086);
    assert.ok(noFound, 'Optimized No found rule must exist');
    assert.equal(noFound.after, '"未找到 ",E');

    // 2. Overview section renderer (nzc)
    const nzcRule = manifest.rules.find(r => r.start === 8133788);
    assert.ok(nzcRule, 'nzc overview renderer rule must exist');
    assert.match(nzcRule.after, /__agFrontendText2290\(d\)/);
    assert.match(nzcRule.after, /__agFrontendText2290\(h\)/);

    // 3. Activity raw message & title renderer (__agActivity2290Raw)
    const rawRule = manifest.rules.find(r => r.start === 7266826);
    assert.ok(rawRule, '__agActivity2290Raw rule must exist');
    assert.match(rawRule.after, /__agFrontendText2290\(a\)/);
    assert.match(rawRule.after, /__agFrontendText2290\(t\)/);

    // 4. Helper translation coverage for dynamic strings
    const helper = buildFrontendTextSource(manifest.catalogDisplay);
    const sandbox = { globalThis: {} };
    new vm.Script(helper + '\n;globalThis.translate = __agFrontendText2290;').runInNewContext(sandbox);
    const t = sandbox.globalThis.translate;

    assert.equal(t('Skills Used'), '已使用技能');
    assert.equal(t('Message from Parent Agent'), '来自主智能体的消息');
    assert.equal(t('Message from Parent Agent >'), '来自主智能体的消息 >');
    assert.equal(t('Message from Subagent'), '来自子智能体的消息');
    assert.equal(t('Remote'), '远程');
    assert.equal(t('New Remote Project'), '新建远程项目');
    assert.equal(t('Connect GitHub'), '连接 GitHub');
    assert.equal(t('GitHub Repositories'), 'GitHub 仓库');
    assert.equal(t('Search Remote…'), '搜索远程…');
    assert.equal(t('Remote Projects'), '远程项目');
    assert.equal(t('Mute Antigravity'), '静音 Antigravity');
    assert.equal(t('Unmute Antigravity'), '取消静音 Antigravity');
});



