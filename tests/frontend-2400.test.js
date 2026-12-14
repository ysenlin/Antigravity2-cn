const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { readEmbeddedMainJs } = require('../lib/tool-card-archive');
const manifest = require('../lib/frontend-rules-2400.json');

const officialPath = process.env.AG_FRONTEND_2400_SOURCE;
const ownerPath = process.env.AG_DARWIN_2400_BINARY || process.env.AG_WINDOWS_2400_BINARY;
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

test('2.40.0 localizes new features and preserves critical dynamic hooks', fixture, () => {
    const code = frontend();
    for (const expected of [
        '"回退"',
        '__agFrontendText2290(c?"Scroll to Top":',
        '"插入表情符号"',
        '"选择表情符号"',
        '"静音标签页"',
        '"取消静音标签页"',
        '"发起旁路提问"',
        '"打开集群界面"',
        '"实时观看"',
        '"工作区已归档"',
        '"选择 ABFS 工作区（Beta）"',
        '"创建 ABFS 工作区（Beta）"',
        '"您的组织已禁用插件。内置插件仍保持启用。"',
        '"控制模型在回复前用于推理的时间和配额。更高的强度可提升复杂问题的准确度，但响应速度会变慢且配额消耗更高。"',
        'label:"启用 AI 额度超量使用",telemetryKey:"Enable AI credit overages"',
        'label:"营销邮件"',
        '{id:"copy-link",label:"复制链接"',
        'ha="进行中 · "+String(ea)+" 秒"',
        'ha="正在思考（"+String(ea)+" 秒）…"',
        'statusLineText:"正在使用浏览器 \\u00b7 思考中 ("+String(a)+" 秒)\\u2026"',
        'ac="查看更多 "+__agFrontendCatalog2290.group(tb,"displayName")',
        '__agFrontendCatalog2290.group(tb,"description")',
        'H.SlashCommandType.SYSTEM',
        'L.CortexStepStatus.CANCELED',
        // 2.40.0 real-UI regression fixes (9 screenshots / 12 points)
        'vb=lb?"会话列表":T?"工作区":"项目",Ob=G?`${vb}（已归档）`:vb',
        'var fa=l??"会话列表",ea=m??l??"会话列表";',
        'placeholder:M?"搜索或输入网址":"搜索标签页、文件及更多"',
        'HEc={get displayName(){return"默认"},get shortDisplayName(){return"默认"}',
        'IEc={get displayName(){return"完整主机"},get shortDisplayName(){return"主机"}',
        'JEc={get displayName(){return"极速模式"},get shortDisplayName(){return"极速"}',
        '"手动自定义各项设置。"',
        'case "turbo":return"极速"',
        'dh=`配置智能体在本地和${Lb.surfaceLower}会话中可执行的操作。`',
        'A?`${D} 个工具已启用`:`${v.tools.length} 个工具已禁用`',
        '"插件："+a',
        'label:"Build With Google 插件"',
        '"已达到最大附件数量"',
        'F.createElement(MT,{title:"外观",description:"配置智能体的视觉主题与显示偏好设置。"}',
        '{className:"whitespace-nowrap"},"思考强度")',
        'label:"云端硬盘",trailingComponent:bb.trailingComponent',
        'plusMenuEntry:{get label(){return b.title!=null?__agFrontendText2290(b.title):"浏览器"},icon:"language"}',
        'eb.push({icon:lz,label:"浏览器",onClick:Ta})',
        'F.createElement(MT,{title:"浏览器",description:"配置内置浏览器、链接打开方式和浏览器智能体设置。"}',
        'pb=lb?G?"会话列表（已归档）":"会话列表":T?G?"工作区（已归档）":"工作区":G?"项目（已归档）":"项目"',
        'title:k?a?"智能体":"浏览器":"计算机"',
        'newTabLabel:"新建浏览器",paneTitle:"浏览器"',
        // 2.40.0 ask_question tooltip fixes (Submit/Continue, Skip/Skip All, Cancel/Expand/Collapse)
        'if(!K)return Zb?"提交":"继续";var Kb=gl({key:"Enter"});return Zb?"提交 ("+Kb+")":"继续 ("+Kb+")"',
        'return"跳过 ("+Kb+")，全部跳过 ("+Eb+")"',
        '"取消问卷并停止智能体 ("+\nYa+")"',
        '"aria-label":ba?"展开问卷":"折叠问卷"',
        'F.createElement(ZG,{id:fa,place:"top"},ba?"展开问卷":"折叠问卷")',
    ]) {
        assert.ok(code.includes(expected), `missing 2.40.0 localized fragment: ${expected}`);
    }
});

test('2.40.0 Remote/Cloud surface helper rkc/skc avoids mixed Chinese-English', fixture, () => {
    const code = frontend();
    const start = code.indexOf('var rkc=Object.freeze({surface:"远程"');
    assert.ok(start >= 0);
    const end = code.indexOf('var tkc=', start);
    assert.ok(end > start);
    const skc = evaluate('function qkc(a){return typeof a!=="string"?"Remote":(a=a.trim())?a:"Remote"}\n' + code.slice(start, end) + '; skc');
    assert.equal(skc('').surface, '远程');
    assert.equal(skc('').agents, '远程智能体');
    assert.equal(skc('Remote').conversations, '远程会话');
    const cloud = skc('Cloud');
    assert.ok(!cloud.agents.includes('Agents'), `unexpected English tail in ${cloud.agents}`);
});
