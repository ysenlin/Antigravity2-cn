const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadDictionary } = require('../lib/dictionary');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { translateTextNode, translateAttribute } = require('./helpers/localization-fixtures');

const groups = {
    'page_settings.08-plugins-remote-control.json': {
        'Ask a question of the live web and get a table back. Keenable SELECT runs many searches, reads the pages and extracts the fields you need in one call. Sign in with a Keenable account.': '向实时网络提问并获取表格结果。Keenable SELECT 可在一次调用中执行多次搜索、阅读网页并提取所需字段。请使用 Keenable 账号登录。',
    },
    'page_settings.02-quota-customizations.json': { 'Delete agent': '删除智能体' },
    'page_settings.05-queued-permissions-appearance.json': {
        Chat: '会话', 'Conversation Steps': '会话步骤',
        'Choose how much detail is shown during a conversation.': '选择会话中显示的详细程度。',
        Verbose: '详细', Font: '字体', 'Chat Width': '会话宽度', Accessibility: '无障碍',
    },
    'page_settings.06-application-browser-access.json': {
        'Change...': '更改...', 'Change…': '更改…', Voice: '语音', 'Voice mode': '语音模式', Microphone: '麦克风',
        'Input device for voice mode and dictation.': '用于语音模式和听写的输入设备。',
        'System default': '系统默认',
        'Search or enter a URL': '搜索或输入 URL',
    },
    'page_settings.07-shortcuts-models.json': {
        Navigation: '导航', 'Layout Controls': '布局控制',
        'Previous Side Panel Tab': '上一个侧面板标签页', 'Next Side Panel Tab': '下一个侧面板标签页',
        'Toggle Side Panel': '切换侧面板', 'Toggle Maximize Side Panel': '切换最大化侧面板',
        'Last 7 days': '最近 7 天',
    },
};

test('screenshot settings fixed UI has one dictionary owner', () => {
    const dictionary = loadDictionary();
    for (const [file, entries] of Object.entries(groups)) {
        const shard = JSON.parse(fs.readFileSync(path.join(__dirname, '../dicts', file), 'utf8'));
        for (const [key, value] of Object.entries(entries)) {
            assert.equal(shard[key], value, `${file}: ${key}`);
            assert.equal(dictionary[key], value, key);
            const owners = fs.readdirSync(path.join(__dirname, '../dicts')).filter(name => name.endsWith('.json'))
                .filter(name => Object.hasOwn(JSON.parse(fs.readFileSync(path.join(__dirname, '../dicts', name), 'utf8')), key));
            assert.deepEqual(owners, [file], `unique owner: ${key}`);
        }
    }
});

test('existing marketplace and quota dictionary text is consumed without changing variables', () => {
    const dictionary = loadDictionary(), context = {};
    vm.runInNewContext(buildFrontendTextSource() + ';globalThis.translate=__agFrontendText2290', context);
    for (const text of ['Marketplace', 'Installed', 'Business', 'Execution', 'Featured', 'Details',
        'Modify permissions for file, terminal, and MCP tools.',
        'Configure link opening and built-in browser preferences.', 'Search shortcuts...',
        'Open File Search', 'Add to Chat/Quote', 'Strong', 'Default Light', 'Default Dark',
        'Gemini Models', 'Claude and GPT models', 'Weekly Limit Remaining', 'Five Hour Limit Remaining',
        'Gemini 4 Argon Weekly Limit',
        'You can upgrade to a Google AI Ultra plan to receive higher rate limits.']) {
        assert.ok(dictionary[text], text);
        assert.equal(context.translate(text), dictionary[text], text);
        assert.equal(translateTextNode(text), dictionary[text], text);
    }
    assert.equal(context.translate('See 23 more'), '再显示 23 项');
    assert.equal(context.translate('See 8 more'), '再显示 8 项');
    assert.equal(context.translate('See x more'), 'See x more');
});

test('actual generated DOM and frontend pure consumers share settings dictionary', () => {
    const context = {};
    vm.runInNewContext(buildFrontendTextSource() + ';globalThis.translate=__agFrontendText2290', context);
    for (const [before, after] of Object.values(groups).flatMap(entries => Object.entries(entries))) {
        assert.equal(context.translate(before), after, `native helper: ${before}`);
        assert.equal(translateTextNode(before), after, `DOM text: ${before}`);
        assert.equal(translateAttribute(before, 'aria-label'), after, `DOM attribute: ${before}`);
    }
    for (const opaque of ['Custom microphone 2', 'device-id:Default Light', 'Google Sans',
        'auxPane.selectPreviousTab', 'Ctrl+Shift+P', 'My Marketplace description',
        'Gemini Unannounced Model', 'https://policies.google.com/privacy']) {
        assert.equal(context.translate(opaque), opaque);
        assert.equal(translateTextNode(opaque), opaque);
    }
});

test('project action accessibility labels reuse existing exact and case-insensitive dictionary keys', () => {
    const context = {};
    vm.runInNewContext(buildFrontendTextSource() + ';globalThis.translate=__agFrontendText2290', context);
    for (const [before, after] of [
        ['Create New Project', '创建新项目'], ['Create new project', '创建新项目'],
        ['CREATE NEW PROJECT', '创建新项目'], ['Project options', '项目选项'], ['Project Options', '项目选项'],
    ]) {
        assert.equal(context.translate(before), after, before);
        assert.equal(translateAttribute(before), after, before);
    }
    for (const opaque of ['Create New CustomNoun', 'CustomNoun options', 'project.options.id']) {
        assert.equal(context.translate(opaque), opaque);
        assert.equal(translateAttribute(opaque), opaque);
    }
});

const coverageDir = path.join(__dirname, '../scratch/upgrade-2.29.0-2026-11-04/source-coverage');
test('feedback proposal changes actual display consumers while retaining submitted category values', {
    skip: !fs.existsSync(path.join(coverageDir, 'component-main.js')),
}, () => {
    const source = fs.readFileSync(path.join(coverageDir, 'component-main.js'), 'utf8');
    const { proposals } = JSON.parse(fs.readFileSync(path.join(coverageDir, 'screenshot-settings-market-replacements.json'), 'utf8'));
    const span = proposals.find(item => item.owner === 'feedback category visible span');
    const placeholder = proposals.find(item => item.owner === 'feedback description placeholder');
    const table = source.match(/const Iub=(\{[^;]+?\}),Jub=/)[1];
    const placeholders = source.match(/,Kub=(\{[^;]+?\}),Lub=/)[1];
    const context = { A: { createElement: (tag, props, ...children) => ({ tag, props, children }) } };
    vm.runInNewContext(buildFrontendTextSource() + ';globalThis.translate=__agFrontendText2290;' +
        `globalThis.Iub=${table};globalThis.Kub=${placeholders};globalThis.p="bug-report";`, context);
    const dictionary = loadDictionary();
    for (const [key, value] of Object.entries(context.Iub)) {
        context.T = key;
        assert.equal(vm.runInNewContext(span.before, context).children[0], value, 'unpatched source reproduces English');
        assert.equal(vm.runInNewContext(span.after, context).children[0], dictionary[value]);
        assert.equal(context.Iub[key], value, 'payload table unchanged');
    }
    assert.equal(context.translate(context.Kub['bug-report']), dictionary['Describe the bug you encountered...']);
    let patched = source;
    for (const rule of [span, placeholder]) {
        assert.equal(patched.split(rule.before).length - 1, 1);
        patched = patched.replace(rule.before, rule.after);
    }
    const submitField = 'T.push({key:"feedbackType",value:Iub[p],type:1})';
    assert.ok(source.includes(submitField));
    assert.ok(patched.includes(submitField));
    assert.ok(patched.includes(`const Iub=${table},Jub=`));
    assert.ok(patched.includes('name:"feedbackType",value:T,checked:p==='));
});
