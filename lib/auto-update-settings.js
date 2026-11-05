const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createInterface } = require('node:readline');

function getAutoUpdateSettingsPath({ platform = process.platform, homeDir = os.homedir(), appData = process.env.APPDATA } = {}) {
    if (platform === 'darwin') return path.posix.join(homeDir, 'Library', 'Application Support', 'Antigravity', 'app_storage.json');
    if (platform === 'win32') return path.win32.join(appData || path.win32.join(homeDir, 'AppData', 'Roaming'), 'Antigravity', 'app_storage.json');
    throw new Error('自动更新配置目前仅支持 Windows 和 macOS');
}

function disableAutoUpdateChecking(filename) {
    const exists = fs.existsSync(filename);
    const stat = exists ? fs.lstatSync(filename) : null;
    if (stat && !stat.isFile()) throw new Error('自动更新配置必须是普通文件');
    const original = exists ? fs.readFileSync(filename, 'utf8') : '';
    let settings;
    try {
        settings = original.trim() ? JSON.parse(original) : {};
    } catch {
        throw new Error('自动更新配置 JSON 无效，未修改文件');
    }
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) throw new Error('自动更新配置必须是 JSON 对象');
    if (settings.autoCheckForUpdates === 'false') return false;
    settings.autoCheckForUpdates = 'false';
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    const temporary = filename + `.localization-${process.pid}.tmp`;
    let created = false;
    try {
        const fd = fs.openSync(temporary, 'wx', stat ? stat.mode & 0o777 : 0o600);
        created = true;
        try {
            fs.writeFileSync(fd, JSON.stringify(settings, null, 2) + '\n');
        } finally {
            fs.closeSync(fd);
        }
        fs.renameSync(temporary, filename);
    } finally {
        if (created && fs.existsSync(temporary)) fs.unlinkSync(temporary);
    }
    return true;
}

async function chooseDisableAutoUpdates(choice, { input = process.stdin, output = process.stdout, timeoutMs = 10000 } = {}) {
    if (typeof choice === 'boolean') return choice;
    const rl = createInterface({ input, output });
    output.write('自动更新可能覆盖汉化文件。关闭后仍可手动更新，也可在应用设置中重新开启。\n');
    output.write('是否关闭自动更新？[Y/n]（默认：是，10 秒无输入自动关闭；输入 n 回车保留配置）: ');
    return new Promise((resolve, reject) => {
        let settled = false;
        const finish = (value, error) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            rl.close();
            if (error) reject(error);
            else resolve(value);
        };
        const timer = setTimeout(() => {
            output.write('\n[更新] 等待超时，采用默认选择：关闭自动更新。\n');
            finish(true);
        }, timeoutMs);
        rl.on('line', answer => {
            answer = answer.trim();
            if (/^(?:y|yes|是)?$/i.test(answer)) finish(true);
            else if (/^(?:n|no|否)$/i.test(answer)) finish(false);
            else output.write('请输入 Y（是）或 N（否），直接回车选择是: ');
        });
        rl.once('SIGINT', () => finish(undefined, new Error('已取消自动更新配置修改')));
        rl.once('error', error => finish(undefined, error));
    });
}

module.exports = { getAutoUpdateSettingsPath, disableAutoUpdateChecking, chooseDisableAutoUpdates };
