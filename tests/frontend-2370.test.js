const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { readEmbeddedMainJs } = require('../lib/tool-card-archive');
const manifest = require('../lib/frontend-rules-2370.json');

const officialPath = process.env.AG_FRONTEND_2370_SOURCE;
const ownerPath = process.env.AG_DARWIN_2370_BINARY || process.env.AG_WINDOWS_2370_BINARY;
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

function snippet(prefix, suffix) {
    const code = frontend();
    const start = code.indexOf(prefix);
    const end = code.indexOf(suffix, start + prefix.length);
    assert.ok(start >= 0 && end > start, prefix);
    return code.slice(start, end);
}

function evaluate(code, globals = {}) {
    return vm.runInNewContext(buildFrontendTextSource(manifest.catalogDisplay) + '\n' + code, { ...globals });
}

test('2.37.0 translates the credential label when restoring an environment variable card', fixture, () => {
    const label = evaluate(snippet('function Dj(a){if(a?.location)', 'function Lma(') + ';Kma');
    assert.equal(label(undefined, 'raw_secret'), '环境变量');
    assert.equal(label({ rawOptIn: true }, 'http_secret'), '环境变量');
    assert.equal(label({ location: 'bearer' }, 'http_secret'), 'Bearer');
});

test('2.37.0 fixes Started N subagents regression and retains all 2.36.0 UI fixes', fixture, () => {
    const code = frontend();
    assert.ok(code.includes('d=`${c?"正在启动":"已启动"} ${b.length} 个子智能体`'));
    assert.ok(!code.includes('d=`${c?"Starting":"Started"} ${b.length} subagents`'));

    for (const expected of [
        'testId:"project-selector-github-repos-search",placeholder:"搜索仓库…"',
        '"新建远程项目"',
        'tooltipText:"在此计算机或远程创建项目。"',
        'tooltipText:"从一个或多个文件夹创建新项目。"',
        'placeholder:"输入网址（例如 http://localhost:8080）"',
        '"aria-label":"地址栏"',
        'placeholder:"搜索文件内容..."',
        'placeholder:"筛选文件...","aria-label":"筛选文件"',
        'placeholder:"筛选行...","aria-label":"筛选行"',
        'placeholder:"筛选资源..."',
        'placeholder:"搜索筛选条件…"',
        'placeholder:"搜索分支"',
        'placeholder:"搜索连接器","aria-label":"搜索连接器"',
        'placeholder:"粘贴授权码"',
        'heading:"切换到"',
        'heading:"远程控制实例"',
        'heading:"此会话的环境已暂停"',
        '"您的远程设置":"您的此计算机设置"',
        'confirmLabel:"保存"',
    ]) {
        assert.ok(code.includes(expected), `missing 2.36.0 carry-over fragment: ${expected}`);
    }
    for (const stale of [
        'placeholder:"Search Repositories\\u2026"',
        'tooltipText:"Create a project on this computer or remotely."',
        'tooltipText:"Create a new project from one or more folders."',
        'placeholder:"Enter a URL (e.g. http://localhost:8080)"',
        'placeholder:"Search file contents..."',
        'placeholder:"Filter files..."',
        'placeholder:"Filter rows..."',
        'placeholder:"Filter resources..."',
        'placeholder:"Search filters\\u2026"',
        'placeholder:"Search branches"',
        'placeholder:"Search connectors"',
        'placeholder:"Paste code"',
        'heading:"Switch To"',
        'heading:"Remote Control Instances"',
        'heading:"This chat\'s environment is paused"',
        '"Your Remote setting":"Your This Computer setting"',
        'confirmLabel:"Save"',
    ]) {
        assert.ok(!code.includes(stale), `stale English fragment returned: ${stale}`);
    }
});

test('2.37.0 localizes new reactions, live thinking, theme apply actions, link errors and remote automation setup', fixture, () => {
    const code = frontend();
    for (const expected of [
        '"智能体":"人员"',
        '`正在思考 ${d} 秒…`',
        '"正在思考…"',
        '"引用的消息"',
        '"复制话题链接"',
        '"已复制话题链接"',
        '"移除您的回应"',
        '`用 ${a.emoji} 回应`',
        '"当前无法登录。"',
        'text:"已应用",ariaLabel:`已应用 ${d}`',
        'text:"应用",ariaLabel:`应用 ${d}`',
        'text:"添加并应用",ariaLabel:`添加并应用 ${d}`',
        'text:"启用并应用",ariaLabel:`启用并应用 ${d}`',
        'tagTitle:"来自设置"',
        'var c=b?`${b} 链接`:"链接"',
        '`无法加载${c}标题`',
        'tooltip:"在聊天中编辑"',
        '"在聊天中设置远程自动化"',
        '"在聊天中设置"',
    ]) {
        assert.ok(code.includes(expected), `missing 2.37.0 localized fragment: ${expected}`);
    }

    // Verify jmd plan upgrade helper executes cleanly for all tiers
    const jmd = evaluate(snippet('function jmd(a,b,c){', 'function kmd()') + ';jmd');
    assert.deepEqual({ ...jmd('free-tier', 'Antigravity Starter Quota') }, {
        planName: '初始配额',
        planSubtitle: '升级 AI Pro 获取更高限额',
        buttonText: '升级',
        accessText: '升级订阅后可用',
    });
    assert.deepEqual({ ...jmd('g1-pro-tier', 'AI Pro Trial') }, {
        planName: 'AI Pro Trial',
        planSubtitle: '开通付费版 Pro 解锁 Argon 与 Neon',
        buttonText: '升级',
        accessText: '升级订阅后可用',
    });
    assert.deepEqual({ ...jmd('g1-pro-tier', 'AI Pro') }, {
        planName: 'AI Pro',
        planSubtitle: '升级 AI Ultra 获取更高限额',
        buttonText: '升级到 AI Ultra',
        accessText: '升级订阅后可用',
    });
    assert.deepEqual({ ...jmd('g1-ultra-lite-tier', 'AI Ultra Lite') }, {
        planName: 'AI Ultra Lite',
        planSubtitle: '升级获取最高速率限额',
        buttonText: '升级',
        accessText: '升级订阅后可用',
    });
});

test('2.37.0 tool-card status prefix uses L.CortexStepStatus instead of shadowed K', fixture, () => {
    const code = frontend();
    assert.ok(!code.includes('K.CortexStepStatus'), 'found stale K.CortexStepStatus reference in 2.37.0 bundle');
    assert.ok(code.includes('c===L.CortexStepStatus.DONE?"DONE":c===L.CortexStepStatus.RUNNING?"RUNNING":""'));
    const start = code.indexOf('l=(A?"已拒绝":q?"已取消":D?"已中断":void 0)');
    assert.ok(start >= 0);
    const end = code.indexOf('if(__agP)l=__agP;}', start) + 'if(__agP)l=__agP;}'.length;
    const stmt = code.slice(start, end);
    const run = (p, c, J, lInit) => evaluate(
        `(function(){var A=false,q=false,D=false,l=${JSON.stringify(lInit)},J=${JSON.stringify(J)},p=${JSON.stringify(p)},c=${c};${stmt}var K=void 0;return l;})()`,
        { L: { CortexStepStatus: { RUNNING: 2, DONE: 3 } } }
    );
    assert.equal(run('run_command', 2, 'Running', false), '正在运行');
    assert.equal(run('run_command', 3, 'Running', true), '已运行');
    assert.equal(run('read_file', 3, 'Read', true), '已读取');
});

test('2.37.0 tool-group summary keeps d pure English before __agFrontendText2290 so Explored + ran command translates cleanly', fixture, () => {
    const code = frontend();
    const start = code.indexOf('d=[];b.length>0&&(b=Ilc(b,c),d.push(b?`Explored ${b}`:"Explored"));');
    assert.ok(start >= 0, 'expected pure-English Explored push so d.join(", ") translates as one phrase');
    const marker = '__agFrontendText2290(d.join(", ")):"完成"';
    const end = code.indexOf(marker, start) + marker.length;
    assert.ok(end > start);
    const body = code.slice(start, end);
    const summarize = (exploredSummary, cmdCount, editedSummary) => evaluate(
        `(function(){var d=[],b=${exploredSummary !== null ? '[1]' : '[]'},a=Array(${cmdCount}).fill(1),f=${editedSummary !== null ? '[1]' : '[]'},c="",Ilc=(list)=>list===b?${JSON.stringify(exploredSummary || '')}:${JSON.stringify(editedSummary || '')};${body}})()`
    );
    assert.equal(summarize('', 1, null), '已探索, 已运行 命令');
    assert.equal(summarize('1 file', 1, null), '已探索 1 个文件, 已运行 命令');
    assert.equal(summarize('', 0, null), '已探索');
    assert.equal(summarize(null, 1, null), '已运行命令');
    assert.equal(summarize(null, 0, '2 files'), '已编辑 2 个文件');
    assert.equal(summarize(null, 0, null), '完成');
});
