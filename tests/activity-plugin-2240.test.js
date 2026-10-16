const test = require('node:test');
const {
    assert, translateTextNode, translateAttribute, translateNotification,
    translateSplitTextNodes, translateDomFixture,
} = require('./helpers/localization-fixtures');

const ACTIVITIES = [
    ['Viewing fetched skills content', '正在查看 已获取的技能内容'],
    ['Creating bundle finder script', '正在创建 资源包定位脚本'],
    ['Decompressing and searching cached bundle', '正在解压 并搜索缓存的资源包'],
    ['Listing Antigravity dirs', '正在列出 Antigravity 目录'],
    ['Checking network cache', '正在检查 网络缓存'],
    ['Running network cache inspection', '正在运行 网络缓存检查'],
    ['Running find big files', '正在运行 大文件查找'],
];

function checkSurfaces(source, expected = source) {
    assert.equal(translateTextNode(source), expected, 'text: ' + source);
    assert.equal(translateAttribute(source), expected, 'attribute: ' + source);
    assert.deepEqual(translateNotification(source, source), { title: expected, body: expected });
}

test('2.24 screenshot activities translate as complete labels and split fragments', () => {
    for (const [source, expected] of ACTIVITIES) {
        checkSurfaces(source, expected);
        checkSurfaces(source + ' ›', expected + ' ›');
        checkSurfaces(source + ' completed ›', expected.replace(/^正在/, '') + ' 已完成 ›');
        const split = source.indexOf(' '), translatedSplit = expected.indexOf(' ');
        assert.deepEqual(translateSplitTextNodes([source.slice(0, split + 1), source.slice(split + 1)], 1),
            [expected.slice(0, translatedSplit + 1), expected.slice(translatedSplit + 1)]);
        assert.equal(translateDomFixture({ targetTag: 'CODE', sourceText: source }).text, source);
        assert.equal(translateDomFixture({ boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: source }).text, source);
    }
    for (const [source, expected] of [
        ['View fetched skills content', '查看 已获取的技能内容'],
        ['Viewed fetched skills content', '已查看 已获取的技能内容'],
        ['Created bundle finder script', '已创建 资源包定位脚本'],
        ['Decompressed and searched cached bundle', '已解压 并搜索缓存的资源包'],
        ['Listed Antigravity dirs', '已列出 Antigravity 目录'],
        ['Listing ToolAPI_v2 directories', '正在列出 ToolAPI_v2 目录'],
        ['Checked network cache', '已检查 网络缓存'],
        ['Ran network cache inspection', '已运行 网络缓存检查'],
        ['Run find big files', '运行 大文件查找'],
    ]) checkSurfaces(source, expected);
});

test('short unknown activity prose stays whole and split nodes recover after description-only updates', () => {
    for (const source of ['Running custom runner', 'Checking private records', 'Viewing new content',
        'Creating custom runner', 'Listing local caches', 'Analyzing local cache']) {
        checkSurfaces(source);
        checkSurfaces(source + ' ›');
        const split = source.indexOf(' ');
        assert.deepEqual(translateSplitTextNodes([source.slice(0, split + 1), source.slice(split + 1)]),
            [source.slice(0, split + 1), source.slice(split + 1)]);
    }
    checkSurfaces('Found custom records');
    for (const source of ['Running node  --test "A  B"', 'Checking C:\\My  App\\cache', 'Viewing src/cache.js',
        'Running workspace-inspector', 'Searching ReportsAPI  query']) {
        const verb = source.slice(0, source.indexOf(' '));
        const verbs = { Running: '正在运行', Checking: '正在检查', Viewing: '正在查看', Searching: '正在搜索' };
        checkSurfaces(source, verbs[verb] + source.slice(verb.length));
    }
    translateDomFixture({ exercise({ target, textNode, FakeElement, dispatch }) {
        textNode.nodeValue = 'Viewing ';
        const details = { nodeType: 3, nodeValue: 'fetched skills content', parentElement: target, parentNode: target };
        const icon = new FakeElement('SVG');
        icon.parentElement = icon.parentNode = target;
        target.childNodes.push(details, icon);
        dispatch([{ type: 'childList', target, addedNodes: [textNode, details, icon] }]);
        assert.equal(target.textContent, ACTIVITIES[0][1]);
        details.nodeValue = 'new content';
        dispatch([{ type: 'characterData', target: details }]);
        assert.equal(target.textContent, 'Viewing new content');
        details.nodeValue = 'fetched skills content';
        dispatch([{ type: 'characterData', target: details }]);
        assert.equal(target.textContent, ACTIVITIES[0][1]);
        assert.equal(target.childNodes.at(-1), icon);
    } });
});

test('catalog plugin addition states preserve every known plugin name and reject unknown labels', () => {
    const names = Object.keys(require('../dicts/page_settings.02-quota-customizations.json'))
        .filter(key => key.startsWith('Install ') && !/^Install Plugin$/i.test(key))
        .map(key => key.slice(8));
    assert.ok(names.includes('Google Developer Knowledge'));
    assert.ok(names.includes('Google Cloud Developer'));
    for (const name of names) for (const [action, translated] of [
        ['Add', '添加'], ['Adding...', '正在添加...'], ['Added', '已添加'],
    ]) checkSurfaces(action + ' ' + name, translated + ' ' + name);
    checkSurfaces('  Adding… Google  Cloud Developer  ', '  正在添加… Google  Cloud Developer  ');
    for (const source of ['Add UnlistedPlugin', 'Adding... MyPlugin', 'Added Google Cloud Developer with errors',
        'Add Google Developer Knowledge; gcloud projects list']) checkSurfaces(source);
    for (const shadow of [false, true]) translateDomFixture({ shadow, exercise({ target, FakeElement, dispatch }) {
        const button = new FakeElement('BUTTON', { 'aria-label': 'Add Google Cloud Developer', 'data-plugin-id': 'google-cloud-developer' });
        button.parentElement = button.parentNode = target;
        target.childNodes.push(button);
        dispatch([{ type: 'childList', target, addedNodes: [button] }]);
        for (const [source, expected] of [['Adding... Google Cloud Developer', '正在添加... Google Cloud Developer'],
            ['Added Google Cloud Developer', '已添加 Google Cloud Developer']]) {
            button.setAttribute('aria-label', source);
            dispatch([{ type: 'attributes', target: button, attributeName: 'aria-label' }]);
            assert.equal(button.getAttribute('aria-label'), expected);
            dispatch([{ type: 'attributes', target: button, attributeName: 'aria-label' }]);
            assert.equal(button.getAttribute('aria-label'), expected);
        }
        assert.equal(button.getAttribute('data-plugin-id'), 'google-cloud-developer');
    } });
});

test('plugin bundle add/remove success and failure messages retain counts and bundle names', () => {
    for (const [source, expected] of [
        ['Added 1 plugin from Google Cloud Developer.', '已从 Google Cloud Developer 添加 1 个插件。'],
        ['Removed 3 plugins from Workspace Tools.', '已从 Workspace Tools 移除 3 个插件。'],
        ["Couldn't add 2 plugins from API  Tools_v2.", '无法从 API  Tools_v2 添加 2 个插件。'],
        ["Couldn't remove 1 plugin from Dev/Test.", '无法从 Dev/Test 移除 1 个插件。'],
    ]) checkSurfaces(source, expected);
    for (const source of ['Added several plugins from Workspace Tools.', 'Removed 3 skills from Workspace Tools.',
        "Couldn't upgrade 2 plugins from API Tools.", 'Added 1 plugin from Workspace Tools. Retry later.']) checkSurfaces(source);
});
