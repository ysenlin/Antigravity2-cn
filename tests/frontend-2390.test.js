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
