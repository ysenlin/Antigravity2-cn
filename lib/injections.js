const fs = require('fs');
const path = require('path');
const { SIGNATURE_START, SIGNATURE_END, REQUIRED_2X_INJECTION_SURFACES } = require('./constants');
const { writeFileWithRetry } = require('./io');
const { loadDictionary } = require('./dictionary');
const { translateCompositeErrorText } = require('./composite-errors');
const { createRuntimeLabelTranslator } = require('./runtime-labels');
const { createMissingTranslationAudit } = require('./runtime-audit');
const { generateJs } = require('./renderer');
const { prepareNativeFrontend, requiredNativeOwnerSha256 } = require('./frontend-assets');
const { localizeWslProvisionSplash } = require('./wsl-splash');
const { RAW_SSH_DIALOG_FIELDS, remoteSshSurfaces, localizeRemoteSshBundles } = require('./remote-ssh');

const MENU_MARKER_START = '/* --- NATIVE MENU TRANSLATION START --- */';
const MENU_MARKER_END = '/* --- NATIVE MENU TRANSLATION END --- */';
const TRAY_MARKER_START = '/* --- TRAY TRANSLATION START --- */';
const TRAY_MARKER_END = '/* --- TRAY TRANSLATION END --- */';
const CONTEXT_MENU_MARKER_START = '/* --- CONTEXT MENU TRANSLATION START --- */';
const CONTEXT_MENU_MARKER_END = '/* --- CONTEXT MENU TRANSLATION END --- */';

function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cleanMarkedBlock(content, startMark, endMark) {
    const startIdx = content.indexOf(startMark);
    const endIdx = content.indexOf(endMark, startIdx + startMark.length);
    if (startIdx === -1 || endIdx === -1 || startIdx >= endIdx) return content;

    const lineStart = content.lastIndexOf('\n', startIdx - 1) + 1;
    const indentation = content.substring(lineStart, startIdx);
    if (!/^[\t ]*$/.test(indentation)) {
        return content.substring(0, startIdx) + content.substring(endIdx + endMark.length);
    }

    const rawBefore = content.substring(0, lineStart);
    const rawAfter = content.substring(endIdx + endMark.length);
    const newlineMatch = rawBefore.match(/\r?\n/) || rawAfter.match(/\r?\n/);
    const newline = newlineMatch ? newlineMatch[0] : '\n';
    const before = rawBefore.trimEnd();
    const after = rawAfter.replace(/^\s*/, '');
    if (!before) return after;
    if (!after) return before + newline;
    return before + newline + indentation + after;
}

function cleanJsContent(content) {
    return cleanMarkedBlock(content, SIGNATURE_START, SIGNATURE_END);
}

function cleanMenuJsContent(content) {
    const asyncHook = `void addWslConnectMenu(menu).finally(() => {
        translateMenu(menu.items);
        electron_1.Menu.setApplicationMenu(menu);
    });`;
    let cleaned = cleanMarkedBlock(content, MENU_MARKER_START, MENU_MARKER_END)
        .replace(asyncHook, 'void addWslConnectMenu(menu);');
    cleaned = cleaned.replace(/\n[\t ]*translateMenu\(menu\.items\);\r?\n(?=[\t ]*electron_1\.Menu\.setApplicationMenu\(menu\);)/, '\n');
    cleaned = cleanMarkedBlock(cleaned, "// ==========================================", "translateMenu(menu.items);");
    return cleaned;
}

function cleanTrayJsContent(content) {
    return cleanMarkedBlock(content, TRAY_MARKER_START, TRAY_MARKER_END)
        .replace('electron_1.Menu.buildFromTemplate(actions.map(translateTrayMenuItem))', 'electron_1.Menu.buildFromTemplate(actions)')
        .replace('new electron_1.MenuItem(translateTrayMenuItem(options))', 'new electron_1.MenuItem(options)')
        .replace('const head = section.length > 0 ? [...section.map(translateTrayMenuItem), { type: \'separator\' }] : [];', 'const head = section.length > 0 ? [...section, { type: \'separator\' }] : [];');
}

function countOccurrences(content, value) {
    return content.split(value).length - 1;
}

function cleanContextMenuJsContent(content) {
    return cleanMarkedBlock(content, CONTEXT_MENU_MARKER_START, CONTEXT_MENU_MARKER_END)
        .replaceAll("label: translateContextMenuLabel(item.label ?? '')", "label: item.label ?? ''");
}

function patchContextMenuJsContent(content) {
    const marked = countOccurrences(content, CONTEXT_MENU_MARKER_START) || countOccurrences(content, CONTEXT_MENU_MARKER_END);
    if (marked && (countOccurrences(content, CONTEXT_MENU_MARKER_START) !== 1 || countOccurrences(content, CONTEXT_MENU_MARKER_END) !== 1)) return null;
    const cleaned = cleanContextMenuJsContent(content);
    if (cleaned.includes(CONTEXT_MENU_MARKER_START) || cleaned.includes(CONTEXT_MENU_MARKER_END)) return null;

    const anchor = 'function buildContextMenuTemplate(items, onSelect) {';
    if (countOccurrences(cleaned, anchor) !== 1) return null;
    const start = cleaned.indexOf(anchor);
    const endMatch = /\r?\n}(?=\r?\n|$)/.exec(cleaned.slice(start));
    if (!endMatch) return null;
    const end = start + endMatch.index + endMatch[0].length;
    const builder = cleaned.slice(start, end);
    const label = "label: item.label ?? ''";
    // Both submenu headers and leaf items use this label; leave IDs and actions intact.
    if (countOccurrences(builder, label) !== 2) return null;
    const block = `${CONTEXT_MENU_MARKER_START}
const contextMenuDictionary = ${JSON.stringify(loadDictionary())};
function translateContextMenuLabel(label) {
    if (typeof label !== 'string') return label;
    if (Object.prototype.hasOwnProperty.call(contextMenuDictionary, label)) {
        return contextMenuDictionary[label];
    }
    const defaultSuffix = ' (Default)';
    if (label.endsWith(defaultSuffix)) {
        const base = label.slice(0, -defaultSuffix.length);
        if (Object.prototype.hasOwnProperty.call(contextMenuDictionary, base)) {
            return contextMenuDictionary[base] + ' (默认)';
        }
    }
    return label;
}
${CONTEXT_MENU_MARKER_END}
`;
    return cleaned.slice(0, start) + block
        + builder.replaceAll(label, "label: translateContextMenuLabel(item.label ?? '')")
        + cleaned.slice(end);
}

function menuTranslationBlock() {
    return `${MENU_MARKER_START}
const translations = {
    'File': '文件', 'Edit': '编辑', 'View': '视图', 'Window': '窗口', 'Help': '帮助',
    'New Window': '新建窗口', 'Create Project': '创建项目', 'Command Palette': '命令面板',
    'Docs': '文档', 'Check for Updates': '检查更新', 'Check for Updates...': '检查更新...',
    'Toggle Developer Tools': '切换开发者工具', 'Undo': '撤销', 'Redo': '重做', 'Cut': '剪切',
    'Copy': '复制', 'Paste': '粘贴', 'Select All': '全选', 'Minimize': '最小化',
    'Maximize': '最大化', 'Close': '关闭', 'Zoom': '缩放', 'Reset Zoom': '重置缩放',
    'Zoom In': '放大', 'Zoom Out': '缩小', 'Toggle Full Screen': '切换全屏',
    'About Antigravity': '关于 Antigravity', 'Services': '服务', 'Hide Antigravity': '隐藏 Antigravity',
    'Hide Others': '隐藏其他', 'Show All': '显示全部', 'Quit Antigravity': '退出 Antigravity',
    'Close Window': '关闭窗口', 'Paste and Match Style': '粘贴并匹配样式', 'Delete': '删除',
    'Substitutions': '替换', 'Speech': '语音', 'Reload': '重新加载', 'Force Reload': '强制重新加载',
    'Show Substitutions': '显示替换', 'Smart Quotes': '智能引号', 'Smart Dashes': '智能破折号',
    'Text Replacement': '文本替换', 'Start Speaking': '开始朗读', 'Stop Speaking': '停止朗读',
    'Actual Size': '实际大小', 'Bring All to Front': '前置全部窗口',
    'Connect to WSL': '连接到 WSL', 'Reopen Locally': '在本地重新打开'
};
function translateMenu(items) {
    for (const item of items) {
        const label = item.label || '';
        const mnemonicMatch = label.match(/&([a-zA-Z])/);
        const mnemonic = mnemonicMatch ? "(&" + mnemonicMatch[1] + ")" : '';
        const cleanLabel = mnemonicMatch ? label.replace('&', '').trim() : label.trim();
        if (translations[cleanLabel]) item.label = translations[cleanLabel] + mnemonic;
        if (item.submenu && item.submenu.items) translateMenu(item.submenu.items);
    }
}
${MENU_MARKER_END}`;
}

function patchMenuJsContent(content) {
    const marked = countOccurrences(content, MENU_MARKER_START) || countOccurrences(content, MENU_MARKER_END);
    if (marked) {
        if (countOccurrences(content, MENU_MARKER_START) !== 1 || countOccurrences(content, MENU_MARKER_END) !== 1) return null;
        const cleaned = cleanMenuJsContent(content);
        // 允许同一标记块升级到当前映射；锚点丢失时 fail closed。
        return patchMenuJsContent(cleaned);
    }

    const cleaned = cleanMenuJsContent(content);
    const target = 'electron_1.Menu.setApplicationMenu(menu);';
    const callCount = countOccurrences(cleaned, target);
    const block = menuTranslationBlock();
    const firstTarget = cleaned.indexOf(target);
    if (callCount === 1) {
        return cleaned.slice(0, firstTarget) + block + `\n    translateMenu(menu.items);\n    ` + cleaned.slice(firstTarget);
    }
    if (callCount !== 2 || countOccurrences(cleaned, 'void addWslConnectMenu(menu);') !== 1) return null;

    const asyncHook = `void addWslConnectMenu(menu).finally(() => {
        translateMenu(menu.items);
        electron_1.Menu.setApplicationMenu(menu);
    });`;
    return (cleaned.slice(0, firstTarget) + block + '\n    ' + cleaned.slice(firstTarget))
        .replace('void addWslConnectMenu(menu);', asyncHook);
}

function patchMainDockMenuContent(content) {
    const dockAnchorCount = countOccurrences(content, 'electron_1.app.dock.setMenu(dockMenu);');
    if (dockAnchorCount === 0) return content;
    if (dockAnchorCount !== 1) return null;
    const source = "label: 'New Window',";
    const localized = "label: '新建窗口',";
    if (countOccurrences(content, source) + countOccurrences(content, localized) !== 1) return null;
    return content.replace(source, localized);
}

function trayTranslationBlock() {
    return `${TRAY_MARKER_START}
const trayTranslations = {
    'No agents running': '无运行中的智能体',
    'Open Antigravity': '打开 Antigravity',
    'Quit': '退出',
    'Connect to WSL': '连接到 WSL',
    'Reopen Locally': '在本地重新打开',
    'Stop all agents': '停止所有智能体',
    'Stop all desktop agents': '停止所有桌面智能体',
    'Review in Hub': '在中心查看',
    'Deny && Stop': '拒绝并停止',
    'Stop': '停止'
};
const trayComputerStatusTranslations = {
    'Needs confirmation': '需要确认',
    'Needs permission': '需要权限',
    "You're in control": '你正在控制',
    'Working': '正在工作'
};
function translateTrayLabel(label) {
    if (typeof label !== 'string') return label;
    if (trayTranslations[label]) return trayTranslations[label];
    const sep = ' · ';
    const idx = label.lastIndexOf(sep);
    if (idx > 0) {
        const suffix = label.slice(idx + sep.length);
        if (trayComputerStatusTranslations[suffix]) {
            let prefix = label.slice(0, idx);
            if (prefix === 'Agent') prefix = '智能体';
            else if (prefix.startsWith('Agent — ')) prefix = '智能体 — ' + prefix.slice('Agent — '.length);
            return prefix + sep + trayComputerStatusTranslations[suffix];
        }
    }
    return label;
}
function translateTrayMenuItem(item) {
    if (!item || typeof item !== 'object') return item;
    const translated = { ...item };
    if (typeof translated.label === 'string') translated.label = translateTrayLabel(translated.label);
    if (Array.isArray(translated.submenu)) translated.submenu = translated.submenu.map(translateTrayMenuItem);
    return translated;
}
${TRAY_MARKER_END}`;
}

function patchTrayJsContent(content) {
    const marked = countOccurrences(content, TRAY_MARKER_START) || countOccurrences(content, TRAY_MARKER_END);
    if (marked) {
        if (countOccurrences(content, TRAY_MARKER_START) !== 1 || countOccurrences(content, TRAY_MARKER_END) !== 1) return null;
        const cleaned = cleanTrayJsContent(content);
        // 允许同一标记块升级到当前映射；锚点丢失时 fail closed。
        return patchTrayJsContent(cleaned);
    }

    const cleaned = cleanTrayJsContent(content);
    // 2.10-2.18: createTray(actions); 2.19+: createTray(actions, onClick) with tray left-click reopen.
    const createAnchors = [
        'function createTray(actions) {',
        'function createTray(actions, onClick) {',
    ];
    let createAnchor = null;
    for (const anchor of createAnchors) {
        if (countOccurrences(cleaned, anchor) === 1) {
            createAnchor = anchor;
            break;
        }
    }
    const createMenu = 'electron_1.Menu.buildFromTemplate(actions)';
    const insertItem = 'new electron_1.MenuItem(options)';
    if (!createAnchor || countOccurrences(cleaned, createMenu) !== 1 || countOccurrences(cleaned, insertItem) !== 1) return null;
    let patched = cleaned
        .replace(createAnchor, `${trayTranslationBlock()}\n${createAnchor}`)
        .replace(createMenu, 'electron_1.Menu.buildFromTemplate(actions.map(translateTrayMenuItem))')
        .replace(insertItem, 'new electron_1.MenuItem(translateTrayMenuItem(options))');
    const computerSectionLine = "const head = section.length > 0 ? [...section, { type: 'separator' }] : [];";
    const sectionCount = countOccurrences(patched, computerSectionLine);
    if (sectionCount === 1) {
        patched = patched.replace(
            computerSectionLine,
            "const head = section.length > 0 ? [...section.map(translateTrayMenuItem), { type: 'separator' }] : [];"
        );
    } else if (sectionCount > 1) {
        return null;
    }
    return patched;
}

function cleanUpdaterJsContent(content) {
    const startMark = "/* --- UPDATE MENU TRANSLATION START --- */";
    const endMark = "/* --- UPDATE MENU TRANSLATION END --- */";
    const cleaned = cleanMarkedBlock(content, startMark, endMark);
    return cleaned.replace(/item\.label\s*=\s*translateUpdateMenuStep\(step\);/g, "item.label = step;");
}

function localizeIdeInstallWizard(content) {
    const replacements = [
        [
            ['<html lang="en">', '<html lang="zh-CN">'],
            '<html lang="zh-CN">'
        ],
        [
            ['<title>Welcome to Antigravity</title>', '<title>欢迎使用 Antigravity</title>'],
            '<title>欢迎使用 Antigravity</title>'
        ],
        [
            ['Setting up…', '正在设置…'],
            '正在设置…'
        ],
        [
            ['Welcome to the new Antigravity!', '欢迎使用全新的 Antigravity！'],
            '欢迎使用全新的 Antigravity！'
        ],
        [
            [
                "<p>Antigravity has been redesigned to put agents first with new capabilities. If you'd still like a code editor, you can download it as a separate app named <b>Antigravity IDE</b>.</p>",
                '<p>Antigravity 已重新设计，以智能体为核心并带来全新功能。如果你仍需要代码编辑器，可单独下载 <b>Antigravity IDE</b>。</p>'
            ],
            '<p>Antigravity 已重新设计，以智能体为核心并带来全新功能。如果你仍需要代码编辑器，可单独下载 <b>Antigravity IDE</b>。</p>'
        ],
        [
            ['Download the Antigravity IDE', '下载 Antigravity IDE'],
            '下载 Antigravity IDE'
        ],
        [
            ['Explore the new Antigravity', '探索全新的 Antigravity', '探索全新的 Antigravity'],
            '探索全新的 Antigravity'
        ],
        [
            ['alt="Antigravity Icon"', 'alt="Antigravity 图标"'],
            'alt="Antigravity 图标"'
        ]
    ];

    let localized = content;
    for (const [variants, target] of replacements) {
        for (const variant of variants) {
            if (variant !== target) {
                localized = localized.split(variant).join(target);
            }
        }
    }
    return localized;
}

function findMissingRequiredInjectionSurfaces(tempDir) {
    const missing = [...REQUIRED_2X_INJECTION_SURFACES, ...remoteSshSurfaces(tempDir)].filter(relativePath => {
        const parts = relativePath.split('/');
        return !fs.existsSync(path.join(tempDir, ...parts));
    });
    if (hasWslProvisioningStructure(tempDir) && !fs.existsSync(path.join(tempDir, 'dist', 'provisionSplash.js'))) {
        missing.push('dist/provisionSplash.js');
    }
    if (usesSharedWindowControls(tempDir) && !fs.existsSync(path.join(tempDir, 'dist', 'customWindowControls.js'))) {
        missing.push('dist/customWindowControls.js');
    }
    return missing;
}

function usesSharedWindowControls(tempDir) {
    return ['dist/loadingOverlay.js', 'dist/remote/disconnectedPage.js'].some(file => {
        const target = path.join(tempDir, file);
        return fs.existsSync(target) && /require\(["']\.\.?\/customWindowControls["']\)/.test(fs.readFileSync(target, 'utf8'));
    });
}

function hasWslProvisioningStructure(tempDir) {
    for (const relativePath of ['dist/main.js', 'dist/menu.js']) {
        const filePath = path.join(tempDir, ...relativePath.split('/'));
        if (!fs.existsSync(filePath)) continue;
        const content = fs.readFileSync(filePath, 'utf8');
        if (content.includes('provisionSplash') || content.includes('wslConnectMenuTemplate') || content.includes('addWslConnectMenu')) return true;
    }
    return false;
}

function abortInjectionBeforePack(tempDir, message) {
    console.error(`[错误] ${message}，已停止安装，避免生成部分汉化包。`);
    try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (error) {}
    return false;
}

function inject2xBundles(tempDir, options = {}) {
    let nativeFrontend;
    try {
        localizeRemoteSshBundles(tempDir);
        nativeFrontend = prepareNativeFrontend(tempDir, options.resourcesDir, options);
    } catch (error) {
        return abortInjectionBeforePack(tempDir, error.message);
    }
    // 2.1 修改 main.js 解除 Single Instance Lock 限制并注入主进程通知汉化
    const mainJsPath = path.join(tempDir, "dist", "main.js");
    if (fs.existsSync(mainJsPath)) {
        console.log(`[修改] 正在向 main.js 注入解除限制与系统通知汉化...`);
        let mainContent = fs.readFileSync(mainJsPath, 'utf-8');
        const originalLock = "const gotTheLock = electron_1.app.requestSingleInstanceLock();";
        const localizedLock = "const gotTheLock = true;";
        const originalLockCount = mainContent.split(originalLock).length - 1;
        const localizedLockCount = mainContent.split(localizedLock).length - 1;
        if (originalLockCount === 1 && localizedLockCount === 0) {
            mainContent = mainContent.replace(originalLock, localizedLock);
        } else if (originalLockCount !== 0 || localizedLockCount !== 1) {
            return abortInjectionBeforePack(tempDir, 'main.js 的 Single Instance Lock 目标不是唯一命中');
        }

        const mainSignatureStart = "/* --- MAIN TRANSLATION START --- */";
        const mainSignatureEnd = "/* --- MAIN TRANSLATION END --- */";
        mainContent = cleanMarkedBlock(mainContent, mainSignatureStart, mainSignatureEnd);

        const fullDict = loadDictionary();
        const mainDictJson = JSON.stringify(fullDict);

        const mainTranslationJs = `${mainSignatureStart}
(() => {
    try {
        const electron = require('electron');
        const dict = ${mainDictJson};
        const lowerDict = Object.create(null);
        for (const [k, v] of Object.entries(dict)) {
            if (k.length > 3) lowerDict[k.toLowerCase()] = v;
        }
        const norm = s => typeof s === 'string' ? s.replace(/\\s+/g, ' ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').trim() : '';
        ${translateCompositeErrorText.toString()}
        ${createRuntimeLabelTranslator.toString()}
        const runtimeLabels = createRuntimeLabelTranslator(dict);
        ${createMissingTranslationAudit.toString()}
        const audit = createMissingTranslationAudit();
        if (typeof process !== 'undefined' && process.env && process.env.ANTIGRAVITY_LOCALIZATION_DEBUG === '1') {
            audit.setEnabled(true);
            globalThis.__agLocalizationAudit = audit;
        }
        const translateValue = (value, source = 'main') => {
            if (typeof value !== 'string') return value;
            const t = norm(value);
            if (!t) return value;
            if (Object.prototype.hasOwnProperty.call(dict, t)) return dict[t];
            const lower = t.toLowerCase();
            if (lowerDict[lower]) return lowerDict[lower];
            const composite = translateCompositeErrorText(value);
            if (composite !== value) return composite;
            const label = runtimeLabels.translateLabel(value);
            if (label !== null) return label;
            audit.record(value, source);
            return value;
        };
        // language_server 的 https://127.0.0.1 TLS 就绪可能晚于 TCP listen，
        // 官方 loadURL 会在 Chromium 30s 超时前一直失败。就绪后再进首页。
        if (electron && electron.BrowserWindow && electron.BrowserWindow.prototype) {
            const originalLoadURL = electron.BrowserWindow.prototype.loadURL;
            const isLocalHomeUrl = url => /^https:\\/\\/127\\.0\\.0\\.1:\\d+\\//i.test(String(url || ''));
            const waitLocalHttpsReady = (url, cb, deadlineMs) => {
                const deadline = Date.now() + (deadlineMs || 55000);
                const tick = () => {
                    if (Date.now() > deadline) {
                        cb(false);
                        return;
                    }
                    let settled = false;
                    try {
                        const parsed = new URL(url);
                        const https = require('https');
                        const req = https.get({
                            host: '127.0.0.1',
                            port: Number(parsed.port || 443),
                            path: '/',
                            rejectUnauthorized: false,
                            timeout: 1500,
                        }, res => {
                            res.resume();
                            if (!settled) {
                                settled = true;
                                cb(true);
                            }
                        });
                        req.on('timeout', () => {
                            req.destroy();
                            if (!settled) {
                                settled = true;
                                setTimeout(tick, 250);
                            }
                        });
                        req.on('error', () => {
                            if (!settled) {
                                settled = true;
                                setTimeout(tick, 250);
                            }
                        });
                    } catch (e) {
                        setTimeout(tick, 250);
                    }
                };
                tick();
            };
            electron.BrowserWindow.prototype.loadURL = function(url, options) {
                if (!isLocalHomeUrl(url)) {
                    return originalLoadURL.call(this, url, options);
                }
                const win = this;
                return new Promise(resolve => {
                    waitLocalHttpsReady(url, () => {
                        resolve(originalLoadURL.call(win, url, options));
                    });
                });
            };
        }
        if (electron && electron.Notification && typeof electron.Notification.prototype.show === 'function') {
            // Electron exports Notification through a non-configurable getter.
            // Keep the native constructor and translate mutable instance text at
            // show(), including notifications updated or constructed beforehand.
            const originalShow = electron.Notification.prototype.show;
            electron.Notification.prototype.show = function(...args) {
                if (this.title) this.title = translateValue(this.title, 'notification.title');
                if (this.body) this.body = translateValue(this.body, 'notification.body');
                return originalShow.apply(this, args);
            };
        }
        if (electron && electron.dialog) {
            const originalShowErrorBox = electron.dialog.showErrorBox;
            if (typeof originalShowErrorBox === 'function') {
                electron.dialog.showErrorBox = function(title, content) {
                    return originalShowErrorBox.call(this, translateValue(title, 'showErrorBox.title'), translateValue(content, 'showErrorBox.content'));
                };
            }
            const patchDialogOptions = (methodName, scalarKeys, arrayKeys = []) => {
                const original = electron.dialog[methodName];
                if (typeof original !== 'function') return;
                electron.dialog[methodName] = function(...args) {
                    const optionsIndex = args.length - 1;
                    const options = args[optionsIndex];
                    if (options && typeof options === 'object') {
                        const { [Symbol.for(${JSON.stringify(RAW_SSH_DIALOG_FIELDS)})]: rawFields = [], ...translated } = options;
                        for (const key of scalarKeys) {
                            if (translated[key] && !rawFields.includes(key)) translated[key] = translateValue(translated[key], methodName + '.' + key);
                        }
                        for (const key of arrayKeys) {
                            if (Array.isArray(translated[key])) translated[key] = translated[key].map(value => translateValue(value, methodName + '.' + key));
                        }
                        if (Array.isArray(translated.filters)) {
                            translated.filters = translated.filters.map(f => {
                                if (f && typeof f === 'object' && f.name) {
                                    return { ...f, name: translateValue(f.name, methodName + '.filters.name') };
                                }
                                return f;
                            });
                        }
                        args[optionsIndex] = translated;
                    }
                    return original.apply(this, args);
                };
            };
            patchDialogOptions('showMessageBox', ['title', 'message', 'detail', 'checkboxLabel'], ['buttons']);
            patchDialogOptions('showMessageBoxSync', ['title', 'message', 'detail', 'checkboxLabel'], ['buttons']);
            patchDialogOptions('showOpenDialog', ['title', 'message', 'buttonLabel', 'nameFieldLabel']);
            patchDialogOptions('showOpenDialogSync', ['title', 'message', 'buttonLabel', 'nameFieldLabel']);
            patchDialogOptions('showSaveDialog', ['title', 'message', 'buttonLabel', 'nameFieldLabel']);
            patchDialogOptions('showSaveDialogSync', ['title', 'message', 'buttonLabel', 'nameFieldLabel']);
        }
    } catch(e) {
        console.error('[Antigravity 中文] 主进程汉化初始化失败：', e);
    }
})();
${mainSignatureEnd}
`;
        mainContent = mainTranslationJs + mainContent;
        mainContent = patchMainDockMenuContent(mainContent);
        if (mainContent === null) {
            return abortInjectionBeforePack(tempDir, '未能唯一识别 main.js 的 macOS Dock 菜单');
        }
        writeFileWithRetry(mainJsPath, mainContent, 'utf-8');
    }

    // 3. 注入 preload.js
    const preloadPath = path.join(tempDir, "dist", "preload.js");
    if (!fs.existsSync(preloadPath)) {
        console.error(`[错误] 解压后未能在指定路径找到 preload.js: ${preloadPath}`);
        fs.rmSync(tempDir, { recursive: true, force: true });
        return false;
    }

    console.log(`[修改] 正在向 preload.js 注入汉化代码...`);
    let content = fs.readFileSync(preloadPath, 'utf-8');

    // 清理已有的汉化，重新注入
    const cleanedContent = cleanJsContent(content);
    const translationJs = generateJs(nativeFrontend?.nativeId, {
        nativeOnly: Boolean(requiredNativeOwnerSha256(nativeFrontend?.version)),
    });
    const newContent = cleanedContent + "\n" + translationJs;

    writeFileWithRetry(preloadPath, newContent, 'utf-8');
    console.log(`[修改] 注入成功！`);

    // Native IPC context menus never pass through renderer DOM translation.
    // install20 preflights this required surface before calling inject2xBundles.
    const ipcHandlersPath = path.join(tempDir, 'dist', 'ipcHandlers.js');
    if (fs.existsSync(ipcHandlersPath)) {
        console.log('[修改] 正在向 ipcHandlers.js 注入原生右键菜单汉化...');
        const patched = patchContextMenuJsContent(fs.readFileSync(ipcHandlersPath, 'utf8'));
        if (patched === null) {
            return abortInjectionBeforePack(tempDir, '未能唯一识别 ipcHandlers.js 的原生右键菜单插入点');
        }
        writeFileWithRetry(ipcHandlersPath, patched, 'utf8');
        console.log('[修改] 原生右键菜单汉化注入成功！');
    }

    // 3.1 注入 menu.js (系统菜单汉化)
    const menuPath = path.join(tempDir, "dist", "menu.js");
    if (fs.existsSync(menuPath)) {
        console.log(`[修改] 正在向 menu.js 注入菜单汉化代码...`);
        let menuContent = fs.readFileSync(menuPath, 'utf-8');

        const patchedMenuContent = patchMenuJsContent(menuContent);
        if (patchedMenuContent === null) {
            return abortInjectionBeforePack(tempDir, '未能在 menu.js 中找到设定的插入点');
        }
        writeFileWithRetry(menuPath, patchedMenuContent, 'utf-8');
        console.log(`[修改] 菜单汉化注入成功！`);
    }

    // 3.2 注入 tray.js (任务栏右键菜单汉化)
    const trayPath = path.join(tempDir, "dist", "tray.js");
    if (fs.existsSync(trayPath)) {
        console.log(`[修改] 正在向 tray.js 注入任务栏菜单汉化...`);
        let trayContent = fs.readFileSync(trayPath, 'utf-8');

        let trayPatched = patchTrayJsContent(trayContent);
        if (trayPatched === null) {
            return abortInjectionBeforePack(tempDir, '未能在 tray.js 中找到 createTray 插入点');
        }

        // 使用正则替换 updateTrayAgentCount 或 2.39.0+ formatRunningAgentsLabel 里的动态显示文本
        const countRegex = /countItem\.label\s*=\s*\([\s\S]*?' running';/g;
        const replacementCount = "countItem.label = count > 0 ? `${count} 个智能体运行中` : '无运行中的智能体';";
        const helperCountRegex = /function formatRunningAgentsLabel\(count\)\s*\{\s*return\s*\([\s\S]*?' running'\);\s*\}/g;
        const replacementHelperCount = "function formatRunningAgentsLabel(count) {\n    return count > 0 ? `${count} 个智能体运行中` : '无运行中的智能体';\n}";
        const sourceCountMatches = trayPatched.match(countRegex) || [];
        const localizedCountMatches = trayPatched.split(replacementCount).length - 1;
        const sourceHelperMatches = trayPatched.match(helperCountRegex) || [];
        const localizedHelperMatches = trayPatched.split(replacementHelperCount).length - 1;
        const totalMatches = sourceCountMatches.length + localizedCountMatches + sourceHelperMatches.length + localizedHelperMatches;
        if (totalMatches !== 1) {
            return abortInjectionBeforePack(tempDir, '未能在 tray.js 中找到运行数量文案');
        }
        if (sourceCountMatches.length === 1) {
            trayPatched = trayPatched.replace(countRegex, replacementCount);
        } else if (sourceHelperMatches.length === 1) {
            trayPatched = trayPatched.replace(helperCountRegex, replacementHelperCount);
        }

        writeFileWithRetry(trayPath, trayPatched, 'utf-8');
        console.log(`[修改] 任务栏菜单汉化注入成功！`);
    }

    // 3.3 注入 updater.js (macOS 更新菜单汉化)
    const updaterPath = path.join(tempDir, "dist", "updater.js");
    if (fs.existsSync(updaterPath)) {
        console.log(`[修改] 正在向 updater.js 注入更新菜单汉化...`);
        let updaterContent = fs.readFileSync(updaterPath, 'utf-8');
        updaterContent = cleanUpdaterJsContent(updaterContent);

        const updateMenuTranslationJs = `
/* --- UPDATE MENU TRANSLATION START --- */
const updateMenuTranslations = ${`{
    'Check for Updates': '检查更新',
    'Checking for Updates...': '正在检查更新...',
    'Downloading Update...': '正在下载更新...',
    'Restart to Update': '重启以更新'
}`};
for (const [source, target] of Object.entries(updateMenuTranslations)) {
    if (exports.updateActions[source] !== undefined) {
        exports.updateActions[target] = exports.updateActions[source];
    }
}
function translateUpdateMenuStep(step) {
    return updateMenuTranslations[step] || step;
}
/* --- UPDATE MENU TRANSLATION END --- */
`;
        const updateActionsEndRegex = /^exports\.updateActions = \{\r?\n(?:[\t ]+[^\r\n]*\r?\n)+\};(?=\r?$)/gm;
        const updateActionsMatches = updaterContent.match(updateActionsEndRegex) || [];
        if (updateActionsMatches.length === 1) {
            updaterContent = updaterContent.replace(updateActionsEndRegex, block => block + updateMenuTranslationJs.trimEnd());
        } else {
            return abortInjectionBeforePack(tempDir, '未能在 updater.js 中找到 updateActions 插入点');
        }
        updaterContent = updaterContent.replace(/item\.label\s*=\s*step;/g, "item.label = translateUpdateMenuStep(step);");
        updaterContent = updaterContent.replace("title: 'Check for Updates',", `title: ${"'检查更新'"},`);
        updaterContent = updaterContent.replace("message: 'No updates available',", `message: ${"'暂无可用更新'"},`);
        writeFileWithRetry(updaterPath, updaterContent, 'utf-8');
        console.log(`[修改] 更新菜单汉化注入成功！`);
    }

    // 3.4 注入 loadingOverlay.js (加载页汉化)
    // 2.10–2.17：HTML 含 "Loading Antigravity" 文案；2.18+：仅 logo 动画、无英文文案。
    const loadingPath = path.join(tempDir, "dist", "loadingOverlay.js");
    if (fs.existsSync(loadingPath)) {
        console.log(`[修改] 正在向 loadingOverlay.js 注入加载页汉化...`);
        let loadingContent = fs.readFileSync(loadingPath, 'utf-8');

        const targetText = '<div class="text">Loading Antigravity</div>';
        const replacementText = '<div class="text">正在加载 Antigravity...</div>';
        const windowLabelsRegex = /const LABELS = \{\r?\n([ \t]+)minimize: '(Minimize|最小化)',\r?\n\1maximize: '(Maximize|最大化)',\r?\n\1close: '(Close|关闭)',\r?\n\};/;
        let loadingChanged = false;

        if (windowLabelsRegex.test(loadingContent)) {
            const localizedLabels = loadingContent.replace(
                windowLabelsRegex,
                (match, indent) => {
                    const eol = match.includes('\r\n') ? '\r\n' : '\n';
                    return `const LABELS = {${eol}${indent}minimize: '最小化',${eol}${indent}maximize: '最大化',${eol}${indent}close: '关闭',${eol}};`;
                }
            );
            if (localizedLabels !== loadingContent) {
                loadingContent = localizedLabels;
                loadingChanged = true;
            }
        }

        const loadingTargetCount = loadingContent.split(targetText).length - 1;
        const localizedLoadingCount = loadingContent.split(replacementText).length - 1;
        const logoOnly = /logo-pulse/.test(loadingContent) && loadingTargetCount === 0 && localizedLoadingCount === 0
            && !/Loading Antigravity/.test(loadingContent);

        if (loadingTargetCount + localizedLoadingCount === 1) {
            loadingContent = loadingContent.replace(targetText, replacementText);
            writeFileWithRetry(loadingPath, loadingContent, 'utf-8');
            console.log(`[修改] 加载页汉化注入成功！`);
        } else if (logoOnly) {
            if (loadingChanged) {
                writeFileWithRetry(loadingPath, loadingContent, 'utf-8');
                console.log(`[修改] 加载页窗口按钮汉化注入成功！`);
            } else {
                console.log(`[修改] 加载页为无文案 logo 形态，跳过文本替换。`);
            }
        } else {
            return abortInjectionBeforePack(tempDir, '未能在 loadingOverlay.js 中找到加载文案');
        }
    }

    // 3.4b 汉化 2.40.0+ 抽离的共享窗口控制按钮标签（服务 loadingOverlay 与 SSH disconnectedPage）
    const windowControlsPath = path.join(tempDir, "dist", "customWindowControls.js");
    const sharedWindowControls = usesSharedWindowControls(tempDir);
    if (sharedWindowControls && !fs.existsSync(windowControlsPath)) {
        return abortInjectionBeforePack(tempDir, '当前加载页或 SSH 断线页缺少 dist/customWindowControls.js');
    }
    if (fs.existsSync(windowControlsPath)) {
        const wcContent = fs.readFileSync(windowControlsPath, 'utf-8');
        const wcLabelsRegex = /^const WINDOW_CONTROL_LABELS = \{\r?\n([ \t]+)minimize: '(Minimize|最小化)',\r?\n\1maximize: '(Maximize|最大化)',\r?\n\1close: '(Close|关闭)',\r?\n\};/gm;
        const labelCount = [...wcContent.matchAll(wcLabelsRegex)].length;
        if (labelCount > 1 || (labelCount === 0 && sharedWindowControls)) {
            return abortInjectionBeforePack(tempDir, 'customWindowControls.js 的共享窗口按钮表未唯一命中');
        }
        if (labelCount === 1) {
            const localizedWc = wcContent.replace(
                wcLabelsRegex,
                (match, indent) => {
                    const eol = match.includes('\r\n') ? '\r\n' : '\n';
                    return `const WINDOW_CONTROL_LABELS = {${eol}${indent}minimize: '最小化',${eol}${indent}maximize: '最大化',${eol}${indent}close: '关闭',${eol}};`;
                }
            );
            if (localizedWc !== wcContent) {
                writeFileWithRetry(windowControlsPath, localizedWc, 'utf-8');
                console.log(`[修改] 共享窗口控制按钮汉化注入成功！`);
            }
        }
    }

    // 3.5 汉化独立 IDE 安装向导（该窗口不加载主 preload.js）
    const wizardHtmlPath = path.join(tempDir, "dist", "ideInstall", "wizardHtml.js");
    if (fs.existsSync(wizardHtmlPath)) {
        console.log(`[修改] 正在汉化 Antigravity 内置向导...`);
        const wizardHtmlContent = fs.readFileSync(wizardHtmlPath, 'utf-8');
        const localizedWizardHtml = localizeIdeInstallWizard(wizardHtmlContent);
        if (!localizedWizardHtml.includes('<html lang="zh-CN">') || !localizedWizardHtml.includes('<title>欢迎使用 Antigravity</title>')) {
            return abortInjectionBeforePack(tempDir, 'Antigravity 内置向导的关键文案未命中');
        }
        writeFileWithRetry(wizardHtmlPath, localizedWizardHtml, 'utf-8');
        console.log(`[修改] Antigravity 内置向导汉化成功！`);
    }

    // 3.6 汉化 2.16+ WSL 独立启动页；旧版本没有该条件面。
    if (hasWslProvisioningStructure(tempDir)) {
        const splashPath = path.join(tempDir, 'dist', 'provisionSplash.js');
        if (!fs.existsSync(splashPath)) {
            return abortInjectionBeforePack(tempDir, '当前 WSL 结构缺少 dist/provisionSplash.js');
        }
        console.log('[修改] 正在汉化 WSL 启动页...');
        const splashContent = fs.readFileSync(splashPath, 'utf8');
        const localizedSplash = localizeWslProvisionSplash(splashContent);
        writeFileWithRetry(splashPath, localizedSplash, 'utf8');
        console.log('[修改] WSL 启动页汉化成功！');
    }

    // 3.7 汉化 2.38+ Computer Use 托盘原生通知；旧版本没有该条件面。
    const computerTrayPath = path.join(tempDir, 'dist', 'computer', 'computerTray.js');
    if (fs.existsSync(computerTrayPath)) {
        console.log('[修改] 正在汉化桌面控制托盘通知...');
        const computerTrayContent = fs.readFileSync(computerTrayPath, 'utf8');
        const localizedComputerTray = patchComputerTrayJsContent(computerTrayContent);
        if (!localizedComputerTray) {
            return abortInjectionBeforePack(tempDir, '未能在 computerTray.js 中找到预期的通知文案');
        }
        writeFileWithRetry(computerTrayPath, localizedComputerTray, 'utf8');
        console.log('[修改] 桌面控制托盘通知汉化成功！');
    }

    // 3.8 汉化内置浏览器安全信息、设备选择与 Passkey/WebAuthn 边缘原生弹窗（条件面）
    const optionalNativeDialogSurfaces = [
        ['webviewBrowser.js', '剪贴板访问权限弹窗', patchClipboardPromptJsContent],
        ['webviewPopupSecurity.js', '内置浏览器连接信息弹窗', patchWebviewPopupSecurityJsContent],
        ['deviceChooser.js', '设备选择弹窗', patchDeviceChooserJsContent],
        ['webauthn.js', 'Passkey 账号选择弹窗', patchWebauthnJsContent],
        ['cablev2.js', 'Passkey 二维码弹窗', patchCablev2JsContent],
    ];
    for (const [fileName, label, patcher] of optionalNativeDialogSurfaces) {
        const targetPath = path.join(tempDir, 'dist', fileName);
        if (!fs.existsSync(targetPath)) continue;
        const original = fs.readFileSync(targetPath, 'utf8');
        const localized = patcher(original);
        if (!localized) {
            return abortInjectionBeforePack(tempDir, `未能在 ${fileName} 中找到预期的${label}文案`);
        }
        if (localized !== original) {
            writeFileWithRetry(targetPath, localized, 'utf8');
            console.log(`[修改] ${label}汉化成功！`);
        }
    }

    return true;
}

function patchComputerTrayJsContent(content) {
    const pairs = [
        ["'An agent needs your confirmation'", "'有智能体需要你的确认'"],
        ["'An agent needs your permission'", "'有智能体需要你的权限'"],
    ];
    let updated = content;
    for (const [source, target] of pairs) {
        const sCount = countOccurrences(updated, source);
        const tCount = countOccurrences(updated, target);
        if (sCount + tCount !== 1) return null;
        if (sCount === 1) updated = updated.replace(source, target);
    }
    const bodySource = 'body: row.appName ? `${row.label} — ${row.appName}` : row.label,';
    const bodyTarget = "body: row.appName ? `${row.label === 'Agent' ? '智能体' : row.label} — ${row.appName}` : (row.label === 'Agent' ? '智能体' : row.label),";
    const bs = countOccurrences(updated, bodySource);
    const bt = countOccurrences(updated, bodyTarget);
    if (bs === 1 && bt === 0) updated = updated.replace(bodySource, bodyTarget);
    else if (bs + bt > 1) return null;
    return updated;
}

function applyUniqueIdempotentPairs(content, pairs) {
    let updated = content;
    for (const [source, target] of pairs) {
        const sCount = countOccurrences(updated, source);
        const tCount = countOccurrences(updated, target);
        if (sCount + tCount !== 1) return null;
        if (sCount === 1) updated = updated.replace(source, () => target);
    }
    return updated;
}

function patchClipboardPromptJsContent(content) {
    if (!content.includes('pendingClipboardPromptWindows') && !content.includes('wants to read your clipboard')) return content;
    return applyUniqueIdempotentPairs(content, [
        ["buttons: ['Allow', 'Block'],", "buttons: ['允许', '阻止'],"],
        ["title: 'Clipboard access',", "title: '剪贴板访问权限',"],
        ['message: `${origin} wants to read your clipboard.`,', 'message: `${origin} 想要读取你的剪贴板。`,'],
        ["detail: 'Only allow clipboard access if you expect this site to paste text or data.',",
            "detail: '仅当你希望此网站粘贴文本或数据时，才允许它访问剪贴板。',"],
    ]);
}

function patchWebviewPopupSecurityJsContent(content) {
    return applyUniqueIdempotentPairs(content, [
        ["insecure: 'Not secure',", "insecure: '不安全',"],
        ["dangerous: '⚠ Not secure',", "dangerous: '⚠ 不安全',"],
        ["'Your connection to this site is not secure',", "'您与此网站的连接不安全',"],
        ["'You should not enter any sensitive information on this site (for ' +\n        'example, passwords or credit cards), because it could be stolen by ' +\n        'attackers.',",
            "'请勿在此网站上输入任何敏感信息（例如密码或信用卡号），因为攻击者可能会窃取这些信息。',"],
        ["'Connection is secure',", "'连接安全',"],
        ["'Your information (for example, passwords or credit card numbers) is ' +\n            'private when it is sent to this site.',",
            "'您的信息（例如密码或信用卡号）在发送到此网站时是私密的。',"],
        ["neutral: ['Connection security information is not available for this page'],", "neutral: ['此页面没有可用的连接安全信息'],"],
        [": 'unknown';", ": '未知';"],
        ["state.level === 'secure' ? 'Certificate is valid' : 'Certificate details'", "state.level === 'secure' ? '证书有效' : '证书详情'"],
        ['lines.push(`Error: ${state.certificateError}`);', 'lines.push(`错误：${state.certificateError}`);'],
        ['lines.push(`Issued to: ${certificate.subjectName}`, `Issued by: ${certificate.issuer}`, `Valid from: ${formatDate(certificate.validFromMs)}`, `Valid until: ${formatDate(certificate.validToMs)}`);',
            'lines.push(`颁发给：${certificate.subjectName}`, `颁发者：${certificate.issuer}`, `有效期自：${formatDate(certificate.validFromMs)}`, `有效期至：${formatDate(certificate.validToMs)}`);'],
        ['lines.push(`Protocol: ${certificate.protocol}`);', 'lines.push(`协议：${certificate.protocol}`);'],
        ["?? (state.url || 'This page'),", "?? (state.url || '此页面'),"],
        ["label: 'Connection info…',", "label: '连接信息…',"],
        ["title: 'Connection info',", "title: '连接信息',"],
        ["buttons: ['OK'],", "buttons: ['确定'],"],
    ]);
}

function patchDeviceChooserJsContent(content) {
    return applyUniqueIdempotentPairs(content, [
        ["hid: 'HID device',", "hid: 'HID 设备',"],
        ["usb: 'USB device',", "usb: 'USB 设备',"],
        ["serial: 'serial port',", "serial: '串口',"],
        ["|| 'Unknown device'", "|| '未知设备'"],
        ["?? 'Unknown device'", "?? '未知设备'"],
        ["title: 'Connect a device',", "title: '连接设备',"],
        ['message: `${origin} wants to connect to a ${KIND_NOUNS[kind]}`,', 'message: `${origin} 想要连接到一个${KIND_NOUNS[kind]}`,'],
        ["? 'Select a device:'", "? '请选择设备：'"],
        [": 'No compatible devices found.',", ": '未找到兼容设备。',"],
    ]);
}

function patchWebauthnJsContent(content) {
    return applyUniqueIdempotentPairs(content, [
        ["const rpLabel = details.relyingPartyId || 'this site';", "const rpLabel = details.relyingPartyId || '此网站';"],
        ["title: 'Choose a Passkey',", "title: '选择通行密钥',"],
        ['message: `Sign in to ${rpLabel}`,', 'message: `登录 ${rpLabel}`,'],
        ["detail: 'Select a passkey account to continue:',", "detail: '选择一个通行密钥账号以继续：',"],
        ["buttons: [...accountLabels, 'Cancel'],", "buttons: [...accountLabels, '取消'],"],
    ]);
}

function patchCablev2JsContent(content) {
    return applyUniqueIdempotentPairs(content, [
        ['<html lang="en">', '<html lang="zh-CN">'],
        ['<title>Passkeys</title>', '<title>通行密钥</title>'],
        ['<h1 class="sheet-title">Passkeys</h1>', '<h1 class="sheet-title">通行密钥</h1>'],
        ['<p class="mechanism-header">Use your phone or tablet</p>', '<p class="mechanism-header">使用手机或平板电脑</p>'],
        ['<p id="status" class="mechanism-desc">Scan this QR code with the camera on the device that has your passkey for ${safeRpId}</p>',
            '<p id="status" class="mechanism-desc">使用存有 ${safeRpId} 通行密钥的设备相机扫描此二维码</p>'],
        ['<button type="button" class="cancel-btn" onclick="window.close()">Cancel</button>',
            '<button type="button" class="cancel-btn" onclick="window.close()">取消</button>'],
        ["updateStatus('Connecting to your device…')", "updateStatus('正在连接到您的设备…')"],
        ["updateStatus('Verify on your device to continue…')", "updateStatus('请在您的设备上验证以继续…')"],
    ]);
}

module.exports = {
    cleanMarkedBlock,
    cleanJsContent,
    cleanMenuJsContent,
    cleanTrayJsContent,
    cleanUpdaterJsContent,
    cleanContextMenuJsContent,
    patchContextMenuJsContent,
    patchMenuJsContent,
    patchMainDockMenuContent,
    patchTrayJsContent,
    patchComputerTrayJsContent,
    patchWebviewPopupSecurityJsContent,
    patchClipboardPromptJsContent,
    patchDeviceChooserJsContent,
    patchWebauthnJsContent,
    patchCablev2JsContent,
    localizeIdeInstallWizard,
    findMissingRequiredInjectionSurfaces,
    abortInjectionBeforePack,
    inject2xBundles
};
