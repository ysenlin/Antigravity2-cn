const test = require('node:test');
const { format } = require('node:util');
const { assert, fs, os, path, vm, dictionary } = require('./helpers/localization-fixtures');
const { inject2xBundles, patchContextMenuJsContent, cleanContextMenuJsContent } = require('../lib/injections');

// Official 2.19.1 builder: the native IPC menu bypasses renderer DOM translation.
const officialBuilder = `function buildContextMenuTemplate(items, onSelect) {
    return items.map((item) => {
        if (item.type === 'separator') {
            return { type: 'separator' };
        }
        if (item.type === 'submenu' || (item.submenu && item.submenu.length > 0)) {
            return {
                id: item.id,
                label: item.label ?? '',
                type: 'submenu',
                enabled: !item.disabled,
                submenu: buildContextMenuTemplate(item.submenu ?? [], onSelect),
            };
        }
        return {
            id: item.id,
            label: item.label ?? '',
            type: item.type ?? 'normal',
            checked: item.checked,
            enabled: !item.disabled,
            accelerator: item.accelerator,
            click: () => {
                onSelect(item.id);
            },
        };
    });
}
`;
const startMarker = '/* --- CONTEXT MENU TRANSLATION START --- */';
const endMarker = '/* --- CONTEXT MENU TRANSLATION END --- */';

test.beforeEach(t => {
    for (const method of ['log', 'warn', 'error']) {
        t.mock.method(console, method, (...args) => t.diagnostic(`[${method}] ${format(...args)}`));
    }
});

test('injects the real native builder and translates labels using the shared dictionary', t => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-context-menu-'));
    t.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));
    const distDir = path.join(tempDir, 'dist');
    fs.mkdirSync(distDir);
    fs.writeFileSync(path.join(distDir, 'preload.js'), '');
    const ipcPath = path.join(distDir, 'ipcHandlers.js');
    fs.writeFileSync(ipcPath, officialBuilder);
    assert.equal(vm.runInNewContext(`${officialBuilder}\nbuildContextMenuTemplate`, {})([{ label: 'Rename' }], () => {})[0].label, 'Rename');

    assert.equal(inject2xBundles(tempDir), true);
    const injected = fs.readFileSync(ipcPath, 'utf8');
    const build = vm.runInNewContext(`${injected}\nbuildContextMenuTemplate`, {});
    const labels = ['Rename', 'Mark Unread', 'Mark Read', 'Copy', 'Fork', 'Split', 'Archive', 'Delete'];
    const result = build(labels.map((label, id) => ({ label, id })), () => {});
    assert.deepEqual(Array.from(result, item => item.label), labels.map(label => dictionary[label]));
});

test('preserves nested menu actions, state, shortcuts, and unknown labels', () => {
    const patched = patchContextMenuJsContent(officialBuilder);
    const build = vm.runInNewContext(`${patched}\nbuildContextMenuTemplate`, {});
    const selected = [];
    const items = [{
        id: 'parent', label: 'Archive', type: 'submenu', disabled: true,
        submenu: [{
            id: 'nested', label: 'Copy', submenu: [{
                id: 'rename-id', label: 'Rename', type: 'checkbox', checked: true,
                disabled: true, accelerator: 'CmdOrCtrl+R',
            }],
        }],
    }, { type: 'separator', label: 'Rename' }];
    const before = JSON.stringify(items);
    const result = build(items, id => selected.push(id));
    assert.equal(result[0].label, dictionary.Archive);
    assert.equal(result[0].enabled, false);
    assert.equal(result[0].submenu[0].label, dictionary.Copy);
    const leaf = result[0].submenu[0].submenu[0];
    assert.equal(leaf.label, dictionary.Rename);
    assert.equal(leaf.id, 'rename-id');
    assert.equal(leaf.type, 'checkbox');
    assert.equal(leaf.checked, true);
    assert.equal(leaf.enabled, false);
    assert.equal(leaf.accelerator, 'CmdOrCtrl+R');
    leaf.click();
    assert.deepEqual(selected, ['rename-id']);
    assert.equal(result[1].type, 'separator');
    assert.equal(result[1].label, undefined);
    assert.equal(JSON.stringify(items), before);

    for (const label of ['Unknown action', '/tmp/Rename', 'Rename my project', '重命名', '__proto__', 'constructor', 'toString', 42, null, undefined]) {
        assert.equal(build([{ label }], () => {})[0].label, label ?? '');
    }
});

test('refreshes native menu translations idempotently without modifying other builders', () => {
    const unrelated = "function otherMenu(item) { return { label: item.label ?? '' }; }\n";
    const source = officialBuilder + unrelated;
    const first = patchContextMenuJsContent(source);
    assert.equal(patchContextMenuJsContent(first), first);
    assert.equal(first.split(startMarker).length - 1, 1);
    assert.equal(first.split(endMarker).length - 1, 1);
    assert.ok(first.endsWith(unrelated));
    assert.equal(cleanContextMenuJsContent(first), source);
    const outdated = first.replace('"Rename":"重命名"', '"Rename":"旧译文"');
    assert.notEqual(outdated, first);
    assert.equal(patchContextMenuJsContent(outdated), first);
});

test('fails closed when native menu anchors or markers change', t => {
    for (const source of [
        officialBuilder.replace('function buildContextMenuTemplate(items, onSelect)', 'function buildContextMenuTemplate(entries, onSelect)'),
        officialBuilder + officialBuilder,
        officialBuilder.replace("label: item.label ?? ''", 'label: item.title'),
        startMarker + officialBuilder,
        endMarker + officialBuilder,
        startMarker + startMarker + endMarker + officialBuilder,
    ]) {
        assert.equal(patchContextMenuJsContent(source), null);
    }
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-context-menu-reject-'));
    t.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));
    fs.mkdirSync(path.join(tempDir, 'dist'));
    fs.writeFileSync(path.join(tempDir, 'dist', 'preload.js'), '');
    fs.writeFileSync(path.join(tempDir, 'dist', 'ipcHandlers.js'), 'function unknownBuilder() {}');
    assert.equal(inject2xBundles(tempDir), false);
    assert.equal(fs.existsSync(tempDir), false);
});
