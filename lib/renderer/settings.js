    function translateSettingsOverrideFragment(node, value) {
        const normalized = norm(value);
        const summaryMatch = normalized.match(/^(Controls the actions the agent can take\.|Whether the agent asks you to review its documents\.)\s+Modified in\s+(.+)$/i);
        if (summaryMatch) {
            const description = map.get(summaryMatch[1]) || lowerMap.get(summaryMatch[1].toLowerCase()) || summaryMatch[1];
            const countMatch = summaryMatch[2].match(/^(\d+)\s+projects?$/i);
            const scope = countMatch ? countMatch[1] + ' 个项目' : summaryMatch[2];
            return description + ' 修改于 ' + scope;
        }

        const modifiedMatch = value.match(/^(\s*)Modified in(?:\s+(.+?))?(\s*)$/i);
        if (modifiedMatch) {
            const countMatch = modifiedMatch[2] && modifiedMatch[2].match(/^(\d+)\s+projects?$/i);
            const scope = countMatch ? countMatch[1] + ' 个项目' : modifiedMatch[2];
            return modifiedMatch[1] + '修改于' + (scope ? ' ' + scope : '') + modifiedMatch[3];
        }

        const countMatch = normalized.match(/^(\d+)\s+Projects?$/i);
        const isProjectNoun = /^Projects?$/i.test(normalized);
        if (!countMatch && !isProjectNoun) return value;

        let context = node && (node.parentElement || node.parentNode);
        let contextMatched = false;
        for (let depth = 0; context && depth < 4; depth++) {
            const contextText = norm(getNodeText(context));
            if (/(?:Modified in|修改于)\s*\d+\s*Projects?\b/i.test(contextText)) {
                contextMatched = true;
                break;
            }
            context = context.parentElement || context.parentNode;
        }
        if (!contextMatched) return value;

        const leading = value.match(/^\s*/)[0];
        const trailing = value.match(/\s*$/)[0];
        if (countMatch) return leading + countMatch[1] + ' 个项目' + trailing;
        return (leading || ' ') + '个项目' + trailing;
    }

    function translateSplitDeleteProjectFragment(node, value) {
        const normalized = norm(value);
        const isPrefix = /^Are you sure you want to delete the\b/i.test(normalized);
        const isProjectNoun = /^(?:Project|项目)$/i.test(normalized);
        const isQuestionMark = normalized === '?';
        if (!isPrefix && !isProjectNoun && !isQuestionMark) return value;

        let context = node && (node.parentElement || node.parentNode);
        let contextMatched = false;
        for (let depth = 0; context && depth < 4; depth++) {
            const contextText = norm(getNodeText(context));
            if (/^(?:Are you sure you want to delete the (?:Project|项目)|确定要删除项目).+\?$/i.test(contextText)) {
                contextMatched = true;
                break;
            }
            context = context.parentElement || context.parentNode;
        }
        if (!contextMatched) return value;

        const prefixMatch = value.match(/^(\s*)Are you sure you want to delete the(?:\s+(Project|项目))?\s*$/i);
        if (prefixMatch) return prefixMatch[1] + '确定要删除项目' + (prefixMatch[2] ? ' ' : '');
        if (isProjectNoun) return '';
        if (isQuestionMark) return value.replace(/\?/, '吗？');
        return value;
    }
