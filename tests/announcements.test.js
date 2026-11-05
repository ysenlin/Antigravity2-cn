const test = require('node:test');
const {
    assert, fs, path, vm,
    generateLocalizationScript, translateTextNode, translateAttribute, translateNotification, translateDomFixture,
} = require('./helpers/localization-fixtures');

test('covers model selector notice badge and cloud deprecation notices', () => {
    assert.equal(translateTextNode('Notice'), '通知');
    assert.equal(translateAttribute('Notice'), '通知');
    assert.equal(
        translateTextNode('GPT-OSS will be removed from Antigravity on November 2, 2026.'),
        'GPT-OSS 将于 2026 年 11 月 2 日从 Antigravity 中移除。',
    );
    assert.equal(
        translateAttribute('GPT-OSS will be removed from Antigravity on November 2, 2026.'),
        'GPT-OSS 将于 2026 年 11 月 2 日从 Antigravity 中移除。',
    );
    assert.equal(
        translateTextNode('Sonnet 5.5 is now available on paid Pro and Ultra plans. Third-party model access will no longer be available on your current plan starting on November 2, 2026.'),
        'Sonnet 5.5 现已向付费 Pro 和 Ultra 计划开放。自 2026 年 11 月 2 日起，您当前的计划将不再支持访问第三方模型。',
    );
    assert.equal(
        translateAttribute('Sonnet 5.5 is now available on paid Pro and Ultra plans. Third-party model access will no longer be available on your current plan starting on November 2, 2026.'),
        'Sonnet 5.5 现已向付费 Pro 和 Ultra 计划开放。自 2026 年 11 月 2 日起，您当前的计划将不再支持访问第三方模型。',
    );
    assert.equal(
        translateTextNode('Sonnet 5.5 is now available on paid Pro and Ultra plans.'),
        'Sonnet 5.5 现已向付费 Pro 和 Ultra 计划开放。',
    );
    assert.equal(
        translateTextNode('Third-party model access will no longer be available on your current plan starting on November 2, 2026.'),
        '自 2026 年 11 月 2 日起，您当前的计划将不再支持访问第三方模型。',
    );
    // Gemini 3.6 & 3.7 Flash Deprecation 横幅（服务端下发，由 dynamic-announcements.js 动态泛化支持）
    assert.equal(
        translateTextNode('Gemini 3.6 & 3.7 Flash Deprecation'),
        'Gemini 3.6 & 3.7 Flash 版本弃用通知',
    );
    assert.equal(
        translateAttribute('Gemini 3.6 & 3.7 Flash Deprecation'),
        'Gemini 3.6 & 3.7 Flash 版本弃用通知',
    );
    assert.equal(
        translateTextNode('Make sure you are using Gemini 3.8 Flash! We will be turning down Gemini 3.6 Flash and Gemini 3.7 Flash shortly.'),
        '请确保您正在使用 Gemini 3.8 Flash！我们即将停用 Gemini 3.6 Flash 和 Gemini 3.7 Flash。',
    );
    assert.equal(
        translateAttribute('Make sure you are using Gemini 3.8 Flash! We will be turning down Gemini 3.6 Flash and Gemini 3.7 Flash shortly.'),
        '请确保您正在使用 Gemini 3.8 Flash！我们即将停用 Gemini 3.6 Flash 和 Gemini 3.7 Flash。',
    );

    // 泛化用例测试：未来新模型与不同日期的公告也能自动生效
    assert.equal(
        translateTextNode('Claude 3.7 Sonnet Deprecation'),
        'Claude 3.7 Sonnet 版本弃用通知',
    );
    assert.equal(
        translateTextNode('Make sure you are using Gemini 4.0 Pro! We will be turning down Gemini 3.5 Pro shortly.'),
        '请确保您正在使用 Gemini 4.0 Pro！我们即将停用 Gemini 3.5 Pro。',
    );
    assert.equal(
        translateTextNode('Model XYZ will be removed from Antigravity on December 31, 2026.'),
        'Model XYZ 将于 2026 年 12 月 31 日从 Antigravity 中移除。',
    );
    assert.equal(
        translateTextNode('Gemini 4.0 Ultra is now available on paid Pro and Enterprise plans.'),
        'Gemini 4.0 Ultra 现已向付费 Pro 和 Enterprise 计划开放。',
    );
    assert.equal(
        translateTextNode('Claude 4.0 Haiku is now available'),
        'Claude 4.0 Haiku 现已可用',
    );
    assert.equal(
        translateTextNode('The same fast Pro experience, now more efficient and higher quality.'),
        '保持相同的快速 Pro 体验，现在效率更高、质量更好。',
    );
    assert.equal(
        translateTextNode('Legacy workspaces are being deprecated. Select a modern workspace instead.'),
        'Legacy workspaces are being deprecated. Select a modern workspace instead.',
    );
    assert.equal(
        translateTextNode('Support for Gemini 1.5 Pro will end on October 31, 2026.'),
        '对 Gemini 1.5 Pro 的支持将于 2026 年 10 月 31 日终止。',
    );
    assert.equal(
        translateTextNode('Claude 3.0 Opus will be sunset on January 1, 2027.'),
        'Claude 3.0 Opus 将于 2027 年 1 月 1 日停止服务。',
    );

    // 新模型上线横幅及复合模型访问变更通知
    assert.equal(translateTextNode('New Models Available'), '新模型现已可用');
    assert.equal(translateAttribute('New Models Available'), '新模型现已可用');
    assert.equal(
        translateTextNode('Claude Opus 5.5 and Claude Sonnet 5.5 now available in your plan!'),
        'Claude Opus 5.5 和 Claude Sonnet 5.5 现已加入您的订阅计划！',
    );
    assert.equal(
        translateAttribute('Claude Opus 5.5 and Claude Sonnet 5.5 now available in your plan!'),
        'Claude Opus 5.5 和 Claude Sonnet 5.5 现已加入您的订阅计划！',
    );
    assert.equal(
        translateTextNode('Opus 5.5 is now available on paid Pro and Ultra plans. Third-party model access will no longer be available on your current plan starting on November 2, 2026.'),
        'Opus 5.5 现已向付费 Pro 和 Ultra 计划开放。自 2026 年 11 月 2 日起，您当前的计划将不再支持访问第三方模型。',
    );
    assert.equal(
        translateAttribute('Opus 5.5 is now available on paid Pro and Ultra plans. Third-party model access will no longer be available on your current plan starting on November 2, 2026.'),
        'Opus 5.5 现已向付费 Pro 和 Ultra 计划开放。自 2026 年 11 月 2 日起，您当前的计划将不再支持访问第三方模型。',
    );

    // 未知输入回退
    assert.equal(
        translateTextNode('Random text that does not look like an announcement'),
        'Random text that does not look like an announcement',
    );
});

function assertAnnouncement(source, expected) {
    assert.equal(translateTextNode(source), expected, 'text: ' + source);
    assert.equal(translateAttribute(source), expected, 'attribute: ' + source);
    assert.deepEqual(translateNotification(source, source), { title: expected, body: expected }, 'notification: ' + source);
}

test('translates the 2.24 and 2.26 Argon subscriber notices and keeps model names and content boundaries', () => {
    const notices = [
        [
            'Gemini 4 Argon is now available to paid Pro plan subscribers.',
            'Gemini 4 Argon 现已向付费 Pro 计划订阅者开放。',
        ],
        [
            "Gemini 4 Argon is now available to paid Pro plan subscribers. As part of Pro, we've rolled out a separate weekly-only Argon quota on top of your existing Gemini quota for 3.8 Flash.",
            'Gemini 4 Argon 现已向付费 Pro 计划订阅者开放。作为 Pro 计划的一部分，我们在您现有的 Gemini 3.8 Flash 配额之上，推出了独立的每周专属 Argon 配额。',
        ],
        [
            "As part of Pro, we've rolled out a separate weekly-only Argon quota on top of your existing Gemini quota for 3.8 Flash.",
            '作为 Pro 计划的一部分，我们在您现有的 Gemini 3.8 Flash 配额之上，推出了独立的每周专属 Argon 配额。',
        ],
    ];
    assert.equal(translateTextNode('Gemini 4 Argon'), 'Gemini 4 Argon');
    assert.equal(translateAttribute('Gemini 4 Argon'), 'Gemini 4 Argon');
    for (const [source, expected] of notices) {
        assert.equal(translateTextNode(source), expected);
        assert.equal(translateAttribute(source), expected);
        for (const unknown of [source + ' More details soon.', source.replace('Pro', 'Research')]) {
            assert.equal(translateTextNode(unknown), unknown);
            assert.equal(translateAttribute(unknown), unknown);
        }
        for (const boundaryAttributes of [{ 'data-testid': 'user-input-step' }, { 'data-ag-localization-skip': '' }]) {
            assert.equal(translateDomFixture({ boundaryAttributes, sourceText: source, sourceTitle: source }).text, source);
        }
        assert.equal(translateDomFixture({ targetTag: 'CODE', sourceText: source }).text, source);
        translateDomFixture({ exercise({ target, FakeElement, dispatch }) {
            const card = new FakeElement('DIV', { 'data-testid': 'nux-card', class: 'relative w-full' });
            const body = new FakeElement('DIV', { class: 'text-sm text-secondary-foreground' });
            const dismiss = new FakeElement('BUTTON', { 'aria-label': 'Dismiss' });
            for (const [element, nodeValue] of [[body, source], [dismiss, 'Dismiss']]) {
                element.childNodes.push({ nodeType: 3, nodeValue, parentElement: element, parentNode: element });
                element.parentElement = element.parentNode = card;
                card.childNodes.push(element);
            }
            card.parentElement = card.parentNode = target;
            target.childNodes.push(card);
            dispatch([{ type: 'childList', target, addedNodes: [card] }]);
            for (let pass = 0; pass < 2; pass++) {
                assert.equal(body.textContent, expected);
                assert.equal(dismiss.textContent, '忽略');
                assert.equal(dismiss.getAttribute('aria-label'), '忽略');
                dispatch([{ type: 'childList', target, addedNodes: [card] }]);
            }
        } });
    }
});

test('translates the current Argon availability notice while preserving model names and user content', () => {
    const source = 'Gemini 4 Argon is currently available to Ultra and paid Pro plan subscribers.';
    const expected = 'Gemini 4 Argon 目前向 Ultra 和付费 Pro 计划订阅者开放。';
    assert.equal(translateTextNode(source), expected);
    assert.equal(translateAttribute(source), expected);
    assert.equal(translateTextNode('Gemini 4 Argon'), 'Gemini 4 Argon');
    assert.equal(translateDomFixture({ boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: source }).text, source);
});

test('announcement dates use all English months and validate leap years without timezone parsing', () => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    for (const [index, month] of months.entries()) {
        assertAnnouncement('Model XYZ will be removed from Antigravity on ' + month + ' 1, 2027.',
            'Model XYZ 将于 2027 年 ' + (index + 1) + ' 月 1 日从 Antigravity 中移除。');
    }
    for (const [source, expected] of [
        ['GPT-OSS will be removed from Antigravity on February 29, 2028.', 'GPT-OSS 将于 2028 年 2 月 29 日从 Antigravity 中移除。'],
        ['GPT-OSS will be removed from Antigravity on February 29, 2000.', 'GPT-OSS 将于 2000 年 2 月 29 日从 Antigravity 中移除。'],
        ['Third-party model access will no longer be available on your current plan starting on December 31, 2026.', '自 2026 年 12 月 31 日起，您当前的计划将不再支持访问第三方模型。'],
        ['Gemini 4.0 Pro will no longer be available on your current plan starting on January 1, 2027.', '自 2027 年 1 月 1 日起，您当前的计划将不再支持 Gemini 4.0 Pro。'],
        ['GPT-OSS will no longer be available starting on March 2, 2027.', 'GPT-OSS 将自 2027 年 3 月 2 日起不再可用。'],
        ['Support for Gemini 1.5 Pro will end on October 31, 2026.', '对 Gemini 1.5 Pro 的支持将于 2026 年 10 月 31 日终止。'],
        ['Claude 3.0 Opus will be shut down on January 1, 2027.', 'Claude 3.0 Opus 将于 2027 年 1 月 1 日停止服务。'],
    ]) assertAnnouncement(source, expected);
    for (const date of ['February 29, 2027', 'February 29, 2100', 'April 31, 2027', 'January 0, 2027', 'January 32, 2027', 'January 1, 0000', 'Smarch 1, 2027', '2027-01-01', 'tomorrow', 'January 1, 2027 at 10:00 UTC']) {
        const source = 'GPT-OSS will be removed from Antigravity on ' + date + '.';
        assertAnnouncement(source, source);
    }
});

test('announcement list connectors translate without rewriting model or plan identifiers', () => {
    for (const [source, expected] of [
        ['Claude Opus 5.5 and Claude Sonnet 5.5 now available in your plan!', 'Claude Opus 5.5 和 Claude Sonnet 5.5 现已加入您的订阅计划！'],
        ['Gemini 4.0 Pro and GPT-OSS are now available in your plan.', 'Gemini 4.0 Pro 和 GPT-OSS 现已加入您的订阅计划。'],
        ['Gemini 4.0 Ultra is now available on paid Pro and Enterprise plans.', 'Gemini 4.0 Ultra 现已向付费 Pro 和 Enterprise 计划开放。'],
        ['Model XYZ is now available on paid Pro, Ultra, and Enterprise plans.', 'Model XYZ 现已向付费 Pro、Ultra 和 Enterprise 计划开放。'],
        ['Make sure you are using Gemini 4.0 Pro! We will be turning down Gemini 3.5 Pro and GPT-OSS shortly.', '请确保您正在使用 Gemini 4.0 Pro！我们即将停用 Gemini 3.5 Pro 和 GPT-OSS。'],
        ['Claude Opus 5.5 and Claude Sonnet 5.5 Deprecation', 'Claude Opus 5.5 和 Claude Sonnet 5.5 版本弃用通知'],
        ['GPT-OSS & Model XYZ is now available', 'GPT-OSS 和 Model XYZ 现已可用'],
        ['gpt-oss and Model X_y-2 are now available in your plan!', 'gpt-oss 和 Model X_y-2 现已加入您的订阅计划！'],
    ]) assertAnnouncement(source, expected);
    for (const source of [
        'Research and Development is now available',
        'Model Research and Development is now available',
        'GPT-OSS is now available on paid Research and Development plans.',
        'GPT-OSS and a more powerful model now available in your plan!',
        'https://example.test/Pro is now available',
        'Searching this directory is now available',
        'The same fast completely unknown feature experience, now more efficient and higher quality.',
    ]) assertAnnouncement(source, source);
});

test('deprecation tense and complete recommendations translate while unknown prose stays intact', () => {
    for (const [source, expected] of [
        ['Google3 projects are being deprecated. Select a CitC workspace instead.', 'Google3 项目正在弃用。请选择 CitC 工作区。'],
        ['Google3 projects are being deprecated. Use a CitC workspace instead.', 'Google3 项目正在弃用。请改用 CitC 工作区。'],
        ['GPT-OSS is being deprecated.', 'GPT-OSS 正在弃用。'],
        ['GPT-OSS has been deprecated.', 'GPT-OSS 已被弃用。'],
        ['Gemini 3.5 Pro and GPT-OSS have been deprecated.', 'Gemini 3.5 Pro 和 GPT-OSS 已被弃用。'],
        ['Gemini 3.5 Pro is being deprecated. Use Gemini 4.0 Pro instead.', 'Gemini 3.5 Pro 正在弃用。请改用 Gemini 4.0 Pro。'],
    ]) assertAnnouncement(source, expected);
    for (const source of [
        'Legacy workspaces are being deprecated. Select a modern workspace instead.',
        'GPT-OSS is being deprecated. Select a newer model instead.',
        'GPT-OSS is being deprecated. Read the migration guide instead.',
        'GPT-OSS has been deprecated. Contact support for details.',
        'Some feature has been deprecated.',
        'Some unrelated feature Deprecation',
    ]) assertAnnouncement(source, source);
});

test('compound announcements require both sentences to translate and preserve unknown input verbatim', () => {
    const available = 'Gemini 4.0 Ultra is now available on paid Pro and Enterprise plans.';
    const retiring = 'Third-party model access will no longer be available on your current plan starting on December 31, 2026.';
    assertAnnouncement(available + ' ' + retiring,
        'Gemini 4.0 Ultra 现已向付费 Pro 和 Enterprise 计划开放。自 2026 年 12 月 31 日起，您当前的计划将不再支持访问第三方模型。');
    for (const source of [
        available + ' Third-party model access will no longer be available on your current plan starting on tomorrow.',
        'Something new is now available on paid Pro and Enterprise plans. ' + retiring,
        available + ' ' + retiring + ' Read the migration guide.',
        '  GPT-OSS will be removed from Antigravity on someday.  ',
    ]) assertAnnouncement(source, source);
    assert.equal(translateDomFixture({
        boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText: available + ' ' + retiring,
    }).text, available + ' ' + retiring);
});

test('translates the page retirement notice under both English and translated headings', () => {
    const heading = 'This page is going away soon';
    assert.equal(translateTextNode(heading), '此页面即将下线');
    assert.equal(translateAttribute(heading), '此页面即将下线');
    for (const siblingText of [heading, '此页面即将下线', 'Search Across Conversations', '跨会话搜索']) {
        for (const [sourceText, expected] of [
            ['Search conversations with ', '点击左上角的'],
            [' in the top left.', '搜索会话。'],
            ['View archived in the sidebar (', '在侧边栏（'],
            [' menu).', '菜单）中查看归档会话。'],
        ]) {
            assert.equal(translateDomFixture({
                boundaryAttributes: { role: 'status' }, siblingText, sourceText,
            }).text, expected, siblingText + ': ' + sourceText);
        }
    }
});

test('notice fragments remain scoped and user content stays unchanged', () => {
    const heading = 'This page is going away soon';
    for (const sourceText of [' in the top left.', 'View archived in the sidebar (', ' menu).', 'Unknown menu).']) {
        for (const options of [
            { boundaryAttributes: { role: 'status' }, siblingText: 'Another notice' },
            { siblingText: heading },
            { boundaryAttributes: { role: 'status', 'data-ag-localization-skip': '' }, siblingText: heading },
            { boundaryAttributes: { role: 'status', 'data-testid': 'user-input-step' }, siblingText: heading },
            { boundaryAttributes: { role: 'status' }, siblingText: heading, targetTag: 'CODE' },
        ]) {
            assert.equal(translateDomFixture({ ...options, sourceText }).text, sourceText);
        }
    }
    for (const sourceText of [
        heading,
        'Model XYZ will be removed from Antigravity on December 31, 2026.',
    ]) {
        assert.equal(translateDomFixture({
            boundaryAttributes: { 'data-testid': 'user-input-step' }, sourceText,
        }).text, sourceText);
    }
});

test('the assembled notice preserves inline icons through initial, asynchronous and repeated translation', () => {
    for (const asynchronous of [false, true]) {
        let notify;
        class Element {
            constructor(tagName, attributes = {}) {
                Object.assign(this, { nodeType: 1, tagName, className: '', childNodes: [], parentElement: null, parentNode: null, shadowRoot: null });
                this.attributes = new Map(Object.entries(attributes));
            }
            getAttribute(name) { return this.attributes.get(name) ?? null; }
            setAttribute(name, value) { this.attributes.set(name, value); }
            attachShadow() { return null; }
            get textContent() { return this.childNodes.map(child => child.nodeType === 3 ? child.nodeValue : child.textContent).join(''); }
        }
        function append(parent, child) {
            child.parentElement = child.parentNode = parent;
            parent.childNodes.push(child);
            return child;
        }
        function text(parent, nodeValue) { return append(parent, { nodeType: 3, nodeValue }); }
        const body = new Element('BODY');
        const banner = new Element('DIV', { role: 'status' });
        const heading = append(banner, new Element('H3'));
        text(heading, 'This page is going away soon');
        const search = append(banner, new Element('P'));
        const prefix = text(search, 'Search conversations with ');
        const searchIcon = append(search, new Element('SVG', { 'aria-hidden': 'true' }));
        const searchPath = append(searchIcon, new Element('PATH', { d: 'M1 2L3 4' }));
        text(search, ' in the top left.');
        const archive = append(banner, new Element('P'));
        text(archive, 'View archived in the sidebar (');
        const menuIcon = append(archive, new Element('SVG', { 'aria-hidden': 'true' }));
        text(archive, ' menu).');
        if (!asynchronous) append(body, banner);
        vm.runInNewContext(generateLocalizationScript(), {
            Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 }, Element,
            MutationObserver: class { constructor(callback) { notify = callback; } observe() {} },
            document: { body, documentElement: body, readyState: 'complete', addEventListener() {} },
            window: { addEventListener() {} }, console, setTimeout: () => 0, require,
        });
        if (asynchronous) {
            append(body, banner);
            notify([{ type: 'childList', addedNodes: [banner] }]);
        }
        function check() {
            assert.equal(heading.textContent, '此页面即将下线');
            assert.equal(search.textContent, '点击左上角的搜索会话。');
            assert.equal(archive.textContent, '在侧边栏（菜单）中查看归档会话。');
            assert.equal(search.childNodes.length, 3);
            assert.equal(archive.childNodes.length, 3);
            assert.equal(search.childNodes[1], searchIcon);
            assert.equal(archive.childNodes[1], menuIcon);
            assert.equal(searchIcon.childNodes[0], searchPath);
            assert.equal(searchPath.getAttribute('d'), 'M1 2L3 4');
        }
        check();
        for (let pass = 0; pass < 2; pass++) {
            notify([{ type: 'childList', addedNodes: [banner] }]);
            check();
        }
        prefix.nodeValue = 'Search conversations with ';
        notify([{ type: 'characterData', target: prefix }]);
        check();
    }
});

test('the announcement shard has no normalized or case-insensitive collisions with other dictionaries', () => {
    const { normalizeText, CANONICAL_DICTIONARY_FILES } = require('../lib/dictionary');
    const name = 'common.12-transitional-notices.json';
    assert.ok(CANONICAL_DICTIONARY_FILES.includes(name));
    const dir = path.join(__dirname, '..', 'dicts');
    const notices = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
    const keys = Object.keys(notices).map(key => normalizeText(key).toLowerCase());
    assert.equal(new Set(keys).size, keys.length);
    for (const file of fs.readdirSync(dir).filter(file => file.endsWith('.json') && file !== name)) {
        for (const key of Object.keys(JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')))) {
            assert.ok(!keys.includes(normalizeText(key).toLowerCase()), file + ': ' + key);
        }
    }
});

test('live history notice combines sentences around icons without requiring a status role', () => {
    for (const attributes of [{}, { role: 'alert' }, { role: 'status' }]) {
        for (const splitPeriod of [false, true, 'split-parenthesis']) {
            translateDomFixture({ exercise({ boundary, FakeElement, dispatch }) {
                const banner = new FakeElement('DIV', attributes);
                function append(parent, child) {
                    child.parentElement = child.parentNode = parent;
                    parent.childNodes.push(child);
                    return child;
                }
                function text(parent, nodeValue) { return append(parent, { nodeType: 3, nodeValue }); }
                const heading = append(banner, new FakeElement('DIV'));
                text(heading, 'This page is going away soon');
                const paragraph = append(banner, new FakeElement('P'));
                const prefix = text(paragraph, 'Search conversations with ');
                const search = append(paragraph, new FakeElement('SVG', { 'aria-hidden': 'true' }));
                const middleSource = splitPeriod === 'split-parenthesis' ? ' in the top left.' : ' in the top left. View archived in the sidebar (';
                const middle = text(paragraph, middleSource);
                if (splitPeriod === 'split-parenthesis') {
                    text(paragraph, ' View archived in the sidebar ');
                    text(paragraph, '(');
                }
                const filter = append(paragraph, new FakeElement('SVG', { 'aria-hidden': 'true' }));
                text(paragraph, splitPeriod ? ' menu)' : ' menu).');
                if (splitPeriod) text(paragraph, '.');
                append(boundary, banner);
                dispatch([{ type: 'childList', target: boundary, addedNodes: [banner] }]);
                const expected = '点击左上角的搜索会话。在侧边栏（菜单）中查看归档会话。';
                assert.equal(paragraph.textContent, expected);
                assert.equal(paragraph.childNodes[1], search);
                assert.equal(paragraph.childNodes[splitPeriod === 'split-parenthesis' ? 5 : 3], filter);
                for (let pass = 0; pass < 2; pass++) {
                    prefix.nodeValue = 'Search conversations with ';
                    middle.nodeValue = middleSource;
                    dispatch([{ type: 'characterData', target: prefix }, { type: 'characterData', target: middle }]);
                    assert.equal(paragraph.textContent, expected);
                }
            } });
        }
    }
    for (const source of ['Search conversations with ', ' in the top left. View archived in the sidebar (', ' View archived in the sidebar ', '(', ' menu)', '.']) {
        assert.equal(translateTextNode(source), source, 'unscoped fragment: ' + source);
        assert.equal(translateDomFixture({ siblingText: 'This page is going away soon', sourceText: source }).text, source, 'heading alone is insufficient');
    }
    assert.equal(translateDomFixture({ boundaryAttributes: { role: 'status' }, siblingText: 'This page is going away soon', sourceText: '.' }).text, '.');
});

test('translates the archive toast notification around inline icons and covers fallback copy', () => {
    // 词典与通知回退
    assert.equal(
        translateTextNode('View archived in the sidebar (Display options menu).'),
        '在侧边栏（显示选项菜单）中查看归档会话。',
    );
    assert.equal(
        translateTextNode('View archived in the sidebar (![filter](icon://filter_list) menu).'),
        '在侧边栏（![filter](icon://filter_list) 菜单）中查看归档会话。',
    );
    assert.deepEqual(
        translateNotification('Conversation Archived', 'View archived in the sidebar (Display options menu).'),
        { title: '会话已归档', body: '在侧边栏（显示选项菜单）中查看归档会话。' },
    );
    assert.deepEqual(
        translateNotification('Project archived', 'View archived in the sidebar (Display options menu).'),
        { title: '项目已归档', body: '在侧边栏（显示选项菜单）中查看归档会话。' },
    );

    // 真实 toast DOM 结构：标题、带有过滤图标的消息段落与撤销操作
    for (const [titleText, expectedTitle, tag] of [
        ['Conversation Archived', '会话已归档', 'archive-conversation-test-123'],
        ['会话已归档', '会话已归档', 'archive-conversation-test-456'],
        ['Project archived', '项目已归档', 'archive-project-success'],
    ]) {
        for (const splitPeriod of [false, true, 'split-parenthesis']) {
            translateDomFixture({ exercise({ boundary, FakeElement, dispatch }) {
                const toast = new FakeElement('DIV', {
                    'data-testid': 'toast-notification',
                    'data-notification-tag': tag,
                });
                function append(parent, child) {
                    child.parentElement = child.parentNode = parent;
                    parent.childNodes.push(child);
                    return child;
                }
                function text(parent, nodeValue) { return append(parent, { nodeType: 3, nodeValue }); }

                const header = append(toast, new FakeElement('DIV'));
                const titleNode = text(header, titleText);

                const messageContainer = append(toast, new FakeElement('DIV'));
                const paragraph = append(messageContainer, new FakeElement('P'));

                const prefixSource = splitPeriod === 'split-parenthesis'
                    ? 'View archived in the sidebar '
                    : 'View archived in the sidebar (';
                const prefix = text(paragraph, prefixSource);
                if (splitPeriod === 'split-parenthesis') {
                    text(paragraph, '(');
                }
                const filterIcon = append(paragraph, new FakeElement('SVG', { 'aria-hidden': 'true' }));
                const suffix = text(paragraph, splitPeriod ? ' menu)' : ' menu).');
                if (splitPeriod) text(paragraph, '.');

                const actionContainer = append(toast, new FakeElement('DIV'));
                const actionButton = append(actionContainer, new FakeElement('BUTTON', { 'data-testid': 'toast-notification-action' }));
                text(actionButton, 'Undo');

                append(boundary, toast);
                dispatch([{ type: 'childList', target: boundary, addedNodes: [toast] }]);

                assert.equal(header.textContent, expectedTitle);
                assert.equal(paragraph.textContent, '在侧边栏（菜单）中查看归档会话。');
                assert.equal(actionButton.textContent, '撤销');
                assert.equal(paragraph.childNodes[splitPeriod === 'split-parenthesis' ? 2 : 1], filterIcon);

                // 节点值重新触发时幂等且稳定
                for (let pass = 0; pass < 2; pass++) {
                    prefix.nodeValue = prefixSource;
                    suffix.nodeValue = splitPeriod ? ' menu)' : ' menu).';
                    dispatch([{ type: 'characterData', target: prefix }, { type: 'characterData', target: suffix }]);
                    assert.equal(paragraph.textContent, '在侧边栏（菜单）中查看归档会话。');
                }
            } });
        }
    }
});
