const test = require('node:test');
const { assert, fs, os, path, vm } = require('./helpers/localization-fixtures');
const { inject2xBundles } = require('../lib/injections');
const { localizeDesktopHudSource } = require('../lib/desktop-hud');

const officialDist = process.env.AG_DARWIN_2340_DIST;

test('macOS 2.34.0 updater localizes labels after the action table and preserves action aliases', t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-updater-2340-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const dist = path.join(root, 'dist');
    const updaterPath = path.join(dist, 'updater.js');
    fs.mkdirSync(dist);
    fs.writeFileSync(path.join(dist, 'preload.js'), '');
    fs.writeFileSync(updaterPath, `
exports.updateActions = {
    'Check for Updates': () => 'checked',
    'Downloading Update...': undefined,
    'Restart to Update': () => 'restarted',
};
let installingUpdate = false;
// True if the last call to check for updates was from a user click in the menu.
exports.updateMenu = (item, step) => {
    item.label = step;
    item.enabled = exports.updateActions[step] !== undefined;
};
exports.noUpdate = {
    title: 'Check for Updates',
    message: 'No updates available',
};
`);
    assert.equal(inject2xBundles(root), true);
    const patched = fs.readFileSync(updaterPath, 'utf8');
    assert.equal(inject2xBundles(root), true);
    assert.equal(fs.readFileSync(updaterPath, 'utf8'), patched);
    assert.match(patched, /let installingUpdate = false;/);
    const exports = {};
    vm.runInNewContext(patched, { exports });
    for (const [step, expected] of [
        ['Check for Updates', { label: '检查更新', enabled: true }],
        ['Downloading Update...', { label: '正在下载更新...', enabled: false }],
        ['Restart to Update', { label: '重启以更新', enabled: true }],
        ['Unrecognized step', { label: 'Unrecognized step', enabled: false }],
    ]) {
        const item = {};
        exports.updateMenu(item, step);
        assert.deepEqual(item, expected);
    }
    assert.equal(exports.updateActions['检查更新'], exports.updateActions['Check for Updates']);
    assert.equal(exports.updateActions['重启以更新'], exports.updateActions['Restart to Update']);
    assert.equal(exports.noUpdate.title, '检查更新');
    assert.equal(exports.noUpdate.message, '暂无可用更新');
});

test('official macOS 2.34.0 desktop HUD says stopping ends the task and keeps takeover state', { skip: !officialDist }, () => {
    const source = file => fs.readFileSync(path.join(officialDist, 'computer', file), 'utf8');
    const state = source('hudState.js');
    const patchedState = localizeDesktopHudSource('hudState.js', state, '2.34.0');
    assert.equal(localizeDesktopHudSource('hudState.js', patchedState, '2.34.0'), patchedState);
    const exports = {};
    vm.runInNewContext(patchedState, { exports });
    assert.deepEqual({ ...exports.hudView({ paused: true, pauseCause: 'user_takeover' }) },
        { state: 'paused', text: '你已接管，智能体已停止', visible: true });
    assert.deepEqual({ ...exports.hudView({ paused: true, pauseCause: 'user_stop' }) },
        { state: 'paused', text: '智能体已停止', visible: true });
    assert.equal(exports.hudView({ agentActive: true, mode: 'background', appName: 'My  App' }).text,
        'AGY 正在后台操作 My  App');

    const hud = source('hud.js');
    const patchedHud = localizeDesktopHudSource('hud.js', hud, '2.34.0');
    assert.equal(localizeDesktopHudSource('hud.js', patchedHud, '2.34.0'), patchedHud);
    new vm.Script(patchedHud);
    assert.match(patchedHud, /<button id="resume" title="允许智能体再次使用此 Mac。已停止的任务不会重新启动。">重新允许<\/button>/);
    assert.match(patchedHud, /pauseCause: state\.pauseCause/);
    for (const token of ['agy-hud:resume', 'agy-hud:stop', 'Content-Security-Policy']) {
        assert.equal(patchedHud.split(token).length, hud.split(token).length);
    }
    assert.throws(() => localizeDesktopHudSource('hudState.js',
        state.replace('You took over — agent stopped', 'Changed copy'), '2.34.0'), /唯一/);
});
