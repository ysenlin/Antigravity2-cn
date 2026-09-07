    function translateNode(node) {
        try {
            if (!node) return;
            if (isInLocalizationSkipZone(node)) return;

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
                keepPickerLabelOnOneLine(node, valNorm);
                const translatedSettingsOverrideFragment = translateSettingsOverrideFragment(node, originalVal);
                const translatedDeleteProjectFragment = translateSplitDeleteProjectFragment(node, originalVal);
                const translatedSplitTaskActivityPrefix = translateSplitTaskActivityPrefix(node, originalVal);
                const translatedTaskActivityText = translateTaskActivityText(node, originalVal);
                const translatedThinkingPrefix = translateThinkingPrefix(originalVal);
                const translatedStablePrefix = translateStablePrefix(valNorm);
                const translatedShortcutTooltip = translateQueueShortcutTooltip(valNorm);

                // 只翻译稳定文字前缀，原样保留数量和平台快捷键等动态后缀。
                if (translatedSettingsOverrideFragment !== originalVal) {
                    newVal = translatedSettingsOverrideFragment;
                } else if (translatedDeleteProjectFragment !== originalVal) {
                    newVal = translatedDeleteProjectFragment;
                } else if (translatedSplitTaskActivityPrefix !== originalVal) {
                    newVal = translatedSplitTaskActivityPrefix;
                } else if (translatedThinkingPrefix !== originalVal) {
                    newVal = translatedThinkingPrefix;
                } else if (isSplitThinkingDuration(node, originalVal)) {
                    newVal = translateThinkingDurationText(originalVal);
                } else if (translatedStablePrefix !== valNorm) {
                    newVal = translatedStablePrefix;
                } else if (translatedShortcutTooltip !== valNorm) {
                    newVal = translatedShortcutTooltip;
                // 1. 精确匹配（含大小写自动纠正）
                } else if (map.has(valNorm)) {
                    newVal = map.get(valNorm);
                } else if (lowerMap.has(valLower)) {
                    newVal = lowerMap.get(valLower);
                } else if (translatedTaskActivityText !== originalVal) {
                    newVal = translatedTaskActivityText;
                } else if (translateCompositeErrorText(valNorm) !== valNorm) {
                    newVal = translateCompositeErrorText(valNorm);
                } else if (/^(?:%[0-9a-f]{2}){3,}$/i.test(valNorm)) {
                    try {
                        const decoded = decodeURIComponent(valNorm);
                        if (decoded !== valNorm) newVal = decoded;
                    } catch (e) {}
                } else if (/^Updated\s+(.+)$/i.test(valNorm)) {
                    const prefix = map.get('Updated') || lowerMap.get('updated') || 'Updated';
                    newVal = valNorm.replace(/^Updated\s+/i, prefix + ' ');
                } else if (translateModelLevelLabel(valNorm) !== valNorm) {
                    newVal = translateModelLevelLabel(valNorm);
                } else if (/^(?:Rules|Skills|Mcp Tools):\s*[\d,]+\s+tokens?$/i.test(valNorm)) {
                    newVal = translateAttributeValue(valNorm);
                } else if (/^You have used some of your weekly limit, it will fully refresh in (.+?).?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^You have used some of your weekly limit, it will fully refresh in (.+?).?$/i, (match, span) => {
                        return "您已使用部分每周限额，将在 " + translateTimeSpan(span) + " 后完全刷新。";
                    });
                } else if (/^You have (\d+) conversations? in progress\. Updating will cancel (?:them|it) and you'll need to manually restart (?:them|it)\.$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^You have (\d+) conversations? in progress\. Updating will cancel (?:them|it) and you'll need to manually restart (?:them|it)\.$/i, (match, count) => {
                        return "您有 " + count + " 个正在进行的会话。更新会将其取消，之后需要手动重新启动。";
                    });
                } else if (/^You have used some of your 5-hour limit, it will fully refresh in (.+?).?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^You have used some of your 5-hour limit, it will fully refresh in (.+?).?$/i, (match, span) => {
                        return "您已使用部分 5 小时限额，将在 " + translateTimeSpan(span) + " 后完全刷新。";
                    });
                } else if (/^You have hit your 5-hour limit, so the weekly limit does not currently apply\. Your 5-hour limit will refresh in (.+?)(?:\.)?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^You have hit your 5-hour limit, so the weekly limit does not currently apply\. Your 5-hour limit will refresh in (.+?)(?:\.)?$/i, (match, span) => {
                        return "您已达到 5 小时限额，因此当前不适用每周限额。您的 5 小时限额将在 " + translateTimeSpan(span) + " 后刷新。";
                    });
                } else if (/^You have hit your 5-hour limit, it will refresh in (.+?)\. If on a supported paid plan, you can use AI credits in the interim\.?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^You have hit your 5-hour limit, it will refresh in (.+?)\. If on a supported paid plan, you can use AI credits in the interim\.?$/i, (match, span) => {
                        return "您已达到 5 小时限额，将在 " + translateTimeSpan(span) + " 后刷新。如果您使用受支持的付费方案，可在此期间使用 AI 额度。";
                    });
                } else if (/^Your (?:plan's )?baseline quota will refresh on (.+?).?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Your (plan's )?baseline quota will refresh on (.+?).?$/i, (match, hasPlan, time) => {
                        return (hasPlan ? "您的计划基准配额将在 " : "您的基准配额将在 ") + time + " 刷新。";
                    });
                } else if (/^Your (?:plan's )?baseline quota will refresh in (.+?).?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Your (plan's )?baseline quota will refresh in (.+?).?$/i, (match, hasPlan, span) => {
                        return (hasPlan ? "您的计划基准配额将在 " : "您的基准配额将在 ") + translateTimeSpan(span) + " 后刷新。";
                    });
                } else if (/^Refreshes in (.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Refreshes in (.+?)$/i, (match, span) => {
                        return translateTimeSpan(span) + " 后刷新";
                    });
                } else if (/^Learn more about (.+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Learn more about (.+)$/i, (match, p) => {
                        let translatedPreset = p;
                        if (p.toLowerCase() === 'default') translatedPreset = "默认 (Default)";
                        else if (p.toLowerCase() === 'full machine') translatedPreset = "全机访问 (Full Machine)";
                        else if (p.toLowerCase() === 'turbo mode') translatedPreset = "极速模式 (Turbo Mode)";
                        else if (p.toLowerCase() === 'custom') translatedPreset = "自定义 (Custom)";
                        return "了解更多关于 " + translatedPreset + " 的信息";
                    });
                } else if (/^Allow rerunning (.+?)\?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Allow rerunning (.+?)\?$/i, (match, task) => {
                        return "是否允许重新运行 " + task + "？";
                    });
                } else if (/^Yes, and always allow '(.+)' in this project$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Yes, and always allow '(.+)' in this project$/i, (match, cmd) => {
                        return "是，且在此项目中始终允许运行 '" + cmd + "'";
                    });
                } else if (/^Yes, and always allow '(.+)' when not in a project$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Yes, and always allow '(.+)' when not in a project$/i, (match, cmd) => {
                        return "是，且在非项目内时始终允许运行 '" + cmd + "'";
                    });
                } else if (/^Yes, and always allow when not in a project$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Yes, and always allow when not in a project$/i, (match) => {
                        return "是，且在非项目内时始终允许";
                    });
                } else if (/^Yes, and always allow '(.+)'$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Yes, and always allow '(.+)'$/i, (match, cmd) => {
                        return "是，且始终允许运行 '" + cmd + "'";
                    });
                } else if (/^(\d+) tools? enabled$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\d+) tools? enabled$/i, (match, num) => {
                        return num + " 个工具已启用";
                    });
                } else if (/^(\d+) tools? disabled$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\d+) tools? disabled$/i, (match, num) => {
                        return num + " 个工具已禁用";
                    });
                } else if (/^Show (\d+) breakdowns?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Show (\d+) breakdowns?$/i, (match, num) => {
                        return "显示 " + num + " 个分解项";
                    });
                } else if (/^(\d+) tools?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\d+) tools?$/i, (match, num) => {
                        return num + " 个工具";
                    });
                } else if (/^Rules \((\d+)\)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Rules \((\d+)\)$/i, (match, num) => {
                        return "规则 (" + num + ")";
                    });
                } else if (/^Show (\d+) more(\.\.\.|…)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Show (\d+) more(\.\.\.|…)$/i, (match, num) => {
                        return "再显示 " + num + " 项...";
                    });
                } else if (/^(\+)?(\d+)\s+more\s+lines?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\+)?(\d+)\s+more\s+lines?$/i, (match, plus, num) => {
                        return (plus ? '+' : '') + num + (plus ? ' 行' : ' 更多行');
                    });
                } else if (/^Load older messages, showing (\d+) of (\d+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Load older messages, showing (\d+) of (\d+)$/i, (match, shown, total) => {
                        return "加载更早的消息，当前显示 " + shown + " / " + total;
                    });
                } else if (/^No more older messages, showing (\d+) of (\d+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^No more older messages, showing (\d+) of (\d+)$/i, (match, shown, total) => {
                        return "没有更早的消息，当前显示 " + shown + " / " + total;
                    });
                } else if (/^See all \((\d+)\)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^See all \((\d+)\)$/i, (match, num) => {
                        return "显示全部 (" + num + ")";
                    });
                } else if (/^Available AI Credits: (\d+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Available AI Credits: (\d+)$/i, (match, num) => {
                        return "可用 AI 额度: " + num;
                    });
                } else if (/^Thought for (.+?)(?:[\s.…]*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Thought for (.+?)(?:[\s.…]*([>›˅∨^]))?$/i, (match, time, arrow) => {
                        let dots = '';
                        if (time.endsWith('...') || time.endsWith('…')) {
                            dots = time.endsWith('...') ? '...' : '…';
                            time = time.replace(/[.…]+$/, '').trim();
                        }
                        const suffix = arrow ? (" " + arrow) : "";
                        return "已思考 " + translateTimeSpan(time) + dots + suffix;
                    });
                } else if (/^Thinking for (.+?)(?:[\s.…]*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Thinking for (.+?)(?:[\s.…]*([>›˅∨^]))?$/i, (match, time, arrow) => {
                        let dots = '';
                        if (time.endsWith('...') || time.endsWith('…')) {
                            dots = time.endsWith('...') ? '...' : '…';
                            time = time.replace(/[.…]+$/, '').trim();
                        }
                        const suffix = arrow ? (" " + arrow) : "";
                        return "正在思考 " + translateTimeSpan(time) + dots + suffix;
                    });
                } else if (/^Working for (.+?)(?:[\s.…]*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Working for (.+?)(?:[\s.…]*([>›˅∨^]))?$/i, (match, time, arrow) => {
                        let dots = '';
                        if (time.endsWith('...') || time.endsWith('…')) {
                            dots = time.endsWith('...') ? '...' : '…';
                            time = time.replace(/[.…]+$/, '').trim();
                        }
                        const suffix = arrow ? (" " + arrow) : "";
                        return "正在工作 " + translateTimeSpan(time) + dots + suffix;
                    });
                } else if (translateSubagentRunningDetails(valNorm) !== valNorm) {
                    newVal = translateSubagentRunningDetails(valNorm);
                } else if (translateTaskProgressRatio(valNorm) !== valNorm) {
                    newVal = translateTaskProgressRatio(valNorm);
                } else if (translateStatusKeyValue(valNorm) !== valNorm) {
                    newVal = translateStatusKeyValue(valNorm);
                } else if (/^(commands|command|searches|search|files|file|folders|folder|directories|directory|results|result|tasks|task|tools|tool|breakdowns|breakdown|messages|message|details|detail|options|option|warnings|warning|errors|error|changes|change|checkpoints|checkpoint|items|item|logs|log|skills|skill|snippets|snippet)(?:\s*([>›˅∨^]))$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(commands|command|searches|search|files|file|folders|folder|directories|directory|results|result|tasks|task|tools|tool|breakdowns|breakdown|messages|message|details|detail|options|option|warnings|warning|errors|error|changes|change|checkpoints|checkpoint|items|item|logs|log|skills|skill|snippets|snippet)(?:\s*([>›˅∨^]))$/i, (match, word, arrow) => {
                        const nouns = {
                            command: '命令', commands: '命令',
                            search: '搜索', searches: '搜索',
                            file: '文件', files: '文件',
                            folder: '文件夹', folders: '文件夹',
                            directory: '目录', directories: '目录',
                            result: '结果', results: '结果',
                            task: '任务', tasks: '任务',
                            tool: '工具', tools: '工具',
                            breakdown: '分解项', breakdowns: '分解项',
                            message: '消息', messages: '消息',
                            detail: '详情', details: '详情',
                            option: '选项', options: '选项',
                            warning: '警告', warnings: '警告',
                            error: '错误', errors: '错误',
                            change: '更改', changes: '更改',
                            checkpoint: '检查点', checkpoints: '检查点',
                            item: '项', items: '项',
                            log: '日志', logs: '日志',
                            skill: '技能', skills: '技能',
                            snippet: '代码片段', snippets: '代码片段'
                        };
                        const tr = nouns[word.toLowerCase()] || word;
                        return tr + ' ' + arrow;
                    });
                } else if (/^(\d+\s+(?:files?|folders?|directories|directory|results?|searches|search|commands?|tasks?|tools?|breakdowns?|messages?|details?|options?|warnings?|errors?|changes?|checkpoints?|items?|logs?|skills?|snippets?)(?:(?:,\s*|\s+and\s+|\s+)\d+\s+(?:files?|folders?|directories|directory|results?|searches|search|commands?|tasks?|tools?|breakdowns?|messages?|details?|options?|warnings?|errors?|changes?|checkpoints?|items?|logs?|skills?|snippets?))*)(?:\s*([>›˅∨^]))?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\d+\s+(?:files?|folders?|directories|directory|results?|searches|search|commands?|tasks?|tools?|breakdowns?|messages?|details?|options?|warnings?|errors?|changes?|checkpoints?|items?|logs?|skills?|snippets?)(?:(?:,\s*|\s+and\s+|\s+)\d+\s+(?:files?|folders?|directories|directory|results?|searches|search|commands?|tasks?|tools?|breakdowns?|messages?|details?|options?|warnings?|errors?|changes?|checkpoints?|items?|logs?|skills?|snippets?))*)(?:\s*([>›˅∨^]))?$/i, (match, details, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        return translateCountDetails(details) + suffix;
                    });
                } else if (/^((?:\d+\s*(?:days?|hours?|hrs?|minutes?|mins?|seconds?|secs?)(?:\s+\d+\s*(?:hours?|hrs?|minutes?|mins?|seconds?|secs?))*(?:\s+\d+\s*(?:seconds?|secs?))*|\d+m\s*\d+s|\d+(?:s|m|h|d)))(?:\s*([>›˅∨^]))$/i.test(valNorm) || /^(\d+\s+(?:days?|hours?|hrs?|minutes?|mins?|seconds?|secs?)(?:\s+\d+\s+(?:hours?|hrs?|minutes?|mins?|seconds?|secs?))*)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(.+?)(?:\s*([>›˅∨^]))?$/i, (match, time, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        return translateTimeSpan(time) + suffix;
                    });
                } else if (/^Worked for (.+?)(?:[\s.…]*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Worked for (.+?)(?:[\s.…]*([>›˅∨^]))?$/i, (match, time, arrow) => {
                        let dots = '';
                        if (time.endsWith('...') || time.endsWith('…')) {
                            dots = time.endsWith('...') ? '...' : '…';
                            time = time.replace(/[.…]+$/, '').trim();
                        }
                        const suffix = arrow ? (" " + arrow) : "";
                        return "已工作 " + translateTimeSpan(time) + dots + suffix;
                    });
                } else if (/^(?:Last|Past)\s+(\d+(?:\.\d+)?)\s+(days?|hours?|hrs?|weeks?|months?|minutes?|mins?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(Last|Past)\s+(\d+(?:\.\d+)?)\s+(days?|hours?|hrs?|weeks?|months?|minutes?|mins?)$/i, (match, prefix, num, unit) => {
                        const pTr = prefix.toLowerCase() === 'last' ? '最近 ' : '过去 ';
                        const u = unit.toLowerCase();
                        let uTr = unit;
                        if (/^days?$/i.test(u)) uTr = '天';
                        else if (/^(?:hours?|hrs?)$/i.test(u)) uTr = '小时';
                        else if (/^weeks?$/i.test(u)) uTr = '周';
                        else if (/^months?$/i.test(u)) uTr = '个月';
                        else if (/^(?:minutes?|mins?)$/i.test(u)) uTr = '分钟';
                        return pTr + num + ' ' + uTr;
                    });
                } else if (/^(Searching|Analyzing|Reading|Writing|Editing|Viewing|Running|Creating|Saving|Deleting|Listing|Checking|Testing|Building|Fetching|Syncing|Installing)(?:\s+(.+?))?(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(Searching|Analyzing|Reading|Writing|Editing|Viewing|Running|Creating|Saving|Deleting|Listing|Checking|Testing|Building|Fetching|Syncing|Installing)(?:\s+(.+?))?(?:\s*([>›˅∨^]))?$/i, (match, action, details, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        const actionMap = {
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
                            listing: '正在列出',
                            checking: '正在检查',
                            testing: '正在测试',
                            building: '正在构建',
                            fetching: '正在获取',
                            syncing: '正在同步',
                            installing: '正在安装'
                        };
                        const prefix = actionMap[action.toLowerCase()] || action;
                        if (!details) return prefix + suffix;
                        let transDetails = details;
                        const dNorm = norm(details);
                        if (map.has(dNorm)) transDetails = map.get(dNorm);
                        else if (lowerMap.has(dNorm.toLowerCase())) transDetails = lowerMap.get(dNorm.toLowerCase());
                        else transDetails = translateCountDetails(transDetails);
                        return prefix + " " + transDetails + suffix;
                    });
                } else if (/^Exploring(?:\s+(.+?))?(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Exploring(?:\s+(.+?))?(?:\s*([>›˅∨^]))?$/i, (match, details, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!details) return "正在探索" + suffix;
                        return "正在探索 " + translateCountDetails(details) + suffix;
                    });
                } else if (/^Explored(?:\s+(.+?))?(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Explored(?:\s+(.+?))?(?:\s*([>›˅∨^]))?$/i, (match, details, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!details) return "已探索" + suffix;
                        return "已探索 " + translateCountDetails(details) + suffix;
                    });
                } else if (/^Searched(?:\s+(.+?))?(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Searched(?:\s+(.+?))?(?:\s*([>›˅∨^]))?$/i, (match, query, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!query) return "已搜索" + suffix;
                        let transQuery = query;
                        const qNorm = norm(query);
                        if (map.has(qNorm)) transQuery = map.get(qNorm);
                        else if (lowerMap.has(qNorm.toLowerCase())) transQuery = lowerMap.get(qNorm.toLowerCase());
                        else transQuery = translateCountDetails(transQuery);
                        return "已搜索 " + transQuery + suffix;
                    });
                } else if (/^Analyzed(?:\s+(.+?))?(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Analyzed(?:\s+(.+?))?(?:\s*([>›˅∨^]))?$/i, (match, target, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!target) return "已分析" + suffix;
                        return "已分析 " + translateCountDetails(target) + suffix;
                    });
                } else if (/^Ran(?:\s+(.+?))?(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Ran(?:\s+(.+?))?(?:\s*([>›˅∨^]))?$/i, (match, cmd, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!cmd) return "已运行" + suffix;
                        return "已运行 " + cmd + suffix;
                    });
                } else if (/^Canceled(?:\s+(.+?))?(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Canceled(?:\s+(.+?))?(?:\s*([>›˅∨^]))?$/i, (match, cmd, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!cmd) return "已取消" + suffix;
                        return "已取消 " + cmd + suffix;
                    });
                } else if (/^Found(?:\s+(.+?))?(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Found(?:\s+(.+?))?(?:\s*([>›˅∨^]))?$/i, (match, details, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!details) return "已找到" + suffix;
                        let transDetails = details;
                        const dNorm = norm(details);
                        if (map.has(dNorm)) transDetails = map.get(dNorm);
                        else if (lowerMap.has(dNorm.toLowerCase())) transDetails = lowerMap.get(dNorm.toLowerCase());
                        else transDetails = translateCountDetails(transDetails);
                        return "已找到 " + transDetails + suffix;
                    });
                } else if (/^(Checked|Tested|Built|Fetched|Synced|Installed)(?:\s+(.+?))?(?:\s*([>›˅∨^]))$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(Checked|Tested|Built|Fetched|Synced|Installed)(?:\s+(.+?))?(?:\s*([>›˅∨^]))$/i, (match, action, details, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        const actionMap = {
                            checked: '已检查',
                            tested: '已测试',
                            built: '已构建',
                            fetched: '已获取',
                            synced: '已同步',
                            installed: '已安装'
                        };
                        const prefix = actionMap[action.toLowerCase()] || action;
                        if (!details) return prefix + suffix;
                        let transDetails = details;
                        const dNorm = norm(details);
                        if (map.has(dNorm)) transDetails = map.get(dNorm);
                        else if (lowerMap.has(dNorm.toLowerCase())) transDetails = lowerMap.get(dNorm.toLowerCase());
                        else transDetails = translateCountDetails(transDetails);
                        return prefix + " " + transDetails + suffix;
                    });
                } else if (/^Edited(?:\s+(?:[a-zA-Z0-9_-]+\s+)?(.+?))?(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Edited(?:\s+(?:[a-zA-Z0-9_-]+\s+)?(.+?))?(?:\s*([>›˅∨^]))?$/i, (match, target, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        if (!target) return "已编辑" + suffix;
                        return "已编辑 " + target + suffix;
                    });
                } else if (/^Created (file|directory) (.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Created (file|directory) (.+?)$/i, (match, type, target) => {
                        return "已创建" + (type.toLowerCase() === "file" ? "文件 " : "目录 ") + target;
                    });
                } else if (/^(Modified|Saved|Deleted|Viewed|Read|Wrote to|Listed) (file|directory) (.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(Modified|Saved|Deleted|Viewed|Read|Wrote to|Listed) (file|directory) (.+?)$/i, (match, action, type, target) => {
                        const typeStr = type.toLowerCase() === 'file' ? "文件 " : "目录 ";
                        const actMap = {
                            'modified': '已修改', 'saved': '已保存', 'deleted': '已删除',
                            'viewed': '已查看', 'read': '已读取', 'wrote to': '已写入', 'listed': '已列出'
                        };
                        const actStr = actMap[action.toLowerCase()] || action;
                        return actStr + typeStr + target;
                    });
                } else if (/^(Created|Modified|Saved|Deleted|Viewed|Read|Wrote|Listed)\s+(\d+\s+(?:files?|folders?|directories?|results?|searches?))(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(Created|Modified|Saved|Deleted|Viewed|Read|Wrote|Listed)\s+(\d+\s+(?:files?|folders?|directories?|results?|searches?))(?:\s*([>›˅∨^]))?$/i, (match, action, details, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        const actionMap = {
                            created: '已创建',
                            modified: '已修改',
                            saved: '已保存',
                            deleted: '已删除',
                            viewed: '已查看',
                            read: '已读取',
                            wrote: '已写入',
                            listed: '已列出'
                        };
                        const prefix = actionMap[action.toLowerCase()] || action;
                        return prefix + " " + translateCountDetails(details) + suffix;
                    });
                } else if (/^Failed to run (.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Failed to run (.+?)$/i, (match, cmd) => {
                        return "运行 " + cmd + " 失败";
                    });
                } else if (/^Finished running (.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Finished running (.+?)$/i, (match, cmd) => {
                        return "运行 " + cmd + " 完成";
                    });
                } else if (/^Error ID:\s*(.+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Error ID:\s*(.+)$/i, (match, errorId) => {
                        return "错误 ID：" + errorId;
                    });
                } else if (/^Message from (.+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Message from (.+)$/i, (match, sender) => {
                        return "来自 " + sender + " 的消息";
                    });
                } else if (/^Timed (.+?)(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Timed (.+?)(?:\s*([>›˅∨^]))?$/i, (match, time, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        return "耗时 " + translateTimeSpan(time) + suffix;
                    });
                } else if (translateTimerExpiredSummary(valNorm) !== valNorm) {
                    newVal = translateTimerExpiredSummary(valNorm);
                } else if (/^Wait (.+?):\s*Task (?:has )?(?:finished|completed)(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Wait (.+?):\s*Task (?:has )?(?:finished|completed)(?:\s*([>›˅∨^]))?$/i, (match, target, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        let trTarget = target.replace(/^for\s+/i, '').trim();
                        if (/^subagents?$/i.test(trTarget)) trTarget = '子智能体';
                        else if (/^tasks?$/i.test(trTarget)) trTarget = '任务';
                        const space = /^[a-zA-Z0-9]/.test(trTarget) ? ' ' : '';
                        return "等待" + space + trTarget + "：任务已完成" + suffix;
                    });
                } else if (/^Wait (?:for|on) (.+?)(?:\s*([>›˅∨^]))?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Wait (?:for|on) (.+?)(?:\s*([>›˅∨^]))?$/i, (match, target, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        let trTarget = target;
                        const tNorm = norm(target);
                        if (map.has(tNorm)) trTarget = map.get(tNorm);
                        else if (lowerMap.has(tNorm.toLowerCase())) trTarget = lowerMap.get(tNorm.toLowerCase());
                        else if (/^subagents?$/i.test(target)) trTarget = '子智能体';
                        else if (/^tasks?$/i.test(target)) trTarget = '任务';
                        else if (/^agents?$/i.test(target)) trTarget = '智能体';
                        else if (/^user\s+input$/i.test(target)) trTarget = '用户输入';
                        else if (/^user\s+confirmation$/i.test(target)) trTarget = '用户确认';
                        else if (/^user\s+feedback$/i.test(target)) trTarget = '用户反馈';
                        else if (/^user\s+response$/i.test(target)) trTarget = '用户响应';
                        else if (/^user\s+approval$/i.test(target)) trTarget = '用户批准';
                        else if (/^approval$/i.test(target)) trTarget = '批准';
                        else if (/^confirmation$/i.test(target)) trTarget = '确认';
                        const space = /^[a-zA-Z0-9]/.test(trTarget) ? ' ' : '';
                        return "等待" + space + trTarget + suffix;
                    });
                } else if (/^Waiting (?:for|on) (.+?)(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Waiting (?:for|on) (.+?)(?:\s*([>›˅∨^]))?$/i, (match, target, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        let trTarget = target;
                        const tNorm = norm(target);
                        if (map.has(tNorm)) trTarget = map.get(tNorm);
                        else if (lowerMap.has(tNorm.toLowerCase())) trTarget = lowerMap.get(tNorm.toLowerCase());
                        else if (/^subagents?$/i.test(target)) trTarget = '子智能体';
                        else if (/^tasks?$/i.test(target)) trTarget = '任务';
                        else if (/^agents?$/i.test(target)) trTarget = '智能体';
                        else if (/^user\s+input$/i.test(target)) trTarget = '用户输入';
                        else if (/^user\s+confirmation$/i.test(target)) trTarget = '用户确认';
                        else if (/^user\s+feedback$/i.test(target)) trTarget = '用户反馈';
                        else if (/^user\s+response$/i.test(target)) trTarget = '用户响应';
                        else if (/^user\s+approval$/i.test(target)) trTarget = '用户批准';
                        else if (/^approval$/i.test(target)) trTarget = '批准';
                        else if (/^confirmation$/i.test(target)) trTarget = '确认';
                        const space = /^[a-zA-Z0-9]/.test(trTarget) ? ' ' : '';
                        return "正在等待" + space + trTarget + suffix;
                    });
                } else if (/^Retrying(?:\s+(.+?))?(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Retrying(?:\s+(.+?))?(?:\s*([>›˅∨^]))?$/i, (match, target, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        return "正在重试" + (target ? " " + target : "") + suffix;
                    });
                } else if (/^Timer set for (.+?)(?:\s*[>›˅∨^])?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Timer set for (.+?)(?:\s*([>›˅∨^]))?$/i, (match, time, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        return "定时器已设置为 " + translateTimeSpan(time) + suffix;
                    });
                } else if (/^(.+?) (?:finished|completed)(?:\s*([>›˅∨^]))?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(.+?) (?:finished|completed)(?:\s*([>›˅∨^]))?$/i, (match, task, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        return translateTaskLabel(task) + " 已完成" + suffix;
                    });
                } else if (/^(Using|Called) tool (.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(Using|Called) tool (.+?)$/i, (match, state, tool) => {
                        return (state.toLowerCase() === "using" ? "正在使用工具 " : "已调用工具 ") + tool;
                    });
                } else if (/^Edited\s+(?:[a-zA-Z0-9_-]+\s+)?(.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Edited\s+(?:[a-zA-Z0-9_-]+\s+)?(.+?)$/i, (match, target) => {
                        return "已编辑 " + target;
                    });
                } else if (/^(\d+)\s+files?\s+changed/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\d+)\s+files?\s+changed/i, (match, num) => {
                        return num + " 个文件已更改";
                    });
                } else if (/^(\d+)\s+lines?\s+changed/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\d+)\s+lines?\s+changed/i, (match, num) => {
                        return num + " 行已更改";
                    });
                } else if (/^(\d+)\s+lines?\s+added/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\d+)\s+lines?\s+added/i, (match, num) => {
                        return "已添加 " + num + " 行";
                    });
                } else if (/^(\d+)\s+lines?\s+(?:deleted|removed)/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\d+)\s+lines?\s+(?:deleted|removed)/i, (match, num) => {
                        return "已删除 " + num + " 行";
                    });
                } else if (/^Runs every (.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Runs every (.+?)$/i, (match, interval) => {
                        return "每 " + translateTimeSpan(interval) + " 运行一次";
                    });
                } else if (/^Next run in (.+?)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Next run in (.+?)$/i, (match, time) => {
                        return "下次运行将在 " + translateTimeSpan(time) + " 后";
                    });
                } else if (/^(\d+\s*(?:days?|hours?|hrs?|minutes?|mins?|seconds?|secs?))\s+remaining$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\d+\s*(?:days?|hours?|hrs?|minutes?|mins?|seconds?|secs?))\s+remaining$/i, (match, time) => {
                        return "剩余 " + translateTimeSpan(time);
                    });
                } else if (/^Applying\s+(.+?)(?:\s*([>›˅∨^]))?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Applying\s+(.+?)(?:\s*([>›˅∨^]))?$/i, (match, target, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        return "正在应用 " + target + suffix;
                    });
                } else if (/^Applied\s+(.+?)(?:\s*([>›˅∨^]))?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Applied\s+(.+?)(?:\s*([>›˅∨^]))?$/i, (match, target, arrow) => {
                        const suffix = arrow ? (" " + arrow) : "";
                        return "已应用 " + target + suffix;
                    });
                } else if (/Google Chrome to be installed\. The browser subagent can be invoked by typing \/browser in the conversation input box\.?/i.test(valNorm)) {
                    newVal = valNorm
                        .replace(/^Configure the browser subagent\. It requires\s*/i, "配置浏览器子智能体。需要安装 ")
                        .replace(/Google Chrome to be installed\. The browser subagent can be invoked by typing \/browser in the conversation input box\.?/i, "Google Chrome。您可以在会话输入框中输入 /browser 来调用浏览器子智能体。");
                } else if (/work with Google developer products\. You can always change your choices in Settings\.?/i.test(valNorm)) {
                    newVal = valNorm
                        .replace(/^Plugins are packaged collections of skills and MCPs to help the Agent\s*/i, "插件是技能与 MCP 的打包集合，用于帮助智能体")
                        .replace(/in\s+(Antigravity|反重力智能编程|反重力智能編程)\s+work with Google developer products\. You can always change your choices in Settings\.?/i, "在 Antigravity 中使用 Google 开发者产品。您随时可以在设置中更改选择。")
                        .replace(/work with Google developer products\. You can always change your choices in Settings\.?/i, "与 Google 开发者产品协同工作。您随时可以在设置中更改您的选择。");
                } else if (/^Select model, current: (.+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Select model, current: (.+)$/i, (match, model) => {
                        return "选择模型，当前: " + model;
                    });
                } else if (/^Are you sure you want to delete the project (.+)\?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Are you sure you want to delete the project (.+)\?$/i, (match, project) => {
                        return "确定要删除项目 " + project + " 吗？";
                    });
                } else if (/^Permanently delete (.+?) including (\d+) active conversations? and (\d+) archived conversations?\.$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Permanently delete (.+?) including (\d+) active conversations? and (\d+) archived conversations?\.$/i, (match, project, active, archived) => {
                        return "永久删除 " + project + "，包括 " + active + " 个活跃会话和 " + archived + " 个归档会话。";
                    });
                } else if (/^This will permanently delete (.+?) and (\d+) active conversations? and (\d+) archived conversations? within it\. This action cannot be undone\.$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^This will permanently delete (.+?) and (\d+) active conversations? and (\d+) archived conversations? within it\. This action cannot be undone\.$/i, (match, project, active, archived) => {
                        return "这将永久删除 " + project + "，以及其中 " + active + " 个活跃会话和 " + archived + " 个归档会话。此操作无法撤销。";
                    });
                } else if (/^(\d+) active conversations?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\d+) active conversations?$/i, (match, num) => {
                        return num + " 个活跃会话";
                    });
                } else if (/^(\d+) archived conversations?$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\d+) archived conversations?$/i, (match, num) => {
                        return num + " 个归档会话";
                    });
                } else if (/^Send feedback as (.+)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^Send feedback as (.+)$/i, (match, email) => {
                        return "以 " + email + " 身份发送反馈";
                    });
                } else if (/^(\d+)(s|m|h|d|w|mo|yr)$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(\d+)(s|m|h|d|w|mo|yr)$/i, (match, num, unit) => {
                        const unitLower = unit.toLowerCase();
                        let unitStr = "";
                        if (unitLower === "s") unitStr = "秒前";
                        else if (unitLower === "m") unitStr = "分钟前";
                        else if (unitLower === "h") unitStr = "小时前";
                        else if (unitLower === "d") unitStr = "天前";
                        else if (unitLower === "w") unitStr = "周前";
                        else if (unitLower === "mo") unitStr = "个月前";
                        else if (unitLower === "yr") unitStr = "年前";
                        return num + unitStr;
                    });
                } else if (/^(.+?): context deadline exceeded$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(.+?): context deadline exceeded$/i, (match, prefix) => {
                        return prefix + ": 请求超时 (context deadline exceeded)";
                    });
                } else if (/^(.+?): i\/o timeout$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(.+?): i\/o timeout$/i, (match, prefix) => {
                        return prefix + ": I\/O 超时 (i\/o timeout)";
                    });
                } else if (/^(.+?): invalid request$/i.test(valNorm)) {
                    newVal = valNorm.replace(/^(.+?): invalid request$/i, (match, prefix) => {
                        return prefix + ": 无效请求";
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
                            }
                        }
                    }
                }
            }
        } catch (e) {}
    }
