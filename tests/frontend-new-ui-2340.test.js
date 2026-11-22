const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const { translateTextNode, translateAttribute } = require('./helpers/localization-fixtures');

const officialPath = process.env.AG_FRONTEND_2340_SOURCE;

function readFrontend() {
    return patchFrontendSource2290(fs.readFileSync(officialPath, 'utf8'));
}

function between(source, start, end) {
    const from = source.indexOf(start);
    assert.ok(from >= 0, start);
    const to = source.indexOf(end, from + start.length);
    assert.ok(to > from, end);
    return source.slice(from, to);
}

test('2.34.0 sidebar filter options display Chinese and keep stored values',
    { skip: !officialPath }, () => {
        const source = readFrontend();
        const options = between(source, 'const pkd=', 'function skd(');
        const chooser = between(source, 'function lkd(', 'function mkd(');
        const E = { createElement: (type, props, ...children) => ({ type, props, children }) };
        const context = { E, wW: 'menu', xW: 'trigger', BI: 'button', Ew: 'icon',
            yW: 'popup', BW: 'radio-group', CW: 'option' };
        vm.runInNewContext(buildFrontendTextSource() + options + chooser + `
            globalThis.filters = pkd;
            globalThis.sort = qkd;
            globalThis.chooser = lkd;
        `, context);
        const toJSON = value => JSON.parse(JSON.stringify(value));
        assert.deepEqual(toJSON(context.filters), [
            { value: 'any', label: '不限时间' }, { value: 7, label: '7 天' },
            { value: 14, label: '14 天' }, { value: 21, label: '21 天' },
        ]);
        assert.equal(context.sort.find(option => option.value === 'custom').label, '手动排序');
        let selected;
        const tree = context.chooser({
            value: 'custom', options: context.sort, onChange: value => { selected = value; },
            ariaLabel: '排序方式', testId: 'sort',
        });
        const button = tree.children[0].children[0];
        const radio = tree.children[1].children[0];
        assert.equal(button.children[0], '手动排序');
        radio.props.onValueChange('last_user_prompt');
        assert.equal(selected, 'last_user_prompt');
    });

test('2.34.0 permission scope button renders approved labels without changing enum identity',
    { skip: !officialPath }, () => {
        const source = readFrontend();
        const scopes = { ONCE: 1, CONVERSATION: 2, PROJECT: 3, WORKSPACE: 4, GLOBAL: 5 };
        const format = vm.runInNewContext(buildFrontendTextSource()
            + between(source, 'function hVc(', 'var iVc=') + '\nhVc;',
        { K: { PermissionScope: scopes } });
        assert.equal(format(scopes.ONCE), '允许一次');
        assert.equal(format(scopes.CONVERSATION), '在此会话中允许');
        assert.equal(format(scopes.PROJECT), '在项目中允许');
        assert.equal(format(scopes.WORKSPACE), '在工作区中允许');
        assert.equal(format(scopes.GLOBAL), '始终允许');
        assert.equal(format(0), '允许一次');
    });

test('2.34.0 permission prompts preserve raw command, target, domain and warning details', () => {
    const native = vm.runInNewContext(buildFrontendTextSource() + '__agFrontendText2290;');
    for (const [original, expected] of [
        ["Yes, save rule for 'git  -C /Repo/Release Folder status' in this conversation",
            "是，在此会话中为 'git  -C /Repo/Release Folder status' 保存规则"],
        ["Yes, save rule for 'Tool.Fn(“Text”)' globally", "是，为 'Tool.Fn(“Text”)' 保存全局规则"],
        ["Yes, and always allow 'C:\\Work Folder\\Tool.cmd' in this conversation",
            "是，且在此会话中始终允许运行 'C:\\Work Folder\\Tool.cmd'"],
        ['Yes, allow downloads from ASSET.Example for this run', '是，允许本次从 ASSET.Example 下载'],
        ['Yes, allow downloads from ASSET.Example in this conversation', '是，允许在此会话中从 ASSET.Example 下载'],
        ['Yes, always allow downloads from ASSET.Example', '是，始终允许从 ASSET.Example 下载'],
        ['Yes, allow https://Host.Example/SomePath in this conversation', '是，允许在此会话中访问 https://Host.Example/SomePath'],
        ['Yes, always allow https://Host.Example/SomePath', '是，始终允许访问 https://Host.Example/SomePath'],
        ['Conflicts with your configured Ask permission: RUNTIME_POLICY  /Repo/Work',
            '与已配置的“询问”权限冲突：RUNTIME_POLICY  /Repo/Work'],
        ['Requires manual confirmation: Policy  V2', '需要手动确认：Policy  V2'],
        ['Yes, allow this change after it has been reviewed.', 'Yes, allow this change after it has been reviewed.'],
        ["Yes, save rule for 'git  status' in a separate conversation", "Yes, save rule for 'git  status' in a separate conversation"],
        ['Yes, always allow this proposal to proceed after review', 'Yes, always allow this proposal to proceed after review'],
    ]) {
        assert.equal(native(original), expected, original);
        assert.equal(translateTextNode(original), expected, original);
        assert.equal(translateAttribute(original), expected, original);
    }
});

test('2.34.0 macOS permission guide preserves app names and opens the selected system pane',
    { skip: !officialPath }, () => {
        const source = readFrontend();
        const E = {
            Fragment: 'fragment',
            createElement: (type, props, ...children) => ({ type, props, children }),
        };
        const context = { E, BI: 'button' };
        vm.runInNewContext(buildFrontendTextSource() + between(source, 'const usc=', 'function Bsc(')
            + '\nglobalThis.permission = xsc; globalThis.guide = Asc;', context);
        let opened;
        const state = { pane: 'screenRecording', label: '屏幕录制', state: 'missing', longOpen: true,
            onOpen: pane => { opened = pane; } };
        const row = context.permission(state);
        const button = row.children[1];
        assert.equal(button.props['aria-label'], '打开屏幕录制设置');
        assert.equal(button.children[0], '打开系统设置 ↗');
        button.props.onClick();
        assert.equal(opened, 'screenRecording');
        assert.equal(row.children[0].children[1].props['data-state'], 'missing');
        assert.equal(row.children[0].children[1].children[0], '未授权');

        const textOf = node => typeof node === 'string' ? node : node?.children?.map(textOf).join('') ?? '';
        const appName = 'Acme  Studio';
        const shown = textOf(context.guide({}, { guide: 'shown', appName }, 'fallback', true));
        assert.match(shown, /^在系统设置中启用 Acme {2}Studio。/);
        assert.match(shown, /已启用？请选择 Acme {2}Studio/);
        const hidden = textOf(context.guide({}, { appName }, 'fallback', false));
        assert.match(hidden, /^在系统设置中点按 \+，选择 Acme {2}Studio，然后将其启用。$/);
        assert.equal(context.guide({ accessibility: 'missing', screenRecording: 'missing' }, null, 'AGY', false),
            'AGY 需要辅助功能和屏幕录制权限才能使用你的电脑。');
    });
