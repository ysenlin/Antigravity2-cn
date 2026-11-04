const test = require('node:test');
const assert = require('node:assert/strict');
const { translateDomFixture } = require('./helpers/localization-fixtures');

function countAttributeVisits(node) {
    const original = node.getAttributeNames.bind(node);
    let count = 0;
    node.getAttributeNames = () => { count++; return original(); };
    return () => count;
}

test('generated observer processes repeated roots and overlapping records once in one synchronous batch', () => {
    translateDomFixture({ sourceText: 'opaque payload !', sourceTitle: '', exercise({ target, textNode, dispatch }) {
        const visits = countAttributeVisits(target);
        target.setAttribute('title', 'Read');
        dispatch([
            { type: 'childList', target, addedNodes: [target, target] },
            { type: 'attributes', target, attributeName: 'title' },
            { type: 'characterData', target: textNode },
            { type: 'childList', target, addedNodes: [target] },
        ]);
        assert.equal(target.getAttribute('title'), '已读取');
        assert.equal(visits(), 1);
        target.setAttribute('title', 'Open');
        dispatch([{ type: 'attributes', target, attributeName: 'title' }]);
        assert.equal(target.getAttribute('title'), '打开');
        assert.equal(visits(), 2, 'a new batch must revisit reused nodes');
    } });
});

test('parent-first and child-first mutation roots visit each reached element once', () => {
    for (const childFirst of [false, true]) {
        translateDomFixture({ sourceText: '', sourceTitle: '', exercise({ target, FakeElement, dispatch }) {
            const child = new FakeElement('SPAN', { title: 'Read' });
            child.parentElement = child.parentNode = target;
            target.childNodes = [child];
            const parentVisits = countAttributeVisits(target), childVisits = countAttributeVisits(child);
            dispatch([{ type: 'childList', target, addedNodes: childFirst ? [child, target, child] : [target, child, target] }]);
            assert.equal(child.getAttribute('title'), '已读取');
            assert.equal(parentVisits(), 1);
            assert.equal(childVisits(), 1);
        } });
    }
});

test('duplicate characterData records do not repeat DOM reads for unmatched text', () => {
    translateDomFixture({ sourceText: 'opaque payload !', sourceTitle: '', exercise({ textNode, dispatch }) {
        let reads = 0, value = textNode.nodeValue;
        Object.defineProperty(textNode, 'nodeValue', { get() { reads++; return value; }, set(next) { value = next; } });
        dispatch([{ type: 'characterData', target: textNode }]);
        const singleReads = reads;
        reads = 0;
        dispatch([{ type: 'characterData', target: textNode }, { type: 'characterData', target: textNode }]);
        assert(singleReads > 0);
        assert.equal(reads, singleReads);
        assert.equal(value, 'opaque payload !');
    } });
});

test('shadow traversal participates in the same batch without losing observation', () => {
    translateDomFixture({ shadow: true, sourceText: 'opaque payload !', sourceTitle: '', exercise({ boundary, target, textNode, dispatch, observed }) {
        const visits = countAttributeVisits(target);
        target.setAttribute('title', 'Read');
        dispatch([
            { type: 'childList', target: boundary, addedNodes: [boundary] },
            { type: 'attributes', target, attributeName: 'title' },
            { type: 'characterData', target: textNode },
        ]);
        assert.equal(target.getAttribute('title'), '已读取');
        assert.equal(visits(), 1);
        assert.equal(observed.has(boundary.shadowRoot), true);
    } });
});

test('pruned ancestors do not suppress independently delivered fastpick or user controls', () => {
    translateDomFixture({ fastpick: true, sourceTitle: '', exercise({ boundary, target, textNode, dispatch }) {
        dispatch([{ type: 'childList', target: boundary, addedNodes: [boundary, target] }]);
        assert.equal(textNode.nodeValue, '再显示 3 项...');
    } });
    translateDomFixture({ boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: 'Read', sourceTitle: 'Read',
        exercise({ boundary, target, textNode, FakeElement, dispatch }) {
            const control = new FakeElement('BUTTON', { 'data-no-scroll-jump': 'true', 'data-tooltip-id': 'copy-user-message-test', 'aria-label': 'Copy' });
            control.parentElement = control.parentNode = boundary;
            boundary.childNodes.push(control);
            dispatch([{ type: 'childList', target: boundary, addedNodes: [boundary, target, control] }]);
            assert.equal(control.getAttribute('aria-label'), '复制');
            assert.equal(textNode.nodeValue, 'Read');
            assert.equal(target.getAttribute('title'), 'Read');
        } });
    translateDomFixture({ boundaryAttributes: { 'data-ag-localization-skip': '' }, sourceText: 'Read', sourceTitle: 'Read',
        exercise({ boundary, target, textNode, dispatch }) {
            const visits = countAttributeVisits(target);
            dispatch([{ type: 'childList', target: boundary, addedNodes: [boundary, target] }, { type: 'characterData', target: textNode }]);
            assert.equal(visits(), 0);
            assert.equal(textNode.nodeValue, 'Read');
            assert.equal(target.getAttribute('title'), 'Read');
        } });
});

test('batch state is restored when a mutation iterator throws', () => {
    translateDomFixture({ sourceText: '', sourceTitle: '', exercise({ target, dispatch }) {
        const visits = countAttributeVisits(target);
        const addedNodes = { *[Symbol.iterator]() { yield target; throw new Error('synthetic record failure'); } };
        assert.throws(() => dispatch([{ type: 'childList', target, addedNodes }]), /synthetic record failure/);
        target.setAttribute('title', 'Read');
        dispatch([{ type: 'attributes', target, attributeName: 'title' }]);
        assert.equal(target.getAttribute('title'), '已读取');
        assert.equal(visits(), 2);
    } });
});

test('mixed attribute records retain tooltip and input value/type translation', () => {
    translateDomFixture({ sourceText: '', sourceTitle: '', exercise({ target, FakeElement, dispatch }) {
        const input = new FakeElement('INPUT', { type: 'button', value: 'Read', placeholder: 'Open' });
        input.parentElement = input.parentNode = target;
        target.childNodes = [input];
        target.setAttribute('data-tooltip-content', 'Read');
        const visits = countAttributeVisits(input);
        dispatch([
            { type: 'childList', target, addedNodes: [target] },
            { type: 'attributes', target, attributeName: 'data-tooltip-content' },
            { type: 'attributes', target: input, attributeName: 'value' },
            { type: 'attributes', target: input, attributeName: 'type' },
        ]);
        assert.equal(target.getAttribute('data-tooltip-content'), '已读取');
        assert.equal(input.getAttribute('value'), '已读取');
        assert.equal(input.getAttribute('placeholder'), '打开');
        assert.equal(visits(), 1);
    } });
});
