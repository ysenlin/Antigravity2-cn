const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const { SIGNATURE_START } = require('./constants');
const { runCommandSync, runCommandFileSync, runNpmTool, copyFileWithRetry, writeFileWithRetry } = require('./io');
const { findContainingApp, shellQuote } = require('./processes');

function readAsarHeaderString(asarPath) {
    const fd = fs.openSync(asarPath, 'r');
    try {
        const sizePickle = Buffer.alloc(8);
        if (fs.readSync(fd, sizePickle, 0, 8, 0) !== 8) {
            throw new Error('Unable to read ASAR header size');
        }

        const headerSize = sizePickle.readUInt32LE(4);
        const headerPickle = Buffer.alloc(headerSize);
        if (fs.readSync(fd, headerPickle, 0, headerSize, 8) !== headerSize) {
            throw new Error('Unable to read ASAR header');
        }

        const payloadSize = headerPickle.readUInt32LE(0);
        const payloadOffset = headerPickle.length - payloadSize;
        if (payloadOffset < 4 || payloadOffset > headerPickle.length - 4) {
            throw new Error('Invalid ASAR header pickle');
        }

        const stringLength = headerPickle.readInt32LE(payloadOffset);
        const stringOffset = payloadOffset + 4;
        return headerPickle.slice(stringOffset, stringOffset + stringLength).toString();
    } finally {
        fs.closeSync(fd);
    }
}

function getAsarIntegrity(asarPath) {
    const headerString = readAsarHeaderString(asarPath);
    return {
        algorithm: 'SHA256',
        hash: crypto.createHash('SHA256').update(headerString).digest('hex')
    };
}

function findWindowsExecutable(resourcesDir) {
    const candidates = [];
    const resolvedResources = path.resolve(resourcesDir);
    const parent = path.dirname(resolvedResources);
    candidates.push(path.join(parent, 'Antigravity.exe'));
    candidates.push(path.join(parent, 'antigravity.exe'));

    if (fs.existsSync(parent)) {
        for (const entry of fs.readdirSync(parent)) {
            if (/antigravity.*\.exe$/i.test(entry)) {
                candidates.push(path.join(parent, entry));
            }
        }
    }

    return candidates.find(p => fs.existsSync(p)) || '';
}

function getWindowsAuthenticodeStatus(exePath) {
    const script = `(Get-AuthenticodeSignature -LiteralPath ${JSON.stringify(exePath)}).Status.ToString()`;
    const encoded = Buffer.from(script, 'utf16le').toString('base64');
    const candidates = [];
    if (process.platform === 'win32') {
        const whereResult = runCommandFileSync('where.exe', ['pwsh.exe']);
        if (whereResult.success) {
            candidates.push(...whereResult.stdout.split(/\r?\n/).map(value => value.trim()).filter(Boolean));
        }
        candidates.push(path.join(process.env.ProgramFiles || 'C:\\Program Files', 'PowerShell', '7', 'pwsh.exe'));
        candidates.push(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'));
    }

    for (const command of [...new Set(candidates)]) {
        const result = runCommandFileSync(command, [
            '-NoProfile',
            '-NonInteractive',
            '-EncodedCommand',
            encoded
        ]);
        const status = result.success ? result.stdout.trim() : '';
        if (status) return status;
    }
    return '';
}

function ensureWindowsWriteAccess(resourcesDir) {
    if (process.platform !== 'win32') return true;
    const probePath = path.join(resourcesDir, `.ag-write-test-${process.pid}`);
    try {
        writeFileWithRetry(probePath, '', 'utf-8');
        fs.unlinkSync(probePath);
        return true;
    } catch (error) {
        console.error(`[错误] 无法写入 Antigravity 资源目录，请以管理员身份运行安装脚本。详情: ${error.message}`);
        return false;
    }
}

function ensureWindowsExecutableBackup(resourcesDir) {
    if (process.platform !== 'win32') return true;
    const exePath = findWindowsExecutable(resourcesDir);
    if (!exePath) {
        console.error(`[错误] 未找到 Antigravity.exe，无法创建可恢复的 Windows 安装。`);
        return false;
    }

    const backupPath = `${exePath}.bak`;
    if (fs.existsSync(backupPath)) {
        if (isValidWindowsExecutableBackup(backupPath)) return true;
        console.error(`[错误] 现有 Antigravity.exe.bak 无效，拒绝继续安装。`);
        return false;
    }

    const asarPath = path.join(resourcesDir, 'app.asar');
    if (fs.existsSync(asarPath) && fs.readFileSync(asarPath).includes(Buffer.from(SIGNATURE_START))) {
        console.error(`[错误] 当前 app.asar 已包含汉化注入，但不存在官方 Antigravity.exe 备份；拒绝创建不可恢复的伪备份。`);
        return false;
    }

    const signatureStatus = getWindowsAuthenticodeStatus(exePath);
    if (!signatureStatus) {
        console.warn(`[警告] 无法读取 Antigravity.exe 的签名状态；当前 app.asar 未带汉化标记，将按干净安装包创建备份。`);
    }
    if (signatureStatus && !['Valid', 'NotSigned'].includes(signatureStatus)) {
        console.error(`[错误] Antigravity.exe 当前签名状态为 ${signatureStatus}，且不存在官方备份；拒绝把已修改文件当作备份。`);
        return false;
    }

    try {
        copyFileWithRetry(exePath, backupPath);
        if (!isValidWindowsExecutableBackup(backupPath)) {
            fs.rmSync(backupPath, { force: true });
            throw new Error('created backup is not a valid PE executable');
        }
        console.log(`[备份] 已创建官方 Antigravity.exe 备份: ${path.basename(backupPath)}`);
        return true;
    } catch (error) {
        console.error(`[错误] 无法创建 Antigravity.exe 官方备份。详情: ${error.message}`);
        return false;
    }
}

function isValidWindowsExecutableBackup(backupPath) {
    try {
        const stat = fs.statSync(backupPath);
        if (!stat.isFile() || stat.size < 1024 * 1024) return false;
        const fd = fs.openSync(backupPath, 'r');
        try {
            const magic = Buffer.alloc(2);
            return fs.readSync(fd, magic, 0, 2, 0) === 2 && magic.toString('ascii') === 'MZ';
        } finally {
            fs.closeSync(fd);
        }
    } catch (error) {
        return false;
    }
}

function isValidOfficialAsarBackup(backupPath) {
    try {
        const stat = fs.statSync(backupPath);
        if (!stat.isFile() || stat.size === 0) return false;
        readAsarHeaderString(backupPath);
        return !fs.readFileSync(backupPath).includes(Buffer.from(SIGNATURE_START));
    } catch (error) {
        return false;
    }
}

function preflightAsarBackup(resourcesDir, options = {}) {
    const current = path.join(resourcesDir, 'app.asar');
    const backup = current + '.bak';
    try {
        const official = fs.existsSync(backup) ? backup : current;
        if (!isValidOfficialAsarBackup(official)) throw new Error('官方 ASAR 或备份无效');
        const version = file => {
            const fd = fs.openSync(file, 'r');
            try {
                const { header, dataOffset } = require('./asar').readArchiveHeaderSync(fd);
                const entry = header.files['package.json'];
                if (!entry || entry.offset === undefined) throw new Error('ASAR 缺少 package.json');
                const data = Buffer.alloc(Number(entry.size));
                if (fs.readSync(fd, data, 0, data.length, dataOffset + Number(entry.offset)) !== data.length) throw new Error('package.json 不完整');
                const value = JSON.parse(data.toString('utf8')).version;
                if (typeof value !== 'string' || !/^2\./.test(value)) throw new Error('非 Antigravity 2.x 包');
                return value;
            } finally { fs.closeSync(fd); }
        };
        const officialVersion = version(official);
        // Restore may repair a corrupt/missing live archive; installation must
        // never apply a backup from another version to the current archive.
        let currentVersion;
        if (options.restore) {
            try { currentVersion = version(current); } catch (error) { /* missing/corrupt live archive is recoverable */ }
        } else currentVersion = version(current);
        if (currentVersion && currentVersion !== officialVersion) throw new Error('ASAR 官方备份与当前版本不匹配');
        return officialVersion;
    } catch (error) {
        console.error(`[错误] ASAR 预检失败，未修改应用文件。详情: ${error.message}`);
        return false;
    }
}

function preflightWindowsExecutable(resourcesDir, options = {}) {
    if (process.platform !== 'win32') return true;
    const exe = findWindowsExecutable(resourcesDir);
    if (!exe) return false;
    if (fs.existsSync(exe + '.bak')) return isValidWindowsExecutableBackup(exe + '.bak');
    if (options.restore || !isValidWindowsExecutableBackup(exe)) return false;
    if (fs.readFileSync(path.join(resourcesDir, 'app.asar')).includes(Buffer.from(SIGNATURE_START))) return false;
    const status = getWindowsAuthenticodeStatus(exe);
    return !status || ['Valid', 'NotSigned'].includes(status);
}

function restoreWindowsExecutable(resourcesDir) {
    if (process.platform !== 'win32') return { required: false, restored: false };
    const exePath = findWindowsExecutable(resourcesDir);
    if (!exePath) return { required: false, restored: false };

    const backupPath = `${exePath}.bak`;
    if (!fs.existsSync(backupPath)) {
        console.error(`[错误] 未找到官方 Antigravity.exe 备份，无法恢复原始数字签名。`);
        return { required: true, restored: false };
    }
    if (!isValidWindowsExecutableBackup(backupPath)) {
        console.error(`[错误] Antigravity.exe 备份无效，拒绝覆盖当前可执行文件。`);
        return { required: true, restored: false };
    }

    try {
        copyFileWithRetry(backupPath, exePath);
        fs.unlinkSync(backupPath);
        console.log(`[还原] 已恢复官方 Antigravity.exe 并删除备份。`);
        return { required: true, restored: true };
    } catch (error) {
        console.error(`[错误] 无法恢复官方 Antigravity.exe，保留备份文件以便重试。详情: ${error.message}`);
        return { required: true, restored: false };
    }
}

function updateWindowsAsarIntegrity(resourcesDir, integrity) {
    if (process.platform !== 'win32') return true;

    const exePath = findWindowsExecutable(resourcesDir);
    if (!exePath) {
        console.warn(`[警告] 未找到 Antigravity.exe，无法同步 Windows ElectronAsar 资源。`);
        console.warn(`[警告] 如 Windows 版本启用了 ASAR Integrity，修改 app.asar 后可能无法启动。`);
        return false;
    }

    const helperPath = path.join(os.tmpdir(), `ag-update-integrity-${process.pid}.mjs`);
    const integrityJson = JSON.stringify([{
        file: 'resources/app.asar',
        alg: integrity.algorithm,
        value: integrity.hash
    }]);

    const helperContent = `
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const exePath = process.argv[2];
const integrityJson = process.argv[3];
const reseditEntryPath = process.argv[4];
if (!reseditEntryPath) throw new Error('Missing resedit package path');

const ResEdit = await import(pathToFileURL(reseditEntryPath).href);
const data = fs.readFileSync(exePath);
const exe = ResEdit.NtExecutable.from(data, { ignoreCert: true });
const res = ResEdit.NtExecutableResource.from(exe);
const versionInfo = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
const languageInfo = versionInfo[0] ? versionInfo[0].getAvailableLanguages()[0] : { lang: 1033, codepage: 1200 };

for (let i = res.entries.length - 1; i >= 0; i--) {
    const entry = res.entries[i];
    if (String(entry.type).toUpperCase() === 'INTEGRITY' && String(entry.id).toUpperCase() === 'ELECTRONASAR') {
        res.entries.splice(i, 1);
    }
}

const integrityBuffer = Buffer.from(integrityJson, 'utf-8');
res.entries.push({
    type: 'INTEGRITY',
    id: 'ELECTRONASAR',
    bin: integrityBuffer.buffer.slice(integrityBuffer.byteOffset, integrityBuffer.byteOffset + integrityBuffer.length),
    lang: languageInfo.lang,
    codepage: languageInfo.codepage
});

res.outputResource(exe);
const output = Buffer.from(exe.generate());
let writeError;
for (let attempt = 1; attempt <= 20; attempt++) {
    try {
        fs.writeFileSync(exePath, output);
        writeError = null;
        break;
    } catch (error) {
        writeError = error;
        if (attempt < 20) await new Promise(resolve => setTimeout(resolve, 500));
    }
}
if (writeError) throw writeError;

const verifyExe = ResEdit.NtExecutable.from(output, { ignoreCert: true });
const verifyResources = ResEdit.NtExecutableResource.from(verifyExe);
const verifyEntry = verifyResources.entries.find(entry =>
    String(entry.type).toUpperCase() === 'INTEGRITY' &&
    String(entry.id).toUpperCase() === 'ELECTRONASAR'
);
if (!verifyEntry || Buffer.from(verifyEntry.bin).toString('utf-8') !== integrityJson) {
    throw new Error('Windows ELECTRONASAR resource verification failed');
}
`;

    let packageDir = '';
    try {
        writeFileWithRetry(helperPath, helperContent, 'utf-8');
        packageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-resedit-'));
        const vendoredResedit = path.join(__dirname, '..', 'vendor', 'node_modules', 'resedit', 'dist', 'index.js');
        let reseditEntryPath = vendoredResedit;
        if (!fs.existsSync(reseditEntryPath)) {
            const installRes = runNpmTool('npm', [
                'install', '--no-save', '--no-package-lock', '--ignore-scripts', '--no-audit', '--no-fund',
                '--prefix', packageDir, 'resedit@2.0.3'
            ]);
            reseditEntryPath = path.join(packageDir, 'node_modules', 'resedit', 'dist', 'index.js');
            if (!installRes.success || !fs.existsSync(reseditEntryPath)) {
                console.warn(`[警告] 无法准备 Windows ElectronAsar 资源工具 resedit@2.0.3。`);
                console.warn(`详情: ${installRes.stderr || installRes.stdout}`);
                return false;
            }
        }

        const res = runCommandFileSync(process.execPath, [helperPath, exePath, integrityJson, reseditEntryPath]);
        if (!res.success) {
            console.warn(`[警告] Windows ElectronAsar 资源同步失败。`);
            console.warn(`详情: ${res.stderr || res.stdout}`);
            return false;
        }

        console.log(`[校验] Windows ElectronAsar 资源已同步: ${integrity.hash}`);
        const powerShell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
        const signatureScript = `(Get-AuthenticodeSignature -LiteralPath ${JSON.stringify(exePath)}).Status.ToString()`;
        const signatureRes = runCommandFileSync(powerShell, [
            '-NoProfile',
            '-NonInteractive',
            '-EncodedCommand',
            Buffer.from(signatureScript, 'utf16le').toString('base64')
        ]);
        const signatureStatus = signatureRes.success ? signatureRes.stdout.trim() : 'Unknown';
        if (signatureStatus === 'Valid') {
            console.log(`[签名] Windows Authenticode 状态: Valid`);
        } else {
            console.warn(`[签名] Windows Authenticode 状态: ${signatureStatus || 'Unknown'}`);
            console.warn(`[说明] 修改 Antigravity.exe 内的 ASAR 完整性资源后无法保留官方签名；普通电脑可继续使用，强制签名环境需由管理员使用自有证书重新签名。`);
        }
        return true;
    } finally {
        try { fs.rmSync(helperPath, { force: true }); } catch (error) {
            console.warn(`[警告] 无法清理临时完整性脚本: ${error.message}`);
        }
        if (packageDir) {
            try { fs.rmSync(packageDir, { recursive: true, force: true }); } catch (error) {
                console.warn(`[警告] 无法清理临时 resedit 目录: ${error.message}`);
            }
        }
    }
}

function updateElectronAsarIntegrity(resourcesDir) {
    const asarPath = path.join(resourcesDir, 'app.asar');
    if (!fs.existsSync(asarPath)) return true;

    const integrity = getAsarIntegrity(asarPath);

    if (process.platform === 'win32') {
        return updateWindowsAsarIntegrity(resourcesDir, integrity);
    }

    if (process.platform !== 'darwin') return true;

    const targetApp = findContainingApp(resourcesDir);
    if (!targetApp) {
        console.error(`[错误] 未能从路径 ${resourcesDir} 识别到有效的 .app 路径，无法同步 ElectronAsarIntegrity。`);
        return false;
    }

    const infoPlistPath = path.join(targetApp, 'Contents', 'Info.plist');
    if (!fs.existsSync(infoPlistPath) || !fs.existsSync(asarPath)) return false;

    const getRes = runCommandSync(`/usr/libexec/PlistBuddy -c "Print :ElectronAsarIntegrity:Resources/app.asar:hash" ${shellQuote(infoPlistPath)}`);
    if (!getRes.success) {
        console.error(`[错误] 无法读取 ElectronAsarIntegrity 配置。详情: ${getRes.stderr || getRes.stdout}`);
        return false;
    }

    const setHashRes = runCommandSync(`/usr/libexec/PlistBuddy -c "Set :ElectronAsarIntegrity:Resources/app.asar:hash ${integrity.hash}" ${shellQuote(infoPlistPath)}`);
    const setAlgorithmRes = runCommandSync(`/usr/libexec/PlistBuddy -c "Set :ElectronAsarIntegrity:Resources/app.asar:algorithm ${integrity.algorithm}" ${shellQuote(infoPlistPath)}`);
    if (!setHashRes.success || !setAlgorithmRes.success) {
        console.warn(`[警告] ElectronAsarIntegrity 同步失败，可能会导致 macOS/Electron 校验异常。`);
        console.warn(`详情: ${setHashRes.stderr || setAlgorithmRes.stderr}`);
        return false;
    }

    console.log(`[校验] ElectronAsarIntegrity 已同步: ${integrity.hash}`);
    return true;
}

function resignAppOnMac(anyPath) {
    if (process.platform !== 'darwin') return true;

    const targetApp = findContainingApp(anyPath);

    if (!targetApp || !fs.existsSync(targetApp)) {
        console.warn(`[警告] 未能从路径 ${anyPath} 识别到有效的 .app 路径，跳过重新签名。`);
        return false;
    }

    console.log(`[签名] 检测到 macOS 平台，正在对应用包进行本地 ad-hoc 深度重签名: ${targetApp} ...`);

    // 官方签名在修改 app.asar/Info.plist 后不再有效。先移除下载隔离标记，
    // 否则其他 Mac 仍可能按原公证票据执行 Gatekeeper 校验并提示应用已损坏。
    runCommandFileSync('/usr/bin/xattr', ['-dr', 'com.apple.quarantine', targetApp]);

    const signArgs = ['--force', '--deep', '--sign', '-', '--timestamp=none', targetApp];
    let signRes = runCommandFileSync('/usr/bin/codesign', signArgs);

    // 从压缩包复制到其他电脑时，Finder 资源叉等扩展属性可能阻止 codesign。
    // 只在命中该类错误时清理应用包扩展属性后重试一次。
    const signError = `${signRes.stderr}\n${signRes.stdout}`;
    if (!signRes.success && /resource fork|Finder information|detritus/i.test(signError)) {
        runCommandFileSync('/usr/bin/xattr', ['-cr', targetApp]);
        signRes = runCommandFileSync('/usr/bin/codesign', signArgs);
    }

    if (!signRes.success) {
        console.error(`[错误] 重新签名失败，已停止安装，避免留下无法启动的应用。详情:\n${signRes.stderr}\n${signRes.stdout}`);
        return false;
    }

    const verifyRes = runCommandFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', '--verbose=2', targetApp]);
    if (!verifyRes.success) {
        console.error(`[错误] 签名后校验失败，已停止安装。详情:\n${verifyRes.stderr}\n${verifyRes.stdout}`);
        return false;
    }

    console.log(`[签名] 重新签名并校验成功！`);
    return true;
}

module.exports = {
    readAsarHeaderString,
    getAsarIntegrity,
    ensureWindowsWriteAccess,
    ensureWindowsExecutableBackup,
    isValidOfficialAsarBackup,
    preflightAsarBackup,
    preflightWindowsExecutable,
    restoreWindowsExecutable,
    updateElectronAsarIntegrity,
    resignAppOnMac
};
