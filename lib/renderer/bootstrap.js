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
                } else {
                    translatedTitle = translateCompositeErrorText(title);
                }

                if (options && options.body) {
                    options = Object.assign({}, options);
                    const tNormBody = norm(options.body);
                    if (map.has(tNormBody)) {
                        translatedBody = map.get(tNormBody);
                    } else if (lowerMap.has(tNormBody.toLowerCase())) {
                        translatedBody = lowerMap.get(tNormBody.toLowerCase());
                    } else {
                        translatedBody = translateCompositeErrorText(options.body);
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
        return s.replace(/\s+/g, ' ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').trim();
    }
