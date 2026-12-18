const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const crypto = require('node:crypto');
const { buildFrontendTextSource } = require('../lib/frontend-text');
const { patchFrontendSource2290 } = require('../lib/frontend-source-2290');
const { requiredNativeOwnerSha256 } = require('../lib/frontend-assets');
const { localizeRemoteSshSource } = require('../lib/remote-ssh');
const {
    readEmbeddedMainJs, isModifiedToolCardBuild,
    OFFICIAL_DARWIN_2400_SHA256, OFFICIAL_WINDOWS_2400_SHA256, WINDOWS_2400_BUILD_ID,
    OFFICIAL_DARWIN_2401_SHA256, OFFICIAL_WINDOWS_2401_SHA256, WINDOWS_2401_BUILD_ID,
} = require('../lib/tool-card-archive');
const {
    patchConversationTitlePromptBuffer,
    SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256, SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256,
} = require('../lib/title-prompt');
const manifest2390 = require('../lib/frontend-rules-2390.json');
const manifest2400 = require('../lib/frontend-rules-2400.json');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');

const platforms = [
    ['darwin', OFFICIAL_DARWIN_2400_SHA256, SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256, process.env.AG_DARWIN_2400_BINARY],
    ['win32', OFFICIAL_WINDOWS_2400_SHA256, SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256, process.env.AG_WINDOWS_2400_BINARY],
];
const platforms2401 = [
    ['darwin', OFFICIAL_DARWIN_2401_SHA256, SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256, process.env.AG_DARWIN_2401_BINARY],
    ['win32', OFFICIAL_WINDOWS_2401_SHA256, SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256, process.env.AG_WINDOWS_2401_BINARY],
];

test('2.40.0 and 2.40.1 require platform-specific official Native owners', () => {
    for (const [platform, hash, allowlist] of platforms) {
        assert.match(hash, /^[a-f0-9]{64}$/);
        assert.equal(requiredNativeOwnerSha256('2.40.0', platform), hash);
        assert.ok(allowlist.has(hash));
    }
    assert.notEqual(OFFICIAL_DARWIN_2400_SHA256, OFFICIAL_WINDOWS_2400_SHA256);
    assert.equal(requiredNativeOwnerSha256('2.40.0', 'linux'), undefined);
    assert.equal(isModifiedToolCardBuild(WINDOWS_2400_BUILD_ID, OFFICIAL_WINDOWS_2400_SHA256), false);
    assert.equal(isModifiedToolCardBuild(WINDOWS_2400_BUILD_ID, 'different'), true);

    for (const [platform, hash, allowlist] of platforms2401) {
        assert.match(hash, /^[a-f0-9]{64}$/);
        assert.equal(requiredNativeOwnerSha256('2.40.1', platform), hash);
        assert.ok(allowlist.has(hash));
    }
    assert.notEqual(OFFICIAL_DARWIN_2401_SHA256, OFFICIAL_WINDOWS_2401_SHA256);
    assert.notEqual(OFFICIAL_DARWIN_2401_SHA256, OFFICIAL_DARWIN_2400_SHA256);
    assert.notEqual(OFFICIAL_WINDOWS_2401_SHA256, OFFICIAL_WINDOWS_2400_SHA256);
    assert.equal(requiredNativeOwnerSha256('2.40.1', 'linux'), undefined);
    assert.equal(isModifiedToolCardBuild(WINDOWS_2401_BUILD_ID, OFFICIAL_WINDOWS_2401_SHA256), false);
    assert.equal(isModifiedToolCardBuild(WINDOWS_2401_BUILD_ID, 'different'), true);
});

test('2.40.0 cross-version anti-regression gate preserves 2.39.0 localized rules, hooks, and updated enum owners', () => {
    assert.equal(manifest2400.version, '2.40.0');
    assert.equal(manifest2400.helperSha256, sha(buildFrontendTextSource(manifest2400.catalogDisplay, manifest2400.version)));

    // 1. Rules are strictly ordered and non-overlapping
    let cursor = 0;
    for (const rule of manifest2400.rules) {
        assert.ok(Number.isSafeInteger(rule.start) && rule.start >= cursor, `rule out of order at ${rule.start}`);
        assert.ok(typeof rule.before === 'string' && rule.before.length > 0);
        assert.ok(typeof rule.after === 'string');
        cursor = rule.start + rule.before.length;
    }

    // 2. High-retention check against 2.39.0 static string rules
    const isPlainQuotedLiteral = s => /^"[^"\n\\]{3,}"$/.test(s);
    const prevStatic = new Set(manifest2390.rules.map(r => r.before).filter(isPlainQuotedLiteral));
    const nextAllBefore = new Set(manifest2400.rules.map(r => r.before));
    const nextAllBeforeJoined = manifest2400.rules.map(r => r.before).join('\n');
    const nextAllAfter = manifest2400.rules.map(r => r.after).join('\n');
    const missingStatic = [...prevStatic].filter(k => !nextAllBefore.has(k) && !nextAllBeforeJoined.includes(k));
    const retention = (prevStatic.size - missingStatic.length) / prevStatic.size;
    assert.ok(retention >= 0.92, `2.40.0 static rule retention dropped to ${(retention * 100).toFixed(2)}%, missing: ${missingStatic.slice(0, 15).join(', ')}`);

    // 3. Updated 2.40.0 enum owners (H.SlashCommandType, L.CortexStepStatus) with zero stale 2.39.0 owners
    assert.ok(nextAllAfter.includes('H.SlashCommandType.SYSTEM'), '2.40.0 must use H.SlashCommandType.SYSTEM');
    assert.ok(!nextAllAfter.includes('I.SlashCommandType.SYSTEM'), '2.40.0 must not retain stale 2.39.0 I.SlashCommandType.SYSTEM');
    assert.ok(nextAllAfter.includes('L.CortexStepStatus.CANCELED'), '2.40.0 must use L.CortexStepStatus');
    assert.ok(!nextAllAfter.includes('M.CortexStepStatus.'), '2.40.0 must not retain stale 2.39.0 M.CortexStepStatus');

    // 4. Critical localized regressions & 2.40.0 new features
    for (const mustHaveAfter of [
        '__agFrontendCatalog2290.group(tb,"displayName")',
        '__agFrontendCatalog2290.group(tb,"description")',
        '__agFrontendCatalog2290.description(',
        '__agFrontendText2290.scheduleClock(',
        '__agFrontendText2290.modelLabel(',
        'var rkc=Object.freeze({surface:"远程"',
        'ha="进行中 · "+String(ea)+" 秒"',
        'ha="正在思考（"+String(ea)+" 秒）…"',
        'statusLineText:"正在使用浏览器 \\u00b7 思考中 ("+String(a)+" 秒)\\u2026"',
        'label:"启用 AI 额度超量使用",telemetryKey:"Enable AI credit overages"',
        '"选择 ABFS 工作区（Beta）"',
        '"创建 ABFS 工作区（Beta）"',
        '"工作区已归档"',
        '"静音标签页"',
        '"取消静音标签页"',
        '"发起旁路提问"',
        '"打开集群界面"',
        '"实时观看"',
        '"插入表情符号"',
        '__agFrontendText2290(c?"Scroll to Top":',
        '"回退"',
        '`${A} 个${B&&C?"子智能体/任务":B?"子智能体":"任务"}正在运行`',
        'F.createElement(F.Fragment,null,I===a.toolCall?.name?I:__agFrontendText2290(I),a.serverName&&',
    ]) {
        assert.ok(nextAllAfter.includes(mustHaveAfter), `2.40.0 manifest missing critical rule: ${mustHaveAfter}`);
    }

    // 5. Free-identifier drift gate: prevent ReferenceError white-screen crashes from stale remapped variables
    assert.ok(!nextAllAfter.includes('C&&E?"子智能体/任务"'), 'stale variable E in running counter causes ReferenceError white screen');
    assert.ok(!nextAllAfter.includes('I===a.toolCall?.name?D:'), 'stale variable D in MCP tool card causes ReferenceError white screen');
    const ALLOWED_FREE = new Set([
        '__agFrontendText2290', '__agFrontendCatalog2290', '__agShortcutLabels2320',
        '__agFrontendModelBadgeLabels2290', '__agActivity2290Raw', '__agActivity2290Text', '__agD',
        'String', 'Number', 'Boolean', 'Object', 'Array', 'Map', 'Set', 'RegExp', 'Math', 'Date', 'JSON', 'Error',
        'const', 'var', 'let', 'function', 'return', 'if', 'else', 'for', 'of', 'in', 'switch', 'case', 'default', 'break',
        'typeof', 'void', 'null', 'true', 'false', 'new', 'try', 'catch', 'finally', 'throw', 'instanceof', 'undefined',
        // Explicitly verified outer-scope bindings for known paired/context rules in 2.40.0:
        'H', 'a', 'd', 'k',
    ]);
    const freeIdents = src => {
        const stripped = src
            .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, ' "" ')
            .replace(/\/(?:\^|\\\/|[^/\n])+\/[gimsuy]*/g, ' // ')
            .replace(/`(?:\\.|[^`\\])*`/g, tpl => {
                const exprs = [...tpl.matchAll(/\$\{([^}]+)\}/g)].map(m => m[1]);
                return ' ' + exprs.join(' ') + ' ';
            });
        const declared = new Set();
        for (const m of stripped.matchAll(/\b(?:var|let|const)\s+([^;]+)/g)) {
            for (const part of m[1].split(',')) {
                const dm = part.trim().match(/^([A-Za-z_$][A-Za-z0-9_$]*)(?:\s*=|$)/);
                if (dm) declared.add(dm[1]);
            }
        }
        for (const m of stripped.matchAll(/\b([A-Za-z_$][A-Za-z0-9_$]*)\s*=>/g)) declared.add(m[1]);
        const out = new Set();
        for (const m of stripped.matchAll(/(\.{3}|[.?:]?)(\b[A-Za-z_$][A-Za-z0-9_$]*\b)(\s*:?)/g)) {
            if (m[1] === '.' || (m[3].trim() === ':' && m[1] !== '?')) continue;
            if (!ALLOWED_FREE.has(m[2]) && !declared.has(m[2])) out.add(m[2]);
        }
        return out;
    };
    const driftViolations = [];
    for (const rule of manifest2400.rules) {
        const bIds = freeIdents(rule.before);
        const aIds = freeIdents(rule.after);
        const extra = [...aIds].filter(id => !bIds.has(id));
        if (extra.length > 0) driftViolations.push(`@${rule.start}: extra=[${extra.join(',')}] in ${rule.after.slice(0, 80)}`);
    }
    assert.deepEqual(driftViolations, [], `Unexpected free-identifier drift in 2.40.0 rules:\n${driftViolations.join('\n')}`);
});

test('2.40.0 SSH disconnectedPage BODY_BUTTON_LABELS and remoteManager autoReplace localize idempotently', () => {
    const disconnected2400 = [
        'const BODY_BUTTON_LABELS = {',
        "    reconnect: 'Reconnect',",
        "    stop: 'Stop Server',",
        "    close: 'Close',",
        '};',
        "const a = 'Reconnecting…'; const b = 'Disconnected';",
        'const c = `Reconnecting to ${host}…`; const d = `Disconnected from ${host}`;',
        'const e = `Agents keep running on ${host}.`;',
        'const f = `Agents keep running on ${host} unless its server stopped.`;',
        "const g = 'Restarting…'; const h = 'This window opens it again once it has started.';",
        'const i = `Restarting the Antigravity server on ${host}…`;',
        'const j = `Its server on ${host} stopped, and its agents with it.`;',
        'const k = `Its agents on ${host} stopped with it.`;',
        'const html = `<!DOCTYPE html><html lang="en"></html>`;',
    ].join('\n');
    const once = localizeRemoteSshSource('disconnectedPage.js', disconnected2400);
    assert.ok(once.includes('<html lang="zh-CN">'));
    assert.ok(once.includes('reconnect: "重新连接"'));
    assert.ok(once.includes('stop: "停止服务器"'));
    assert.equal(localizeRemoteSshSource('disconnectedPage.js', once), once);

    const remoteMgr2400 = [
        'function takeOverSheet() {}',
        'const a = `Stop the Antigravity server on ${entry.label}?`;',
        'const b = `Not connected to ${label}`;',
        "const c = 'Reconnect first, then stop its server.';",
        'const d = `Sign in to your organization for ${entry.label}?`;',
        "'Continue only if you just chose to sign in with your organization ' +\n                `in this window. ${entry.label} will get access to your ` +\n                \"organization's Google Cloud account.\\n\" +",
        'const e = `Workforce pool: ${names[1]}  Provider: ${names[2]}`;',
        'const f = `Identity provider: ${provider}`;',
        'await electron_1.dialog.showMessageBox(parent, options);',
        'const g = `Finish this sign-in on ${entry.label}?`;',
        '`Continue only if you just chose to sign in from the ${entry.label} ` +\n                \'window. Your browser opens the sign-in page; once you sign in, \' +\n                `${entry.label} gets access to that account.\\n` +\n                `Sign-in page: ${(0, types_1.sanitizeRemoteText)(new URL(origin).host, 200)}`',
        "const h = `This window's Antigravity server runs on ${host}, another machine that shares your home directory.`;",
        'const i = `Your Antigravity server runs on ${host}, another machine that shares your home directory.`;',
        'const j = `${host}, another machine that shares your home directory, started your Antigravity server.`;',
        'const k = `${label} reached ${here} this time. Cancel and reconnect to try again for ${host}, or take over to stop the server on ${host}, and its agents, and run it on ${here} instead.`;',
        'const l = `${label} reached ${here}. Take over to stop the server on ${host}, and its agents, and run it on ${here} instead. To keep it running, connect to ${host}.`;',
        'const m = `${label} reached ${here}. Take over only if that server no longer runs, for example if ${host} was shut down or replaced: if it still runs, both servers would write the same files. To check, connect to ${host}.`;',
        "throw new types_1.RemoteError('SERVER_TOO_OLD', `${entry.label} is still running an older Antigravity server (${(0, types_1.sanitizeRemoteText)(running.version, 64)}) instead of ${sshSession.expectedVersion}.`, { explainsItself: true });",
    ].join('\n');
    const rmOnce = localizeRemoteSshSource('remoteManager.js', remoteMgr2400);
    assert.ok(rmOnce.includes('仍在运行旧版 Antigravity 服务器'));
    assert.equal(localizeRemoteSshSource('remoteManager.js', rmOnce), rmOnce);
});

for (const [platform, hash, , binaryPath] of platforms) {
    test(`2.40.0 ${platform} official binary matches allowlist, 8 prompt targets, and Native frontend`, { skip: !binaryPath }, () => {
        const buffer = fs.readFileSync(binaryPath);
        assert.equal(sha(buffer), hash);
        const promptPatch = patchConversationTitlePromptBuffer(buffer);
        assert.equal(promptPatch.changed, true);
        const embedded = readEmbeddedMainJs(buffer, false).main.bytes.toString('utf8');
        const patched = patchFrontendSource2290(embedded);
        assert.equal(sha(patched), manifest2400.outputSha256);
    });
}

for (const [platform, hash, , binaryPath] of platforms2401) {
    test(`2.40.1 ${platform} official binary matches allowlist, 8 prompt targets, and reuses 2.40.0 Native frontend`, { skip: !binaryPath }, () => {
        const buffer = fs.readFileSync(binaryPath);
        assert.equal(sha(buffer), hash);
        const promptPatch = patchConversationTitlePromptBuffer(buffer);
        assert.equal(promptPatch.changed, true);
        const embedded = readEmbeddedMainJs(buffer, false).main.bytes.toString('utf8');
        assert.equal(sha(embedded), manifest2400.inputSha256);
        const patched = patchFrontendSource2290(embedded);
        assert.equal(sha(patched), manifest2400.outputSha256);
    });
}
