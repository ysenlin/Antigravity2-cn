const assert = require('node:assert/strict');
const vm = require('node:vm');
const { getToolCardSourceReplacements } = require('../../lib/tool-card-source');
const { translateDomFixture } = require('./localization-fixtures');

function patchExcerpt(excerpt) {
    let result = excerpt;
    for (const [before, after] of getToolCardSourceReplacements()) {
        if (!excerpt.includes(before)) continue;
        assert.equal(excerpt.split(before).length - 1, 1);
        result = result.replace(before, () => after);
    }
    return result;
}

function runtime(code, overrides = {}) {
    const A = {
        createElement: (type, props, ...children) => ({ type, props: { ...props, children: children.flat(Infinity) } }),
        Fragment: 'fragment', useState: value => [value, () => {}], useCallback: fn => fn, useEffect: () => {},
        useId: () => 'fixture-id', useMemo: fn => fn(), useRef: value => ({ current: value }), useContext: () => undefined,
    };
    const context = { A, aZ: () => () => true, QY: status => status === 'RUNNING',
        J: { CortexStepStatus: Object.fromEntries(['WAITING', 'RUNNING', 'CANCELED', 'ERROR', 'DONE'].map(x => [x, x])), SearchWebType: { IMAGE: 'IMAGE' } },
        Hi: (...parts) => parts.join(' '), vZ: ({ text }) => text,
        bC: () => ({ stepHandler: {}, customLinks: { docs: 'https://example.invalid/docs' }, renderers: { runCommand: { outputDisplay: () => null, commandLineDisplay: () => null } } }),
        oq: () => ({}), jg: value => !value?.trim(), wE: () => ({ openUrlInSystemBrowser() {}, openUrlInAgyBrowser() {} }),
        GZ: () => ({}), URL, console, tNb: { Known: { displayName: 'Read', isNewModel: true } },
        gD: value => value, cD: uri => ({ kind: uri === 'task.md' ? 8 : 0 }), uZ: () => false,
    };
    for (const [, name] of code.matchAll(/A\.createElement\((\w+)[,)]/g)) {
        if (!(name in context)) context[name] = name;
    }
    for (const [, name] of code.matchAll(/icon:(\w+),/g)) if (!(name in context)) context[name] = name;
    Object.assign(context, overrides);
    vm.runInNewContext(code + ';globalThis.result={registry:toolCardRegistry,title:typeof wZ==="undefined"?null:wZ,markdownHeader:typeof dGb==="undefined"?null:dGb,untouched:typeof untouched==="undefined"?null:untouched};', context);
    return context.result;
}

function expand(element) {
    if (element == null || element === false) return null;
    if (typeof element !== 'object') return element;
    if (typeof element.type === 'function') return expand(element.type(element.props));
    return { ...element, props: { ...element.props, children: element.props.children.map(expand) } };
}

function walk(element, visit) {
    if (!element || typeof element !== 'object') return;
    visit(element);
    for (const child of element.props.children) walk(child, visit);
}
function text(element) {
    return element == null ? '' : typeof element !== 'object' ? String(element) : element.props.children.map(text).join('');
}

function assertDomDoesNotRewrite(tree) {
    translateDomFixture({ sourceText: '', sourceTitle: '', exercise({ target, FakeElement, dispatch }) {
        let writes = 0;
        function build(value, parent) {
            if (value == null) return null;
            if (typeof value !== 'object') {
                let stored = String(value);
                return { nodeType: 3, parentElement: parent, parentNode: parent,
                    get nodeValue() { return stored; }, set nodeValue(next) { if (next !== stored) writes++; stored = next; } };
            }
            const attrs = Object.fromEntries(Object.entries(value.props).filter(([key, val]) => key !== 'children' && typeof val === 'string'));
            const node = new FakeElement(String(value.type).toUpperCase(), attrs);
            const setAttribute = node.setAttribute.bind(node);
            node.setAttribute = (key, val) => { if (node.getAttribute(key) !== val) writes++; setAttribute(key, val); };
            node.parentElement = node.parentNode = parent;
            node.childNodes = value.props.children.map(child => build(child, node)).filter(Boolean);
            return node;
        }
        const root = build(tree, target);
        target.childNodes = [root];
        dispatch([{ type: 'childList', target, addedNodes: [root] }]);
        assert.equal(root.textContent, text(tree));
        assert.equal(writes, 0, 'DOM fallback must not rewrite controlled UI or raw payload');
    } });
}

module.exports = { patchExcerpt, runtime, expand, text, walk, assertDomDoesNotRewrite };
