    // V12.0 终极隔离版：基于容器回溯的物理隔离引擎
    // 逻辑：不再仅仅检查当前标签，而是向上回溯父级，识别“代码/编辑器”禁区
    const map = new Map(Object.entries(DICT_PLACEHOLDER));
    const lowerMap = new Map();
    for (const [k, v] of map.entries()) {
        if (k.length > 3) lowerMap.set(k.toLowerCase(), v);
    }

    const longEntries = REPLACEMENT_ENTRIES_PLACEHOLDER;
    const translatedValues = new WeakMap();
    COMPOSITE_ERROR_TRANSLATOR_PLACEHOLDER
    RUNTIME_AUDIT_PLACEHOLDER
    const missingTranslationAudit = createMissingTranslationAudit();

    function translateNotificationText(text, source) {
        if (typeof text !== 'string') return text;
        const tNorm = norm(text);
        if (!tNorm) return text;
        if (map.has(tNorm)) return map.get(tNorm);
        const tLower = tNorm.toLowerCase();
        if (lowerMap.has(tLower)) return lowerMap.get(tLower);
        const comp = translateCompositeErrorText(text);
        if (comp !== text) return comp;
        if (typeof translateDynamicText === 'function') {
            const dynamic = translateDynamicText(tNorm, text);
            if (dynamic !== null && dynamic !== tNorm) return dynamic;
            if (dynamic === tNorm) {
                recordMissingTranslation(text, source);
                return text;
            }
        }
        if (typeof translateAttributeValue === 'function') {
            const attr = translateAttributeValue(text);
            if (attr !== text) return attr;
        }
        recordMissingTranslation(text, source);
        return text;
    }

    // 劫持 Notification API，汉化系统通知弹窗
    if (typeof window !== 'undefined' && window.Notification) {
        const OrigNotification = window.Notification;
        class PatchedNotification extends OrigNotification {
            constructor(title, options) {
                const translatedTitle = translateNotificationText(title, 'notification.title');
                let patchedOptions = options;

                if (options && typeof options === 'object') {
                    patchedOptions = Object.assign({}, options);
                    if (options.body) {
                        patchedOptions.body = translateNotificationText(options.body, 'notification.body');
                    }
                }

                super(translatedTitle, patchedOptions);
            }
        }
        window.Notification = PatchedNotification;
    }

    // 禁区类名/属性特征
    const BLOCKED_CLASSES = ['monaco-editor', 'editor-container', 'terminal', 'output-view', 'debug-console', 'code-view', 'artifact-container', 'suggest-widget'];
    const BLOCKED_TAGS = ['SCRIPT', 'STYLE', 'CODE', 'PRE', 'KBD', 'INPUT', 'TEXTAREA', 'SVG', 'CANVAS', 'SYMBOL', 'PATH'];

    function recordMissingTranslation(rawText, source = 'text', category = 'unmatched') {
        missingTranslationAudit.record(rawText, source, category);
    }

    if (typeof window !== 'undefined') {
        window.__setLocalizationAuditEnabled = (enabled, options) => missingTranslationAudit.setEnabled(enabled, options);
        window.__dumpMissingTranslations = function(asJson = true) {
            const report = missingTranslationAudit.dump();
            return asJson ? JSON.stringify(report, null, 2) : report;
        };
    }

    function norm(s) {
        if (!s) return '';
        return s.replace(/\s+/g, ' ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').trim();
    }
