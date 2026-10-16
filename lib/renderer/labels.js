    RUNTIME_LABELS_PLACEHOLDER

    const toolActivityActions = {
        run: '运行', running: '运行', search: '搜索', searching: '搜索',
        check: '检查', checking: '检查', get: '获取', build: '构建', building: '构建',
        test: '测试', testing: '测试', verify: '验证', verifying: '验证',
        install: '安装', installing: '安装', update: '更新', updating: '更新',
        compile: '编译', compiling: '编译', deploy: '部署', deploying: '部署',
        fetch: '获取', fetching: '获取', sync: '同步', syncing: '同步',
        view: '查看', viewing: '查看', create: '创建', creating: '创建',
        decompress: '解压', decompressing: '解压', list: '列出', listing: '列出',
        analyze: '分析', analyzing: '分析', reading: '读取',
        write: '写入', writing: '写入', edit: '编辑', editing: '编辑',
        save: '保存', saving: '保存', delete: '删除', deleting: '删除'
    };

    function translateToolActivityTarget(action, details) {
        const target = norm(details);
        if (/ing$/i.test(action) && isPureCountDetails(target)) return null;
        const exact = map.get(target) || lowerMap.get(target.toLowerCase());
        if (exact) return exact;
        if (isPureCountDetails(target) && !/ing$/i.test(action)) return translateCountDetails(details);
        // Explicit commands and query identifiers are payload, not English prose.
        // A fold arrow or a short sentence alone cannot establish that boundary.
        if (/^(?:node|npm|npx|pnpm|yarn|bun|deno|git|go|python[23]?|pip[23]?|cargo|rustc|pwsh|powershell|bash|zsh|sh)\s/i.test(target)
            || /^(?:[$@]|\.{1,2}\/|\/|[A-Za-z]:[\\/])/.test(target)
            || /^(?:\S+[\\/])+\S+$/.test(target)
            || /^[A-Z0-9]{2,5}$/.test(target)
            || /^[A-Za-z0-9]+(?:[-_.:][A-Za-z0-9]+)+$/.test(target)
            || (/^search/i.test(action) && /^(?:env$|GB\/T\s+\d+(?:-\d+)?(?:\s|$))/i.test(target))) return details;
        return null;
    }

    function translateToolActivityDescription(value) {
        if (!value) return value;
        const parts = value.trim().match(/^(.*?)(\s*[>›˅∨^])?$/s);
        const label = parts[1];
        const suffix = parts[2] || '';
        const tense = label.match(/^(Listed|Listing|Checked|Checking|Located|Locating|Started|Starting|Printed|Printing|Verified|Verifying|Merged|Merging|Viewed|Viewing|Created|Creating|Ran|Running)\s+(.+)$/i);
        if (tense && !/\s(?:finished|completed)$/i.test(label)) {
            const baseVerbs = { listed: 'List', listing: 'List', checked: 'Check', checking: 'Check', located: 'Locate', locating: 'Locate', started: 'Start', starting: 'Start', printed: 'Print', printing: 'Print', verified: 'Verify', verifying: 'Verify', merged: 'Merge', merging: 'Merge', viewed: 'View', viewing: 'View', created: 'Create', creating: 'Create', ran: 'Run', running: 'Run' };
            const base = baseVerbs[tense[1].toLowerCase()] + ' ' + tense[2];
            const translated = translateToolActivityDescription(base);
            if (translated !== base) return (/ing$/i.test(tense[1]) ? '正在' : '已') + translated + suffix;
        }
        const knownSummary = /^(?:List|Find|Inspect|Check|Print|Atomic push|Verify|Get|Shallow|Run|Search|View|Create|Decompress(?:ing|ed)?)\b/i.test(label)
            || /^(?:(?:Building|Testing) frontend|Test frontend build)$/i.test(label);
        const normalizedLabel = norm(label);
        let result = knownSummary ? (map.get(normalizedLabel) || lowerMap.get(normalizedLabel.toLowerCase()) || label) : label;
        let match;
        if (result === label) {
            if ((match = label.match(/^(Checked|Killed) task (.+)$/i))) {
                const target = translateToolActivityDescription(match[2]);
                if (target !== match[2]) result = (match[1].toLowerCase() === 'checked' ? '已检查任务 ' : '已终止任务 ') + target;
            } else if ((match = label.match(/^(.+?) (?:finished|completed)$/i))) {
                const target = translateTaskLabel(match[1]);
                const activity = match[1].match(/^(\S+)\s+(.+)$/s);
                if (target !== match[1]) result = (/ing$/i.test(activity && activity[1]) ? target.replace(/^正在/, '') : target) + ' 已完成';
                else if (activity && toolActivityActions[activity[1].toLowerCase()] && isPureCountDetails(activity[2])) {
                    result = toolActivityActions[activity[1].toLowerCase()] + ' ' + translateCountDetails(activity[2]) + ' 已完成';
                }
            } else if ((match = label.match(/^(.+?):\s*Command may require input$/i))) {
                result = translateToolActivityDescription(match[1]) + '：命令可能需要输入';
            } else if ((match = label.match(/^List scripts in (.+)$/i))) {
                result = '列出 ' + match[1] + ' 中的脚本';
            } else if ((match = label.match(/^List ([A-Za-z0-9_.-]+) (?:dirs|directories)$/i))) {
                result = '列出 ' + match[1] + ' 目录';
            } else if ((match = label.match(/^Check (\S+) CLI$/i))) {
                result = '检查 ' + match[1] + ' 命令行工具';
            } else if ((match = label.match(/^Locate (\S+) executable$/i))) {
                result = '定位 ' + match[1] + ' 可执行文件';
            } else if ((match = label.match(/^Start (\S+) device login$/i))) {
                result = '启动 ' + match[1] + ' 设备登录';
            } else if ((match = label.match(/^Checkout (\S+) branch$/i))) {
                result = '切换到 ' + match[1] + ' 分支';
            } else if ((match = label.match(/^Merge (\S+) to (\S+) with (--no-ff|no-ff)$/i))) {
                result = '使用 ' + match[3] + ' 将 ' + match[1] + ' 合并到 ' + match[2];
            } else if ((match = label.match(/^Force-create tag (\S+) on new (\S+) commit$/i))) {
                result = '在新的 ' + match[2] + ' 提交上强制创建标签 ' + match[1];
            } else if ((match = label.match(/^Check git graph on (\S+)$/i))) {
                result = '检查 ' + match[1] + ' 分支的 Git 提交图';
            } else if ((match = label.match(/^Atomic push with lease (\S+(?:\s+\S+)*)$/i))) {
                result = '使用租约保护原子推送 ' + match[1];
            } else if ((match = label.match(/^Check (\S+) does not contain (\S+) release commit$/i))) {
                result = '检查 ' + match[1] + ' 未包含 ' + match[2] + ' 的发布提交';
            } else if ((match = label.match(/^Check git status on (\S+)$/i))) {
                result = '检查 ' + match[1] + ' 分支的 Git 状态';
            } else if ((match = label.match(/^(\S+)\s+(.+)$/s)) && toolActivityActions[match[1].toLowerCase()]
                && !/^(?:Check|Checking|Get)$/i.test(match[1])) {
                // Slice from the original label so command spacing and quotes survive.
                const target = translateToolActivityTarget(match[1], match[2]);
                if (target !== null) result = (/ing$/i.test(match[1]) ? '正在' : '') + toolActivityActions[match[1].toLowerCase()] + ' ' + target;
            }
        }
        return result === label ? value : result + suffix;
    }

    function translateTaskLabel(str) {
        const label = str.trim();
        const exact = map.get(label) || lowerMap.get(label.toLowerCase());
        if (exact) return exact;
        return translateToolActivityDescription(str);
    }

    function translateModelLevelLabel(str) {
        const match = str.match(/^(.*?)(?:\s+\((Low|Medium|High)\)|\s+(Low|Medium|High))$/i);
        if (!match || /[:：]$/.test(match[1].trim())) return str;
        const level = match[2] || match[3];
        const translated = map.get(level) || lowerMap.get(level.toLowerCase());
        if (!translated) return str;
        return match[1] + (match[2] ? ' (' + translated + ')' : ' ' + translated);
    }

    // Shared by action suffixes and queue-hint prefixes. Parse a complete key
    // chord, never arbitrary parenthesized prose; keep the original rendering.
    function isKeyboardShortcut(value) {
        let shortcut = value.trim();
        if (shortcut.startsWith('(') && shortcut.endsWith(')')) shortcut = shortcut.slice(1, -1).trim();
        const modifiers = shortcut.match(/^(?:(?:Ctrl|Alt|Shift|Cmd|Meta|Control|Option|Command)\s*\+\s*|[⌘⌥⇧⌃]\s*\+?\s*)+/i);
        const key = modifiers ? shortcut.slice(modifiers[0].length) : shortcut;
        return /^(?:[↵↩⏎⮐]|Enter|Return|Escape|Esc|Tab|Space|F(?:[1-9]|1\d|2[0-4]))$/i.test(key)
            || (!!modifiers && /^[A-Z0-9`]$/i.test(key));
    }

    function translateQueueShortcutTooltip(str) {
        const match = str.match(/^(.*?)(Sends immediately|Queues after the turn|On empty prompt, sends next in queue)(\s*)$/i);
        if (!match || (match[1].trim() && (!/\s$/.test(match[1]) || !isKeyboardShortcut(match[1])))) return str;
        const translated = map.get(match[2]) || lowerMap.get(match[2].toLowerCase());
        return translated ? match[1] + translated + match[3] : str;
    }

    function translateStablePrefix(str) {
        if (map.has(str) || lowerMap.has(str.toLowerCase())) return str;
        const sendAll = str.match(/^Send all \((\d+)\)$/i);
        if (sendAll) return '全部发送 (' + sendAll[1] + ')';
        if (/^\d+ (?:image|video|audio) attachments?(?:(?:, |,? and )\d+ (?:image|video|audio) attachments?)*$/i.test(str)) {
            const mediaNames = { image: '图片', video: '视频', audio: '音频' };
            return str.replace(/(\d+) (image|video|audio) attachments?/gi, (_, count, media) => count + ' 个' + mediaNames[media.toLowerCase()] + '附件')
                .replace(/,? and /g, '和').replace(/, /g, '、');
        }
        const match = str.match(/^(\s*)(Send message|Skills Used|Cancel|Comment|Quote|Add Terminal|Continue|Queue message|New Tab)\b/i);
        if (!match) return str;
        const suffix = str.slice(match[0].length).trim();
        if (suffix && (/^Skills Used$/i.test(match[2])
            ? !/^(?:\d+|\(\d+\))$/.test(suffix) : !isKeyboardShortcut(suffix))) return str;
        const translated = map.get(match[2]) || lowerMap.get(match[2].toLowerCase());
        return translated ? match[1] + translated + str.slice(match[0].length) : str;
    }
