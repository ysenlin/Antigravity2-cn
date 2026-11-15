const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const sourcePath = process.env.AG_FRONTEND_2320_SOURCE;

test('both directory panel generations translate only fallback titles and preserve real directory names', { skip: !sourcePath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    const labels = [...patched.matchAll(/getTabTitle:(a=>a\.type!=="directoryView"\?"目录":fB\(a\.directoryView\.directoryUri\)\|\|\s*"目录")/g)];
    assert.equal(labels.length, 2);
    for (const match of labels) {
        const title = vm.runInNewContext('(' + match[1] + ')', { fB: value => value });
        assert.equal(title({ type: 'other' }), '目录');
        assert.equal(title({ type: 'directoryView', directoryView: { directoryUri: '' } }), '目录');
        for (const name of ['Workspace', 'Directory', 'My project', '/user/Workspace', '保留  双空格']) {
            assert.equal(title({ type: 'directoryView', directoryView: { directoryUri: name } }), name);
        }
    }
});

test('both workspace panel generations translate fixed product titles but preserve custom values', { skip: !sourcePath }, () => {
    const patched = patchFrontendSource2290(fs.readFileSync(sourcePath, 'utf8'));
    for (const name of ['b', 'c']) {
        const start = patched.indexOf(`${name}=${name}??(A.length>1?"工作区列表":"工作区");${name}=`);
        assert.ok(start >= 0);
        const end = patched.indexOf(';return B.createElement', start);
        assert.ok(end > start);
        const fragment = patched.slice(start, end);
        const evaluate = (value, roots) => {
            const context = { [name]: value, A: Array(roots) };
            vm.runInNewContext(fragment, context);
            return context[name];
        };
        assert.equal(evaluate(undefined, 1), '工作区');
        assert.equal(evaluate(null, 2), '工作区列表');
        assert.equal(evaluate('Workspace', 2), '工作区');
        assert.equal(evaluate('Workspaces', 1), '工作区列表');
        for (const value of ['', 'Workspace ', 'Custom  name', 'Directory', '/user/Workspace', '工作区']) {
            assert.equal(evaluate(value, 2), value);
        }
    }
});
