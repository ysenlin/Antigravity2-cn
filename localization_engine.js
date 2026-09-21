// Antigravity 2.x (2.15.1) Simplified Chinese Localization Engine
const fs = require('fs');
const path = require('path');
const { ISOLATED_COPY_MARKER, SIGNATURE_START } = require('./lib/constants');
const { loadDictionary } = require('./lib/dictionary');
const { closeAntigravityProcesses, detectInstallationDir } = require('./lib/processes');
const { copyFileWithRetry, retryFileOperation, runNpxCommand } = require('./lib/io');
const { ensureWindowsWriteAccess, ensureWindowsExecutableBackup, isValidOfficialAsarBackup, restoreWindowsExecutable, updateElectronAsarIntegrity, resignAppOnMac } = require('./lib/integrity');
const { patchConversationTitlePrompt, restoreConversationTitlePrompt } = require('./lib/title-prompt');
const { findMissingRequiredInjectionSurfaces, abortInjectionBeforePack, inject2xBundles } = require('./lib/injections');

function validateIsolatedCopyMode(resourcesDir, manualDir, isolatedCopy, logger = console) {
    if (!isolatedCopy) return true;
    if (!manualDir) {
        logger.error('[错误] --isolated-copy 必须与 --install-dir 一起使用。');
        return false;
    }
    const markerPath = path.join(resourcesDir, ISOLATED_COPY_MARKER);
    if (!fs.existsSync(markerPath)) {
        logger.error(`[错误] 隔离副本缺少标记文件: ${markerPath}`);
        return false;
    }
    return true;
}

function install20(resourcesDir, options = {}) {
    const asarPath = path.join(resourcesDir, "app.asar");
    const bakPath = path.join(resourcesDir, "app.asar.bak");

    if (!fs.existsSync(asarPath)) {
        console.error(`[错误] 未在资源目录中找到 app.asar: ${resourcesDir}`);
        return false;
    }
    if (!validateIsolatedCopyMode(resourcesDir, options.manualDir, options.isolatedCopy)) {
        return false;
    }

    try {
        loadDictionary();
    } catch (error) {
        console.error(`[错误] 词典预检失败，拒绝继续安装: ${error.message}`);
        return false;
    }

    if (!closeAntigravityProcesses({ skipProcessStop: options.isolatedCopy })) {
        return false;
    }

    if (!ensureWindowsWriteAccess(resourcesDir) || !ensureWindowsExecutableBackup(resourcesDir)) {
        return false;
    }

    // 1. 备份
    if (!fs.existsSync(bakPath)) {
        const asarContent = fs.readFileSync(asarPath);
        if (asarContent.includes(Buffer.from(SIGNATURE_START))) {
            console.error(`[错误] 当前 app.asar 已包含汉化注入，但未找到官方备份 app.asar.bak；拒绝继续安装，以免失去还原能力。`);
            return false;
        } else {
            console.log(`[备份] 正在创建官方原始包备份: app.asar.bak ...`);
            copyFileWithRetry(asarPath, bakPath);
            if (!isValidOfficialAsarBackup(bakPath)) {
                fs.rmSync(bakPath, { force: true });
                console.error(`[错误] 创建的 app.asar.bak 校验失败，已停止安装。`);
                return false;
            }
            console.log(`[备份] 备份成功！`);
        }
    } else if (!isValidOfficialAsarBackup(bakPath)) {
        console.error(`[错误] 现有 app.asar.bak 无效或包含汉化注入，拒绝继续安装。`);
        return false;
    }

    // 2. 临时提取目录
    const tempDir = path.join(__dirname, "_temp_asar");
    if (fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true, force: true });
    }

    console.log(`[解包] 正在使用 npx 提取 app.asar...`);
    const extractRes = runNpxCommand(['-y', '@electron/asar', 'extract', asarPath, tempDir]);
    if (!extractRes.success || !fs.existsSync(tempDir)) {
        console.error(`[错误] 解包失败，可能是由于系统未安装 Node.js/npm 或者网络限制。`);
        console.error(`详情: ${extractRes.stderr}\n${extractRes.stdout}`);
        try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (error) {}
        return false;
    }

    const missingSurfaces = findMissingRequiredInjectionSurfaces(tempDir);
    if (missingSurfaces.length > 0) {
        return abortInjectionBeforePack(tempDir, `当前 2.x 包缺少必需注入面: ${missingSurfaces.join(', ')}`);
    }

    try {
        if (!inject2xBundles(tempDir)) return false;
    } catch (error) {
        return abortInjectionBeforePack(tempDir, `ASAR 注入异常: ${error.message}`);
    }

    // 4. 重新打包
    console.log(`[打包] 正在将修改后的内容打包回 app.asar...`);
    let packRes;
    try {
        packRes = runNpxCommand(['-y', '@electron/asar', 'pack', tempDir, asarPath]);
    } catch (error) {
        console.error(`[错误] ASAR 打包异常: ${error.message}`);
        return rollbackFailed20(resourcesDir, 'ASAR 打包失败', options);
    }
    
    // 5. 清理临时文件夹
    try {
        fs.rmSync(tempDir, { recursive: true, force: true });
    } catch (error) {
        console.warn(`[警告] 无法清理临时 ASAR 目录: ${error.message}`);
    }

    if (!packRes.success) {
        console.error(`[错误] 打包失败。`);
        console.error(`详情: ${packRes.stderr}\n${packRes.stdout}`);
        return rollbackFailed20(resourcesDir, 'ASAR 打包失败', options);
    }

    try {
        if (!updateElectronAsarIntegrity(resourcesDir)) {
            return rollbackFailed20(resourcesDir, 'ASAR 完整性同步失败', options);
        }
    } catch (error) {
        console.error(`[错误] ASAR 完整性同步异常: ${error.message}`);
        return rollbackFailed20(resourcesDir, 'ASAR 完整性同步失败', options);
    }
    // 标题补丁必须在外层重签之前：macOS 上改 language_server 字节后需先重签该二进制，再重签 .app。
    try {
        if (!patchConversationTitlePrompt(resourcesDir, {
            strictHash: options.strictLanguageServerHash === true,
        })) {
            return rollbackFailed20(resourcesDir, '会话标题语言补丁失败', options);
        }
    } catch (error) {
        console.error(`[错误] 会话标题语言补丁异常: ${error.message}`);
        return rollbackFailed20(resourcesDir, '会话标题语言补丁失败', options);
    }
    try {
        if (!resignAppOnMac(resourcesDir)) {
            return rollbackFailed20(resourcesDir, '应用重签名失败', options);
        }
    } catch (error) {
        console.error(`[错误] 应用重签名异常: ${error.message}`);
        return rollbackFailed20(resourcesDir, '应用重签名失败', options);
    }
    console.log(`[√] Antigravity 2.x 汉化部署完成！`);
    return true;
}

function rollbackFailed20(resourcesDir, reason, options = {}) {
    console.error(`[回滚] ${reason}，正在恢复官方文件...`);
    try {
        if (restore20(resourcesDir, options)) {
            console.error(`[回滚] 官方文件已恢复，本次汉化未安装。`);
            return false;
        }
    } catch (error) {
        console.error(`[严重错误] 自动回滚异常: ${error.message}`);
    }
    console.error(`[严重错误] 自动回滚失败。官方备份仍保留，请重新运行卸载还原脚本。`);
    return false;
}

function restore20(resourcesDir, options = {}) {
    const asarPath = path.join(resourcesDir, "app.asar");
    const bakPath = path.join(resourcesDir, "app.asar.bak");

    if (!validateIsolatedCopyMode(resourcesDir, options.manualDir, options.isolatedCopy)) {
        return false;
    }

    if (!fs.existsSync(bakPath)) {
        console.log("[!] 未找到备份文件 app.asar.bak，可能尚未安装过汉化或备份被删除。");
        return false;
    }
    if (!isValidOfficialAsarBackup(bakPath)) {
        console.error(`[错误] app.asar.bak 无效或包含汉化注入，拒绝执行还原。`);
        return false;
    }

    if (!closeAntigravityProcesses({ skipProcessStop: options.isolatedCopy })) {
        return false;
    }
    
    console.log("[还原] 正在用官方备份文件恢复...");
    if (!ensureWindowsWriteAccess(resourcesDir)) {
        return false;
    }

    try {
        copyFileWithRetry(bakPath, asarPath);
    } catch (error) {
        console.error(`[错误] 无法恢复官方 app.asar，保留备份文件以便重试。详情: ${error.message}`);
        return false;
    }

    const titlePromptRestore = restoreConversationTitlePrompt(resourcesDir, {
        strictHash: options.strictLanguageServerHash === true,
    });
    if (titlePromptRestore.required && !titlePromptRestore.restored) {
        return false;
    }

    const executableRestore = restoreWindowsExecutable(resourcesDir);
    if (executableRestore.required && !executableRestore.restored) {
        return false;
    }
    if (!executableRestore.restored && !updateElectronAsarIntegrity(resourcesDir)) {
        return false;
    }
    if (!resignAppOnMac(resourcesDir)) {
        return false;
    }
    try {
        retryFileOperation(() => fs.unlinkSync(bakPath), `delete ${bakPath}`);
    } catch (error) {
        console.error(`[错误] 官方文件已恢复，但无法删除 app.asar.bak。请关闭占用程序后重试。详情: ${error.message}`);
        return false;
    }
    console.log("[√] 官方 app.asar 已成功恢复！");
    return true;
}

// ==========================================
// 入口
// ==========================================
function printUsage(logger = console) {
    logger.log('用法: node localization_engine.js [--huifu] [--install-dir <目录>] [--isolated-copy] [--strict-language-server-hash]');
    logger.log('  --huifu                 还原官方英文文件');
    logger.log('  --install-dir <目录>    指定 Antigravity 安装目录');
    logger.log('  --isolated-copy         仅操作带标记的隔离副本');
    logger.log('  --strict-language-server-hash  language_server 仅接受内置官方哈希（关闭自举）');
    logger.log('  --help, -h              显示此帮助');
}

function parseCliArgs(args, logger = console) {
    let huifu = false;
    let manualDir = "";
    let isolatedCopy = false;
    let strictLanguageServerHash = false;

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === '--help' || arg === '-h') {
            return { help: true };
        }
        if (arg === '--huifu') {
            huifu = true;
        } else if (arg === '--install-dir') {
            const next = args[i + 1];
            if (next === undefined || next === '' || next.startsWith('-')) {
                logger.error('[错误] --install-dir 必须指定路径。');
                return null;
            }
            manualDir = next;
            i++;
        } else if (arg === '--isolated-copy') {
            isolatedCopy = true;
        } else if (arg === '--strict-language-server-hash') {
            strictLanguageServerHash = true;
        } else {
            logger.error(`[错误] 未知参数: ${arg}`);
            return null;
        }
    }

    return { help: false, huifu, manualDir, isolatedCopy, strictLanguageServerHash };
}

function main() {
    const parsed = parseCliArgs(process.argv.slice(2));
    if (!parsed) {
        process.exit(1);
        return;
    }
    if (parsed.help) {
        printUsage();
        return;
    }
    const { huifu, manualDir, isolatedCopy, strictLanguageServerHash } = parsed;

    if (isolatedCopy && !manualDir) {
        console.error('[错误] --isolated-copy 必须与 --install-dir 一起使用。');
        process.exit(1);
        return;
    }

    // 1. 探测路径
    const installDir = detectInstallationDir(manualDir);
    
    // 2. 找到 resources 资源目录
    let resourcesDir = "";
    if (fs.existsSync(path.join(installDir, "resources"))) {
        resourcesDir = path.join(installDir, "resources");
    } else if (fs.existsSync(path.join(installDir, "Contents", "Resources"))) {
        resourcesDir = path.join(installDir, "Contents", "Resources");
    } else if (installDir.replace(/\\/g, "/").replace(/\/$/, "").toLowerCase().endsWith("/resources")) {
        resourcesDir = installDir;
    } else {
        if (fs.existsSync(path.join(installDir, "app.asar"))) {
            resourcesDir = installDir;
        } else {
            resourcesDir = path.join(installDir, "resources");
        }
    }

    if (!fs.existsSync(resourcesDir)) {
        console.error(`[错误] 无法定位有效的资源(resources)目录: ${resourcesDir}`);
        process.exit(1);
    }

    // 3. 根据架构执行
    const asarPath = path.join(resourcesDir, "app.asar");
    const asarBackupPath = path.join(resourcesDir, "app.asar.bak");
    const hasAsar = fs.existsSync(asarPath);
    const canRestoreMissingAsar = huifu
        && fs.existsSync(asarBackupPath)
        && isValidOfficialAsarBackup(asarBackupPath);
    if (!hasAsar && !canRestoreMissingAsar) {
        console.error('[错误] 仅支持 Antigravity 2.x 目录：安装必须包含 app.asar；缺失 app.asar 的还原必须包含有效 app.asar.bak。');
        process.exit(1);
        return;
    }

    let success = false;
    const operationOptions = { isolatedCopy, manualDir, strictLanguageServerHash };
    if (huifu) {
        console.log("====== 正在卸载中文汉化，恢复官方原版 ======");
        success = restore20(resourcesDir, operationOptions);
    } else {
        console.log("====== 正在安装 Antigravity 中文汉化 ======");
        success = install20(resourcesDir, operationOptions);
    }

    if (!success) {
        process.exit(1);
    }
}

module.exports = {
    validateIsolatedCopyMode,
    parseCliArgs,
    printUsage,
    install20,
    restore20,
    rollbackFailed20,
    main
};

if (require.main === module) main();
