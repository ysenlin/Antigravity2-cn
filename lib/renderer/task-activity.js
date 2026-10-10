    function getPreviousMeaningfulSibling(node) {
        const parent = node && (node.parentNode || node.parentElement);
        if (!parent || !parent.childNodes) return null;
        const siblings = parent.childNodes;
        let index = -1;
        for (let i = 0; i < siblings.length; i++) {
            if (siblings[i] === node) {
                index = i;
                break;
            }
        }
        if (index !== -1) {
            for (let i = index - 1; i >= 0; i--) {
                if (norm(getNodeText(siblings[i]))) return siblings[i];
            }
        }
        return null;
    }

    function hasFollowingMeaningfulSibling(node) {
        let current = node;
        for (let depth = 0; current && depth < 3; depth++) {
            const parent = current.parentNode || current.parentElement;
            if (!parent || !parent.childNodes) return false;
            const siblings = Array.from(parent.childNodes);
            const index = siblings.indexOf(current);
            if (index !== -1 && siblings.slice(index + 1).some(sibling => norm(getNodeText(sibling)))) return true;
            current = parent;
        }
        return false;
    }

    function translateSplitTaskActivityPrefix(node, value) {
        if (!value) return value;
        const splitRun = value.match(/^(\s*)Run(\s*)$/i);
        if (splitRun && hasFollowingMeaningfulSibling(node)) {
            return splitRun[1] + '运行' + (splitRun[2] || ' ');
        }
        const splitSearch = value.match(/^(\s*)Search(\s*)$/i);
        if (splitSearch && hasFollowingMeaningfulSibling(node)) {
            return splitSearch[1] + '搜索' + (splitSearch[2] || ' ');
        }
        return value;
    }

    function translateTaskActivityText(node, value) {
        if (!value) return value;
        const splitPrefix = translateSplitTaskActivityPrefix(node, value);
        if (splitPrefix !== value) return splitPrefix;
        const description = translateToolActivityDescription(value);
        if (description !== value) return description;

        if (/^\s*(?:Checked|Killed) task(?=\s|$)/i.test(value)) {
            return value.replace(/^(\s*)(Checked|Killed) task(?=\s|$)/i, (match, leading, action) => {
                return leading + (action.toLowerCase() === 'checked' ? '已检查任务' : '已终止任务');
            });
        }
        const browserActionMatch = value.match(/^(\s*)(Clicking in|Clicked in|Typing into|Typed into|Scrolling up in|Scrolling down in|Scrolling in|Scrolled up in|Scrolled down in|Scrolled in)\s+Browser(?=\s|$)/i);
        if (browserActionMatch) {
            const bMap = {
                'clicking in': '正在浏览器中点击',
                'clicked in': '已在浏览器中点击',
                'typing into': '正在浏览器中输入',
                'typed into': '已在浏览器中输入',
                'scrolling up in': '正在浏览器中向上滚动',
                'scrolling down in': '正在浏览器中向下滚动',
                'scrolling in': '正在浏览器中滚动',
                'scrolled up in': '已在浏览器中向上滚动',
                'scrolled down in': '已在浏览器中向下滚动',
                'scrolled in': '已在浏览器中滚动'
            };
            const act = bMap[browserActionMatch[2].toLowerCase()];
            if (act) {
                return value.replace(/^(\s*)(Clicking in|Clicked in|Typing into|Typed into|Scrolling up in|Scrolling down in|Scrolling in|Scrolled up in|Scrolled down in|Scrolled in)\s+Browser/i, '$1' + act);
            }
        }
        const clickElementMatch = value.match(/^(\s*)(Clicking|Clicked)\s+element\s+(".*?"|'.*?'|“.*?”)(?=\s|$)/i);
        if (clickElementMatch) {
            const act = clickElementMatch[2].toLowerCase() === 'clicking' ? '正在点击元素 ' : '已点击元素 ';
            return value.replace(/^(\s*)(Clicking|Clicked)\s+element\s+/i, '$1' + act);
        }
        const finishedMatch = value.match(/^(\s*)(Run|Running|Search|Searching|Check|Checking|Build|Building|Test|Testing|Verify|Verifying|Install|Installing|Update|Updating|Compile|Compiling|Deploy|Deploying|Fetch|Fetching|Sync|Syncing)\s+(.+?)\s+(finished|completed)(\s*[>›˅∨^])?$/i);
        if (finishedMatch) {
            const actMap = {
                run: '运行', running: '运行', search: '搜索', searching: '搜索',
                check: '检查', checking: '检查', build: '构建', building: '构建',
                test: '测试', testing: '测试', verify: '验证', verifying: '验证',
                install: '安装', installing: '安装', update: '更新', updating: '更新',
                compile: '编译', compiling: '编译', deploy: '部署', deploying: '部署',
                fetch: '获取', fetching: '获取', sync: '同步', syncing: '同步'
            };
            const action = actMap[finishedMatch[2].toLowerCase()] || finishedMatch[2];
            const suffix = finishedMatch[5] ? finishedMatch[5] : '';
            let target = finishedMatch[3];
            const tNorm = norm(target);
            if (map.has(tNorm)) target = map.get(tNorm);
            else if (lowerMap.has(tNorm.toLowerCase())) target = lowerMap.get(tNorm.toLowerCase());
            return finishedMatch[1] + action + ' ' + target + ' 已完成' + suffix;
        }
        const runActivityMatch = value.match(/^(\s*)Run\s+(.+?)(?:\s*([↻↺⟳>›˅∨^▾▼]))?$/i);
        if (runActivityMatch) {
            const details = runActivityMatch[2];
            const arrow = runActivityMatch[3] ? (" " + runActivityMatch[3]) : "";
            const isPlainEnglishSentence = /\.\s*$/.test(details) && details.split(/\s+/).length >= 4 && !/[-/$@_\\:]/.test(details);
            if (!isPlainEnglishSentence || runActivityMatch[3]) {
                return runActivityMatch[1] + '运行 ' + details + arrow;
            }
        }
        const searchActivityMatch = value.match(/^(\s*)Search\s+(.+?)(?:\s*([↻↺⟳>›˅∨^▾▼]))?$/i);
        if (searchActivityMatch) {
            const details = searchActivityMatch[2];
            const arrow = searchActivityMatch[3] ? (" " + searchActivityMatch[3]) : "";
            const isPlainEnglishSentence = /\.\s*$/.test(details) && details.split(/\s+/).length >= 4 && !/[-/$@_\\:]/.test(details);
            if (!isPlainEnglishSentence || searchActivityMatch[3]) {
                return searchActivityMatch[1] + '搜索 ' + details + arrow;
            }
        }
        return value;
    }

    function isThinkingDurationText(value) {
        const normalized = norm(value);
        return /^(?:\d+(?:\.\d+)?\s*(?:milliseconds?|ms|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|s|m|h|d)|a\s+few\s+seconds?|a\s+moment|a\s+second|a\s+minute|an\s+hour|a\s+day)(?:\s+\d+(?:\.\d+)?\s*(?:hours?|hrs?|minutes?|mins?|seconds?|secs?))*$/i.test(normalized);
    }

    function translateThinkingDurationText(value) {
        const leading = (value.match(/^\s*/) || [''])[0];
        const trailing = (value.match(/\s*$/) || [''])[0];
        const content = value.slice(leading.length, value.length - trailing.length);
        return leading + translateTimeSpan(content) + trailing;
    }

    function isSplitThinkingDuration(node, value) {
        if (!isThinkingDurationText(value)) return false;
        const previous = getPreviousMeaningfulSibling(node);
        const prefix = norm(getNodeText(previous));
        return /^(?:Thinking|Thought) for$/i.test(prefix)
            || prefix === '正在思考'
            || prefix === '已思考';
    }
