const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { getBrowserToolCardReplacements } = require('../lib/tool-card-browser');

const pairs = getBrowserToolCardReplacements();
const render = (anchor, context) => {
    const pair = pairs.find(([original]) => original.includes(anchor));
    assert.ok(pair, anchor);
    return vm.runInNewContext('A.createElement' + pair[1], {
        A: { createElement: (_type, props) => props }, wZ: 'title', QY: value => value, ...context,
    });
};

test('browser labels preserve arbitrary element descriptions and the official explanation in both states', () => {
    const description = 'Read  "Running"  D:\\中文 路径\\Read';
    for (const running of [true, false]) {
        const props = render('element "', { a: { description }, b: running });
        assert.equal(props.content, (running ? '正在点击元素' : '已点击元素') + '“' + description + '”');
        const screenshot = render('f.replace(/^Captured/', { f: description, g: running });
        assert.equal(screenshot.content, description);
        const action = render('d.replace(/^Clicked/', { d: 'Clicked raw Target', f: running });
        assert.equal(action.content, running ? 'Clicking raw Target' : 'Clicked raw Target');
        assert.equal(render('d.replace(/^Clicked/', { d: '', f: running }).content, running ? '正在浏览器中点击' : '已在浏览器中点击');
        assert.equal(props.__agToolCard, 1);
    }
});

test('nested browser controls retain click handlers and tooltip text is translated independently', () => {
    const before = 'A.createElement("span",null,QY(b)?"Extracting DOM elements":"Extracted DOM elements")';
    const pair = pairs.find(([source]) => source.includes(before));
    assert.ok(pair);
    assert.match(pair[1], /正在提取 DOM 元素/);
    assert.doesNotMatch(pair[1], /onClick|data-ag-localization-skip/);
    assert.ok(pairs.some(([s, t]) => s.includes('"Open extracted DOM in editor"') && t.includes('在编辑器中打开提取的 DOM')));
});
test('browser page title and URL leaves stay raw while page actions remain interactive', () => {
    const pair = pairs.find(([source]) => source.includes('a.pageTitle||a.url'));
    assert.ok(pair);
    const page = {pageTitle:'Run', url:'https://example.invalid/Read'};
    const result = vm.runInNewContext(pair[1], {a:page, A:{createElement:(tag, props, value)=>({tag,props,value})}});
    assert.equal(result.value, 'Run');
    assert.equal(result.props['data-ag-localization-skip'], '');
    assert.ok(pairs.some(([s,t])=>s.includes('title:"Mention Page"') && t.includes('title:"引用页面"')));
});
