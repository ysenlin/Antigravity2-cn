const fs = require('fs');
const path = require('path');
const { runCommandFileSync, sleepSync } = require('./io');

function findContainingApp(anyPath) {
    let current = path.resolve(anyPath);
    for (let i = 0; i < 10; i++) {
        if (current.endsWith(".app")) {
            return current;
        }
        const parent = path.dirname(current);
        if (parent === current) break;
        current = parent;
    }
    return "";
}

function shellQuote(value) {
    return `'${String(value).replace(/'/g, `'\\''`)}'`;
}

function isTargetAntigravityProcess(cmdline) {
    const normalized = String(cmdline || '').replace(/\\/g, '/');
    if (!normalized.includes('Antigravity')) return false;
    if (normalized.includes('/Antigravity IDE.app/')) return false;
    if (normalized.includes('/Antigravity Tools.app/')) return false;
    if (normalized.includes('localization_engine.js')) return false;
    return normalized.includes('/Antigravity.app/Contents/');
}

function hasWindowsAntigravityProcess(tasklistOutput) {
    return String(tasklistOutput || '')
        .split(/\r?\n/)
        .some(line => /^"Antigravity\.exe"(?:,|$)/i.test(line.trim()));
}

function listMacAntigravityProcessIds(psOutput) {
    const targetPids = [];
    for (const line of String(psOutput || '').split(/\r?\n/)) {
        const match = line.match(/^\s*(\d+)\s+(.+)$/);
        if (!match) continue;
        const pid = Number(match[1]);
        if (pid === process.pid || pid === process.ppid) continue;
        if (isTargetAntigravityProcess(match[2])) targetPids.push(pid);
    }
    return targetPids;
}

function closeAntigravityProcesses(options = {}) {
    const platform = options.platform || process.platform;
    const runCommandFile = options.runCommandFile || runCommandFileSync;
    const sleep = options.sleep || sleepSync;
    const logger = options.logger || console;

    if (options.skipProcessStop) {
        logger.log('[隔离副本] 跳过进程终止；仅允许对带隔离标记的手动目录执行。');
        return true;
    }

    logger.log('[1] 正在结束 Antigravity 运行进程以解除文件锁...');
    if (platform === 'win32') {
        const queryArgs = ['/fi', 'IMAGENAME eq Antigravity.exe', '/fo', 'csv', '/nh'];
        const before = runCommandFile('tasklist.exe', queryArgs);
        if (!before.success) {
            logger.error(`[错误] 无法确认 Antigravity.exe 进程状态，拒绝继续: ${before.stderr || before.stdout}`);
            return false;
        }
        if (!hasWindowsAntigravityProcess(before.stdout)) return true;

        const stopped = runCommandFile('taskkill.exe', ['/f', '/im', 'Antigravity.exe', '/t']);
        if (!stopped.success) {
            logger.warn(`[警告] taskkill 未报告成功，将再次核验进程状态: ${stopped.stderr || stopped.stdout}`);
        }
        sleep(1500);

        const after = runCommandFile('tasklist.exe', queryArgs);
        if (!after.success || hasWindowsAntigravityProcess(after.stdout)) {
            logger.error('[错误] Antigravity.exe 仍在运行或无法核验，拒绝修改应用文件。');
            return false;
        }
        return true;
    }

    if (platform === 'darwin') {
        // Only match executables. Audit tools may pass an app resource path as an argument.
        const query = ['-axo', 'pid=,comm='];
        const before = runCommandFile('/bin/ps', query);
        if (!before.success) {
            logger.error(`[错误] 无法确认 Antigravity 进程状态，拒绝继续: ${before.stderr || before.stdout}`);
            return false;
        }
        const targetPids = listMacAntigravityProcessIds(before.stdout);
        for (const pid of targetPids) {
            const stopped = runCommandFile('/bin/kill', ['-9', String(pid)]);
            if (!stopped.success) {
                logger.warn(`[警告] 无法结束 Antigravity 进程 ${pid}，将再次核验。`);
            }
        }
        if (targetPids.length === 0) return true;
        sleep(1500);

        const after = runCommandFile('/bin/ps', query);
        if (!after.success || listMacAntigravityProcessIds(after.stdout).length > 0) {
            logger.error('[错误] Antigravity 仍在运行或无法核验，拒绝修改应用文件。');
            return false;
        }
        return true;
    }

    logger.error(`[错误] 不支持在 ${platform} 平台执行安装或还原。`);
    return false;
}

function detectInstallationDir(manualDir) {
    if (manualDir) {
        if (fs.existsSync(manualDir)) {
            let resolved = path.resolve(manualDir);
            if (fs.statSync(resolved).isFile() && resolved.endsWith('app.asar')) {
                resolved = path.dirname(resolved);
            }
            return resolved;
        } else {
            console.error(`[错误] 手动指定的路径不存在: ${manualDir}`);
            process.exit(1);
        }
    }

    const candidates = [];
    if (process.platform === 'win32') {
        const localAppdata = process.env.LOCALAPPDATA;
        if (localAppdata) {
            candidates.push(path.join(localAppdata, 'Programs', 'antigravity'));
        }
        candidates.push("D:\\Antigravity");
        candidates.push("C:\\Program Files\\Antigravity");
    } else if (process.platform === 'darwin') {
        candidates.push("/Applications/Antigravity.app");
        candidates.push(path.join(process.env.HOME || '', 'Applications', 'Antigravity.app'));
    }

    for (const p of candidates) {
        if (fs.existsSync(p)) {
            console.log(`[探测] 成功自动识别到 Antigravity 安装目录: ${p}`);
            return path.resolve(p);
        }
    }

    console.error("[错误] 未找到默认安装目录，请使用 --install-dir 手动指定您的安装路径！");
    process.exit(1);
}

module.exports = {
    findContainingApp,
    shellQuote,
    closeAntigravityProcesses,
    detectInstallationDir
};
