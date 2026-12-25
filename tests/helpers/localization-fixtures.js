const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const { loadDictionary } = require('../../lib/dictionary');
const dictionary = loadDictionary();

const TEST_DOM_DRIVER = `
    const observer = new MutationObserver(mutations => {
        withLocalizationTraversalBatch(() => {
            for (const m of mutations) {
                if (m.type === 'childList') {
                    for (const n of m.addedNodes) translateNode(n);
                } else if (m.type === 'characterData') {
                    translateNode(m.target);
                } else if (m.type === 'attributes') {
                    if (isTranslatableAttribute(m.attributeName)
                        || m.attributeName === 'value' || m.attributeName === 'type') translateNode(m.target);
                }
            }
        });
    });
    const obsOpts = { childList: true, subtree: true, characterData: true, attributes: true };
    const startEngine = () => {
        const target = document.body || document.documentElement;
        if (target) {
            try {
                observer.observe(target, obsOpts);
                withLocalizationTraversalBatch(() => translateNode(target));
            } catch (e) {}
        }
    };
    const origAttachShadow = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function() {
        const sr = origAttachShadow.apply(this, arguments);
        try { observer.observe(sr, obsOpts); } catch(e) {}
        return sr;
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startEngine);
    else startEngine();
    window.addEventListener('load', startEngine);
`;

function generateLocalizationScript() {
    return require('../../lib/renderer').generateLegacyDomScript().replace('})();', () => `${TEST_DOM_DRIVER}})();`);
}

function loadConversationTitlePatch() {
    return require('../../lib/title-prompt');
}

function loadInstallerCleaners() {
    return {
        ...require('../../lib/constants'),
        ...require('../../lib/injections'),
    };
}

function loadGovernanceControls() {
    return {
        ...require('../../lib/constants'),
        ...require('../../lib/dictionary'),
        ...require('../../lib/injections'),
        validateIsolatedCopyMode: require('../../localization_engine.js').validateIsolatedCopyMode,
        ...require('../../lib/processes'),
    };
}

function translateTextNode(sourceText) {
    const textNode = {
        nodeType: 3,
        nodeValue: sourceText,
        parentElement: null,
    };
    class FakeElement {
        attachShadow() {
            return { nodeType: 1, childNodes: [] };
        }
    }
    const body = Object.assign(new FakeElement(), {
        nodeType: 1,
        tagName: 'BODY',
        className: '',
        childNodes: [textNode],
        parentElement: null,
        parentNode: null,
        shadowRoot: null,
        getAttribute: () => null,
    });
    textNode.parentElement = body;

    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        Element: FakeElement,
        MutationObserver: class {
            observe() {}
        },
        document: {
            body,
            documentElement: body,
            readyState: 'complete',
            addEventListener() {},
        },
        window: {
            addEventListener() {},
        },
        console,
        setTimeout: () => 0,
        require,
    });

    return textNode.nodeValue;
}

function translateSplitTextNodes(sourceTexts, emphasizedIndex = -1) {
    class FakeElement {
        constructor() {
            this.nodeType = 1;
            this.tagName = 'DIV';
            this.className = '';
            this.childNodes = [];
            this.parentElement = null;
            this.parentNode = null;
            this.shadowRoot = null;
        }

        getAttribute() { return null; }
        setAttribute() {}
        attachShadow() { return this.shadowRoot; }
        get textContent() { return this.childNodes.map(node => node.nodeType === 3 ? node.nodeValue : node.textContent).join(''); }
    }

    const body = new FakeElement();
    body.tagName = 'BODY';
    const textNodes = sourceTexts.map(nodeValue => ({
        nodeType: 3,
        nodeValue,
        parentElement: body,
        parentNode: body,
    }));
    body.childNodes.push(...textNodes.map((node, index) => {
        if (index !== emphasizedIndex) return node;
        const strong = new FakeElement();
        strong.tagName = 'STRONG';
        strong.parentElement = body;
        strong.parentNode = body;
        strong.childNodes.push(node);
        node.parentElement = strong;
        node.parentNode = strong;
        return strong;
    }));

    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        Element: FakeElement,
        MutationObserver: class { observe() {} },
        document: { body, documentElement: body, readyState: 'complete', addEventListener() {} },
        window: { addEventListener() {} },
        console,
        setTimeout: () => 0,
        require,
    });

    return textNodes.map(node => node.nodeValue);
}

function translateAttribute(sourceText) {
    const attributes = new Map([['title', sourceText]]);
    class FakeElement { attachShadow() { return { nodeType: 1, childNodes: [] }; } }
    const element = Object.assign(new FakeElement(), {
        nodeType: 1, tagName: 'DIV', className: '', childNodes: [], parentElement: null,
        parentNode: null, shadowRoot: null,
        getAttribute: name => attributes.get(name) || null,
        setAttribute: (name, value) => attributes.set(name, value),
    });
    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 }, Element: FakeElement,
        MutationObserver: class { observe() {} },
        document: { body: element, documentElement: element, readyState: 'complete', addEventListener() {} },
        window: { addEventListener() {} }, console, setTimeout: () => 0, require,
    });
    return attributes.get('title');
}

function translateNotification(title, body) {
    let captured;
    class FakeNotification {
        constructor(translatedTitle, options) {
            captured = { title: translatedTitle, body: options.body };
        }
    }
    class FakeElement { attachShadow() { return { nodeType: 1, childNodes: [] }; } }
    const root = Object.assign(new FakeElement(), {
        nodeType: 1, tagName: 'BODY', className: '', childNodes: [], parentElement: null,
        parentNode: null, shadowRoot: null, getAttribute: () => null,
    });
    const window = { Notification: FakeNotification, addEventListener() {} };
    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 }, Element: FakeElement,
        MutationObserver: class { observe() {} },
        document: { body: root, documentElement: root, readyState: 'complete', addEventListener() {} },
        window, console, setTimeout: () => 0, require,
    });
    new window.Notification(title, { body });
    return captured;
}

function translateDomFixture({
    boundaryAttributes = {},
    shadow = false,
    directShadowText = false,
    fastpick = false,
    fileTree = false,
    pickerPlaceholder = null,
    siblingText = null,
    targetTag = 'DIV',
    targetAttributes = {},
    sourceText = 'Open Antigravity IDE',
    sourceTitle = 'Open Antigravity IDE',
    inspectObservation = false,
    Notification,
    exercise,
} = {}) {
    let notifyMutations;
    const observed = new Map();

    class FakeElement {
        constructor(tagName, attributes = {}) {
            this.nodeType = 1;
            this.tagName = tagName;
            this.className = attributes.class || attributes.className || '';
            this.childNodes = [];
            this.parentElement = null;
            this.parentNode = null;
            this.shadowRoot = null;
            this.style = {};
            this.attributes = new Map(Object.entries(attributes));
        }

        getAttribute(name) {
            return this.attributes.has(name) ? this.attributes.get(name) : null;
        }

        setAttribute(name, value) {
            this.attributes.set(name, value);
        }

        getAttributeNames() {
            return [...this.attributes.keys()];
        }

        querySelector(selector) {
            const placeholderMatch = selector.match(/^\[placeholder="(.+)"\]$/);
            if (selector === '[aria-label="File path breadcrumbs"]'
                && this.getAttribute('aria-label') === 'File path breadcrumbs') return this;
            if (placeholderMatch && this.getAttribute('placeholder') === placeholderMatch[1]) return this;
            if (selector !== '[aria-label="File path breadcrumbs"]' && !placeholderMatch) return null;
            for (const child of this.childNodes) {
                if (child.nodeType === 1 && typeof child.querySelector === 'function') {
                    const match = child.querySelector(selector);
                    if (match) return match;
                }
            }
            return null;
        }

        attachShadow() {
            this.shadowRoot = { nodeType: 11, host: this, childNodes: [], parentNode: null };
            return this.shadowRoot;
        }

        get textContent() {
            return this.childNodes.map(node => node.nodeType === 3 ? node.nodeValue : node.textContent).join('');
        }

        set textContent(value) {
            if (this.childNodes.length === 1 && this.childNodes[0].nodeType === 3) {
                this.childNodes[0].nodeValue = value;
            }
        }
    }

    const body = new FakeElement('BODY');
    const boundary = new FakeElement(fastpick ? 'CODE' : 'DIV', boundaryAttributes);
    const target = new FakeElement(targetTag, {
        title: sourceTitle,
        ...targetAttributes,
        ...(fastpick ? { id: 'fastpick-show-more-test' } : {}),
    });
    const textNode = {
        nodeType: 3,
        nodeValue: fastpick ? 'Show 3 more...' : sourceText,
        parentElement: target,
        parentNode: target,
    };
    target.childNodes.push(textNode);
    const pickerInput = pickerPlaceholder
        ? new FakeElement('INPUT', { placeholder: pickerPlaceholder })
        : null;

    body.childNodes.push(boundary);
    boundary.parentElement = body;
    boundary.parentNode = body;
    if (shadow) {
        const shadowRoot = {
            nodeType: 11,
            host: boundary,
            childNodes: directShadowText ? [textNode] : [target],
            parentElement: null,
            parentNode: null,
        };
        boundary.shadowRoot = shadowRoot;
        if (directShadowText) {
            textNode.parentElement = null;
            textNode.parentNode = shadowRoot;
        } else {
            target.parentNode = shadowRoot;
        }
    } else if (fileTree) {
        const breadcrumb = new FakeElement('NAV', { 'aria-label': 'File path breadcrumbs' });
        const tree = new FakeElement('DIV', { role: 'tree' });
        for (const child of [breadcrumb, tree]) {
            child.parentElement = boundary;
            child.parentNode = boundary;
        }
        tree.childNodes.push(target);
        target.parentElement = tree;
        target.parentNode = tree;
        boundary.childNodes.push(breadcrumb, tree);
    } else if (pickerInput) {
        for (const child of [target, pickerInput]) {
            child.parentElement = boundary;
            child.parentNode = boundary;
        }
        boundary.childNodes.push(target, pickerInput);
    } else {
        boundary.childNodes.push(target);
        target.parentElement = boundary;
        target.parentNode = boundary;
    }

    if (siblingText !== null) {
        const sibling = new FakeElement('DIV');
        sibling.childNodes.push({ nodeType: 3, nodeValue: siblingText, parentElement: sibling, parentNode: sibling });
        sibling.parentElement = boundary;
        sibling.parentNode = boundary;
        boundary.childNodes.unshift(sibling);
    }

    const window = { Notification, addEventListener() {} };
    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        Element: FakeElement,
        MutationObserver: class {
            constructor(callback) { notifyMutations = callback; }
            observe(target, options) { observed.set(target, options); }
        },
        document: { body, documentElement: body, readyState: 'complete', addEventListener() {} },
        window, console, setTimeout: () => 0, require,
    });

    // Only deliver mutations that the generated observer actually subscribed to.
    // This prevents lifecycle tests from passing with a broken observation setup.
    const dispatch = records => {
        const delivered = records.filter(record => [...observed].some(([root, options]) => {
            if (!options[record.type]) return false;
            if (record.type === 'attributes' && options.attributeFilter
                && !options.attributeFilter.includes(record.attributeName)) return false;
            for (let node = record.target; node; node = options.subtree ? node.parentNode : null) {
                if (node === root) return true;
            }
            return false;
        }));
        if (delivered.length) notifyMutations(delivered);
    };

    if (exercise) exercise({ body, boundary, target, textNode, window, FakeElement, dispatch, observed });

    const initialText = textNode.nodeValue;
    const initialTitle = target.getAttribute('title');
    for (let pass = 0; pass < 2; pass++) {
        notifyMutations([
            ...(directShadowText ? [] : [{ type: 'attributes', target, attributeName: 'title' }]),
            { type: 'characterData', target: textNode },
            ...(fastpick ? [{ type: 'childList', addedNodes: [target] }] : []),
        ]);
    }

    const result = { text: textNode.nodeValue, title: target.getAttribute('title') };
    if (inspectObservation) Object.assign(result, { initialText, initialTitle, shadowObserved: observed.has(boundary.shadowRoot) });
    if (pickerInput) {
        result.placeholder = pickerInput.getAttribute('placeholder');
        result.whiteSpace = target.style.whiteSpace;
    }
    return result;
}

function translateSplitThinkingFixture({ completed = false, separator = ' ', duration = '5s', separateComponent = false, prefixOverride = null } = {}) {
    let notifyMutations;

    class FakeElement {
        constructor(tagName) {
            this.nodeType = 1;
            this.tagName = tagName;
            this.className = '';
            this.childNodes = [];
            this.parentElement = null;
            this.parentNode = null;
            this.shadowRoot = null;
        }

        getAttribute() {
            return null;
        }

        setAttribute() {}

        get textContent() {
            return this.childNodes
                .map(node => node.nodeType === 3 ? node.nodeValue : node.textContent)
                .join('');
        }

        attachShadow() {
            return this.shadowRoot;
        }
    }

    const body = new FakeElement('BODY');
    const container = new FakeElement('DIV');
    const prefixText = {
        nodeType: 3,
        nodeValue: prefixOverride ?? `${completed ? 'Thought' : 'Thinking'} for${separator}`,
        parentElement: null,
        parentNode: null,
    };
    const durationText = {
        nodeType: 3,
        nodeValue: duration,
        parentElement: null,
        parentNode: null,
    };
    if (separateComponent) {
        const prefixNode = new FakeElement('SPAN');
        const durationNode = new FakeElement('SPAN');
        prefixNode.childNodes.push(prefixText);
        durationNode.childNodes.push(durationText);
        prefixText.parentElement = prefixNode;
        prefixText.parentNode = prefixNode;
        durationText.parentElement = durationNode;
        durationText.parentNode = durationNode;
        prefixNode.parentElement = container;
        prefixNode.parentNode = container;
        durationNode.parentElement = container;
        durationNode.parentNode = container;
        assert.equal(prefixNode.parentNode, container);
        assert.equal(durationNode.parentNode, container);
        container.childNodes.push(prefixNode, durationNode);
    } else {
        prefixText.parentElement = container;
        prefixText.parentNode = container;
        durationText.parentElement = container;
        durationText.parentNode = container;
        assert.equal(prefixText.parentNode, container);
        assert.equal(durationText.parentNode, container);
        container.childNodes.push(prefixText, durationText);
    }
    container.parentElement = body;
    container.parentNode = body;
    body.childNodes.push(container);

    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        Element: FakeElement,
        MutationObserver: class {
            constructor(callback) { notifyMutations = callback; }
            observe() {}
        },
        document: { body, documentElement: body, readyState: 'complete', addEventListener() {} },
        window: { addEventListener() {} },
        console,
        setTimeout: () => 0,
        require,
    });

    notifyMutations([
        { type: 'childList', addedNodes: [container] },
        { type: 'characterData', target: prefixText },
        { type: 'characterData', target: durationText },
    ]);

    return {
        prefix: prefixText.nodeValue,
        duration: durationText.nodeValue,
        childCount: container.childNodes.length,
    };
}

function translateSplitDeleteProjectFixture(projectName = '月报审查') {
    let notifyMutations;

    class FakeElement {
        constructor(tagName) {
            this.nodeType = 1;
            this.tagName = tagName;
            this.className = '';
            this.childNodes = [];
            this.parentElement = null;
            this.parentNode = null;
            this.shadowRoot = null;
        }

        getAttribute() {
            return null;
        }

        setAttribute() {}

        get textContent() {
            return this.childNodes
                .map(node => node.nodeType === 3 ? node.nodeValue : node.textContent)
                .join('');
        }

        attachShadow() {
            return this.shadowRoot;
        }
    }

    const body = new FakeElement('BODY');
    const container = new FakeElement('DIV');
    const nounNode = new FakeElement('SPAN');
    const nameNode = new FakeElement('STRONG');
    const textNode = (value, parent) => ({
        nodeType: 3,
        nodeValue: value,
        parentElement: parent,
        parentNode: parent,
    });
    const prefixText = textNode('Are you sure you want to delete the ', container);
    const nounText = textNode('Project', nounNode);
    const separatorText = textNode(' ', container);
    const nameText = textNode(projectName, nameNode);
    const suffixText = textNode('?', container);

    nounNode.childNodes.push(nounText);
    nameNode.childNodes.push(nameText);
    for (const child of [nounNode, nameNode]) {
        child.parentElement = container;
        child.parentNode = container;
    }
    container.childNodes.push(prefixText, nounNode, separatorText, nameNode, suffixText);
    container.parentElement = body;
    container.parentNode = body;
    body.childNodes.push(container);

    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        Element: FakeElement,
        MutationObserver: class {
            constructor(callback) { notifyMutations = callback; }
            observe() {}
        },
        document: { body, documentElement: body, readyState: 'complete', addEventListener() {} },
        window: { addEventListener() {} },
        console,
        setTimeout: () => 0,
        require,
    });

    notifyMutations([{ type: 'childList', addedNodes: [container] }]);

    return {
        text: container.textContent,
        projectName: nameText.nodeValue,
        projectNameTag: nameNode.tagName,
        childCount: container.childNodes.length,
    };
}

function translateSplitProjectExistsFixture(projectName = 'blender') {
    let notifyMutations;

    class FakeElement {
        constructor(tagName) {
            this.nodeType = 1;
            this.tagName = tagName;
            this.className = '';
            this.childNodes = [];
            this.parentElement = null;
            this.parentNode = null;
            this.shadowRoot = null;
        }

        getAttribute() {
            return null;
        }

        setAttribute() {}

        get textContent() {
            return this.childNodes
                .map(node => node.nodeType === 3 ? node.nodeValue : node.textContent)
                .join('');
        }

        attachShadow() {
            return this.shadowRoot;
        }
    }

    const body = new FakeElement('BODY');
    const container = new FakeElement('DIV');
    const nameNode = new FakeElement('STRONG');
    const folderNode = new FakeElement('SPAN');
    const textNode = (value, parent) => ({
        nodeType: 3,
        nodeValue: value,
        parentElement: parent,
        parentNode: parent,
    });
    const prefixText = textNode('Project ', container);
    const nameText = textNode(projectName, nameNode);
    const middleText = textNode(' already exists for this ', container);
    const folderText = textNode('folder', folderNode);
    const suffixText = textNode('. Would you like to continue using it or make a new one?', container);

    nameNode.childNodes.push(nameText);
    folderNode.childNodes.push(folderText);
    for (const child of [nameNode, folderNode]) {
        child.parentElement = container;
        child.parentNode = container;
    }
    container.childNodes.push(prefixText, nameNode, middleText, folderNode, suffixText);
    container.parentElement = body;
    container.parentNode = body;
    body.childNodes.push(container);

    vm.runInNewContext(generateLocalizationScript(), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
        Element: FakeElement,
        MutationObserver: class {
            constructor(callback) { notifyMutations = callback; }
            observe() {}
        },
        document: { body, documentElement: body, readyState: 'complete', addEventListener() {} },
        window: { addEventListener() {} },
        console,
        setTimeout: () => 0,
        require,
    });

    notifyMutations([{ type: 'childList', addedNodes: [container] }]);

    return {
        text: container.textContent,
        projectName: nameText.nodeValue,
        projectNameTag: nameNode.tagName,
        childCount: container.childNodes.length,
    };
}

module.exports = {
    assert, fs, os, path, vm, dictionary,
    generateLocalizationScript,
    loadConversationTitlePatch,
    loadInstallerCleaners,
    loadGovernanceControls,
    translateTextNode,
    translateSplitTextNodes,
    translateAttribute,
    translateNotification,
    translateDomFixture,
    translateSplitThinkingFixture,
    translateSplitDeleteProjectFixture,
    translateSplitProjectExistsFixture,
};
