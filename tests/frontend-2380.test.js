const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { readEmbeddedMainJs } = require('../lib/tool-card-archive');
const manifest = require('../lib/frontend-rules-2380.json');

const officialPath = process.env.AG_FRONTEND_2380_SOURCE;
const ownerPath = process.env.AG_DARWIN_2380_BINARY || process.env.AG_WINDOWS_2380_BINARY;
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

test('2.38.0 preserves critical 2.37.0 fixes and localizes 2.38.0 new features', fixture, () => {
    const code = frontend();
    assert.ok(code.includes('d=`${c?"正在启动":"已启动"} ${b.length} 个子智能体`'));
    assert.ok(!code.includes('d=`${c?"Starting":"Started"} ${b.length} subagents`'));

    for (const expected of [
        '"从 Chrome 导入"',
        '"敏感操作确认"',
        '"桌面控制：应用权限"',
        '"已批准的站点"',
        '"浏览器文件下载"',
        '"实时浏览器"',
        '"API 密钥"',
        '"储备重置次数"',
        '"语音听写错误"',
        '"上下文窗口"',
        '"隐藏姓名和邮箱"',
        '"节日装点"',
        '"个人智能体"',
        '"团队智能体"',
        '"每次运行沿用同一会话"',
        '"此项目处于受限模式"',
        '"上传到远程"',
        '"Falcon MCP 服务器 URL"',
    ]) {
        assert.ok(code.includes(expected), `missing 2.38.0 localized fragment: ${expected}`);
    }
});

test('2.38.0 tool-group summary keeps d pure English before __agFrontendText2290 so Explored + ran command translates cleanly', fixture, () => {
    const code = frontend();
    const start = code.indexOf('d=[];b.length>0&&(b=Nwc(b,c),d.push(b?`Explored ${b}`:"Explored"));');
    assert.ok(start >= 0, 'expected pure-English Explored push so d.join(", ") translates as one phrase');
    const marker = '__agFrontendText2290(d.join(", ")):"完成"';
    const end = code.indexOf(marker, start) + marker.length;
    assert.ok(end > start);
    const body = code.slice(start, end);
    const summarize = (exploredSummary, cmdCount, editedSummary) => evaluate(
        `(function(){var d=[],b=${exploredSummary !== null ? '[1]' : '[]'},a=Array(${cmdCount}).fill(1),f=${editedSummary !== null ? '[1]' : '[]'},c="",Nwc=(list)=>list===b?${JSON.stringify(exploredSummary || '')}:${JSON.stringify(editedSummary || '')};${body}})()`
    );
    assert.equal(summarize('', 1, null), '已探索, 已运行 命令');
    assert.equal(summarize('1 file', 1, null), '已探索 1 个文件, 已运行 命令');
    assert.equal(summarize('', 0, null), '已探索');
    assert.equal(summarize(null, 1, null), '已运行命令');
    assert.equal(summarize(null, 0, '2 files'), '已编辑 2 个文件');
    assert.equal(summarize(null, 0, null), '完成');
});

test('2.38.0 Remote/Cloud surface dictionary E8b/D8b avoids mixed Chinese-English and translates new helpers', fixture, () => {
    const code = frontend();
    const start = code.indexOf('function C8b(a){');
    const end = code.indexOf('})}const', start);
    assert.ok(start >= 0);
    const e8bSlice = code.slice(start, code.indexOf('})', code.indexOf('function E8b(a){', start)) + 3);
    const e8b = evaluate(e8bSlice + '; E8b');
    const remote = e8b('');
    assert.equal(remote.surface, '远程');
    assert.equal(remote.agents, '远程智能体');
    assert.equal(remote.conversations, '远程会话');
    assert.equal(remote.permissions, '远程权限');
    assert.equal(e8b('Remote').agents, '远程智能体');
    const cloud = e8b('Cloud');
    assert.ok(!cloud.agents.includes('Agents'), `unexpected English tail in ${cloud.agents}`);

    assert.ok(code.includes('const ikd={delete:"删除",send:"发送",purchase:"购买",share:"分享",auth:"登录",other:"敏感操作"};'));
    assert.ok(code.includes('const Hge={press:"点击",select:"选择",typing:"输入中",scroll:"滚动 \\u2195",pointer:"指针",look:"查看中"}'));
    assert.ok(code.includes('title:"无法访问此网站"'));
    assert.ok(code.includes('title:"此页面无法正常工作"'));
    assert.ok(code.includes('case "newWorktree":return"新工作树的基础分支"'));
    assert.ok(code.includes('{statusText:l?"等待子智能体":__agFrontendText2290(k),'));
    assert.ok(!code.includes('statusText:l?"Waiting for subagent"'));
    assert.ok(code.includes('t==="Upgrade to AI Ultra"?"升级到 AI Ultra":t==="Upgrade to AI Pro"?"升级到 AI Pro":__agFrontendText2290(t)'));
    assert.ok(code.includes('F.createElement(Fp,null,"（将在浏览器中打开）")'));
    // Live 18-screenshot anti-regression assertions
    for (const expected of [
        'return(0,F.useCallback)(b=>__agFrontendText2290(YU(b,{renameProjectsToWorkspaces:a})),[a])',
        'var O={project:D?"工作区":"项目",repo:"代码库",location:"环境",status:"状态",none:"无"}',
        'return __agFrontendText2290.modelLabel(r)',
        'label:L?`取消固定${__agFrontendText2290(J.lowercase)}`:`固定整个${__agFrontendText2290(J.lowercase)}`',
        '?`评论 (${b})`:"评论"',
        'tooltip:"停止编辑"',
        '"请按下快捷键…"',
        '__agFrontendText2290.quotaLabel(a.displayName)',
        '此组包含的模型：',
        '__agFrontendText2290(Yjc[X])',
        'title:"无效媒体"',
        'return a>0?`${a} 小时 ${c} 分钟 ${b} 秒`:c>0?`${c} 分钟 ${b} 秒`:`${b} 秒`',
        '"aria-label":"最小化",title:"最小化","data-testid":"window-control-minimize"',
        '"aria-label":g?"还原":"最大化",title:g?"还原":"最大化","data-testid":"window-control-maximize"',
        '"aria-label":"关闭",title:"关闭","data-testid":"window-control-close"',
    ]) {
        assert.ok(code.includes(expected), `missing screenshot regression fix: ${expected}`);
    }
});

test('2.38.0 localizes This Computer selector, SSH Recent group, and related environment labels', fixture, () => {
    const code = frontend();
    for (const expected of [
        'const Yic=[{id:"local",label:"此计算机"},{id:"cloud",label:"远程"}];',
        '{label:"最近项",icon:"history"',
        'connectTooltip:b=__agFrontendText2290("Create a project on a machine you reach over SSH. It opens in that host\'s own window.")',
        'w=d.name??"此计算机"',
        'className:"flex-1"},"此计算机")',
        'function aTd(a="远程"){return[{id:"env:local",label:"此计算机",icon:"monitor"},{id:"env:cloud",label:__agFrontendText2290(a),icon:"cloud"}]}',
        'const cTd={last_updated:"最近更新",last_user_prompt:"最后提示时间",custom:"自定义顺序"},dTd={...cTd,custom:"手动排序"};',
        '`${t} · 此计算机${q==="continue"?" · 同一会话":""}`',
        'label:"命令",value:"此计算机"',
        'Db?"此计算机":__agFrontendText2290(S.surface)),options:',
        'ariaLabel:"运行位置"',
        'const fye={id:"local",kind:"machine",label:"此计算机"}',
        'name:"open_in_new",size:12})},"身份验证")',
        '`${G} 个工具已启用`',
        'action:{label:"身份验证"',
        'pinLabel:h?(g?"取消固定":"固定")+__agFrontendText2290(A.lowercase):void 0',
        'standaloneSectionTitle:l="会话列表"',
        'K=[{value:"project",label:__agFrontendText2290(t)}',
        'description:`控制${/^[A-Za-z]/.test(Na.surfaceLower)?" "+Na.surfaceLower+" ":Na.surfaceLower}会话的权限。`',
        'Mb.description&&F.createElement("p",{className:"text-sm text-muted-foreground"},__agFrontendCatalog2290.group(Mb,"description"))',
    ]) {
        assert.ok(code.includes(expected), `missing 2.38.0 environment/SSH/MCP/marketplace fix: ${expected}`);
    }

    const catalog = evaluate('__agFrontendCatalog2290');
    const scienceGroup = manifest.catalogDisplay.groups.find(g => g.id === 'science');
    assert.equal(catalog.group({ ...scienceGroup, items: [{ id: 'unknown/plugin/future', kind: { case: 'plugin' } }] }, 'displayName'), '科学研究');
    assert.equal(catalog.group({ ...scienceGroup, items: [{ id: 'unknown/plugin/future', kind: { case: 'plugin' } }] }, 'description'), '用于科学研究的智能体技能、数据库和交互式查看器。');
    const kling = manifest.catalogDisplay.items.find(x => x.id === 'antigravity-plugins-partners/plugin/kling-ai');
    const harvey = manifest.catalogDisplay.items.find(x => x.id === 'antigravity-plugins-partners/plugin/harvey');
    assert.ok(kling && harvey);
    assert.equal(catalog.description({ ...kling, kind: { case: 'plugin' } }, kling.description), kling.translatedDescription);
    assert.equal(catalog.description({ ...harvey, kind: { case: 'plugin' } }, harvey.description), harvey.translatedDescription);

    assert.ok(code.includes('var __agD=__agFrontendText2290.announcement(a);a=__agD!==a?__agD:__agFrontendText2290(a)'));
    const resolveTagDesc = evaluate(`(a)=>{var __agD=__agFrontendText2290.announcement(a);return __agD!==a?__agD:__agFrontendText2290(a)}`);
    assert.equal(resolveTagDesc('For most deep reasoning and complex problems'), '适合大多数深度推理和复杂问题');
    assert.equal(resolveTagDesc('Custom unmapped model note'), 'Custom unmapped model note');

    // Conversation context menu (Fork, Resolve, Move to Project/Workspace, Telemetry) & Fork flows
    for (const expected of [
        'id:"fork",type:"submenu",label:"分叉"',
        'F.createElement(FO,{title:"分叉"}',
        'label:h?.label??"在当前工作区中分叉"',
        'label:k?.label??"在共享工作区中分叉"',
        'label:"在新工作区中分叉"',
        '"此步骤记录的工作区快照副本。"',
        'd?.progressTitle??"正在为派生会话创建工作树..."',
        'case 3:w="正在为派生会话创建工作区...";',
        '{title:"分叉警告",',
        '{title:"分叉会话失败",',
        'label:v?"返回收件箱":"标记为已处理"',
        'id:"project-new",label:`新建${__agFrontendText2290(n.lowercase)}...`',
        'id:"project-remove",label:`从${__agFrontendText2290(n.lowercase)}中移除`',
        'label:`移动到${__agFrontendText2290(n.lowercase)}`',
        'message:"请先在设置中启用遥测，然后再更改单个会话的遥测设置。"',
        '"aria-label":"会话遥测"',
        'key:"workingDirectory",title:"更改",diffInfoMap:h.data.workingDirectory',
        'key:"branch",title:"分支更改",diffInfoMap:m,loading:!0',
        'key:"branch",title:"分支更改",diffInfoMap:h.data.branch',
        '"+",jb.count," 行"',
        '"发送消息时自动置顶会话。可按需取消置顶以保持置顶列表精简。"',
        '`再显示 ${R.items.length-L} 项`',
        '`再显示 ${U.items.length-ha} 项`',
    ]) {
        assert.ok(code.includes(expected), `missing 2.38.0 context menu / fork fix: ${expected}`);
    }
    assert.ok(!code.includes('"+",jb.count," more"," "'), 'Diff jb.count +N more lines must be localized');
    assert.ok(!code.includes('`Show ${R.items.length-L} More`'), 'Sidebar Show N More must be localized');
    assert.ok(!code.includes('`Show ${U.items.length-ha} More`'), 'Sidebar section Show N More must be localized');
});
