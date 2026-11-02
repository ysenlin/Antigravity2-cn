const test = require('node:test');
const assert = require('node:assert/strict');
const { translateTextNode, translateAttribute } = require('./helpers/localization-fixtures');
const { translateToolCardLabel } = require('../lib/tool-card-labels');
const rows = require('./fixtures/tool-card-states');

test('frozen 2.28.2 replay has 21 states and 19 shared-title targets', () => {
    assert.equal(rows.length, 21);
    assert.equal(rows.filter(row => row.field === 'prefix' || row.field === 'content').length, 19);
    for (const row of rows) {
        const before = JSON.stringify(row);
        if (row.en) {
            const field = row.field === 'bypass' ? 'statusLabel' : row.field;
            assert.equal(translateToolCardLabel(row.tool, field, row.en), row.zh, row.tool + '/' + row.state);
            assert.equal(translateToolCardLabel(row.tool, field, row.zh), row.zh);
        }
        for (const value of [row.cmd, row.summary, row.output, row.path]) {
            for (const field of ['commandLine', 'toolSummary', 'stdoutOutput', 'stderrOutput', 'combinedOutput', 'tooltipText', 'customTitle']) {
                assert.equal(translateToolCardLabel(row.tool, field, value), value, field);
            }
        }
        assert.equal(JSON.stringify(row), before, 'input payload remains byte-for-byte unchanged');
    }
});

test('same text is UI only at its identified tool and field', () => {
    for (const row of rows.filter(row => row.en)) {
        assert.equal(translateToolCardLabel('unknownTool', row.field, row.en), row.en);
        assert.equal(translateToolCardLabel(row.tool, 'toolSummary', row.en), row.en);
        assert.equal(translateToolCardLabel(row.tool, row.field, row.en + ' unknown'), row.en + ' unknown');
    }
    for (const value of [null, undefined, 0, {}, 'toString', '__proto__', ' Moving Mouse in Browser ', 'moving mouse in browser']) {
        assert.equal(translateToolCardLabel('browserMoveMouse', 'content', value), value);
    }
    assert.equal(translateToolCardLabel('runCommand', 'content', 'Moving Mouse in Browser'), 'Moving Mouse in Browser');
    assert.equal(translateToolCardLabel('browserInput', 'content', 'Moving Mouse in Browser'), 'Moving Mouse in Browser');
});

test('browser actions never become global dictionary labels; bypass remains a source-gated follow-up', () => {
    const existingTextLabels = new Set(['Typing into Browser', 'Typed into Browser', 'Scrolling in Browser',
        'Scrolled in Browser', 'Scrolling down in Browser', 'Scrolled down in Browser']);
    for (const row of rows.filter(row => row.tool.startsWith('browser') || row.tool === 'openBrowserUrl')) {
        assert.equal(translateTextNode(row.en), existingTextLabels.has(row.en) ? row.zh : row.en);
        assert.equal(translateAttribute(row.en), row.en);
    }
    // Existing DOM fallback lacks provenance and retains its current mixed label.
    assert.equal(translateTextNode('Checked command status'), '已检查 command 状态');
    assert.equal(translateAttribute('Checked command status'), '已检查 command 状态');
});
