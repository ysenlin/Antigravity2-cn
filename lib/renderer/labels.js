    function isPureCountDetails(str) {
        if (!str) return false;
        const residue = String(str)
            .replace(/\d+/g, ' ')
            .replace(/\b(?:scratch\s+files?|artifacts?|files?|folders?|directories|directory|results?|searches?|search|commands?|actions?|tasks?|tools?|breakdowns?|messages?|details?|options?|warnings?|errors?|changes?|checkpoints?|items?|logs?|skills?|snippets?|running|searching|reading|writing|editing|viewing|checking|listing|analyzing|testing|building|fetching|syncing|installing|creating|saving|deleting|ran|searched|read|wrote|edited|viewed|checked|listed|analyzed|tested|built|fetched|synced|installed|created|saved|deleted|and)\b/gi, ' ')
            .replace(/[,，\s]+/g, '');
        return residue === '';
    }

    function translateCountDetails(str) {
        if (!str) return str;
        let res = str;
        res = res.replace(/(?<![.\w])(\d+)\s+scratch\s+files?/i, (m, num) => num + " 个临时文件");
        res = res.replace(/(?<![.\w])(\d+)\s+artifacts?/i, (m, num) => num + " 个交付件");
        res = res.replace(/(?<![.\w])(\d+)\s+files?/i, (m, num) => num + " 个文件");
        res = res.replace(/(?<![.\w])(\d+)\s+folders?/i, (m, num) => num + " 个文件夹");
        res = res.replace(/(?<![.\w])(\d+)\s+(?:directories|directory)/i, (m, num) => num + " 个目录");
        res = res.replace(/(?<![.\w])(\d+)\s+results?/i, (m, num) => num + " 个结果");
        res = res.replace(/(?<![.\w])(\d+)\s+(?:searches|search)/i, (m, num) => num + " 次搜索");
        res = res.replace(/(?<![.\w])(\d+)\s+commands?/i, (m, num) => num + " 个命令");
        res = res.replace(/(?<![.\w])(\d+)\s+actions?\b/gi, (m, num) => num + " 个操作");
        res = res.replace(/(?<![.\w])(\d+)\s+(?:subagents?\/tasks?|tasks?\/subagents?)/i, (m, num) => num + " 个子智能体/任务");
        res = res.replace(/(?<![.\w])(\d+)\s+background\s+tasks?/i, (m, num) => num + " 个后台任务");
        res = res.replace(/(?<![.\w])(\d+)\s+tasks?/i, (m, num) => num + " 个任务");
        res = res.replace(/(?<![.\w])(\d+)\s+subagents?/i, (m, num) => num + " 个子智能体");
        res = res.replace(/(?<![.\w])(\d+)\s+agents?/i, (m, num) => num + " 个智能体");
        res = res.replace(/(?<![.\w])(\d+)\s+packages?/i, (m, num) => num + " 个软件包");
        res = res.replace(/(?<![.\w])(\d+)\s+dependencies/i, (m, num) => num + " 个依赖");
        res = res.replace(/(?<![.\w])(\d+)\s+scripts?/i, (m, num) => num + " 个脚本");
        res = res.replace(/(?<![.\w])(\d+)\s+tests?/i, (m, num) => num + " 次测试");
        res = res.replace(/(?<![.\w])(\d+)\s+builds?/i, (m, num) => num + " 次构建");
        res = res.replace(/(?<![.\w])(\d+)\s+tools?/i, (m, num) => num + " 个工具");
        res = res.replace(/(?<![.\w])(\d+)\s+breakdowns?/i, (m, num) => num + " 个分解项");
        res = res.replace(/(?<![.\w])(\d+)\s+messages?/i, (m, num) => num + " 条消息");
        res = res.replace(/(?<![.\w])(\d+)\s+details?/i, (m, num) => num + " 个详情");
        res = res.replace(/(?<![.\w])(\d+)\s+options?/i, (m, num) => num + " 个选项");
        res = res.replace(/(?<![.\w])(\d+)\s+warnings?/i, (m, num) => num + " 个警告");
        res = res.replace(/(?<![.\w])(\d+)\s+errors?/i, (m, num) => num + " 个错误");
        res = res.replace(/(?<![.\w])(\d+)\s+changes?/i, (m, num) => num + " 处更改");
        res = res.replace(/(?<![.\w])(\d+)\s+checkpoints?/i, (m, num) => num + " 个检查点");
        res = res.replace(/(?<![.\w])(\d+)\s+items?/i, (m, num) => num + " 项");
        res = res.replace(/(?<![.\w])(\d+)\s+logs?/i, (m, num) => num + " 条日志");
        res = res.replace(/(?<![.\w])(\d+)\s+skills?/i, (m, num) => num + " 个技能");
        res = res.replace(/(?<![.\w])(\d+)\s+snippets?/i, (m, num) => num + " 个代码片段");
        res = res.replace(/([,，]|and)\s+(running|searching|reading|writing|editing|viewing|checking|listing|analyzing|testing|building|fetching|syncing|installing|creating|saving|deleting|ran|searched|read|wrote|edited|viewed|checked|listed|analyzed|tested|built|fetched|synced|installed|created|saved|deleted)\s+/gi, (m, sep, verb) => {
            const connectors = {
                running: '正在运行',
                searching: '正在搜索',
                reading: '正在读取',
                writing: '正在写入',
                editing: '正在编辑',
                viewing: '正在查看',
                checking: '正在检查',
                listing: '正在列出',
                analyzing: '正在分析',
                testing: '正在测试',
                building: '正在构建',
                fetching: '正在获取',
                syncing: '正在同步',
                installing: '正在安装',
                creating: '正在创建',
                saving: '正在保存',
                deleting: '正在删除',
                ran: '已运行',
                searched: '已搜索',
                read: '已读取',
                wrote: '已写入',
                edited: '已编辑',
                viewed: '已查看',
                checked: '已检查',
                listed: '已列出',
                analyzed: '已分析',
                tested: '已测试',
                built: '已构建',
                fetched: '已获取',
                synced: '已同步',
                installed: '已安装',
                created: '已创建',
                saved: '已保存',
                deleted: '已删除'
            };
            return sep + " " + (connectors[verb.toLowerCase()] || verb) + " ";
        });
        const standaloneNouns = {
            tests: '测试', test: '测试',
            builds: '构建', build: '构建',
            checks: '检查', check: '检查',
            packages: '软件包', package: '软件包',
            dependencies: '依赖', dependency: '依赖',
            plugins: '插件', plugin: '插件',
            tools: '工具', tool: '工具',
            scripts: '脚本', script: '脚本',
            commands: '命令', command: '命令',
            files: '文件', file: '文件',
            folders: '文件夹', folder: '文件夹',
            directories: '目录', directory: '目录'
        };
        const sNorm = norm(res).toLowerCase();
        if (standaloneNouns[sNorm]) return standaloneNouns[sNorm];
        return res;
    }

    function translateTaskLabel(str) {
        if (!str || /[:/]/.test(str)) return str;
        const actions = {
            run: '运行', search: '搜索', check: '检查', build: '构建', test: '测试',
            verify: '验证', analyze: '分析', review: '审查', read: '读取', write: '写入',
            edit: '编辑', find: '查找', inspect: '检查', generate: '生成', create: '创建',
            update: '更新', fix: '修复', prepare: '准备', compile: '编译', deploy: '部署',
            list: '列出', fetch: '获取', load: '加载', save: '保存', delete: '删除',
            copy: '复制', move: '移动', clean: '清理', install: '安装', sync: '同步'
        };
        const nouns = {
            test: '测试', tests: '测试', build: '构建', builds: '构建', check: '检查', checks: '检查',
            search: '搜索', searches: '搜索', file: '文件', files: '文件', folder: '文件夹', folders: '文件夹',
            result: '结果', results: '结果', task: '任务', tasks: '任务', command: '命令', commands: '命令',
            tag: '标签', tags: '标签', change: '更改', changes: '更改', status: '状态',
            dependency: '依赖', dependencies: '依赖', package: '软件包', packages: '软件包',
            script: '脚本', scripts: '脚本', project: '项目', projects: '项目', workspace: '工作区', workspaces: '工作区'
        };
        let res = str;
        res = res.replace(/^(Run|Search|Check|Build|Test|Verify|Analyze|Review|Read|Write|Edit|Find|Inspect|Generate|Create|Update|Fix|Prepare|Compile|Deploy|List|Fetch|Load|Save|Delete|Copy|Move|Clean|Install|Sync)\b/i,
            word => actions[word.toLowerCase()] || word);
        return res.replace(/\b(Tests?|Builds?|Checks?|Search(?:es)?|Files?|Folders?|Results?|Tasks?|Commands?|Tags?|Changes?|Status|Dependenc(?:y|ies)|Packages?|Scripts?|Projects?|Workspaces?)$/i,
            word => nouns[word.toLowerCase()] || word);
    }

    function translateModelLevelLabel(str) {
        const match = str.match(/^(.*?)(?:\s+\((Low|Medium|High)\)|\s+(Low|Medium|High))$/i);
        if (!match || /[:：]$/.test(match[1].trim())) return str;
        const level = match[2] || match[3];
        const translated = map.get(level) || lowerMap.get(level.toLowerCase());
        if (!translated) return str;
        return match[1] + (match[2] ? ' (' + translated + ')' : ' ' + translated);
    }

    function translateQueueShortcutTooltip(str) {
        const rules = [
            [/^Queue message(?=\s*(?:\([^()]+\))?$)/i, 'Queue message'],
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
        if (map.has(str) || lowerMap.has(str.toLowerCase())) return str;
        const sendAll = str.match(/^Send all \((\d+)\)$/i);
        if (sendAll) return '全部发送 (' + sendAll[1] + ')';
        if (/^\d+ (?:image|video|audio) attachments?(?:(?:, |,? and )\d+ (?:image|video|audio) attachments?)*$/i.test(str)) {
            const mediaNames = { image: '图片', video: '视频', audio: '音频' };
            return str.replace(/(\d+) (image|video|audio) attachments?/gi, (_, count, media) => count + ' 个' + mediaNames[media.toLowerCase()] + '附件')
                .replace(/,? and /g, '和').replace(/, /g, '、');
        }
        const match = str.match(/^(Send message|Skills Used|Cancel|Comment|Add Terminal)\b/i);
        if (!match) return str;
        const translated = map.get(match[1]) || lowerMap.get(match[1].toLowerCase());
        return translated ? str.replace(match[0], translated) : str;
    }
