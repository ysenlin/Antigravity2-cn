const fs = require('fs');
const path = require('path');
const child_process = require('child_process');
const crypto = require('crypto');
const os = require('os');

// --tw 參數：使用繁體中文字典 (dicts_tw/)，否則使用預設簡體字典 (dicts/)
const USE_TW = process.argv.includes('--tw');
const DICTS_FOLDER = USE_TW ? 'dicts_tw' : 'dicts';

if (USE_TW) {
    const logTranslations = {
        "====== 正在安装 Antigravity 中文汉化 ======": "====== 正在安裝 Antigravity 繁體中文漢化 ======",
        "====== 正在卸载中文汉化，恢复官方原版 ======": "====== 正在卸載中文漢化，恢復官方原版 ======",
        "====== 检测到 Antigravity 1.0 架构，正在使用 HTML 注入引擎 ======": "====== 偵測到 Antigravity 1.0 架構，正在使用 HTML 注入引擎 ======",
        "====== 正在恢复 Antigravity 1.0 官方原版 ======": "====== 正在恢復 Antigravity 1.0 官方原版 ======",
        "[1] 正在关闭 Antigravity 运行进程以解除文件锁...": "[1] 正在關閉 Antigravity 執行進程以解除檔案鎖...",
        "[备份] 正在创建官方原始包备份: app.asar.bak ...": "[備份] 正在建立官方原始包備份: app.asar.bak ...",
        "[备份] 备份成功！": "[備份] 備份成功！",
        "[备份] 已创建旧版 HTML 备份: ": "[備份] 已建立舊版 HTML 備份: ",
        "[解包] 正在使用 npx 提取 app.asar...": "[解包] 正在使用 npx 提取 app.asar...",
        "[修改] 正在向 preload.js 注入汉化代码...": "[修改] 正在向 preload.js 注入漢化程式碼...",
        "[修改] 注入成功！": "[修改] 注入成功！",
        "[修改] 正在向 menu.js 注入菜单汉化代码...": "[修改] 正在向 menu.js 注入選單漢化程式碼...",
        "[修改] 菜单汉化注入成功！": "[修改] 選單漢化注入成功！",
        "[修改] 正在向 tray.js 注入任务栏菜单汉化...": "[修改] 正在向 tray.js 注入系統匣選單漢化...",
        "[修改] 任务栏菜单汉化注入成功！": "[修改] 系統匣選單漢化注入成功！",
        "[修改] 正在向 loadingOverlay.js 注入加载页汉化...": "[修改] 正在向 loadingOverlay.js 注入載入頁漢化...",
        "[修改] 加载页汉化注入成功！": "[修改] 載入頁漢化注入成功！",
        "[修改] 正在汉化 IDE 安装向导...": "[修改] 正在漢化 IDE 安裝精靈...",
        "[修改] IDE 安装向导汉化成功！": "[修改] IDE 安裝精靈漢化成功！",
        "[打包] 正在将修改后的内容打包回 app.asar...": "[打包] 正在將修改後的內容打包回 app.asar...",
        "[√] Antigravity 2.x 汉化部署完成！": "[√] Antigravity 2.x 漢化部署完成！",
        "[√] Antigravity 1.0 汉化部署完成！": "[√] Antigravity 1.0 漢化部署完成！",
        "[!] 未找到备份文件 app.asar.bak，可能尚未安装过汉化或备份被删除。": "[!] 未找到備份檔案 app.asar.bak，可能尚未安裝過漢化或備份已被刪除。",
        "[还原] 正在用官方备份文件恢复...": "[還原] 正在用官方備份檔案恢復...",
        "[还原] 已恢复 HTML: ": "[還原] 已恢復 HTML: ",
        "[还原] 已删除汉化脚本": "[還原] 已刪除漢化指令碼",
        "[√] 官方 app.asar 已成功恢复！": "[√] 官方 app.asar 已成功恢復！",
        "[√] 校验值已同步，1.0 软件恢复至原始状态。": "[√] 校驗值已同步，1.0 軟體恢復至原始狀態。",
        "[错误] 手动指定的路径不存在:": "[錯誤] 手動指定的路徑不存在:",
        "[错误] 未在资源目录中找到 app.asar:": "[錯誤] 未在資源目錄中找到 app.asar:",
        "[错误] 解压后未能在指定路径找到 preload.js:": "[錯誤] 解壓後未能在指定路徑找到 preload.js:",
        "[错误] 无法定位有效的资源(resources)目录:": "[錯誤] 無法定位有效的資源(resources)目錄:",
        "[错误] 无法定位有效的资源(resources)目录: ": "[錯誤] 無法定位有效的資源(resources)目錄: ",
        "[错误] 解包失败，可能是由于系统未安装 Node.js/npm 或者网络限制。": "[錯誤] 解包失敗，可能是由於系統未安裝 Node.js/npm 或者網路限制。",
        "[错误] 打包失败。": "[錯誤] 打包失敗。",
        "[警告] 未能在 menu.js 中找到设定的插入点。": "[警告] 未能在 menu.js 中找到設定的插入點。",
        "[签名] 检测到 macOS 平台，正在对应用包进行本地 ad-hoc 深度重签名: ": "[簽名] 偵測到 macOS 平台，正在對應用程式包進行本機 ad-hoc 深度重新簽名: ",
        "[签名] 重新签名成功！": "[簽名] 重新簽名成功！",
        "[警告] 重新签名失败。可能会导致应用无法打开。": "[警告] 重新簽名失敗。可能會導致應用程式無法開啟。",
        "[警告] 未能从路径 ": "[警告] 未能從路徑 ",
        " 识别到有效的 .app 路径，跳过重新签名。": " 識別到有效的 .app 路徑，跳過重新簽名。",
        "[探测] 成功自动识别到 Antigravity 安装目录: ": "[偵測] 成功自動識別到 Antigravity 安裝目錄: ",
        "[错误] 未找到默认安装目录，请使用 --install-dir 手动指定您的安装路径！": "[錯誤] 未找到預設安裝目錄，請使用 --install-dir 手動指定您的安裝路徑！",
        "[!] 未找到 1.0 备份文件。": "[!] 未找到 1.0 備份檔案。",
        "详情: ": "詳情: "
    };
    const translateMsg = (args) => {
        return args.map(arg => {
            if (typeof arg === 'string') {
                let res = arg;
                for (const [k, v] of Object.entries(logTranslations)) {
                    if (res.includes(k)) {
                        res = res.split(k).join(v);
                    }
                }
                return res;
            }
            return arg;
        });
    };
    const origLog = console.log;
    const origError = console.error;
    const origWarn = console.warn;
    console.log = (...args) => origLog(...translateMsg(args));
    console.error = (...args) => origError(...translateMsg(args));
    console.warn = (...args) => origWarn(...translateMsg(args));
}

const SIGNATURE_START = "/* --- ANTIGRAVITY CHINESE LOCALIZATION START --- */";
const SIGNATURE_END = "/* --- ANTIGRAVITY CHINESE LOCALIZATION END --- */";

function normalizeText(text) {
    if (!text) return "";
    return text.replace(/\s+/g, ' ')
               .trim()
               .replace(/’/g, "'")
               .replace(/‘/g, "'")
               .replace(/“/g, '"')
               .replace(/”/g, '"');
}

function loadDictionary() {
    const totalMap = {};
    const dictsDir = path.join(__dirname, DICTS_FOLDER);
    if (fs.existsSync(dictsDir)) {
        const files = fs.readdirSync(dictsDir);
        for (const file of files) {
            if (file.endsWith('.json')) {
                try {
                    const filePath = path.join(dictsDir, file);
                    const fileContent = fs.readFileSync(filePath, 'utf-8');
                    const data = JSON.parse(fileContent);
                    for (const [k, v] of Object.entries(data)) {
                        const normK = normalizeText(k);
                        if (normK) totalMap[normK] = v;
                    }
                } catch (e) {
                    // ignore
                }
            }
        }
    }
    return totalMap;
}

function generateJs() {
    const fullDict = loadDictionary();
    const longEntries = Object.entries(fullDict).sort((a, b) => b[0].length - a[0].length);
    
    const dictJson = JSON.stringify(fullDict, null, 4);
    const entriesJson = JSON.stringify(longEntries);

    const jsSource = `${SIGNATURE_START}
(() => {
    // V12.0 终极隔离版：基于容器回溯的物理隔离引擎
    // 逻辑：不再仅仅检查当前标签，而是向上回溯父级，识别“代码/编辑器”禁区
    const map = new Map(Object.entries(DICT_PLACEHOLDER));
    const lowerMap = new Map();
    for (const [k, v] of map.entries()) lowerMap.set(k.toLowerCase(), v);
    
    const longEntries = REPLACEMENT_ENTRIES_PLACEHOLDER;
    const translatedValues = new WeakMap();

    // 劫持 Notification API，汉化系统通知弹窗
    if (typeof window !== 'undefined' && window.Notification) {
        const OrigNotification = window.Notification;
        class PatchedNotification extends OrigNotification {
            constructor(title, options) {
                let translatedTitle = title;
                let translatedBody = options && options.body;

                const tNormTitle = norm(title);
                if (map.has(tNormTitle)) {
                    translatedTitle = map.get(tNormTitle);
                } else if (lowerMap.has(tNormTitle.toLowerCase())) {
                    translatedTitle = lowerMap.get(tNormTitle.toLowerCase());
                }

                if (options && options.body) {
                    options = Object.assign({}, options);
                    const tNormBody = norm(options.body);
                    if (map.has(tNormBody)) {
                        translatedBody = map.get(tNormBody);
                    } else if (lowerMap.has(tNormBody.toLowerCase())) {
                        translatedBody = lowerMap.get(tNormBody.toLowerCase());
                    }
                    options.body = translatedBody;
                }

                super(translatedTitle, options);
            }
        }
        window.Notification = PatchedNotification;
    }

    // 禁区类名/属性特征
    const BLOCKED_CLASSES = ['monaco-editor', 'editor-container', 'terminal', 'output-view', 'debug-console', 'code-view', 'artifact-container', 'suggest-widget'];
    const BLOCKED_TAGS = ['SCRIPT', 'STYLE', 'CODE', 'PRE', 'INPUT', 'TEXTAREA', 'SVG', 'CANVAS', 'SYMBOL', 'PATH'];

    function norm(s) {
        if (!s) return '';
        return s.replace(/\\s+/g, ' ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').trim();
    }

    function translateTimeSpan(str) {
        let res = str;
        res = res.replace(/(\\d+)\\s+days?/i, (m, num) => num + ${USE_TW ? '" 天"' : '" 天"'});
        res = res.replace(/(\\d+)\\s+hours?/i, (m, num) => num + ${USE_TW ? '" 小時"' : '" 小时"'});
        res = res.replace(/(\\d+)\\s+minutes?/i, (m, num) => num + ${USE_TW ? '" 分鐘"' : '" 分钟"'});
        res = res.replace(/(\\d+)\\s*(seconds?)/i, (m, num) => num + ${USE_TW ? '" 秒"' : '" 秒"'});
        res = res.replace(/(\\d+)\\s*d\\b/i, (m, num) => num + ${USE_TW ? '" 天"' : '" 天"'});
        res = res.replace(/(\\d+)\\s*h\\b/i, (m, num) => num + ${USE_TW ? '" 小時"' : '" 小时"'});
        res = res.replace(/(\\d+)\\s*m\\b/i, (m, num) => num + ${USE_TW ? '" 分鐘"' : '" 分钟"'});
        res = res.replace(/(\\d+)\\s*s\\b/i, (m, num) => num + ${USE_TW ? '" 秒"' : '" 秒"'});
        res = res.replace(/,\\s*/g, " ");
        return res;
    }

    function translateCountDetails(str) {
        if (!str) return str;
        let res = str;
        res = res.replace(/(\\d+)\\s+files?/i, (m, num) => num + ${USE_TW ? '" 個檔案"' : '" 个文件"'});
        res = res.replace(/(\\d+)\\s+folders?/i, (m, num) => num + ${USE_TW ? '" 個資料夾"' : '" 个文件夹"'});
        res = res.replace(/(\\d+)\\s+directories?/i, (m, num) => num + ${USE_TW ? '" 個目錄"' : '" 个目录"'});
        res = res.replace(/(\\d+)\\s+results?/i, (m, num) => num + ${USE_TW ? '" 個結果"' : '" 个结果"'});
        res = res.replace(/(\\d+)\\s+searches?/i, (m, num) => num + ${USE_TW ? '" 次搜尋"' : '" 次搜索"'});
        return res;
    }

    function translateTaskLabel(str) {
        const actions = ${USE_TW ? `{
            run: '執行', search: '搜尋', check: '檢查', build: '建置', test: '測試',
            verify: '驗證', analyze: '分析', review: '審查', read: '讀取', write: '寫入',
            edit: '編輯', find: '尋找', inspect: '檢查', generate: '生成', create: '建立',
            update: '更新', fix: '修復', prepare: '準備', compile: '編譯', deploy: '部署',
            list: '列出', fetch: '取得', load: '載入', save: '儲存', delete: '刪除',
            copy: '複製', move: '移動', clean: '清理'
        }` : `{
            run: '运行', search: '搜索', check: '检查', build: '构建', test: '测试',
            verify: '验证', analyze: '分析', review: '审查', read: '读取', write: '写入',
            edit: '编辑', find: '查找', inspect: '检查', generate: '生成', create: '创建',
            update: '更新', fix: '修复', prepare: '准备', compile: '编译', deploy: '部署',
            list: '列出', fetch: '获取', load: '加载', save: '保存', delete: '删除',
            copy: '复制', move: '移动', clean: '清理'
        }`};
        const nouns = ${USE_TW ? `{
            test: '測試', tests: '測試', build: '建置', builds: '建置', check: '檢查', checks: '檢查',
            search: '搜尋', searches: '搜尋', file: '檔案', files: '檔案', folder: '資料夾', folders: '資料夾',
            result: '結果', results: '結果', task: '任務', tasks: '任務', command: '指令', commands: '指令',
            tag: '標籤', tags: '標籤'
        }` : `{
            test: '测试', tests: '测试', build: '构建', builds: '构建', check: '检查', checks: '检查',
            search: '搜索', searches: '搜索', file: '文件', files: '文件', folder: '文件夹', folders: '文件夹',
            result: '结果', results: '结果', task: '任务', tasks: '任务', command: '命令', commands: '命令',
            tag: '标签', tags: '标签'
        }`};
        let res = str;
        res = res.replace(/^(Run|Search|Check|Build|Test|Verify|Analyze|Review|Read|Write|Edit|Find|Inspect|Generate|Create|Update|Fix|Prepare|Compile|Deploy|List|Fetch|Load|Save|Delete|Copy|Move|Clean)\\b/i,
            word => actions[word.toLowerCase()] || word);
        return res.replace(/\\b(Tests?|Builds?|Checks?|Search(?:es)?|Files?|Folders?|Results?|Tasks?|Commands?|Tags?)$/i,
            word => nouns[word.toLowerCase()] || word);
    }

    function translateModelLevelLabel(str) {
        const match = str.match(/^(.*?)(?:\\s+\\((Low|Medium|High)\\)|\\s+(Low|Medium|High))$/i);
        if (!match) return str;
        const level = match[2] || match[3];
        const translated = map.get(level) || lowerMap.get(level.toLowerCase());
        if (!translated) return str;
        return match[1] + (match[2] ? ' (' + translated + ')' : ' ' + translated);
    }

    function translateQueueShortcutTooltip(str) {
        const rules = [
            [/Sends immediately$/i, 'Sends immediately'],
            [/Queues after the turn$/i, 'Queues after the turn'],
            [/On empty prompt, sends next in queue$/i, 'On empty prompt, sends next in queue']
        ];
        for (const [pattern, key] of rules) {
            if (!pattern.test(str)) continue;
            const translated = map.get(key) || lowerMap.get(key.toLowerCase());
            if (translated) return str.replace(pattern, translated);
        }
        return str;
    }

    function translateStablePrefix(str) {
        const match = str.match(/^(Send message|Skills Used|Cancel)\\b/i);
        if (!match) return str;
        const translated = map.get(match[1]) || lowerMap.get(match[1].toLowerCase());
        return translated ? str.replace(match[0], translated) : str;
    }

    // 核心隔离判断：回溯检查当前节点是否逻辑上属于“禁止汉化区”
    function isInBlockedZone(node) {
        let curr = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
        let depth = 0;
        while (curr && depth < 12) { // 向上回溯 12 层
            if (curr.nodeType === Node.ELEMENT_NODE) {
                const tag = curr.tagName.toUpperCase();
                const id = curr.getAttribute('id') || '';
                if (id.startsWith('fastpick-show-more-')) return false;
                if (BLOCKED_TAGS.includes(tag)) return true;
                if (curr.getAttribute('contenteditable') === 'true') return true;
                
                const className = curr.className || '';
                if (typeof className === 'string') {
                    if (BLOCKED_CLASSES.some(cls => className.includes(cls))) return true;
                }
            }
            curr = curr.parentElement || (curr.parentNode && curr.parentNode.host); // 支持 Shadow DOM 穿透
            depth++;
        }
        return false;
    }

    function translateAttributeValue(value) {
        const t = norm(value);
        if (!t) return value;
        const translatedStablePrefix = translateStablePrefix(t);
        if (translatedStablePrefix !== t) return translatedStablePrefix;
        const translatedShortcutTooltip = translateQueueShortcutTooltip(t);
        if (translatedShortcutTooltip !== t) return translatedShortcutTooltip;
        if (map.has(t)) return map.get(t);
        if (lowerMap.has(t.toLowerCase())) return lowerMap.get(t.toLowerCase());
        if (/^Show (\\d+) more(\\.\\.\\.|…)$/i.test(t)) {
            return t.replace(/^Show (\\d+) more(\\.\\.\\.|…)$/i, (match, num) => {
                return ${USE_TW ? '"再顯示 " + num + " 項..."' : '"再显示 " + num + " 项..."'};
            });
        }
        if (/^Load older messages, showing (\\d+) of (\\d+)$/i.test(t)) {
            return t.replace(/^Load older messages, showing (\\d+) of (\\d+)$/i, (match, shown, total) => {
                return ${USE_TW ? '"載入較早的訊息，目前顯示 " + shown + " / " + total' : '"加载更早的消息，当前显示 " + shown + " / " + total'};
            });
        }
        if (/^No more older messages, showing (\\d+) of (\\d+)$/i.test(t)) {
            return t.replace(/^No more older messages, showing (\\d+) of (\\d+)$/i, (match, shown, total) => {
                return ${USE_TW ? '"沒有更早的訊息，目前顯示 " + shown + " / " + total' : '"没有更早的消息，当前显示 " + shown + " / " + total'};
            });
        }
        if (/^(\\d+) tools? disabled$/i.test(t)) {
            return t.replace(/^(\\d+) tools? disabled$/i, (match, num) => {
                return ${USE_TW ? 'num + " 個工具已停用"' : 'num + " 个工具已禁用"'};
            });
        }
        if (/^Select model, current: (.+)$/i.test(t)) {
            return t.replace(/^Select model, current: (.+)$/i, (match, model) => {
                return ${USE_TW ? '"選擇模型，目前: " + model' : '"选择模型，当前: " + model'};
            });
        }
        if (/^Models within this group:\\s*(.+)$/i.test(t)) {
            const prefix = map.get('Models within this group:') || lowerMap.get('models within this group:') || 'Models within this group:';
            return t.replace(/^Models within this group:\\s*/i, prefix);
        }
        if (/^Updated\\s+(.+)$/i.test(t)) {
            const prefix = map.get('Updated') || lowerMap.get('updated') || 'Updated';
            return t.replace(/^Updated\\s+/i, prefix + ' ');
        }
        const translatedModelLabel = translateModelLevelLabel(t);
        if (translatedModelLabel !== t) return translatedModelLabel;
        return value;
    }

    function isAllowedBlockedUiText(value) {
        return /^Show (\\d+) more(\\.\\.\\.|…)$/i.test(value)
            || value === 'Main Agent'
            || value === 'New Agent Script';
    }

    function translateFastpickShowMoreElement(node) {
        const id = node.getAttribute('id') || '';
        if (!id.startsWith('fastpick-show-more-')) return false;
        const original = norm(node.textContent);
        const translated = translateAttributeValue(original);
        if (translated !== original) node.textContent = translated;
        return true;
    }

    function translateAttributes(node) {
        for (const attr of ['placeholder', 'title', 'aria-label']) {
            const v = node.getAttribute(attr);
            if (!v) continue;
            const translated = translateAttributeValue(v);
            if (translated !== v) node.setAttribute(attr, translated);
        }
    }

    function translateNode(node) {
        try {
            if (!node) return;
            
            if (node.nodeType === Node.ELEMENT_NODE) {
                const tag = node.tagName.toUpperCase();
                if (translateFastpickShowMoreElement(node)) {
                    translateAttributes(node);
                    return;
                }
                // 1. 快速排除基础禁止标签
                if (BLOCKED_TAGS.includes(tag)) {
                    // 对于 INPUT 和 TEXTAREA，虽然不翻译其子元素或内容，但需要翻译其 placeholder 等属性
                    if (tag === 'INPUT' || tag === 'TEXTAREA') {
                        if (!isInBlockedZone(node.parentElement)) {
                            translateAttributes(node);
                        }
                    }
                    return;
                }

                if (node.getAttribute('contenteditable') === 'true') {
                    if (!isInBlockedZone(node.parentElement)) {
                        translateAttributes(node);
                    }
                    return;
                }
                
                // 2. 只有当确实不在禁区时，才翻译其属性
                if (!isInBlockedZone(node)) {
                    translateAttributes(node);
                }

                if (node.shadowRoot) translateNode(node.shadowRoot);
                for (const child of node.childNodes) translateNode(child);

            } else if (node.nodeType === Node.TEXT_NODE) {
                let originalVal = node.nodeValue;
                if (!originalVal || originalVal.trim().length < 1) return;

                // 核心：在处理文本节点前，必须确认其不在“禁止区”。
                // 候选框中的少量固定 UI 文案采用精确白名单，避免放开代码补全内容。
                const normalizedOriginal = norm(originalVal);
                if (isInBlockedZone(node) && !isAllowedBlockedUiText(normalizedOriginal)) return;

                if (translatedValues.get(node) === originalVal) return;

                let newVal = originalVal;
                const valNorm = normalizedOriginal;
                const valLower = valNorm.toLowerCase();
                const translatedStablePrefix = translateStablePrefix(valNorm);
                const translatedShortcutTooltip = translateQueueShortcutTooltip(valNorm);
                
                // 只翻译稳定文字前缀，原样保留数量和平台快捷键等动态后缀。
                if (translatedStablePrefix !== valNorm) {
                    newVal = translatedStablePrefix;
                } else if (translatedShortcutTooltip !== valNorm) {
                    newVal = translatedShortcutTooltip;
                // 1. 精确匹配（含大小写自动纠正）
                } else if (map.has(valNorm)) {
                    newVal = map.get(valNorm);
                } else if (lowerMap.has(valLower)) {
                    newVal = lowerMap.get(valLower);
                } else if (/^(?:%[0-9a-f]{2}){3,}$/i.test(valNorm)) {
                    try {
                        const decoded = decodeURIComponent(valNorm);
                        if (decoded !== valNorm) newVal = decoded;
                    } catch (e) {}
                } else if (/^Updated\\s+(.+)$/i.test(valNorm)) {
                    const prefix = map.get('Updated') || lowerMap.get('updated') || 'Updated';
                    newVal = valNorm.replace(/^Updated\\s+/i, prefix + ' ');
                } else if (/^.+(?:\\s+\\((?:Low|Medium|High)\\)|\\s+(?:Low|Medium|High))$/i.test(valNorm)) {
                    newVal = translateModelLevelLabel(valNorm);
                } else if (/^You have used some of your weekly limit, it will fully refresh in (.+?)\.?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^You have used some of your weekly limit, it will fully refresh in (.+?)\.?$/i, (match, span) => {
                        return ${USE_TW ? '"您已使用部分每周限額，將在 " + translateTimeSpan(span) + " 後完全重新整理。"' : '"您已使用部分每周限额，将在 " + translateTimeSpan(span) + " 后完全刷新。"'};
                    });
                } else if (/^You have used some of your 5-hour limit, it will fully refresh in (.+?)\.?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^You have used some of your 5-hour limit, it will fully refresh in (.+?)\.?$/i, (match, span) => {
                        return ${USE_TW ? '"您已使用部分 5 小時限額，將在 " + translateTimeSpan(span) + " 後完全重新整理。"' : '"您已使用部分 5 小时限额，将在 " + translateTimeSpan(span) + " 后完全刷新。"'};
                    });
                } else if (/^You have hit your 5-hour limit, so the weekly limit does not currently apply\\. Your 5-hour limit will refresh in (.+?)(?:\\.)?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^You have hit your 5-hour limit, so the weekly limit does not currently apply\\. Your 5-hour limit will refresh in (.+?)(?:\\.)?$/i, (match, span) => {
                        return ${USE_TW ? '"您已達到 5 小時限額，因此目前不適用每週限額。您的 5 小時限額將在 " + translateTimeSpan(span) + " 後重新整理。"' : '"您已达到 5 小时限额，因此当前不适用每周限额。您的 5 小时限额将在 " + translateTimeSpan(span) + " 后刷新。"'};
                    });
                } else if (/^You have hit your 5-hour limit, it will refresh in (.+?)\\. If on a supported paid plan, you can use AI credits in the interim\\.?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^You have hit your 5-hour limit, it will refresh in (.+?)\\. If on a supported paid plan, you can use AI credits in the interim\\.?$/i, (match, span) => {
                        return ${USE_TW ? '"您已達到 5 小時限額，將在 " + translateTimeSpan(span) + " 後重新整理。如果您使用受支援的付費方案，可在此期間使用 AI 額度。"' : '"您已达到 5 小时限额，将在 " + translateTimeSpan(span) + " 后刷新。如果您使用受支持的付费方案，可在此期间使用 AI 额度。"'};
                    });
                } else if (/^Refreshes in (.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Refreshes in (.+?)$/i, (match, span) => {
                        return ${USE_TW ? 'translateTimeSpan(span) + " 後更新"' : 'translateTimeSpan(span) + " 后刷新"'};
                    });
                } else if (/^Learn more about (.+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Learn more about (.+)$/i, (match, p) => {
                        let translatedPreset = p;
                        if (p.toLowerCase() === 'default') translatedPreset = ${USE_TW ? '"預設 (Default)"' : '"默认 (Default)"'};
                        else if (p.toLowerCase() === 'full machine') translatedPreset = ${USE_TW ? '"全機存取 (Full Machine)"' : '"全机访问 (Full Machine)"'};
                        else if (p.toLowerCase() === 'turbo mode') translatedPreset = ${USE_TW ? '"極速模式 (Turbo Mode)"' : '"极速模式 (Turbo Mode)"'};
                        else if (p.toLowerCase() === 'custom') translatedPreset = ${USE_TW ? '"自訂 (Custom)"' : '"自定义 (Custom)"'};
                        return ${USE_TW ? '"瞭解更多關於 " + translatedPreset + " 的詳細資訊"' : '"了解更多关于 " + translatedPreset + " 的信息"'};
                    });
                } else if (/^Allow rerunning (.+?)\\?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Allow rerunning (.+?)\\?$/i, (match, task) => {
                        return ${USE_TW ? '"是否允許重新執行 " + task + "？"' : '"是否允许重新运行 " + task + "？"'};
                    });
                } else if (/^Yes, and always allow '(.+)' in this project$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Yes, and always allow '(.+)' in this project$/i, (match, cmd) => {
                        return ${USE_TW ? '"是，且在此專案中一律允許執行 \'" + cmd + "\'"' : '"是，且在此项目中始终允许运行 \'" + cmd + "\'"'};
                    });
                } else if (/^Yes, and always allow '(.+)' when not in a project$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Yes, and always allow '(.+)' when not in a project$/i, (match, cmd) => {
                        return ${USE_TW ? '"是，且在非專案內時一律允許執行 \'" + cmd + "\'"' : '"是，且在非项目内时始终允许运行 \'" + cmd + "\'"'};
                    });
                } else if (/^Yes, and always allow when not in a project$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Yes, and always allow when not in a project$/i, (match) => {
                        return ${USE_TW ? '"是，且在非專案內時一律允許"' : '"是，且在非项目内时始终允许"'};
                    });
                } else if (/^Yes, and always allow '(.+)'$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Yes, and always allow '(.+)'$/i, (match, cmd) => {
                        return ${USE_TW ? '"是，且一律允許執行 \'" + cmd + "\'"' : '"是，且始终允许运行 \'" + cmd + "\'"'};
                    });
                } else if (/^(\\d+) tools? enabled$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\\d+) tools? enabled$/i, (match, num) => {
                        return ${USE_TW ? 'num + " 個工具已啟用"' : 'num + " 个工具已启用"'};
                    });
                } else if (/^(\\d+) tools? disabled$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\\d+) tools? disabled$/i, (match, num) => {
                        return ${USE_TW ? 'num + " 個工具已停用"' : 'num + " 个工具已禁用"'};
                    });
                } else if (/^Show (\\d+) breakdowns?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Show (\\d+) breakdowns?$/i, (match, num) => {
                        return ${USE_TW ? '"顯示 " + num + " 個分解項"' : '"显示 " + num + " 个分解项"'};
                    });
                } else if (/^(\\d+) tools?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\\d+) tools?$/i, (match, num) => {
                        return ${USE_TW ? 'num + " 個工具"' : 'num + " 个工具"'};
                    });
                } else if (/^Rules \\((\\d+)\\)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Rules \\((\\d+)\\)$/i, (match, num) => {
                        return ${USE_TW ? '"規則 (" + num + ")"' : '"规则 (" + num + ")"'};
                    });
                } else if (/^Show (\\d+) more(\\.\\.\\.|…)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Show (\\d+) more(\\.\\.\\.|…)$/i, (match, num) => {
                        return ${USE_TW ? '"再顯示 " + num + " 項..."' : '"再显示 " + num + " 项..."'};
                    });
                } else if (/^Load older messages, showing (\\d+) of (\\d+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Load older messages, showing (\\d+) of (\\d+)$/i, (match, shown, total) => {
                        return ${USE_TW ? '"載入較早的訊息，目前顯示 " + shown + " / " + total' : '"加载更早的消息，当前显示 " + shown + " / " + total'};
                    });
                } else if (/^No more older messages, showing (\\d+) of (\\d+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^No more older messages, showing (\\d+) of (\\d+)$/i, (match, shown, total) => {
                        return ${USE_TW ? '"沒有更早的訊息，目前顯示 " + shown + " / " + total' : '"没有更早的消息，当前显示 " + shown + " / " + total'};
                    });
                } else if (/^See all \\((\\d+)\\)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^See all \\((\\d+)\\)$/i, (match, num) => {
                        return ${USE_TW ? '"顯示全部 (" + num + ")"' : '"显示全部 (" + num + ")"'};
                    });
                } else if (/^Available AI Credits: (\\d+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Available AI Credits: (\\d+)$/i, (match, num) => {
                        return ${USE_TW ? '"可用 AI 額度: " + num' : '"可用 AI 额度: " + num'};
                    });
                } else if (/^Thought for (.+?)(?:\\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Thought for (.+?)(?:\\s*([>›˅∨^]))?$/i, (match, time, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        return ${USE_TW ? '"已思考 " + translateTimeSpan(time) + suffix' : '"已思考 " + translateTimeSpan(time) + suffix'};
                    });
                } else if (/^(\\d+)\\s+tasks?\\s+running$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\\d+)\\s+tasks?\\s+running$/i, (match, num) => {
                        return ${USE_TW ? 'num + " 個任務正在執行"' : 'num + " 个任务正在运行"'};
                    });
                } else if (/^(\\d+)\\s+background\\s+tasks?\\s+running$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\\d+)\\s+background\\s+tasks?\\s+running$/i, (match, num) => {
                        return ${USE_TW ? 'num + " 個背景任務正在執行"' : 'num + " 个后台任务正在运行"'};
                    });
                } else if (/^(\\d+)\\s+files?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\\d+)\\s+files?$/i, (match, num) => {
                        return ${USE_TW ? 'num + " 個檔案"' : 'num + " 个文件"'};
                    });
                } else if (/^(\\d+)\\s+folders?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\\d+)\\s+folders?$/i, (match, num) => {
                        return ${USE_TW ? 'num + " 個資料夾"' : 'num + " 个文件夹"'};
                    });
                } else if (/^(\\d+)\\s+directories?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\\d+)\\s+directories?$/i, (match, num) => {
                        return ${USE_TW ? 'num + " 個目錄"' : 'num + " 个目录"'};
                    });
                } else if (/^(\\d+)\\s+results?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\\d+)\\s+results?$/i, (match, num) => {
                        return ${USE_TW ? 'num + " 個結果"' : 'num + " 个结果"'};
                    });
                } else if (/^(\\d+)\\s+searches?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\\d+)\\s+searches?$/i, (match, num) => {
                        return ${USE_TW ? 'num + " 次搜尋"' : 'num + " 次搜索"'};
                    });
                } else if (/^Worked for (.+?)(?:\\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Worked for (.+?)(?:\\s*([>›˅∨^]))?$/i, (match, time, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        return ${USE_TW ? '"已工作 " + translateTimeSpan(time) + suffix' : '"已工作 " + translateTimeSpan(time) + suffix'};
                    });
                } else if (/^(Searching|Analyzing|Reading|Writing|Editing|Viewing|Running|Creating|Saving|Deleting|Listing)(?:\\s+(.+?))?(?:\\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(Searching|Analyzing|Reading|Writing|Editing|Viewing|Running|Creating|Saving|Deleting|Listing)(?:\\s+(.+?))?(?:\\s*([>›˅∨^]))?$/i, (match, action, details, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        const actionMap = ${USE_TW ? `{
                            searching: '正在搜尋',
                            analyzing: '正在分析',
                            reading: '正在讀取',
                            writing: '正在寫入',
                            editing: '正在編輯',
                            viewing: '正在檢視',
                            running: '正在執行',
                            creating: '正在建立',
                            saving: '正在儲存',
                            deleting: '正在刪除',
                            listing: '正在列出'
                        }` : `{
                            searching: '正在搜索',
                            analyzing: '正在分析',
                            reading: '正在读取',
                            writing: '正在写入',
                            editing: '正在编辑',
                            viewing: '正在查看',
                            running: '正在运行',
                            creating: '正在创建',
                            saving: '正在保存',
                            deleting: '正在删除',
                            listing: '正在列出'
                        }`};
                        const prefix = actionMap[action.toLowerCase()] || action;
                        if (!details) return prefix + suffix;
                        return prefix + " " + translateCountDetails(details) + suffix;
                    });
                } else if (/^Exploring(?:\\s+(.+?))?(?:\\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Exploring(?:\\s+(.+?))?(?:\\s*([>›˅∨^]))?$/i, (match, details, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!details) return ${USE_TW ? '"正在探索" + suffix' : '"正在探索" + suffix'};
                        return "正在探索 " + translateCountDetails(details) + suffix;
                    });
                } else if (/^Explored(?:\\s+(.+?))?(?:\\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Explored(?:\\s+(.+?))?(?:\\s*([>›˅∨^]))?$/i, (match, details, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!details) return ${USE_TW ? '"已探索" + suffix' : '"已探索" + suffix'};
                        return "已探索 " + translateCountDetails(details) + suffix;
                    });
                } else if (/^Searched(?:\\s+(.+?))?(?:\\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Searched(?:\\s+(.+?))?(?:\\s*([>›˅∨^]))?$/i, (match, query, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!query) return ${USE_TW ? '"已搜尋" + suffix' : '"已搜索" + suffix'};
                        let transQuery = query;
                        const qNorm = norm(query);
                        if (map.has(qNorm)) transQuery = map.get(qNorm);
                        else if (lowerMap.has(qNorm.toLowerCase())) transQuery = lowerMap.get(qNorm.toLowerCase());
                        else transQuery = translateCountDetails(transQuery);
                        return ${USE_TW ? '"已搜尋 " + transQuery + suffix' : '"已搜索 " + transQuery + suffix'};
                    });
                } else if (/^Analyzed(?:\\s+(.+?))?(?:\\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Analyzed(?:\\s+(.+?))?(?:\\s*([>›˅∨^]))?$/i, (match, target, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!target) return ${USE_TW ? '"已分析" + suffix' : '"已分析" + suffix'};
                        return ${USE_TW ? '"已分析 " + translateCountDetails(target) + suffix' : '"已分析 " + translateCountDetails(target) + suffix'};
                    });
                } else if (/^Ran(?:\\s+(.+?))?(?:\\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Ran(?:\\s+(.+?))?(?:\\s*([>›˅∨^]))?$/i, (match, cmd, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!cmd) return ${USE_TW ? '"已執行" + suffix' : '"已运行" + suffix'};
                        return ${USE_TW ? '"已執行 " + cmd + suffix' : '"已运行 " + cmd + suffix'};
                    });
                } else if (/^Canceled(?:\\s+(.+?))?(?:\\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Canceled(?:\\s+(.+?))?(?:\\s*([>›˅∨^]))?$/i, (match, cmd, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!cmd) return ${USE_TW ? '"已取消" + suffix' : '"已取消" + suffix'};
                        return ${USE_TW ? '"已取消 " + cmd + suffix' : '"已取消 " + cmd + suffix'};
                    });
                } else if (/^Edited(?:\\s+(?:[a-zA-Z0-9_-]+\\s+)?(.+?))?(?:\\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Edited(?:\\s+(?:[a-zA-Z0-9_-]+\\s+)?(.+?))?(?:\\s*([>›˅∨^]))?$/i, (match, target, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!target) return ${USE_TW ? '"已編輯" + suffix' : '"已编辑" + suffix'};
                        return ${USE_TW ? '"已編輯 " + target + suffix' : '"已编辑 " + target + suffix'};
                    });
                } else if (/^Created (file|directory) (.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Created (file|directory) (.+?)$/i, (match, type, target) => {
                        return ${USE_TW ? '"已建立" + (type.toLowerCase() === "file" ? "檔案 " : "目錄 ") + target' : '"已创建" + (type.toLowerCase() === "file" ? "文件 " : "目录 ") + target'};
                    });
                } else if (/^(Modified|Saved|Deleted|Viewed|Read|Wrote to|Listed) (file|directory) (.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(Modified|Saved|Deleted|Viewed|Read|Wrote to|Listed) (file|directory) (.+?)$/i, (match, action, type, target) => {
                        const typeStr = type.toLowerCase() === 'file' ? ${USE_TW ? '"檔案 "' : '"文件 "'} : ${USE_TW ? '"目錄 "' : '"目录 "'};
                        const actMap = ${USE_TW ? `{
                            'modified': '已修改', 'saved': '已儲存', 'deleted': '已刪除',
                            'viewed': '已檢視', 'read': '已讀取', 'wrote to': '已寫入', 'listed': '已列出'
                        }` : `{
                            'modified': '已修改', 'saved': '已保存', 'deleted': '已删除',
                            'viewed': '已查看', 'read': '已读取', 'wrote to': '已写入', 'listed': '已列出'
                        }`};
                        const actStr = actMap[action.toLowerCase()] || action;
                        return actStr + typeStr + target;
                    });
                } else if (/^(Created|Modified|Saved|Deleted|Viewed|Read|Wrote|Listed)\\s+(\\d+\\s+(?:files?|folders?|directories?|results?|searches?))(?:\\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(Created|Modified|Saved|Deleted|Viewed|Read|Wrote|Listed)\\s+(\\d+\\s+(?:files?|folders?|directories?|results?|searches?))(?:\\s*([>›˅∨^]))?$/i, (match, action, details, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        const actionMap = ${USE_TW ? `{
                            created: '已建立',
                            modified: '已修改',
                            saved: '已儲存',
                            deleted: '已刪除',
                            viewed: '已檢視',
                            read: '已讀取',
                            wrote: '已寫入',
                            listed: '已列出'
                        }` : `{
                            created: '已创建',
                            modified: '已修改',
                            saved: '已保存',
                            deleted: '已删除',
                            viewed: '已查看',
                            read: '已读取',
                            wrote: '已写入',
                            listed: '已列出'
                        }`};
                        const prefix = actionMap[action.toLowerCase()] || action;
                        return prefix + " " + translateCountDetails(details) + suffix;
                    });
                } else if (/^Failed to run (.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Failed to run (.+?)$/i, (match, cmd) => {
                        return ${USE_TW ? '"執行 " + cmd + " 失敗"' : '"运行 " + cmd + " 失败"'};
                    });
                } else if (/^Finished running (.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Finished running (.+?)$/i, (match, cmd) => {
                        return ${USE_TW ? '"執行 " + cmd + " 完成"' : '"运行 " + cmd + " 完成"'};
                    });
                } else if (/^Error ID:\\s*(.+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Error ID:\\s*(.+)$/i, (match, errorId) => {
                        return ${USE_TW ? '"錯誤 ID：" + errorId' : '"错误 ID：" + errorId'};
                    });
                } else if (/^Message from (.+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Message from (.+)$/i, (match, sender) => {
                        return ${USE_TW ? '"來自 " + sender + " 的訊息"' : '"来自 " + sender + " 的消息"'};
                    });
                } else if (/^Timed (.+?)(?:\\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Timed (.+?)(?:\\s*([>›˅∨^]))?$/i, (match, time, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        return ${USE_TW ? '"耗時 " + translateTimeSpan(time) + suffix' : '"耗时 " + translateTimeSpan(time) + suffix'};
                    });
                } else if (/^(.+?) finished$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(.+?) finished$/i, (match, task) => {
                        return translateTaskLabel(task) + " 已完成";
                    });
                } else if (/^(Using|Called) tool (.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(Using|Called) tool (.+?)$/i, (match, state, tool) => {
                        return ${USE_TW ? '(state.toLowerCase() === "using" ? "正在使用工具 " : "已呼叫工具 ") + tool' : '(state.toLowerCase() === "using" ? "正在使用工具 " : "已调用工具 ") + tool'};
                    });
                } else if (/^Edited\\s+(?:[a-zA-Z0-9_-]+\\s+)?(.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Edited\\s+(?:[a-zA-Z0-9_-]+\\s+)?(.+?)$/i, (match, target) => {
                        return ${USE_TW ? '"已編輯 " + target' : '"已编辑 " + target'};
                    });
                } else if (/^(\\d+) files? changed/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\\d+) files? changed/i, (match, num) => {
                        return ${USE_TW ? 'num + " 個檔案已變更"' : 'num + " 个文件已更改"'};
                    });
                } else if (/Google Chrome to be installed\\. The browser subagent can be invoked by typing \\/browser in the conversation input box\\.?/i.test(valNorm)) {
                    newVal = valNorm
                        .replace(/^Configure the browser subagent\\. It requires\\s*/i, ${USE_TW ? '"設定瀏覽器子代理。需要安裝 "' : '"配置浏览器子智能体。需要安装 "'})
                        .replace(/Google Chrome to be installed\\. The browser subagent can be invoked by typing \\/browser in the conversation input box\\.?/i, ${USE_TW ? '"Google Chrome。您可以透過在對話輸入框中輸入 /browser 來呼叫瀏覽器子代理。"' : '"Google Chrome。您可以通过在对话输入框中输入 /browser 来调用浏览器子智能体。"'});
                } else if (/work with Google developer products\\. You can always change your choices in Settings\\.?/i.test(valNorm)) {
                    newVal = valNorm
                        .replace(/^Plugins are packaged collections of skills and MCPs to help the Agent\\s*/i, ${USE_TW ? '"外掛程式是技能與 MCP 的套裝集合，用於協助反重力智能體 "' : '"插件是技能与 MCP 的打包集合，用于帮助反重力智能体 "'})
                        .replace(/in\\s+(Antigravity|反重力智能编程|反重力智能編程)\\s+work with Google developer products\\. You can always change your choices in Settings\\.?/i, ${USE_TW ? '"在反重力智能編程中與 Google 開發者產品協同運作。您隨時可以在設定中變更您的選擇。"' : '"在反重力智能编程中与 Google 开发者产品协同工作。您随时可以在设置中更改您的选择。"'})
                        .replace(/work with Google developer products\\. You can always change your choices in Settings\\.?/i, ${USE_TW ? '"與 Google 開發者產品協同運作。您隨時可以在設定中變更您的選擇。"' : '"与 Google 开发者产品协同工作。您随时可以在设置中更改您的选择。"'});
                } else if (/^Select model, current: (.+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Select model, current: (.+)$/i, (match, model) => {
                        return ${USE_TW ? '"選擇模型，目前: " + model' : '"选择模型，当前: " + model'};
                    });
                } else if (/^Are you sure you want to delete the project (.+)\\?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Are you sure you want to delete the project (.+)\\?$/i, (match, project) => {
                        return ${USE_TW ? '"確定要刪除專案 " + project + " 嗎？"' : '"确定要删除项目 " + project + " 吗？"'};
                    });
                } else if (/^Permanently delete (.+?) including (\\d+) active conversations? and (\\d+) archived conversations?\\.$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Permanently delete (.+?) including (\\d+) active conversations? and (\\d+) archived conversations?\\.$/i, (match, project, active, archived) => {
                        return ${USE_TW ? '"永久刪除 " + project + "，包括 " + active + " 個活躍會話和 " + archived + " 個封存會話。"' : '"永久删除 " + project + "，包括 " + active + " 个活跃会话和 " + archived + " 个归档会话。"'};
                    });
                } else if (/^This will permanently delete (.+?) and (\\d+) active conversations? and (\\d+) archived conversations? within it\\. This action cannot be undone\\.$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^This will permanently delete (.+?) and (\\d+) active conversations? and (\\d+) archived conversations? within it\\. This action cannot be undone\\.$/i, (match, project, active, archived) => {
                        return ${USE_TW ? '"這將永久刪除 " + project + "，以及其中 " + active + " 個活躍會話和 " + archived + " 個封存會話。此操作無法復原。"' : '"这将永久删除 " + project + "，以及其中 " + active + " 个活跃会话和 " + archived + " 个归档会话。此操作无法撤销。"'};
                    });
                } else if (/^(\\d+) active conversations?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\\d+) active conversations?$/i, (match, num) => {
                        return ${USE_TW ? 'num + " 個活躍會話"' : 'num + " 个活跃会话"'};
                    });
                } else if (/^(\\d+) archived conversations?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\\d+) archived conversations?$/i, (match, num) => {
                        return ${USE_TW ? 'num + " 個封存會話"' : 'num + " 个归档会话"'};
                    });
                } else if (/^Send feedback as (.+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Send feedback as (.+)$/i, (match, email) => {
                        return ${USE_TW ? '"以 " + email + " 身份傳送回饋"' : '"以 " + email + " 身份发送反馈"'};
                    });
                } else if (/^(\\d+)(s|m|h|d|w|mo|yr)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\\d+)(s|m|h|d|w|mo|yr)$/i, (match, num, unit) => {
                        const unitLower = unit.toLowerCase();
                        let unitStr = "";
                        if (unitLower === "s") unitStr = ${USE_TW ? '"秒前"' : '"秒前"'};
                        else if (unitLower === "m") unitStr = ${USE_TW ? '"分鐘前"' : '"分钟前"'};
                        else if (unitLower === "h") unitStr = ${USE_TW ? '"小時前"' : '"小时前"'};
                        else if (unitLower === "d") unitStr = ${USE_TW ? '"天前"' : '"天前"'};
                        else if (unitLower === "w") unitStr = ${USE_TW ? '"週前"' : '"周前"'};
                        else if (unitLower === "mo") unitStr = ${USE_TW ? '"個月前"' : '"个月前"'};
                        else if (unitLower === "yr") unitStr = ${USE_TW ? '"年前"' : '"年前"'};
                        return num + unitStr;
                    });
                } else if (/^(.+?): context deadline exceeded$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(.+?): context deadline exceeded$/i, (match, prefix) => {
                        return prefix + ${USE_TW ? '": 請求超時 (context deadline exceeded)"' : '": 请求超时 (context deadline exceeded)"'};
                    });
                } else if (/^(.+?): i\\/o timeout$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(.+?): i\\/o timeout$/i, (match, prefix) => {
                        return prefix + ${USE_TW ? '": I\\/O 超時 (i\\/o timeout)"' : '": I\\/O 超时 (i\\/o timeout)"'};
                    });
                } else if (/^(.+?): invalid request$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(.+?): invalid request$/i, (match, prefix) => {
                        return prefix + ${USE_TW ? '": 無效請求"' : '": 无效请求"'};
                    });
                } else {
                    // 2. 长句子串滑动替换
                    for (const [key, translated] of longEntries) {
                        if (key.length > 20 && valNorm.includes(key)) {
                            newVal = newVal.split(key).join(translated);
                        }
                    }
                }

                if (newVal !== originalVal) {
                    translatedValues.set(node, newVal);
                    node.nodeValue = newVal;
                } else {
                    const tNorm = norm(originalVal);
                    if (tNorm.length > 2 && /[a-zA-Z]/.test(tNorm)) {
                        if (typeof window !== 'undefined') {
                            if (!window.__lackSet) window.__lackSet = new Set();
                            if (!window.__lackSet.has(tNorm)) {
                                window.__lackSet.add(tNorm);
                                try {
                                    const fs = require('fs');
                                    fs.appendFileSync('/Users/ysl/projects/antigravity2-cn/lack_translations.txt', tNorm + '\\\\n', 'utf-8');
                                } catch (e) {}
                            }
                        }
                    }
                }
            }
        } catch (e) {}
    }

    const observer = new MutationObserver(mutations => {
        for (const m of mutations) {
            if (m.type === 'childList') {
                for (const n of m.addedNodes) translateNode(n);
            } else if (m.type === 'characterData') {
                translateNode(m.target);
            } else if (m.type === 'attributes') {
                translateNode(m.target);
            }
        }
    });

    const obsOpts = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] };

    const startEngine = () => {
        const target = document.body || document.documentElement;
        if (target) {
            try {
                observer.observe(target, obsOpts);
                translateNode(target);
            } catch (e) {}
        }
    };

    const origAttachShadow = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function() {
        const sr = origAttachShadow.apply(this, arguments);
        try { observer.observe(sr, obsOpts); } catch(e) {}
        return sr;
    };

    // 强力多阶段触发绑定
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startEngine);
    } else {
        startEngine();
    }
    window.addEventListener('load', startEngine);
    setTimeout(startEngine, 100);
    setTimeout(startEngine, 300);
    setTimeout(startEngine, 1000);
    setTimeout(startEngine, 3000);
    setTimeout(startEngine, 6000);
})();
${SIGNATURE_END}`;

    return jsSource.replace("DICT_PLACEHOLDER", dictJson).replace("REPLACEMENT_ENTRIES_PLACEHOLDER", entriesJson);
}

function cleanJsContent(content) {
    const regex = new RegExp(escapeRegExp(SIGNATURE_START) + "[\\s\\S]*?" + escapeRegExp(SIGNATURE_END), "g");
    return content.replace(regex, "");
}

function cleanMenuJsContent(content) {
    const startMark = "// ==========================================";
    const endMark = "translateMenu(menu.items);";
    const startIdx = content.indexOf(startMark);
    const endIdx = content.indexOf(endMark);
    if (startIdx !== -1 && endIdx !== -1 && startIdx < endIdx) {
        return content.substring(0, startIdx) + content.substring(endIdx + endMark.length);
    }
    return content;
}

function cleanTrayJsContent(content) {
    const startMark = "/* --- TRAY TRANSLATION START --- */";
    const endMark = "/* --- TRAY TRANSLATION END --- */";
    const startIdx = content.indexOf(startMark);
    const endIdx = content.indexOf(endMark);
    if (startIdx !== -1 && endIdx !== -1 && startIdx < endIdx) {
        return content.substring(0, startIdx) + content.substring(endIdx + endMark.length);
    }
    return content;
}

function cleanUpdaterJsContent(content) {
    const startMark = "/* --- UPDATE MENU TRANSLATION START --- */";
    const endMark = "/* --- UPDATE MENU TRANSLATION END --- */";
    const startIdx = content.indexOf(startMark);
    const endIdx = content.indexOf(endMark);
    let cleaned = content;
    if (startIdx !== -1 && endIdx !== -1 && startIdx < endIdx) {
        cleaned = cleaned.substring(0, startIdx) + cleaned.substring(endIdx + endMark.length);
    }
    return cleaned.replace(/item\.label\s*=\s*translateUpdateMenuStep\(step\);/g, "item.label = step;");
}

function localizeIdeInstallWizard(content) {
    const replacements = [
        [
            ['<html lang="en">', '<html lang="zh-CN">', '<html lang="zh-TW">'],
            USE_TW ? '<html lang="zh-TW">' : '<html lang="zh-CN">'
        ],
        [
            ['<title>Welcome to Antigravity</title>', '<title>欢迎使用 Antigravity</title>', '<title>歡迎使用 Antigravity</title>'],
            USE_TW ? '<title>歡迎使用 Antigravity</title>' : '<title>欢迎使用 Antigravity</title>'
        ],
        [
            ['Setting up…', '正在设置…', '正在設定…'],
            USE_TW ? '正在設定…' : '正在设置…'
        ],
        [
            ['Welcome to the new Antigravity!', '欢迎使用全新的 Antigravity！', '歡迎使用全新的 Antigravity！'],
            USE_TW ? '歡迎使用全新的 Antigravity！' : '欢迎使用全新的 Antigravity！'
        ],
        [
            [
                "<p>Antigravity has been redesigned to put agents first with new capabilities. If you'd still like a code editor, you can download it as a separate app named <b>Antigravity IDE</b>.</p>",
                '<p>Antigravity 已重新设计，以智能体为核心并带来全新功能。如果你仍需要代码编辑器，可单独下载 <b>Antigravity IDE</b>。</p>',
                '<p>Antigravity 已重新設計，以智能體為核心並帶來全新功能。如果你仍需要程式碼編輯器，可另外下載 <b>Antigravity IDE</b>。</p>'
            ],
            USE_TW
                ? '<p>Antigravity 已重新設計，以智能體為核心並帶來全新功能。如果你仍需要程式碼編輯器，可另外下載 <b>Antigravity IDE</b>。</p>'
                : '<p>Antigravity 已重新设计，以智能体为核心并带来全新功能。如果你仍需要代码编辑器，可单独下载 <b>Antigravity IDE</b>。</p>'
        ],
        [
            ['Download the Antigravity IDE', '下载 Antigravity IDE', '下載 Antigravity IDE'],
            USE_TW ? '下載 Antigravity IDE' : '下载 Antigravity IDE'
        ],
        [
            ['Explore the new Antigravity', '探索全新的 Antigravity', '探索全新的 Antigravity'],
            '探索全新的 Antigravity'
        ],
        [
            ['alt="Antigravity Icon"', 'alt="Antigravity 图标"', 'alt="Antigravity 圖示"'],
            USE_TW ? 'alt="Antigravity 圖示"' : 'alt="Antigravity 图标"'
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

function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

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

function closeAntigravityProcesses() {
    console.log("[1] 正在关闭 Antigravity 运行进程以解除文件锁...");
    try {
        if (process.platform === 'win32') {
            child_process.execSync('taskkill /f /im Antigravity.exe /t >nul 2>nul');
        } else {
            try {
                const stdout = child_process.execSync('pgrep -f Antigravity', { encoding: 'utf-8' });
                const pids = stdout.split('\n').map(p => p.trim()).filter(Boolean);
                for (const pid of pids) {
                    try {
                        const pidNum = Number(pid);
                        if (pidNum === process.pid || pidNum === process.ppid) continue;
                        const cmdline = child_process.execSync(`ps -p ${pid} -o command=`, { encoding: 'utf-8' }).trim();
                        if (isTargetAntigravityProcess(cmdline)) {
                            child_process.execSync(`kill -9 ${pid} >/dev/null 2>&1`);
                        }
                    } catch (e) {
                        // ignore
                    }
                }
            } catch (e) {
                // ignore
            }
        }
    } catch (e) {
        // ignore
    }
    sleepSync(1500);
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

function runCommandSync(cmd) {
    try {
        const out = child_process.execSync(cmd, { encoding: 'utf-8', stdio: 'pipe' });
        return { success: true, stdout: out, stderr: '' };
    } catch (e) {
        return { success: false, stdout: e.stdout || '', stderr: e.stderr || e.message };
    }
}

function runCommandFileSync(command, args) {
    try {
        const out = child_process.execFileSync(command, args, { encoding: 'utf-8', stdio: 'pipe' });
        return { success: true, stdout: out, stderr: '' };
    } catch (e) {
        return { success: false, stdout: e.stdout || '', stderr: e.stderr || e.message };
    }
}

function sleepSync(milliseconds) {
    if (milliseconds <= 0) return;
    const lock = new Int32Array(new SharedArrayBuffer(4));
    Atomics.wait(lock, 0, 0, milliseconds);
}

function retryFileOperation(operation, description) {
    let lastError;
    for (let attempt = 1; attempt <= 3; attempt++) {
        try {
            return operation();
        } catch (error) {
            lastError = error;
            if (attempt < 3) sleepSync(250);
        }
    }
    throw new Error(`${description} failed after 3 attempts: ${lastError.message}`);
}

function copyFileWithRetry(source, target) {
    return retryFileOperation(() => fs.copyFileSync(source, target), `copy ${source} to ${target}`);
}

function writeFileWithRetry(filePath, data, encoding) {
    return retryFileOperation(() => fs.writeFileSync(filePath, data, encoding), `write ${filePath}`);
}

function findNpmCli(tool) {
    const cliName = `${tool}-cli.js`;
    const candidates = [];
    if (tool === 'npm' && process.env.npm_execpath) {
        candidates.push(process.env.npm_execpath);
    }
    candidates.push(path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', cliName));

    if (process.platform === 'win32') {
        const whereResult = runCommandFileSync('where.exe', [`${tool}.cmd`]);
        if (whereResult.success) {
            for (const executable of whereResult.stdout.split(/\r?\n/).map(value => value.trim()).filter(Boolean)) {
                candidates.push(path.join(path.dirname(executable), 'node_modules', 'npm', 'bin', cliName));
            }
        }
    }

    return candidates.find(candidate => fs.existsSync(candidate)) || '';
}

function runNpmTool(tool, args) {
    const cli = findNpmCli(tool);
    if (cli) return runCommandFileSync(process.execPath, [cli, ...args]);
    const command = process.platform === 'win32' ? `${tool}.cmd` : tool;
    return runCommandFileSync(command, args);
}

function runNpxCommand(args) {
    return runNpmTool('npx', args);
}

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
    if (!exePath) return true;

    const backupPath = `${exePath}.bak`;
    if (fs.existsSync(backupPath)) return true;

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
        console.log(`[备份] 已创建官方 Antigravity.exe 备份: ${path.basename(backupPath)}`);
        return true;
    } catch (error) {
        console.error(`[错误] 无法创建 Antigravity.exe 官方备份。详情: ${error.message}`);
        return false;
    }
}

function restoreWindowsExecutable(resourcesDir) {
    if (process.platform !== 'win32') return { required: false, restored: false };
    const exePath = findWindowsExecutable(resourcesDir);
    if (!exePath) return { required: false, restored: false };

    const backupPath = `${exePath}.bak`;
    if (!fs.existsSync(backupPath)) {
        console.warn(`[警告] 未找到官方 Antigravity.exe 备份，无法恢复原始数字签名。`);
        return { required: false, restored: false };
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
        return true;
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
for (let attempt = 1; attempt <= 3; attempt++) {
    try {
        fs.writeFileSync(exePath, output);
        writeError = null;
        break;
    } catch (error) {
        writeError = error;
        if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 250));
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

    writeFileWithRetry(helperPath, helperContent, 'utf-8');
    const packageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-resedit-'));
    try {
        const installRes = runNpmTool('npm', [
            'install', '--no-save', '--no-package-lock', '--ignore-scripts', '--no-audit', '--no-fund',
            '--prefix', packageDir, 'resedit@2.0.3'
        ]);
        const reseditEntryPath = path.join(packageDir, 'node_modules', 'resedit', 'dist', 'index.js');
        if (!installRes.success || !fs.existsSync(reseditEntryPath)) {
            console.warn(`[警告] 无法准备 Windows ElectronAsar 资源工具 resedit@2.0.3。`);
            console.warn(`详情: ${installRes.stderr || installRes.stdout}`);
            return false;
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
        fs.rmSync(helperPath, { force: true });
        fs.rmSync(packageDir, { recursive: true, force: true });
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
        console.warn(`[警告] 未能从路径 ${resourcesDir} 识别到有效的 .app 路径，跳过 ElectronAsarIntegrity 同步。`);
        return true;
    }

    const infoPlistPath = path.join(targetApp, 'Contents', 'Info.plist');
    if (!fs.existsSync(infoPlistPath) || !fs.existsSync(asarPath)) return true;

    const getRes = runCommandSync(`/usr/libexec/PlistBuddy -c "Print :ElectronAsarIntegrity:Resources/app.asar:hash" ${shellQuote(infoPlistPath)}`);
    if (!getRes.success) return true;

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

// ==========================================
// Antigravity 2.x 汉化引擎 (ASAR打包注入模式)
// ==========================================
function install20(resourcesDir) {
    const asarPath = path.join(resourcesDir, "app.asar");
    const bakPath = path.join(resourcesDir, "app.asar.bak");

    if (!fs.existsSync(asarPath)) {
        console.error(`[错误] 未在资源目录中找到 app.asar: ${resourcesDir}`);
        return false;
    }

    closeAntigravityProcesses();

    if (!ensureWindowsWriteAccess(resourcesDir) || !ensureWindowsExecutableBackup(resourcesDir)) {
        return false;
    }

    // 1. 备份
    if (!fs.existsSync(bakPath)) {
        const asarContent = fs.readFileSync(asarPath);
        if (asarContent.includes(Buffer.from(SIGNATURE_START))) {
            console.warn(`[警告] 当前 app.asar 已包含汉化注入，但未找到官方备份 app.asar.bak；跳过官方备份创建。`);
        } else {
            console.log(`[备份] 正在创建官方原始包备份: app.asar.bak ...`);
            copyFileWithRetry(asarPath, bakPath);
            console.log(`[备份] 备份成功！`);
        }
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
        return false;
    }

    // 2.1 修改 main.js 解除 Single Instance Lock 限制并注入主进程通知汉化
    const mainJsPath = path.join(tempDir, "dist", "main.js");
    if (fs.existsSync(mainJsPath)) {
        console.log(`[修改] 正在向 main.js 注入解除限制与系统通知汉化...`);
        let mainContent = fs.readFileSync(mainJsPath, 'utf-8');
        mainContent = mainContent.replace("const gotTheLock = electron_1.app.requestSingleInstanceLock();", "const gotTheLock = true;");
        
        const mainSignatureStart = "/* --- MAIN TRANSLATION START --- */";
        const mainSignatureEnd = "/* --- MAIN TRANSLATION END --- */";
        const sigStartIdx = mainContent.indexOf(mainSignatureStart);
        const sigEndIdx = mainContent.indexOf(mainSignatureEnd);
        if (sigStartIdx !== -1 && sigEndIdx !== -1 && sigStartIdx < sigEndIdx) {
            mainContent = mainContent.substring(0, sigStartIdx) + mainContent.substring(sigEndIdx + mainSignatureEnd.length);
        }

        const fullDict = loadDictionary();
        const mainDictJson = JSON.stringify(fullDict);
        
        const mainTranslationJs = `${mainSignatureStart}
(() => {
    try {
        const electron = require('electron');
        if (electron && electron.Notification) {
            const OrigNotification = electron.Notification;
            const dict = ${mainDictJson};
            class PatchedNotification extends OrigNotification {
                constructor(options) {
                    if (options && typeof options === 'object') {
                        if (options.title && dict[options.title]) {
                            options.title = dict[options.title];
                        }
                        if (options.body && dict[options.body]) {
                            options.body = dict[options.body];
                        }
                    }
                    super(options);
                }
            }
            Object.assign(PatchedNotification, OrigNotification);
            PatchedNotification.prototype = OrigNotification.prototype;
            Object.defineProperty(electron, 'Notification', {
                get() { return PatchedNotification; },
                configurable: true
            });
        }
    } catch(e) {}
})();
${mainSignatureEnd}
`;
        mainContent = mainTranslationJs + mainContent;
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
    const translationJs = generateJs();
    const newContent = cleanedContent + "\n" + translationJs;

    writeFileWithRetry(preloadPath, newContent, 'utf-8');
    console.log(`[修改] 注入成功！`);

    // 3.1 注入 menu.js (系统菜单汉化)
    const menuPath = path.join(tempDir, "dist", "menu.js");
    if (fs.existsSync(menuPath)) {
        console.log(`[修改] 正在向 menu.js 注入菜单汉化代码...`);
        let menuContent = fs.readFileSync(menuPath, 'utf-8');
        
        const menuCleaned = cleanMenuJsContent(menuContent);
        
        const menuTranslationJs = `
    // ==========================================
    // Antigravity Native Menu Chinese Translation
    // ==========================================
    const translations = ${USE_TW ? `{
        'File': '檔案',
        'Edit': '編輯',
        'View': '檢視',
        'Window': '視窗',
        'Help': '說明',
        'New Window': '開新視窗',
        'Create Project': '建立專案',
        'Command Palette': '命令面板',
        'Docs': '說明文件',
        'Check for Updates': '檢查更新',
        'Check for Updates...': '檢查更新...',
        'Toggle Developer Tools': '切換開發人員工具',
        'Undo': '復原',
        'Redo': '取消復原',
        'Cut': '剪下',
        'Copy': '複製',
        'Paste': '貼上',
        'Select All': '全選',
        'Minimize': '最小化',
        'Maximize': '最大化',
        'Close': '關閉',
        'Zoom': '縮放',
        'Reset Zoom': '重設縮放',
        'Zoom In': '放大',
        'Zoom Out': '縮小',
        'Toggle Full Screen': '切換全螢幕',
        'About Antigravity': '關於 Antigravity',
        'Services': '服務',
        'Hide Antigravity': '隱藏 Antigravity',
        'Hide Others': '隱藏其他',
        'Show All': '顯示全部',
        'Quit Antigravity': '退出 Antigravity',
        'Close Window': '關閉視窗',
        'Paste and Match Style': '貼上並符合樣式',
        'Delete': '刪除',
        'Substitutions': '替換',
        'Speech': '語音',
        'Reload': '重新載入',
        'Force Reload': '強制重新載入',
        'Actual Size': '實際大小',
        'Bring All to Front': '將所有視窗移至最前'
    }` : `{
        'File': '文件',
        'Edit': '编辑',
        'View': '视图',
        'Window': '窗口',
        'Help': '帮助',
        'New Window': '新建窗口',
        'Create Project': '创建项目',
        'Command Palette': '命令面板',
        'Docs': '文档',
        'Check for Updates': '检查更新',
        'Check for Updates...': '检查更新...',
        'Toggle Developer Tools': '切换开发者工具',
        'Undo': '撤销',
        'Redo': '重做',
        'Cut': '剪切',
        'Copy': '复制',
        'Paste': '粘贴',
        'Select All': '全选',
        'Minimize': '最小化',
        'Maximize': '最大化',
        'Close': '关闭',
        'Zoom': '缩放',
        'Reset Zoom': '重置缩放',
        'Zoom In': '放大',
        'Zoom Out': '缩小',
        'Toggle Full Screen': '切换全屏',
        'About Antigravity': '关于 Antigravity',
        'Services': '服务',
        'Hide Antigravity': '隐藏 Antigravity',
        'Hide Others': '隐藏其他',
        'Show All': '显示全部',
        'Quit Antigravity': '退出 Antigravity',
        'Close Window': '关闭窗口',
        'Paste and Match Style': '粘贴并匹配样式',
        'Delete': '删除',
        'Substitutions': '替换',
        'Speech': '语音',
        'Reload': '重新加载',
        'Force Reload': '强制重新加载',
        'Actual Size': '实际大小',
        'Bring All to Front': '前置全部窗口'
    }`};
    function translateMenu(items) {
        for (const item of items) {
            let label = item.label || '';
            let mnemonic = '';
            let cleanLabel = label.trim();
            const m = label.match(/&([a-zA-Z])/);
            if (m) {
                mnemonic = "(&" + m[1] + ")";
                cleanLabel = label.replace('&', '').trim();
            }
            const tKey = cleanLabel;
            const tKeyLabel = label.trim();
            if (translations[tKey]) {
                item.label = translations[tKey] + mnemonic;
            } else if (translations[tKeyLabel]) {
                item.label = translations[tKeyLabel];
            }
            if (item.submenu && item.submenu.items) {
                translateMenu(item.submenu.items);
            }
        }
    }
    translateMenu(menu.items);
    `;

        const targetStr = "electron_1.Menu.setApplicationMenu(menu);";
        const idx = menuCleaned.indexOf(targetStr);
        if (idx !== -1) {
            const patchedMenuContent = menuCleaned.substring(0, idx) + menuTranslationJs + "\n    " + menuCleaned.substring(idx);
            writeFileWithRetry(menuPath, patchedMenuContent, 'utf-8');
            console.log(`[修改] 菜单汉化注入成功！`);
        } else {
            console.warn(`[警告] 未能在 menu.js 中找到设定的插入点。`);
        }
    }

    // 3.2 注入 tray.js (任务栏右键菜单汉化)
    const trayPath = path.join(tempDir, "dist", "tray.js");
    if (fs.existsSync(trayPath)) {
        console.log(`[修改] 正在向 tray.js 注入任务栏菜单汉化...`);
        let trayContent = fs.readFileSync(trayPath, 'utf-8');
        
        // 先清理已有的汉化块
        let trayCleaned = cleanTrayJsContent(trayContent);
        
        // 1. 注入 createTray 里的翻译块 (带标记)
        const targetCreate = "function createTray(actions) {";
        const replacementCreate = `function createTray(actions) {
    /* --- TRAY TRANSLATION START --- */
    const translations = ${USE_TW ? `{
        'No agents running': '無執行中的智能體',
        'Open Antigravity': '開啟反重力智能編程',
        'Quit': '退出'
    }` : `{
        'No agents running': '无运行中的智能体',
        'Open Antigravity': '打开反重力智能编程',
        'Quit': '退出'
    }`};
    for (const item of actions) {
        if (translations[item.label]) {
            item.label = translations[item.label];
        }
    }
    /* --- TRAY TRANSLATION END --- */`;
        
        let trayPatched = trayCleaned.replace(targetCreate, replacementCreate);
        
        // 2. 使用正则替换 updateTrayAgentCount 里的动态显示文本
        const countRegex = /countItem\.label\s*=\s*\([\s\S]*?' running';/g;
        const replacementCount = USE_TW 
            ? "countItem.label = count > 0 ? `${count} 個智能體執行中` : '無執行中的智能體';"
            : "countItem.label = count > 0 ? `${count} 个智能体运行中` : '无运行中的智能体';";
        trayPatched = trayPatched.replace(countRegex, replacementCount);
        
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
const updateMenuTranslations = ${USE_TW ? `{
    'Check for Updates': '檢查更新',
    'Checking for Updates...': '正在檢查更新...',
    'Downloading Update...': '正在下載更新...',
    'Restart to Update': '重新啟動以更新'
}` : `{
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
        const updateActionsEndRegex = /};\s*\/\/ True if the last call to check for updates was from a user click in the menu\./;
        if (updateActionsEndRegex.test(updaterContent)) {
            updaterContent = updaterContent.replace(updateActionsEndRegex, "};\n" + updateMenuTranslationJs + "// True if the last call to check for updates was from a user click in the menu.");
        } else {
            console.warn(`[警告] 未能在 updater.js 中找到 updateActions 插入点。`);
        }
        updaterContent = updaterContent.replace(/item\.label\s*=\s*step;/g, "item.label = translateUpdateMenuStep(step);");
        updaterContent = updaterContent.replace("title: 'Check for Updates',", `title: ${USE_TW ? "'檢查更新'" : "'检查更新'"},`);
        updaterContent = updaterContent.replace("message: 'No updates available',", `message: ${USE_TW ? "'暫無可用更新'" : "'暂无可用更新'"},`);
        writeFileWithRetry(updaterPath, updaterContent, 'utf-8');
        console.log(`[修改] 更新菜单汉化注入成功！`);
    }

    // 3.4 注入 loadingOverlay.js (加载页汉化)
    const loadingPath = path.join(tempDir, "dist", "loadingOverlay.js");
    if (fs.existsSync(loadingPath)) {
        console.log(`[修改] 正在向 loadingOverlay.js 注入加载页汉化...`);
        let loadingContent = fs.readFileSync(loadingPath, 'utf-8');
        
        const targetText = '<div class="text">Loading Antigravity</div>';
        const replacementText = USE_TW
            ? '<div class="text">反重力引擎已啟動，正在努力擺脫地心引力...</div>'
            : '<div class="text">反重力引擎已启动，正在努力摆脱地心引力...</div>';
        
        loadingContent = loadingContent.replace(targetText, replacementText);
        
        writeFileWithRetry(loadingPath, loadingContent, 'utf-8');
        console.log(`[修改] 加载页汉化注入成功！`);
    }

    // 3.5 汉化独立 IDE 安装向导（该窗口不加载主 preload.js）
    const wizardHtmlPath = path.join(tempDir, "dist", "ideInstall", "wizardHtml.js");
    if (fs.existsSync(wizardHtmlPath)) {
        console.log(`[修改] 正在汉化 IDE 安装向导...`);
        const wizardHtmlContent = fs.readFileSync(wizardHtmlPath, 'utf-8');
        writeFileWithRetry(wizardHtmlPath, localizeIdeInstallWizard(wizardHtmlContent), 'utf-8');
        console.log(`[修改] IDE 安装向导汉化成功！`);
    }

    // 4. 重新打包
    console.log(`[打包] 正在将修改后的内容打包回 app.asar...`);
    const packRes = runNpxCommand(['-y', '@electron/asar', 'pack', tempDir, asarPath]);
    
    // 5. 清理临时文件夹
    fs.rmSync(tempDir, { recursive: true, force: true });

    if (!packRes.success) {
        console.error(`[错误] 打包失败。`);
        console.error(`详情: ${packRes.stderr}\n${packRes.stdout}`);
        return false;
    }

    if (!updateElectronAsarIntegrity(resourcesDir)) {
        return false;
    }
    if (!resignAppOnMac(resourcesDir)) {
        return false;
    }
    console.log(`[√] Antigravity 2.x 汉化部署完成！`);
    return true;
}

function restore20(resourcesDir) {
    const asarPath = path.join(resourcesDir, "app.asar");
    const bakPath = path.join(resourcesDir, "app.asar.bak");

    if (!fs.existsSync(bakPath)) {
        console.log("[!] 未找到备份文件 app.asar.bak，可能尚未安装过汉化或备份被删除。");
        return false;
    }

    closeAntigravityProcesses();
    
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
    fs.unlinkSync(bakPath);
    console.log("[√] 官方 app.asar 已成功恢复！");
    return true;
}

// ==========================================
// Antigravity 1.0 汉化引擎 (旧版 HTML 注入模式)
// ==========================================
const OLD_TARGET_FILES = [
    path.join("resources", "app", "out", "vs", "code", "electron-browser", "workbench", "workbench-jetski-agent.html"),
    path.join("resources", "app", "out", "vs", "code", "electron-browser", "workbench", "workbench.html")
];

function backupFiles10(installDir) {
    for (const relPath of OLD_TARGET_FILES) {
        const absPath = path.join(installDir, relPath);
        const bakPath = absPath + ".bak";
        if (fs.existsSync(absPath) && !fs.existsSync(bakPath)) {
            fs.copyFileSync(absPath, bakPath);
            console.log(`[备份] 已创建旧版 HTML 备份: ${path.basename(absPath)}.bak`);
        }
    }
}

function injectHtml10(installDir, htmlRelPath) {
    const absPath = path.join(installDir, htmlRelPath);
    if (!fs.existsSync(absPath)) return false;
    
    let content = fs.readFileSync(absPath, 'utf-8');
    
    const injectStr = '<script src="../../../../ag_agent_hanhua.js"></script>';
    content = content.replace(/<script.*ag_agent_hanhua\.js.*><\/script>/g, '');
    
    if (content.includes('</body>')) {
        content = content.replace('</body>', `${injectStr}</body>`);
    } else {
        content += injectStr;
    }
        
    fs.writeFileSync(absPath, content, 'utf-8');
    return true;
}

function updateChecksums10(installDir) {
    const productJsonPath = path.join(installDir, "resources", "app", "product.json");
    if (!fs.existsSync(productJsonPath)) return;
    
    const data = JSON.parse(fs.readFileSync(productJsonPath, 'utf-8'));
    
    for (const relPath of OLD_TARGET_FILES) {
        const absPath = path.join(installDir, relPath);
        if (fs.existsSync(absPath)) {
            const key = relPath.replace(/\\/g, "/").replace("resources/app/out/", "");
            
            const fileBuffer = fs.readFileSync(absPath);
            const hash = crypto.createHash('sha256').update(fileBuffer).digest();
            data.checksums[key] = hash.toString('base64').replace(/=/g, '');
        }
    }
    
    fs.writeFileSync(productJsonPath, JSON.stringify(data, null, '\t'), 'utf-8');
}

function install10(installDir) {
    console.log("====== 检测到 Antigravity 1.0 架构，正在使用 HTML 注入引擎 ======");
    backupFiles10(installDir);
    
    // 生成单独的 js 汉化文件
    const hanhuaJsPath = path.join(installDir, "resources", "app", "out", "ag_agent_hanhua.js");
    fs.mkdirSync(path.dirname(hanhuaJsPath), { recursive: true });
    
    const jsContent = generateJs();
    fs.writeFileSync(hanhuaJsPath, jsContent, 'utf-8');
        
    for (const html of OLD_TARGET_FILES) {
        if (injectHtml10(installDir, html)) {
            console.log(`[√] 注入成功: ${path.basename(html)}`);
        }
    }
            
    updateChecksums10(installDir);
    if (!resignAppOnMac(installDir)) {
        return false;
    }
    console.log("[√] Antigravity 1.0 汉化部署完成！");
    return true;
}

function restore10(installDir) {
    console.log("====== 正在恢复 Antigravity 1.0 官方原版 ======");
    let changed = false;
    for (const relPath of OLD_TARGET_FILES) {
        const absPath = path.join(installDir, relPath);
        const bakPath = absPath + ".bak";
        if (fs.existsSync(bakPath)) {
            fs.copyFileSync(bakPath, absPath);
            fs.unlinkSync(bakPath);
            console.log(`[还原] 已恢复 HTML: ${path.basename(absPath)}`);
            changed = true;
        }
    }
    
    const hanhuaJsPath = path.join(installDir, "resources", "app", "out", "ag_agent_hanhua.js");
    if (fs.existsSync(hanhuaJsPath)) {
        fs.unlinkSync(hanhuaJsPath);
        console.log(`[还原] 已删除汉化脚本`);
        changed = true;
    }
        
    if (changed) {
        updateChecksums10(installDir);
        if (!resignAppOnMac(installDir)) {
            return false;
        }
        console.log("[√] 校验值已同步，1.0 软件恢复至原始状态。");
    } else {
        console.log("[!] 未找到 1.0 备份文件。");
    }
    return true;
}

// ==========================================
// 入口
// ==========================================
function main() {
    let huifu = false;
    let manualDir = "";

    const args = process.argv.slice(2);
    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--huifu') {
            huifu = true;
        } else if (args[i] === '--install-dir') {
            manualDir = args[i + 1] || "";
            i++;
        }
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
    const isV2 = fs.existsSync(asarPath);

    let success = false;
    if (huifu) {
        console.log("====== 正在卸载中文汉化，恢复官方原版 ======");
        if (isV2) {
            success = restore20(resourcesDir);
        } else {
            success = restore10(installDir);
        }
    } else {
        console.log("====== 正在安装 Antigravity 中文汉化 ======");
        if (isV2) {
            success = install20(resourcesDir);
        } else {
            success = install10(installDir);
        }
    }

    if (!success) {
        process.exit(1);
    }
}

main();
