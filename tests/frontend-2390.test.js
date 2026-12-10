const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { readEmbeddedMainJs } = require('../lib/tool-card-archive');
const manifest = require('../lib/frontend-rules-2390.json');

const officialPath = process.env.AG_FRONTEND_2390_SOURCE;
const ownerPath = process.env.AG_DARWIN_2390_BINARY || process.env.AG_WINDOWS_2390_BINARY;
const fixture = { skip: !officialPath && !ownerPath };
let source;

function frontend() {
    if (source) return source;
    const official = officialPath
        ? fs.readFileSync(officialPath, 'utf8')
        : readEmbeddedMainJs(fs.readFileSync(ownerPath), false).main.bytes.toString('utf8');
    source = patchFrontendSource2290(official);
    return source;
}

function evaluate(code, globals = {}) {
    return vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n' + code, { ...globals });
}

test('2.39.0 preserves 2.38.0 fixes and localizes 2.39.0 new features', fixture, () => {
    const code = frontend();
    for (const expected of [
        '"从 Chrome 导入"',
        '"敏感操作确认"',
        '"实时浏览器"',
        '"上下文窗口"',
        '"新建协调器"',
        '"协调器设置"',
        '"协调器名称"',
        '"分叉自"',
        '"打开并排视图"',
        '"关闭分屏视图"',
        '"向上滚动轮次"',
        '"向下滚动轮次"',
        '"区分大小写"',
        '"全字匹配"',
        '"使用正则表达式"',
        '"正在等待您的输入"',
        '"智能体有问题需要您回答："',
        '"立即唤醒"',
        'pinLabel:h?g?E?"取消固定工作区":"取消固定项目":E?"固定工作区":"固定项目":void 0',
        'copyLabel:E?"复制工作区名称":"复制项目名称"',
        'settingsLabel:ka?E?"工作区设置":"项目设置":void 0',
        'deleteLabel:x?E?"删除工作区":"删除项目":void 0',
        'z={last_updated:"最近更新",last_user_prompt:"最后提示时间",custom:z?"手动排序":"自定义顺序"}',
        'label:u?"移动到工作区":"移动到项目"',
        'a=a==="overlay"?"此会话的环境已暂停":"环境已暂停"',
        'Wc="查看更多 "+__agFrontendCatalog2290.group(Va,"displayName"),Pb="收起 "+__agFrontendCatalog2290.group(Va,"displayName")',
        '__agFrontendCatalog2290.group(Va,"description")',
        'a?`欢迎回来，${a}。我们从哪里继续？`:"欢迎回来。我们从哪里继续？"',
        'F.createElement(wp,null,"第 "),m+1," / ",l," 张卡片"',
        'return a===b?`第 ${a} 轮`:`第 ${a}–${b} 轮`',
        'E=A?"已拒绝":q?"已取消":G?"已中断":l&&J==="Running"?"已运行":__agFrontendText2290(J)',
        '模型不可用，${b} 秒后重试（第 ${a}/${f} 次尝试）',
        '您对 ${a} 的配额将于 ${b} 重置。请切换到其他可用模型以继续。',
        'var B=`正在上传 ${q.name}`;var C=`正在上传 ${q.name}…`',
        'var b=`正在连接 ${a.host}…`',
        'case "Stop":return"停止"',
        'var c=`为您的${b.surfaceLower}环境配置全局网络密钥和环境变量。`;b=`为您的${b.surfaceLower}环境配置全局网络密钥。`;',
        'title:__agFrontendText2290("Message from "+b.resolvedRole)',
    ]) {
        assert.ok(code.includes(expected), `missing 2.39.0 localized fragment: ${expected}`);
    }
    assert.equal(evaluate('__agFrontendText2290("Message from 架构与安全复检员 (research)")'), '来自 架构与安全复检员 (research) 的消息');
});

test('2.39.0 tool-group summary keeps d pure English before __agFrontendText2290', fixture, () => {
    const code = frontend();
    const start = code.indexOf('d=[];b.length>0&&(b=qKc(b,c),d.push(b?`Explored ${b}`:"Explored"));');
    assert.ok(start >= 0, 'expected pure-English Explored push in 2.39.0');
    const marker = '__agFrontendText2290(d.join(", ")):"完成"';
    const end = code.indexOf(marker, start) + marker.length;
    assert.ok(end > start);
    const body = code.slice(start, end);
    const summarize = (exploredSummary, cmdCount, editedSummary) => evaluate(
        `(function(){var d=[],b=${exploredSummary !== null ? '[1]' : '[]'},a=Array(${cmdCount}).fill(1),f=${editedSummary !== null ? '[1]' : '[]'},c="",qKc=(list)=>list===b?${JSON.stringify(exploredSummary || '')}:${JSON.stringify(editedSummary || '')};${body}})()`
    );
    assert.equal(summarize('', 1, null), '已探索, 已运行 命令');
    assert.equal(summarize('1 file', 1, null), '已探索 1 个文件, 已运行 命令');
    assert.equal(summarize(null, 1, null), '已运行命令');
    assert.equal(summarize(null, 0, '2 files'), '已编辑 2 个文件');
    assert.equal(summarize(null, 0, null), '完成');
});

test('2.39.0 Remote/Cloud surface helper Ofc/Pfc avoids mixed Chinese-English', fixture, () => {
    const code = frontend();
    const start = code.indexOf('var Ofc=Object.freeze({surface:"远程"');
    assert.ok(start >= 0);
    const end = code.indexOf('var Qfc=', start);
    assert.ok(end > start);
    const pfc = evaluate('function Nfc(a){return typeof a!=="string"?"Remote":(a=a.trim())?a:"Remote"}\n' + code.slice(start, end) + '; Pfc');
    assert.equal(pfc('').surface, '远程');
    assert.equal(pfc('').agents, '远程智能体');
    assert.equal(pfc('Remote').conversations, '远程会话');
    const cloud = pfc('Cloud');
    assert.ok(!cloud.agents.includes('Agents'), `unexpected English tail in ${cloud.agents}`);
});

test('2.39.0 covers all 12 real-UI leak fixes in Native output and helper', fixture, () => {
    const code = frontend();
    for (const expected of [
        // 1. Settings > Models AI credit overages dynamic productName (2 sites)
        'description:a=>"开启后，当模型配额耗尽时，"+a.productName+" 将使用您的 AI 额度处理模型请求。"+a.productName+" 始终优先使用模型配额。"',
        'Q="开启后，当模型配额耗尽时，"+h+" 将使用您的 AI 额度处理模型请求。"+h+" 始终优先使用模型配额。"',
        // 2. Settings > General Interface Layout (2 sites)
        'function Tnc(){return"界面布局"}',
        'F.createElement(ET,{title:"界面布局",id:"general-interface-layout"}',
        // 3. Conversation context menu Pin/Unpin This Conversation
        'label:O?H?"取消固定此会话":"固定此会话":H?"取消固定":"固定"',
        // 4. Project hover card Updated prefix
        '"更新于 "+G:"更新于 "+H.toLocaleDateString(void 0,{month:"short",day:"numeric"})+" "+G',
        // 5. Sidebar filter submenu Filters / Any time / 7 days / 14 days / 21 days / Never / 3 days
        'F.createElement(XK,{"data-testid":"customize-advanced-filters"},F.createElement("span",null,"筛选条件"))',
        'function Q5d(a){switch(a){case 0:return"从不";case 7:return"7 天";case 14:return"14 天";default:return"3 天"}}function R5d(a){switch(a){case 7:return"7 天";case 14:return"14 天";case 21:return"21 天";default:return"不限时间"}}',
        // 6. Automations page empty state and New button
        'F.createElement("p",{className:"m-0 text-lg text-foreground"},"暂无自动化")',
        '"aria-label":"添加自动化","data-testid":"sidecar-new-button"',
        // 7. New automation Required (2 sites), local/cloud schedule descriptions, Scheduled
        '"必填"):null}',
        'font-medium text-error"},"必填")',
        'W=Ab=>Ab==="local"?"使用本地文件和工具。仅支持定时计划。":L?"即使计算机关机也能运行。支持定时计划和事件。":"即使计算机关机也能运行。仅支持定时计划。"',
        '"cron"?"计划任务":Eb?.displayName||Za',
        '[n&&"计划任务",p&&m.surface]',
        // 8. Customizations Marketplace / Installed tabs
        'switch(f){case "browse":var h="市场";break a;case "installed":h="已安装";break a}',
        // 9. Plugin card Remove and Upload all local (N)
        '"aria-label":`移除 ${a.displayName}`,\ndisabled:k,onClick:g},"移除")',
        'vc="上传全部本地项 ("+String(lb.length)+")"',
        // 10. Reply feedback tooltips
        'F.createElement(YG,{id:g,place:"top-start"},"回答有帮助"),F.createElement(YG,{id:d,place:"top-start"},"回答无帮助")',
        // 11. Conversation collapse row Worked for
        'a===void 0&&(a="已工作 "+vB(CKc(b)));return{headerText:__agFrontendText2290(a)',
        // 12. Local permissions popover Request Review + sandbox description (Auto/Turbo preserved)
        'function eK(a,b){if(a==="request_review"||b.consolidateRequestReview&&a==="default")return"请求审查";switch(a){case "default":return"默认";case "auto":return"Auto";case "turbo":return"Turbo";default:return a}}',
        'if(b.consolidateRequestReview&&a==="default")return"在沙箱中运行命令；执行敏感操作前询问。";',
    ]) {
        assert.ok(code.includes(expected), `missing 2.39.0 leak fix fragment: ${expected}`);
    }
});

test('2.39.0 helper translates Swarm builtin plugin, Upload all local (N), and Updated timestamps with safe fallback', () => {
    // Swarm builtin plugin description via __agFrontendCatalog2290.description
    assert.equal(
        evaluate('__agFrontendCatalog2290.description({name:"swarm",displayName:"Swarm",description:"Unlock the power of agent swarms."},"Unlock the power of agent swarms.")'),
        '释放智能体集群的强大能力。'
    );
    // Unknown custom plugin description must fall back verbatim
    assert.equal(
        evaluate('__agFrontendCatalog2290.description({name:"custom",displayName:"Custom",description:"Custom team tool."},"Custom team tool.")'),
        'Custom team tool.'
    );
    // Dynamic rules in dual-track helper
    assert.equal(evaluate('__agFrontendText2290("Upload all local (3)")'), '上传全部本地项 (3)');
    assert.equal(evaluate('__agFrontendText2290("Upload all local (12)")'), '上传全部本地项 (12)');
    assert.equal(evaluate('__agFrontendText2290("Upload all local (abc)")'), 'Upload all local (abc)');
    assert.equal(evaluate('__agFrontendText2290("Updated 12月4日, 18:34")'), '更新于 12月4日, 18:34');
    assert.equal(evaluate('__agFrontendText2290("Updated 18:34")'), '更新于 18:34');
    assert.equal(evaluate('__agFrontendText2290("Worked for 2 分钟")'), '已工作 2 分钟');
    assert.equal(evaluate('__agFrontendText2290("No automations yet")'), '暂无自动化');
    assert.equal(
        evaluate('__agFrontendText2290("Run commands in sandbox; ask before sensitive operations.")'),
        '在沙箱中运行命令；执行敏感操作前询问。'
    );
    // Model level XHigh support and safe fallback
    assert.equal(evaluate('__agFrontendText2290.modelLabel("Gemini 4 Neon (XHigh)", "model")'), 'Gemini 4 Neon (超高)');
    assert.equal(evaluate('__agFrontendText2290.modelLabel("Gemini 4 Neon (XHigh)")'), 'Gemini 4 Neon (超高)');
    assert.equal(evaluate('__agFrontendText2290.modelLabel("Gemini 4 Neon (UnknownTier)", "model")'), 'Gemini 4 Neon (UnknownTier)');
    // Send feedback as email dynamic rule
    assert.equal(evaluate('__agFrontendText2290("Send feedback as user@example.com")'), '以 user@example.com 身份发送反馈');
    assert.equal(evaluate('__agFrontendText2290("Send feedback as plain prose")'), 'Send feedback as plain prose');
    // Quota refresh with "less than a minute"
    assert.equal(
        evaluate('__agFrontendText2290.quota("You have used some of your 5-hour limit, it will fully refresh in less than a minute.")'),
        '您已使用部分 5 小时限额，将在 不到 1 分钟 后完全刷新。'
    );
    assert.equal(
        evaluate('__agFrontendText2290.quota("You have used some of your 5-hour limit, it will fully refresh in unknown span.")'),
        'You have used some of your 5-hour limit, it will fully refresh in unknown span.'
    );
});

test('2.39.0 covers round-2 macOS real-UI screenshots and voice regressions', fixture, () => {
    const code = frontend();
    for (const expected of [
        // 1. Fork menu span
        'name:"fork_left",size:16,className:"text-secondary-foreground shrink-0"}),F.createElement("span",null,"分叉"))',
        // 2. Composer placeholder with / for actions
        '"向子智能体发送消息，使用 @ 提及，/ 执行操作"',
        '"提问任何问题，使用 @ 提及，/ 执行操作"',
        // 4. Plugin overflow menu Remove + project move Remove/Move
        'p=p??"移除";var u=f!==void 0&&d!==void 0',
        'yf.pendingProjectMove.targetProjectId==="outside-of-project"?"移除":"移动"',
        // 5. This computer dropdown & labels
        'var R$={id:"local",kind:"machine",get label(){return"此计算机"}}',
        'a.isCloudEnabled?"此计算机":"权限预设"',
        'title:Ab.kind==="cloud"?S.surface:"此计算机"',
        // 7. Feedback modal email line
        'V="以 "+a.email+" 身份发送反馈";',
        // 8. Settings > Appearance Font size (2 sites)
        'screen:"Appearance",section:LT,label:()=>"字体大小"',
        'id:"appearance-font-size"},F.createElement(YT,{label:"字体大小"',
        // 9. Settings > API Keys subtitle
        'F.createElement(F.Fragment,\nnull,"添加",F.createElement(duc,null),"，即可在此计算机的聊天中按 API 价格使用 Gemini 模型。")',
        // 10. Settings > Browser Built-in Browser, rules description, Edit button
        'case "preview":return c?"侧边栏":"内置浏览器";default:return c?"新建标签页":"外部浏览器"',
        '"为浏览器子智能体配置允许和拒绝的网址。它运行在内置浏览器中，无需单独安装浏览器。"',
        '"为浏览器子智能体（通过 /browser 调用）配置允许和拒绝的网址。需要 ",T,"。"),rightElement:F.createElement($G,{variant:"secondary",size:"sm",onClick:()=>{A(!0)}},"编辑")',
        // 11. Project settings header subtitle
        '"管理项目文件夹和设置。"',
        // 12. Project settings Danger Zone Delete project / Permanently delete
        'Yb=D.lowercase==="workspace"?"删除工作区":"删除项目",tc=D.lowercase==="workspace"?"删除工作区":"删除项目"',
        'F.createElement("span",\nnull,"永久删除"," ",F.createElement("strong",null,O||(D.lowercase==="workspace"?"此工作区":"此项目")),N&&F.createElement(F.Fragment,null,"，包括 ",F.createElement("strong",null,N)),"。")',
        'title:h.lowercase==="workspace"?"删除工作区":"删除项目"',
        // Voice regressions
        'function Unc(a){return a.voiceIsInternal?"语音":"语音模式"}',
        'h?.isGoogleInternal===!1?"选择 Antigravity 的声音":"选择 Jetski 的声音"',
        'F.createElement(ET,{title:"听写",id:"dictation"}',
        '"aria-label":`语音速度，${a}x`',
        'g=`语音速度，${a}x`',
        // Background task notification header KHd + Agent finished notification body
        'typeof a==="string"?__agFrontendText2290(`${b} ${a}`):F.createElement("span",{className:"inline-flex items-center gap-1"},__agFrontendText2290(b),a):typeof a==="string"?__agFrontendText2290(a):a;',
        'return"系统消息"',
        'body:v?`智能体已完成：${v}`:"智能体已完成"',
        // Account page & Delete All Data dialog + dynamic surface/productName concatenations
        'q="删除所有 "+b.agents+" 数据？"',
        'r="这将永久删除您的所有 "+b.agents+" 会话、项目、计划任务、已连接的插件和设置，并停止任何正在运行的 "+\nb.agentsLower+"。此操作无法撤销。桌面应用和您的 Google 账户中的数据不受影响，之后您仍可继续使用 "+b.agents+"。"',
        'F.createElement(ET,{title:b.agents+" 数据"}',
        'label:"删除所有 "+b.agents+" 数据",description:"永久删除您的"+b.surfaceLower+"会话、项目、计划任务、已连接的插件和设置。桌面应用和您的 Google 账户中的数据不受影响。"',
        'r="开启后，"+f.product.nameShort+" 会收集使用数据以帮助 Google 改进性能和功能。"',
        'p&&F.createElement(ET,{title:"常规"}',
        'F.createElement(Hnc,{label:"启用遥测"',
        'F.createElement(Inc,{label:"营销邮件"',
        'F.createElement(ET,{title:"账户"}',
        'ea="搜索"+r.surface+"\\u2026",fa=W?"搜索工作区\\u2026":"搜索项目\\u2026"',
        'Tb="暂无"+r.surfaceLower+"工作区",wc="暂无"+r.surfaceLower+"项目",bd="新建"+r.surface+"项目",Hc="在"+r.surface+"中打开"',
        'title:"从"+r.surface+"克隆"',
        // Pull Requests, hide snow, Leave a comment, % left / % used
        'displayOption:{get label(){return"拉取请求"}',
        'overview:{get header(){return"拉取请求"}',
        'F.createElement("span",null,"隐藏雪花")',
        '"隐藏节日装点"',
        'h=h??"添加评论";',
        '"提交评论"',
        'a!==void 0&&(h="剩余 "+String(a)+"%")',
        'b="已使用 "+f+"%";f="已使用 "+f+"% 上下文窗口"',
        // Voice mute tooltips
        'c=a?"取消静音麦克风":"静音麦克风",d=c;b&&(d=a?"取消静音麦克风 ("+b+")":"静音麦克风 ("+b+")");',
        'var c=a?"取消静音 Antigravity":"静音 Antigravity";b=b?a?"取消静音 Antigravity ("+b+")":"静音 Antigravity ("+b+")":c',
        // Thinking timer regressions
        'd>=0?"正在思考 "+String(Math.max(1,d))+" 秒":"思考中"',
        'ea="正在工作 \\u00b7 "+String(da)+" 秒",ka="phase:working")):fa>=1E4?(ea="正在思考（"+String(da)+" 秒）\\u2026"',
        'statusLineText:"正在使用浏览器 \\u00b7 思考中\\u2026"',
        // Round-3: app-logo-menu JSX menu & search prefix OU(a)
        'r="版本 "+(p??"")',
        '"app-logo-menu-file-trigger"},F.createElement("span",null,"文件")',
        '"whitespace-nowrap"},"新建会话"',
        '"whitespace-nowrap"},"打开命令面板"',
        '"app-logo-menu-zoom-trigger"},F.createElement("span",null,"缩放")',
        'a.zoomIn()}},"放大"',
        'a.zoomOut()}},"缩小"',
        'a.resetZoom()}},"重置缩放"',
        'q()}},"检查更新"',
        'function OU(a){switch(a){case "Commands":return"命令";case "Files":return"文件";case "Conversations":return"会话列表";case "Projects":return"项目列表";case "Code Search":return"代码搜索";case "Settings":return"设置";default:return a}}',
    ]) {
        assert.ok(code.includes(expected), `missing 2.39.0 round-2 fix fragment: ${expected}`);
    }
});
