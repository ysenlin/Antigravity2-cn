const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const sourcePath = process.env.AG_FRONTEND_2320_SOURCE;

test('side-panel close ARIA prefixes translate without changing the title or pinned action', { skip: !sourcePath }, () => {
    const source = fs.readFileSync(sourcePath, 'utf8');
    const patched = patchFrontendSource2290(source);
    assert.equal([...source.matchAll(/`Close \$\{t\}`/g)].length, 2);
    assert.equal([...patched.matchAll(/`Close \$\{t\}`/g)].length, 0);
    const plain = patched.match(/"aria-label":(`关闭 \$\{t\}`),className:Gi\(c\?/);
    const conditional = patched.match(/"aria-label":(p\?`Unpin \$\{t\}`:`关闭 \$\{t\}`),"data-testid":p\?"unpin-side-panel-tab-button":void 0/);
    assert.ok(plain);
    assert.ok(conditional);
    for (const title of ['目录', 'Directory', 'Workspace', 'config.plist', '/tmp/Close file.txt', '保留  空格', '${user title}']) {
        assert.equal(vm.runInNewContext(plain[1], { t: title }), '关闭 ' + title);
        assert.equal(vm.runInNewContext(conditional[1], { t: title, p: false }), '关闭 ' + title);
        assert.equal(vm.runInNewContext(conditional[1], { t: title, p: true }), 'Unpin ' + title);
    }
});
