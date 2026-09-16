    function translateTimeSpan(str) {
        if (!str) return str;
        let res = str;
        res = res.replace(/a\s+few\s+seconds?/gi, "几秒");
        res = res.replace(/a\s+moment/gi, "片刻");
        res = res.replace(/a\s+second/gi, "1 秒");
        res = res.replace(/a\s+minute/gi, "1 分钟");
        res = res.replace(/an\s+hour/gi, "1 小时");
        res = res.replace(/a\s+day/gi, "1 天");
        res = res.replace(/(\d+(?:\.\d+)?)\s+days?/gi, (m, num) => num + " 天");
        res = res.replace(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)/gi, (m, num) => num + " 小时");
        res = res.replace(/(\d+(?:\.\d+)?)\s*(?:minutes?|mins?)/gi, (m, num) => num + " 分钟");
        res = res.replace(/(\d+(?:\.\d+)?)\s*(?:seconds?|secs?)/gi, (m, num) => num + " 秒");
        res = res.replace(/(\d+(?:\.\d+)?)\s*(?:milliseconds?|ms)/gi, (m, num) => num + " 毫秒");
        res = res.replace(/(\d+(?:\.\d+)?)\s*d\b/gi, (m, num) => num + " 天");
        res = res.replace(/(\d+(?:\.\d+)?)\s*h\b/gi, (m, num) => num + " 小时");
        res = res.replace(/<\s*1m\b/gi, "< 1 分钟");
        res = res.replace(/(\d+(?:\.\d+)?)\s*m\b/gi, (m, num) => num + " 分钟");
        res = res.replace(/(\d+(?:\.\d+)?)\s*s\b/gi, (m, num) => num + " 秒");
        res = res.replace(/,\s*/g, " ");
        return res;
    }

    function translateTimerScheduleDescription(description) {
        const value = norm(description);
        if (/^Schedule wake-up timer$/i.test(value)) return '设置唤醒定时器';

        const setForMatch = value.match(/^Timer set for (.+)$/i);
        if (setForMatch) {
            let target = setForMatch[1].trim();
            if (/^subagents?$/i.test(target)) target = '子智能体';
            else if (/^tasks?$/i.test(target)) target = '任务';
            else if (/^agents?$/i.test(target)) target = '智能体';
            const leadingSpace = /^[a-zA-Z0-9]/.test(target) ? ' ' : '';
            const trailingSpace = /[a-zA-Z0-9]$/.test(target) ? ' ' : '';
            return '为' + leadingSpace + target + trailingSpace + '设置的定时器';
        }

        const standaloneMatch = value.match(/^Schedule(?:\s+(?:a\s+)?(.+?))?\s+timer$/i);
        if (standaloneMatch) {
            const duration = standaloneMatch[1] ? translateTimeSpan(standaloneMatch[1]) : '';
            return '设置' + (duration ? ' ' + duration : '') + '定时器';
        }

        const match = value.match(/^Schedule(?:\s+(?:a\s+)?(.+?))?\s+timer\s+for\s+(.+)$/i);
        if (!match) return description;

        const duration = match[1] ? translateTimeSpan(match[1]) : '';
        const target = match[2];
        const knownTargets = {
            'tests': '测试',
            'python tests': 'Python 测试',
            'full python tests': '完整 Python 测试',
            'final tests': '最终测试'
        };
        const translatedTarget = knownTargets[target.toLowerCase()] || target;
        const leadingSpace = /^[a-z0-9]/i.test(translatedTarget) ? ' ' : '';
        const trailingSpace = /[a-z0-9]$/i.test(translatedTarget) ? ' ' : '';
        return '为' + leadingSpace + translatedTarget + trailingSpace + '设置'
            + (duration ? ' ' + duration : '') + '定时器';
    }

    function translateTimerExpiredSummary(value) {
        const match = value.match(/^(.+?):\s*Timer (?:has )?expired(?:\s*([>›˅∨^]))?$/i);
        if (!match) return value;

        let description = match[1];
        const waitMatch = description.match(/^Wait (?:for\s+)?(.+)$/i);
        if (waitMatch) {
            let target = waitMatch[1].trim();
            if (/^subagents?$/i.test(target)) target = '子智能体';
            else if (/^tasks?$/i.test(target)) target = '任务';
            else if (/^agents?$/i.test(target)) target = '智能体';
            const space = /^[a-zA-Z0-9]/.test(target) ? ' ' : '';
            description = '等待' + space + target;
        } else {
            description = translateTimerScheduleDescription(description);
        }
        return description + '：定时器已到期' + (match[2] ? ' ' + match[2] : '');
    }
