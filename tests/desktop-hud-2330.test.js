const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { localizeDesktopHudSource } = require('../lib/desktop-hud');

const officialDist = process.env.AG_DARWIN_2330_DIST;
const loadOfficial = file => fs.readFileSync(path.join(officialDist, 'computer', file), 'utf8');

test('desktop HUD localization rejects missing or repeated display anchors', () => {
    assert.throws(() => localizeDesktopHudSource('hudState.js', ''), /唯一/);
    assert.throws(() => localizeDesktopHudSource('hudState.js', "text: 'Agent idle'\ntext: 'Agent idle'"), /唯一/);
});

test('official macOS HUD translates the independent window and preserves state, names and stop tokens', { skip: !officialDist }, () => {
    const load = (file, context = {}) => {
        const patched = localizeDesktopHudSource(file, loadOfficial(file));
        assert.equal(localizeDesktopHudSource(file, patched), patched);
        const exports = {};
        vm.runInNewContext(patched, { exports, ...context });
        return exports;
    };
    const { hudView } = load('hudState.js');
    assert.equal(hudView({ paused: true }).text, '智能体已暂停，你可以操作电脑');
    assert.equal(hudView({ agentActive: false, paused: false }).visible, false);
    assert.equal(hudView({ agentActive: true }).state, 'running');
    assert.equal(hudView({ agentActive: true, mode: 'background', appName: 'Some  App' }).text, 'AGY 正在后台操作 Some  App');

    const { hudAgentRows, hudAgentsHeadline, stopAgentToken } = load('hudAgents.js', {
        require: () => ({ overlayLabel: x => x, overlayDisplayName: x => x, overlayColorIndex: () => 0, overlayColorHex: () => '#aabbcc' }),
    });
    const rows = hudAgentRows({ agents: [{ actor: { id: 'agent-id', label: 'My Agent' }, appName: 'My App', mode: 'foreground' }] });
    assert.equal(rows[0].text, 'My Agent · My App · 前台');
    assert.equal(rows[0].mode, 'foreground');
    assert.equal(rows[0].actorId, 'agent-id');
    assert.equal(hudAgentsHeadline('raw input', [{ stopped: true }, { stopped: false }]), 'raw input（另有 1 个已停止）');
    assert.equal(hudAgentsHeadline('', [{ stopped: true }, { stopped: true }]), '2 个智能体已停止');
    assert.equal(hudAgentsHeadline('', [{ stopped: false }, { stopped: false }]), '2 个 AGY 智能体正在运行');
    assert.equal(stopAgentToken('agy-hud:stop-agent:42'), 42);

    const source = loadOfficial('hud.js');
    const patched = localizeDesktopHudSource('hud.js', source);
    assert.equal(localizeDesktopHudSource('hud.js', patched), patched);
    new vm.Script(patched);
    assert.match(patched, /<title>AGY 桌面控制浮层<\/title>/);
    assert.match(patched, /id="stop">停止<\/button><button id="resume">继续<\/button>/);
    assert.match(patched, /end\.textContent = '已停止'/);
    assert.match(patched, /t\.textContent = r\.text/);
    for (const unchanged of ['agy-hud:stop-agent:', 'agy-hud:resume', 'Content-Security-Policy', "state === 'background'"]) {
        assert.equal(patched.split(unchanged).length, source.split(unchanged).length);
    }
});
