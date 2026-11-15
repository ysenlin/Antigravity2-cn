const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { auditStringList } = require('../lib/audit');
const { buildFrontendTextSource } = require('../lib/frontend-text');

test('2.32.0 visible SSH, accessibility and conversation controls reach the generated renderer', () => {
    const originals = [
        'Connect to SSH Host…',
        'Enter [user@]host[:port], or pick a host from your SSH config.',
        'Resume 1 comment draft',
        'Relaunch the app once to activate Screen Recording.',
        'Pick up this remote conversation on your phone or in any browser. Scan the QR code or open the link below.',
    ];
    const { details } = auditStringList(originals);
    assert.deepEqual(details.missing, []);
    assert.deepEqual(details.excluded, []);
    assert.deepEqual(details.blocked, []);
    const translations = [...details.covered, ...details.partial];
    assert.equal(translations.length, originals.length);
    assert.ok(translations.every(({ text, translations: values }) => values.text !== text && values.attribute !== text));
});

test('renders known timer waits and preserves unknown waits in DOM and Native', () => {
    const cases = {
        'Waiting for 2 timers': '正在等待 2 个定时器',
        'Waiting for 12 timers': '正在等待 12 个定时器',
        'Waiting for 1 timers': 'Waiting for 1 timers',
        'Waiting for 2 timers from Dev': 'Waiting for 2 timers from Dev',
        'Waiting for 2  timer retries': 'Waiting for 2  timer retries',
    };
    const { details } = auditStringList(Object.keys(cases));
    const native = vm.runInNewContext(buildFrontendTextSource() + '\n__agFrontendText2290;');
    for (const { text, translations } of [...details.covered, ...details.partial, ...details.missing]) {
        assert.equal(translations.text, cases[text]);
        assert.equal(translations.attribute, cases[text]);
        assert.equal(native(text), cases[text]);
    }
    assert.equal(details.covered.length + details.partial.length + details.missing.length, Object.keys(cases).length);
});
