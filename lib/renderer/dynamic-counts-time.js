    function translateSplitSendAllFragment(node, value) {
        if (!/^Send all\s*\($/i.test(norm(value))) return null;
        let scope = node && (node.parentElement || node.parentNode);
        for (let depth = 0; scope && depth < 4; depth++, scope = scope.parentElement || scope.parentNode) {
            if (/^(?:Send all|全部发送) \(\d+\)$/i.test(norm(getNodeText(scope)))) {
                return value.replace(/Send all/i, '全部发送');
            }
        }
        return null;
    }

    function translateSplitSeeAllFragment(node, value) {
        if (!value) return value;
        const normalized = norm(value);
        // Only the complete short label establishes context for split See/N/more.
        if (/^(?:See|more)$/i.test(normalized)) {
            let scope = node && (node.parentElement || node.parentNode);
            for (let depth = 0; scope && depth < 4; depth++, scope = scope.parentElement || scope.parentNode) {
                if (/^(?:See|再显示) \d+ (?:more|项)$/i.test(norm(getNodeText(scope)))) {
                    return value.replace(/See|more/i, word => /^See$/i.test(word) ? '再显示' : '项');
                }
            }
        }
        // 整串 See all (N) 交给 translateCountTimeRules。
        if (/^See all \(\d+\)$/i.test(normalized)) return value;

        const fragmentMatch = value.match(/^(\s*)See all(\s*\(?)(\s*)$/i);
        if (!fragmentMatch) return value;

        let context = node && (node.parentElement || node.parentNode);
        let combined = '';
        for (let depth = 0; context && depth < 4; depth++) {
            combined = norm(getNodeText(context));
            if (/See all \(\d+\)/i.test(combined)) break;
            context = context.parentElement || context.parentNode;
        }
        if (!/See all \(\d+\)/i.test(combined)) return value;

        return fragmentMatch[1] + '显示全部' + fragmentMatch[2] + fragmentMatch[3];
    }

    // 设置里 "Type / and select plan to ..." 被拆成英文碎句 + / 、 plan 两个 pill。
    // 返回 null 表示不处理；返回字符串表示采用该结果（可等于原文以保留命令名）。
    function translateSplitPlanHintFragment(node, value) {
        if (!value) return null;
        const normalized = norm(value);
        const isSlashPill = normalized === '/' || /^\/$/.test(normalized);
        const isPlanCommand = /^plan$/i.test(normalized);
        const typeFragment = value.match(/^(\s*)Type(\s*)$/i);
        const selectFragment = value.match(/^(\s*)and select(\s*)$/i);
        const tailFragment = value.match(/^(\s*)to have the agent generate a plan(\.?)$/i);
        if (!isSlashPill && !isPlanCommand && !typeFragment && !selectFragment && !tailFragment) {
            return null;
        }

        let context = node && (node.parentElement || node.parentNode);
        let combined = '';
        const planHintContext = /(?:Type|输入)\s*\/\s*(?:and select|并选择)\s*plan\s*(?:to have the agent generate a plan\.?|，让智能体生成计划。?)/i;
        for (let depth = 0; context && depth < 4; depth++) {
            combined = norm(getNodeText(context));
            if (planHintContext.test(combined)) break;
            context = context.parentElement || context.parentNode;
        }
        if (!planHintContext.test(combined)) {
            return null;
        }

        if (isSlashPill || isPlanCommand) return value;
        // React 常把空格做在 pill 的 margin 里，文本节点本身无空格；输出时补回可读空格。
        if (typeFragment) return typeFragment[1] + '输入 ';
        if (selectFragment) return selectFragment[1].replace(/\s+$/, '') + ' 并选择 ';
        return '，让智能体生成计划。';
    }

    function translateSplitMoreLinesFragment(node, value) {
        if (!value) return null;
        const trimmed = value.trim();
        if (trimmed !== 'more' && trimmed !== 'lines' && trimmed !== 'line' && trimmed !== 'more lines' && trimmed !== 'more line') {
            return null;
        }

        const parent = node && (node.parentElement || node.parentNode);
        if (!parent) return null;
        const parentText = norm(getNodeText(parent));
        // Must be the collapsed diff lines fold widget whose text strictly starts with '+' and count
        if (!/^\+\s*\d+\s*(?:more\s+)?(?:lines?|行)(?:\s*\+\d+)*$/i.test(parentText) &&
            !/^\+\s*\d+\s*(?:more\s+)?(?:lines?|行)/i.test(parentText)) {
            return null;
        }

        if (trimmed === 'more') return '';
        if (trimmed === 'lines' || trimmed === 'line' || trimmed === 'more lines' || trimmed === 'more line') return '行';
        return null;
    }

    function translateCountTimeRules(valNorm) {
        const seeMore = valNorm.match(/^See (\d+) more$/i);
        if (seeMore) return '再显示 ' + seeMore[1] + ' 项';
        if (/^(\d+) tools? enabled$/i.test(valNorm)) {
            return valNorm.replace(/^(\d+) tools? enabled$/i, (match, num) => {
                return num + " 个工具已启用";
            });
        } else if (/^(\d+) tools? disabled$/i.test(valNorm)) {
            return valNorm.replace(/^(\d+) tools? disabled$/i, (match, num) => {
                return num + " 个工具已禁用";
            });
        } else if (/^Show (\d+) breakdowns?$/i.test(valNorm)) {
            return valNorm.replace(/^Show (\d+) breakdowns?$/i, (match, num) => {
                return "显示 " + num + " 个分解项";
            });
        } else if (/^(\d+) tools?$/i.test(valNorm)) {
            return valNorm.replace(/^(\d+) tools?$/i, (match, num) => {
                return num + " 个工具";
            });
        } else if (/^Rules \((\d+)\)$/i.test(valNorm)) {
            return valNorm.replace(/^Rules \((\d+)\)$/i, (match, num) => {
                return "规则 (" + num + ")";
            });
        } else if (/^Show (\d+) more(\.\.\.|…)$/i.test(valNorm)) {
            return valNorm.replace(/^Show (\d+) more(\.\.\.|…)$/i, (match, num) => {
                return "再显示 " + num + " 项...";
            });
        } else if (/^(\+)?\s*(\d+)\s+more\s+lines?$/i.test(valNorm)) {
            return valNorm.replace(/^(\+)?\s*(\d+)\s+more\s+lines?$/i, (match, plus, num) => {
                return (plus ? '+' : '') + num + (plus ? ' 行' : ' 更多行');
            });
        } else if (/^Load older messages, showing (\d+) of (\d+)$/i.test(valNorm)) {
            return valNorm.replace(/^Load older messages, showing (\d+) of (\d+)$/i, (match, shown, total) => {
                return "加载更早的消息，当前显示 " + shown + " / " + total;
            });
        } else if (/^No more older messages, showing (\d+) of (\d+)$/i.test(valNorm)) {
            return valNorm.replace(/^No more older messages, showing (\d+) of (\d+)$/i, (match, shown, total) => {
                return "没有更早的消息，当前显示 " + shown + " / " + total;
            });
        } else if (/^See all \((\d+)\)$/i.test(valNorm)) {
            return valNorm.replace(/^See all \((\d+)\)$/i, (match, num) => {
                return "显示全部 (" + num + ")";
            });
        } else if (/^Available AI Credits: (\d+)$/i.test(valNorm)) {
            return valNorm.replace(/^Available AI Credits: (\d+)$/i, (match, num) => {
                return "可用 AI 额度: " + num;
            });
        } else if (/^(\d+)\s+Side Questions?$/i.test(valNorm)) {
            return valNorm.replace(/^(\d+)\s+Side Questions?$/i, (match, num) => {
                return num + " 个附加提问";
            });
        } else if (/^Side Questions?\s*\((\d+)\)$/i.test(valNorm)) {
            return valNorm.replace(/^Side Questions?\s*\((\d+)\)$/i, (match, num) => {
                return "附加提问 (" + num + ")";
            });
        } else if (/^View\s+(\d+)\s+side questions?$/i.test(valNorm)) {
            return valNorm.replace(/^View\s+(\d+)\s+side questions?$/i, (match, num) => {
                return "查看 " + num + " 个附加提问";
            });
        } else if (/^Thought for (.+?)(?:[\s.…]*[>›˅∨^])?$/i.test(valNorm)) {
            return valNorm.replace(/^Thought for (.+?)(?:[\s.…]*([>›˅∨^]))?$/i, (match, time, arrow) => {
                let dots = '';
                if (time.endsWith('...') || time.endsWith('…')) {
                    dots = time.endsWith('...') ? '...' : '…';
                    time = time.replace(/[.…]+$/, '').trim();
                }
                const suffix = arrow ? (" " + arrow) : "";
                return "已思考 " + translateTimeSpan(time) + dots + suffix;
            });
        } else if (/^Thinking for (.+?)(?:[\s.…]*[>›˅∨^])?$/i.test(valNorm)) {
            return valNorm.replace(/^Thinking for (.+?)(?:[\s.…]*([>›˅∨^]))?$/i, (match, time, arrow) => {
                let dots = '';
                if (time.endsWith('...') || time.endsWith('…')) {
                    dots = time.endsWith('...') ? '...' : '…';
                    time = time.replace(/[.…]+$/, '').trim();
                }
                const suffix = arrow ? (" " + arrow) : "";
                return "正在思考 " + translateTimeSpan(time) + dots + suffix;
            });
        } else if (/^Working for (.+?)(?:[\s.…]*[>›˅∨^])?$/i.test(valNorm)) {
            return valNorm.replace(/^Working for (.+?)(?:[\s.…]*([>›˅∨^]))?$/i, (match, time, arrow) => {
                let dots = '';
                if (time.endsWith('...') || time.endsWith('…')) {
                    dots = time.endsWith('...') ? '...' : '…';
                    time = time.replace(/[.…]+$/, '').trim();
                }
                const suffix = arrow ? (" " + arrow) : "";
                return "正在工作 " + translateTimeSpan(time) + dots + suffix;
            });
        } else if (translateSubagentRunningDetails(valNorm) !== valNorm) {
            return translateSubagentRunningDetails(valNorm);
        } else if (translateTaskProgressRatio(valNorm) !== valNorm) {
            return translateTaskProgressRatio(valNorm);
        } else if (translateStatusKeyValue(valNorm) !== valNorm) {
            return translateStatusKeyValue(valNorm);
        } else if (/^(Scratch Files?|Artifacts?)(?:\s+(\d+))?(?:\s*([>›˅∨^▾▼v]))?$/i.test(valNorm)) {
            return valNorm.replace(/^(Scratch Files?|Artifacts?)(?:\s+(\d+))?(?:\s*([>›˅∨^▾▼v]))?$/i, (match, name, count, arrow) => {
                const label = /^scratch/i.test(name) ? '临时文件' : '交付件';
                const countPart = count ? (' ' + count) : '';
                const arrowPart = arrow ? (' ' + arrow) : '';
                return label + countPart + arrowPart;
            });
        } else if (/^(commands|command|searches|search|files|file|folders|folder|directories|directory|results|result|tasks|task|tools|tool|breakdowns|breakdown|messages|message|details|detail|options|option|warnings|warning|errors|error|changes|change|checkpoints|checkpoint|items|item|logs|log|skills|skill|snippets|snippet)(?:\s*([>›˅∨^]))$/i.test(valNorm)) {
            return valNorm.replace(/^(commands|command|searches|search|files|file|folders|folder|directories|directory|results|result|tasks|task|tools|tool|breakdowns|breakdown|messages|message|details|detail|options|option|warnings|warning|errors|error|changes|change|checkpoints|checkpoint|items|item|logs|log|skills|skill|snippets|snippet)(?:\s*([>›˅∨^]))$/i, (match, word, arrow) => {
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
        } else if (/^(\d+\s+(?:scratch\s+files?|artifacts?|files?|folders?|directories|directory|results?|searches|search|commands?|actions?|tasks?|tools?|breakdowns?|messages?|details?|options?|warnings?|errors?|changes?|checkpoints?|items?|logs?|skills?|snippets?)(?:(?:,\s*|\s+and\s+|\s+)\d+\s+(?:scratch\s+files?|artifacts?|files?|folders?|directories|directory|results?|searches|search|commands?|actions?|tasks?|tools?|breakdowns?|messages?|details?|options?|warnings?|errors?|changes?|checkpoints?|items?|logs?|skills?|snippets?))*)(?:\s*([>›˅∨^]))?$/i.test(valNorm)) {
            return valNorm.replace(/^(\d+\s+(?:scratch\s+files?|artifacts?|files?|folders?|directories|directory|results?|searches|search|commands?|actions?|tasks?|tools?|breakdowns?|messages?|details?|options?|warnings?|errors?|changes?|checkpoints?|items?|logs?|skills?|snippets?)(?:(?:,\s*|\s+and\s+|\s+)\d+\s+(?:scratch\s+files?|artifacts?|files?|folders?|directories|directory|results?|searches|search|commands?|actions?|tasks?|tools?|breakdowns?|messages?|details?|options?|warnings?|errors?|changes?|checkpoints?|items?|logs?|skills?|snippets?))*)(?:\s*([>›˅∨^]))?$/i, (match, details, arrow) => {
                const suffix = arrow ? (" " + arrow) : "";
                return translateCountDetails(details) + suffix;
            });
        } else if (/^((?:\d+\s*(?:days?|hours?|hrs?|minutes?|mins?|seconds?|secs?)(?:\s+\d+\s*(?:hours?|hrs?|minutes?|mins?|seconds?|secs?))*(?:\s+\d+\s*(?:seconds?|secs?))*|\d+m\s*\d+s|\d+(?:s|m|h|d)))(?:\s*([>›˅∨^]))$/i.test(valNorm) || /^(\d+\s+(?:days?|hours?|hrs?|minutes?|mins?|seconds?|secs?)(?:\s+\d+\s+(?:hours?|hrs?|minutes?|mins?|seconds?|secs?))*)$/i.test(valNorm)) {
            return valNorm.replace(/^(.+?)(?:\s*([>›˅∨^]))?$/i, (match, time, arrow) => {
                const suffix = arrow ? (" " + arrow) : "";
                return translateTimeSpan(time) + suffix;
            });
        } else if (/^Worked for (.+?)(?:[\s.…]*[>›˅∨^])?$/i.test(valNorm)) {
            return valNorm.replace(/^Worked for (.+?)(?:[\s.…]*([>›˅∨^]))?$/i, (match, time, arrow) => {
                let dots = '';
                if (time.endsWith('...') || time.endsWith('…')) {
                    dots = time.endsWith('...') ? '...' : '…';
                    time = time.replace(/[.…]+$/, '').trim();
                }
                const suffix = arrow ? (" " + arrow) : "";
                return "已工作 " + translateTimeSpan(time) + dots + suffix;
            });
        } else if (/^(?:Last|Past)\s+(\d+(?:\.\d+)?)\s+(days?|hours?|hrs?|weeks?|months?|minutes?|mins?)$/i.test(valNorm)) {
            return valNorm.replace(/^(Last|Past)\s+(\d+(?:\.\d+)?)\s+(days?|hours?|hrs?|weeks?|months?|minutes?|mins?)$/i, (match, prefix, num, unit) => {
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
        }
        return null;
    }
