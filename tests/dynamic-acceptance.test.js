const test = require('node:test');
const { EventEmitter } = require('node:events');
const {
    assert, fs, os, path, vm, translateDomFixture, loadInstallerCleaners,
} = require('./helpers/localization-fixtures');

// Scenario IDs map to references/dynamic-acceptance.md. Expectations are fixed
// examples from existing template regressions, never computed by the translator.
const conversation = [
    ['Thinking for 4s', '正在思考 4 秒'],
    ['Thinking for 5.2s', '正在思考 5.2 秒'],
    ['Running tests', '正在运行测试'],
    ['Read 2 files', '已读取 2 个文件'],
    ['Invoked subagent: DeepCoder', '已调用子智能体：DeepCoder'],
    ['3 subagents running', '3 个子智能体正在运行'],
    ['Wait for subagents: Task finished', '等待子智能体：任务已完成'],
    ['Worked for 250ms', '已工作 250 毫秒'],
];
const recovery = [
    ["Yes, and always allow 'echo a  b' in this project", "是，且在此项目中始终允许运行 'echo a  b'"],
    ['Failed to read file: /tmp/My  “Project”/report.txt', '读取文件失败: /tmp/My  “Project”/report.txt'],
    ['Timed out after 5 seconds', '5 秒后超时'],
    ['Model unavailable, retrying in 1.5s (attempt 2/3)...', '模型暂不可用，1.5 秒后重试（第 2/3 次）...'],
    ['  Model unavailable, retrying  eventually  ', '  Model unavailable, retrying  eventually  '],
    ['Task cancelled', '任务已取消'],
    ['Running tests', '正在运行测试'],
];

function replay({ target, textNode, dispatch }, cases) {
    for (const [input, expected] of cases) {
        // One node is reused by the application, including known -> unknown ->
        // known and returning to an earlier value. A translation cache must not
        // suppress a later English update.
        textNode.nodeValue = input;
        const attributes = ['title', 'aria-label', 'data-tooltip-dynamic-label'];
        for (const name of attributes) target.setAttribute(name, input);
        const records = [
            { type: 'characterData', target: textNode },
            ...attributes.map(attributeName => ({ type: 'attributes', target, attributeName })),
        ];
        for (let pass = 0; pass < 2; pass++) {
            dispatch(records);
            assert.equal(textNode.nodeValue, expected, `text, pass ${pass}: ${input}`);
            for (const name of attributes) assert.equal(target.getAttribute(name), expected, `${name}, pass ${pass}: ${input}`);
        }
    }
}

test('D01 conversation lifecycle retranslates reused text, accessibility labels and tooltips', () => {
    translateDomFixture({ exercise: fixture => replay(fixture, [...conversation, ...conversation]) });
});

test('D02 permission, failure, retry, cancellation and recovery retain raw parameters', () => {
    translateDomFixture({ exercise: fixture => replay(fixture, recovery) });
});

test('D08 split thinking duration updates keep their context after the prefix is translated', () => {
    translateDomFixture({ exercise({ boundary, FakeElement, dispatch }) {
        const container = new FakeElement('DIV');
        container.parentElement = container.parentNode = boundary;
        const prefix = { nodeType: 3, nodeValue: 'Thinking for ', parentElement: container, parentNode: container };
        const duration = { nodeType: 3, nodeValue: '4s', parentElement: container, parentNode: container };
        container.childNodes.push(prefix, duration);
        boundary.childNodes.push(container);
        dispatch([{ type: 'childList', target: boundary, addedNodes: [container] }]);
        assert.equal(container.textContent, '正在思考 4 秒');
        for (const [value, expected] of [['5.2s', '5.2 秒'], ['1m', '1 分钟'], ['4s', '4 秒']]) {
            duration.nodeValue = value;
            dispatch([{ type: 'characterData', target: duration }]);
            assert.equal(container.textContent, '正在思考 ' + expected);
        }
        prefix.nodeValue = 'Thought for ';
        dispatch([{ type: 'characterData', target: prefix }]);
        assert.equal(container.textContent, '已思考 4 秒');
        assert.equal(container.childNodes.length, 2, 'keep the original text nodes');
    } });
});

for (const surface of ['async', 'portal', 'shadow']) {
    test(`D03 ${surface} insertion and node replacement are observed after startup`, () => {
        translateDomFixture({ exercise({ body, boundary, FakeElement, dispatch, observed }) {
            let mount = boundary;
            if (surface === 'portal') {
                mount = new FakeElement('DIV', { role: 'dialog' });
                mount.parentNode = mount.parentElement = body;
                body.childNodes.push(mount);
                dispatch([{ type: 'childList', target: body, addedNodes: [mount] }]);
            } else if (surface === 'shadow') {
                mount = boundary.attachShadow({ mode: 'open' });
                assert.ok(observed.has(mount), 'new ShadowRoot must be observed');
            }
            // Replacing a subtree must work as well as updating a retained node.
            for (const [input, expected] of [conversation[0], conversation[3], recovery[4], conversation[6]]) {
                const target = new FakeElement('DIV', { title: input });
                target.parentNode = mount;
                target.parentElement = mount.nodeType === 1 ? mount : null;
                const textNode = { nodeType: 3, nodeValue: input, parentNode: target, parentElement: target };
                target.childNodes.push(textNode);
                const removedNodes = mount.childNodes;
                mount.childNodes = [target];
                for (const node of removedNodes) node.parentNode = node.parentElement = null;
                dispatch([{ type: 'childList', target: mount, addedNodes: [target], removedNodes }]);
                assert.equal(textNode.nodeValue, expected, surface + ': ' + input);
                assert.equal(target.getAttribute('title'), expected, surface + ' title: ' + input);
                replay({ target, textNode, dispatch }, conversation.slice(0, 2));
            }
        } });
    });
}

test('D04 new prose and identifiers fall back atomically before a known state returns', () => {
    const unknown = [
        '  Running a newly introduced workflow with custom parameters  ',
        '  Error:  unrecognized   response  ',
        'file_search_v2', 'Codebase_Researcher',
        '3 files changed successfully',
    ];
    translateDomFixture({ exercise: fixture => replay(fixture, [
        conversation[0], ...unknown.map(input => [input, input]), conversation[0],
    ]) });
});

test('D05 conversation text and attributes in user, code and shadow skip zones stay untouched', () => {
    for (const options of [
        { boundaryAttributes: { 'data-testid': 'user-input-step' } },
        { targetTag: 'CODE' },
        { shadow: true, boundaryAttributes: { 'data-ag-localization-skip': '' } },
    ]) {
        translateDomFixture({ ...options, exercise: fixture => replay(fixture,
            [...conversation, ...recovery].map(([input]) => [input, input])) });
    }
});

test('D06 browser notifications handle consecutive updates without changing options or API behavior', async () => {
    class Notification {
        static permission = 'granted';
        static requestPermission() { return Promise.resolve('granted'); }
        constructor(title, options) { this.title = title; this.options = options; }
        close() { this.closed = true; }
    }
    let patched;
    translateDomFixture({ Notification, exercise({ window }) { patched = window.Notification; } });
    assert.equal(patched.permission, 'granted');
    assert.equal(await patched.requestPermission(), 'granted');
    const announcement = ['GPT-OSS will be removed from Antigravity on November 2, 2026.',
        'GPT-OSS 将于 2026 年 11 月 2 日从 Antigravity 中移除。'];
    for (const [input, expected] of [...conversation, ...recovery, announcement, ['Unknown cloud notice\n  new wording', 'Unknown cloud notice\n  new wording'], conversation[0]]) {
        const data = Object.freeze({ taskId: 'task-12', url: 'https://Example.test/A' });
        const options = Object.freeze({ body: input, tag: 'Task completed', icon: '/tmp/Icon.png', data, silent: true, requireInteraction: true });
        const notice = new patched(input, options);
        assert.ok(notice instanceof Notification);
        assert.equal(notice.title, expected);
        assert.equal(notice.options.body, expected);
        for (const key of ['tag', 'icon', 'data', 'silent', 'requireInteraction']) assert.equal(notice.options[key], options[key], key);
        assert.equal(options.body, input, 'caller options remain unchanged');
        let clicked = false;
        notice.onclick = () => { clicked = true; };
        notice.onclick();
        assert.equal(clicked, true);
        notice.close();
        assert.equal(notice.closed, true);
    }
    assert.equal(new patched('Unknown title').options, undefined);
    assert.equal(new patched('Unknown title', { body: '' }).options.body, '');
});

test('D07 injected native notifications retain repeated events, identifiers and unknown messages', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-dynamic-acceptance-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    fs.mkdirSync(path.join(root, 'dist'));
    const mainPath = path.join(root, 'dist/main.js');
    fs.writeFileSync(mainPath, '"use strict";\nconst gotTheLock = electron_1.app.requestSingleInstanceLock();');
    fs.writeFileSync(path.join(root, 'dist/preload.js'), '');
    assert.equal(loadInstallerCleaners().inject2xBundles(root), true);
    const source = fs.readFileSync(mainPath, 'utf8');
    const startMarker = '/* --- MAIN TRANSLATION START --- */';
    const endMarker = '/* --- MAIN TRANSLATION END --- */';
    assert.equal(source.split(startMarker).length, 2);
    assert.equal(source.split(endMarker).length, 2);
    class Notification extends EventEmitter {
        static isSupported() { return true; }
        constructor(options) { super(); this.options = options; Object.assign(this, options); }
        show(...args) { this.emit('show'); return { title: this.title, body: this.body, args }; }
        close() { this.emit('close'); }
    }
    const electron = Object.defineProperty({}, 'Notification', { enumerable: true, get: () => Notification });
    vm.runInNewContext('"use strict";\n' + source.slice(source.indexOf(startMarker), source.indexOf(endMarker) + endMarker.length), {
        require(name) { assert.equal(name, 'electron'); return electron; },
    });
    assert.equal(electron.Notification, Notification);
    assert.equal(electron.Notification.isSupported(), true);
    // Native notifications use the injected dictionary, composite errors and
    // shared runtime labels, not the renderer's entire dynamic dispatcher.
    const cases = [
        ['Task completed', '任务已完成'], conversation[3], conversation[4],
        ['Asking 2 questions', '正在询问 2 个问题'],
        ['Asked 1 question', '已询问 1 个问题'],
        ['User cancelled agent execution', '用户已取消智能体执行'],
        ['Unable to load PDF: /tmp/My  “Project”/report.pdf', '无法加载 PDF: /tmp/My  “Project”/report.pdf'],
        ['Permission denied', '权限不足'],
        ['svc: failed to get tools: calling "tools/list": INTERNAL_ERROR: unexpected  “payload”',
            'svc: 获取工具失败：调用 "tools/list" 时发生 INTERNAL_ERROR（内部错误）：unexpected  “payload”'],
        ['Unknown notification\n  future payload', 'Unknown notification\n  future payload'],
        ['Found 2 file_search_v2', 'Found 2 file_search_v2'], conversation[3],
    ];
    for (const [input, expected] of cases) {
        const actions = [{ type: 'button', text: 'task-12' }];
        const options = Object.freeze({ title: input, body: input, tag: 'task-12', silent: true, actions });
        const notice = new electron.Notification(options);
        assert.ok(notice instanceof Notification);
        for (const key of ['tag', 'silent', 'actions']) assert.equal(notice.options[key], options[key]);
        assert.equal(options.body, input);
        const events = [];
        for (const event of ['show', 'click', 'close']) notice.on(event, () => events.push(event));
        const shown = notice.show('sentinel'); notice.emit('click'); notice.close();
        assert.equal(shown.title, expected);
        assert.equal(shown.body, expected);
        assert.deepEqual(shown.args, ['sentinel']);
        assert.deepEqual(events, ['show', 'click', 'close']);
    }
    const empty = new electron.Notification();
    assert.equal(empty.options, undefined);
    assert.equal(empty.show().body, undefined);
    assert.equal(new electron.Notification({ body: '' }).show().body, '');
});
