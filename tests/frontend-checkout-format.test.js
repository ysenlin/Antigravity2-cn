const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { createRequire } = require('node:module');

const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const lineEndings = (value, newline) => value.replace(/\r?\n/g, newline);
const FROZEN_ACTIVITY_SHA256 = '3a0493d338fe54f29cad0bf32683d905c430e81c2e6a6180839d460b2c105b7b';
const currentManifest = (() => {
    try { return require('../lib/frontend-rules-2312.json'); } catch {}
    try { return require('../lib/frontend-rules-2310.json'); } catch {}
    try { return require('../lib/frontend-rules-2291.json'); } catch {}
    return require('../lib/frontend-rules-2290.json');
})();
const FROZEN_HELPER_SHA256 = currentManifest.helperSha256;

function loadVmModule(name, { newline, dependencies = {} } = {}) {
    const filename = require.resolve('../lib/' + name);
    const localRequire = createRequire(filename);
    const context = { module: { exports: {} }, __dirname: path.dirname(filename), require: dependency =>
        Object.hasOwn(dependencies, dependency) ? dependencies[dependency] : localRequire(dependency) };
    const source = fs.readFileSync(filename, 'utf8');
    vm.runInNewContext(newline ? lineEndings(source, newline) : source, context, { filename });
    return context.module.exports;
}

function generators(functionNewline, rendererNewline) {
    const runtime = loadVmModule('runtime-labels', { newline: functionNewline });
    const composite = loadVmModule('composite-errors', { newline: functionNewline });
    const dependencies = { './runtime-labels': runtime, './composite-errors': composite };
    let rendererReads = 0;
    if (rendererNewline) {
        const rendererFs = {
        ...fs,
        readFileSync(filename, ...options) {
            const value = fs.readFileSync(filename, ...options);
            if (typeof value === 'string' && path.dirname(filename) === path.resolve(__dirname, '../lib/renderer')) {
                rendererReads++;
                return lineEndings(value, rendererNewline);
            }
            return value;
        },
        };
        dependencies.fs = dependencies['node:fs'] = rendererFs;
    }
    return {
        runtime, composite,
        rendererReads: () => rendererReads,
        headers: loadVmModule('tool-card-headers-2290', { dependencies }).getActivityHeader2290Replacements,
        frontend: loadVmModule('frontend-text', { dependencies }).buildFrontendTextSource,
    };
}

function assertSameBytes(actual, expected, label) {
    assert(Buffer.from(actual).equals(Buffer.from(expected)), `${label}: ${hash(actual)} != frozen ${hash(expected)}`);
}

test('VM fixtures retain actual LF and CRLF function sources with identical behavior', () => {
    const lf = generators('\n'), crlf = generators('\r\n');
    for (const [left, right] of [[lf.runtime.createRuntimeLabelTranslator, crlf.runtime.createRuntimeLabelTranslator],
        [lf.composite.translateCompositeErrorText, crlf.composite.translateCompositeErrorText]]) {
        assert.equal(left.toString().includes('\r\n'), false);
        assert.equal(right.toString().includes('\r\n'), true);
        assert.notEqual(left.toString(), right.toString());
    }
    assert.equal(lf.runtime.createRuntimeLabelTranslator({}).translateLabel('2 tools enabled'), '2 个工具已启用');
    assert.equal(crlf.runtime.createRuntimeLabelTranslator({}).translateLabel('2 tools enabled'), '2 个工具已启用');
    assert.equal(lf.composite.translateCompositeErrorText('Branch main'), '分支 main');
    assert.equal(crlf.composite.translateCompositeErrorText('Branch main'), '分支 main');
});

test('activity replacement bytes are checkout-independent and preserve the current frozen output', () => {
    const frozen = JSON.stringify(require('../lib/tool-card-headers-2290').getActivityHeader2290Replacements());
    assert.equal(hash(frozen), FROZEN_ACTIVITY_SHA256, 'preserve the pre-change activity bytes');
    assertSameBytes(JSON.stringify(generators('\r\n').headers()), frozen, 'current CRLF activity source');
    assertSameBytes(JSON.stringify(generators('\n').headers()), frozen, 'LF checkout activity source');
});

test('frontend helper bytes are checkout-independent and preserve the current frozen output', () => {
    const frozen = require('../lib/frontend-text').buildFrontendTextSource();
    assert.equal(hash(frozen), FROZEN_HELPER_SHA256, 'match the current native helper manifest');
    assertSameBytes(generators('\r\n').frontend(), frozen, 'current CRLF frontend helper');
    assertSameBytes(generators('\n').frontend(), frozen, 'LF checkout frontend helper');
});

test('renderer file inputs already normalize LF and CRLF without changing frozen output', () => {
    const headers = JSON.stringify(require('../lib/tool-card-headers-2290').getActivityHeader2290Replacements());
    const frontend = require('../lib/frontend-text').buildFrontendTextSource();
    for (const newline of ['\n', '\r\n']) {
        const variant = generators('\r\n', newline);
        assertSameBytes(JSON.stringify(variant.headers()), headers, 'renderer-only activity newline');
        assertSameBytes(variant.frontend(), frontend, 'renderer-only frontend newline');
        assert(variant.rendererReads() > 0, 'exercise actual renderer file inputs');
    }
});
