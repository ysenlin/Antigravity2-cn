const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { readEmbeddedMainJs } = require('../lib/tool-card-archive');
const manifest = require('../lib/frontend-rules-2360.json');

const officialPath = process.env.AG_FRONTEND_2360_SOURCE;
const ownerPath = process.env.AG_DARWIN_2360_BINARY || process.env.AG_WINDOWS_2360_BINARY;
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

const F = {
    createElement: (type, props, ...children) => ({ type, props, children }),
};

function walk(node) {
    if (Array.isArray(node)) return node.flatMap(walk);
    if (node == null) return [];
    return [node, ...(node.children ?? []).flatMap(walk)];
}

test('2.36.0 the floating composer splits either language at the visible prefix', fixture, () => {
    const transition = snippet('P=J.textContent??"";I=X?P:A.placeholderText;', '{let va=');
    const animate = evaluate(`
        (text, draft, expanded) => {
            const A = { placeholderText: text }, J = { textContent: text }, L = draft, X = expanded;
            let P, I, O;
            ${transition} {
                return [O, I];
            }
            return null;
        }
    `);
    assert.deepEqual(Array.from(animate('Ask anything, @ to mention', false, true)), ['询问任何问题', ', @ to mention']);
    assert.deepEqual(Array.from(animate('询问任何问题，输入 @ 提及', false, false)), ['询问任何问题', '，输入 @ 提及']);
    assert.equal(animate('询问任何问题，后面是草稿', true, true), null);
    assert.equal(animate('Another prompt', false, false), null);
});

test('2.36.0 account verification and model locks retain URLs and action parameters', fixture, () => {
    const globals = { F, ZK: 'button', iz: 'icon', MQ: 'group', NQ: 'heading', FQ: 'model', D5: 'badge', hp: 'sr-only' };
    const verify = evaluate(snippet('var ynd=({productName:', ';var znd=') + ';ynd', globals);
    const verificationUrl = 'https://accounts.google.com/example';
    let retried = false;
    const account = walk(verify({
        productName: 'Antigravity', verificationUrl, onRetryAuth: () => { retried = true; },
    }));
    assert.ok(account.includes('完成账号验证后即可使用 Antigravity'));
    assert.ok(account.some(node => node.type === 'a' && node.props.href === verificationUrl && node.children.includes('验证')));
    assert.ok(account.some(node => node.type === 'a' && node.props.href === 'https://antigravity.google/docs/faq'));
    account.find(node => node.type === 'button' && node.children.includes('重新登录')).props.onClick();
    assert.equal(retried, true);

    const models = evaluate(snippet('function Bjd(a)', ';var Djd=') + ';Cjd', globals);
    const actions = [];
    const options = walk(models({
        planLocked: [{ label: 'Gemini 4 Carbon', modelId: 'g4-carbon' }],
        upgrade: { accessText: '升级订阅后可用', openUpgrade: (...args) => { actions.push(args); } },
    }));
    assert.ok(options.includes('您的订阅方案不支持'));
    assert.ok(options.includes('Gemini 4 Carbon'));
    const item = options.find(node => node.props?.['data-testid'] === 'model-selector-plan-locked-item');
    assert.equal(item.props['data-model-label'], 'Gemini 4 Carbon');
    item.props.onClick();
    options.find(node => node.props?.['data-testid'] === 'model-selector-upgrade-for-access').props.onClick();
    assert.deepEqual(actions, [['plan_locked_model', 'g4-carbon'], ['upgrade_for_access']]);
});

test('2.36.0 Feeds count, organization alert and update labels render through their consumers', fixture, () => {
    let count = 3;
    const feed = evaluate(snippet('function ZAd()', ';function $Ad()') + ';ZAd', { F, Bl: () => count, YAd: null, rL: 'count' });
    const node = feed();
    assert.equal(node.props.title, '3 项需要您处理');
    assert.equal(node.children[0].props.ariaLabel, node.props.title);
    count = 0;
    assert.equal(feed(), null);

    const branch = snippet('case "prepaidBalanceExhausted":return', ';case "verificationRequired":');
    const alert = evaluate('(c) => { switch ("prepaidBalanceExhausted") { ' + branch + '; } }')('sample-alert');
    assert.equal(alert.id, 'sample-alert');
    assert.equal(alert.title, '组织预付余额已用完');
    assert.equal(alert.message, '您的组织已用完 Antigravity 余额。管理员充值前将暂停提示词生成。');
    assert.equal(alert.dismissible, false);

    const code = frontend();
    const pill = code.indexOf(';m=wj("update-nudge update-nudge-pill');
    const label = code.lastIndexOf('H=t?', pill);
    assert.ok(label >= 0 && pill > label);
    const update = evaluate('t => (' + code.slice(label + 'H='.length, pill) + ')');
    assert.equal(update(false), '有可用更新');
    assert.equal(update(true), '正在更新…');
    const consumers = code.slice(pill, code.indexOf('function fud()', pill));
    assert.match(consumers, /"aria-label":H/);
    assert.match(consumers, /delayShow:300,place:"bottom"\},H\)/);
});

test('2.36.0 remote project selector localizes New Remote Project and GitHub repository search placeholder', fixture, () => {
    const code = frontend();
    const block = snippet('title:"GitHub 仓库",icon:"cloud"', 'title:"从远程克隆"');
    assert.ok(block.includes('testId:"project-selector-github-repos-search",placeholder:"搜索仓库…"'));
    assert.ok(block.includes('"新建远程项目"'));
    assert.ok(!block.includes('Search Repositories'));
    assert.ok(!block.includes('New Remote Project'));

    const menuTooltip = snippet('const Mfd=a=>a.isCloudEnabled?', ':Ffd(a);');
    assert.ok(menuTooltip.includes('tooltipText:"在此计算机或远程创建项目。"'));
    assert.ok(!menuTooltip.includes('Create a project on this computer or remotely.'));

    const modalTabs = snippet('const Ryd=[{value:"local",', '];');
    assert.ok(modalTabs.includes('label:"此计算机"'));
    assert.ok(!modalTabs.includes('label:"This Computer"'));

    assert.ok(code.includes('R=Vyd[c]??"创建项目"'));
    assert.ok(!code.includes('R=Vyd[c]??"Create Project"'));
});

test('2.36.0 search placeholders, SSH machine switcher, paused overlay and credential save buttons are localized', fixture, () => {
    const code = frontend();
    for (const expected of [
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
        'tooltipText:"从一个或多个文件夹创建新项目。"',
        'heading:"切换到"',
        'heading:"远程控制实例"',
        'heading:"此会话的环境已暂停"',
        '"您的远程设置":"您的此计算机设置"',
        'confirmLabel:"保存"',
    ]) {
        assert.ok(code.includes(expected), `missing localized fragment: ${expected}`);
    }
    for (const stale of [
        'placeholder:"Enter a URL (e.g. http://localhost:8080)"',
        'placeholder:"Search file contents..."',
        'placeholder:"Filter files..."',
        'placeholder:"Filter rows..."',
        'placeholder:"Filter resources..."',
        'placeholder:"Search filters\\u2026"',
        'placeholder:"Search branches"',
        'placeholder:"Search connectors"',
        'placeholder:"Paste code"',
        'tooltipText:"Create a new project from one or more folders."',
        'heading:"Switch To"',
        'heading:"Remote Control Instances"',
        'heading:"This chat\'s environment is paused"',
        '"Your Remote setting":"Your This Computer setting"',
        'confirmLabel:"Save"',
    ]) {
        assert.ok(!code.includes(stale), `untranslated fragment remains: ${stale}`);
    }
});
