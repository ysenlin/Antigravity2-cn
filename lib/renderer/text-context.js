    function translateThinkingPrefix(value) {
        if (!value) return value;
        const match = value.match(/^(\s*)(Thinking|Thought) for(\s*)$/i);
        if (!match) return value;
        const translated = match[2].toLowerCase() === 'thought' ? '已思考' : '正在思考';
        return match[1] + translated + match[3];
    }

    function getNodeText(node) {
        if (!node) return '';
        if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || '';
        return typeof node.textContent === 'string' ? node.textContent : '';
    }

    function translateConversationSearchNoticeFragment(node, value) {
        const fragments = {
            'Search conversations with': '点击左上角的',
            'in the top left.': '搜索会话。',
            'View archived in the sidebar (': '在侧边栏（',
            'menu).': '菜单）中查看归档会话。',
        };
        if (!Object.prototype.hasOwnProperty.call(fragments, norm(value))) return null;
        let scope = node.parentElement;
        for (let depth = 0; scope && depth < 6; depth++, scope = scope.parentElement) {
            if (scope.getAttribute?.('role') === 'status'
                && /Search Across Conversations|跨会话搜索/.test(getNodeText(scope))) {
                return fragments[norm(value)];
            }
        }
        return null;
    }

    function keepPickerLabelOnOneLine(node, value) {
        const label = norm(value).toLowerCase();
        const searchPlaceholderByLabel = {
            conversations: 'Search for conversations...',
            projects: 'Search projects...',
            commands: 'Search for commands...',
            file: 'Search for files in the project...',
            files: 'Search for files in the project...',
        };
        const sourcePlaceholder = searchPlaceholderByLabel[label];
        if (!sourcePlaceholder || !node || !node.parentElement || !node.parentElement.style) return;

        const translatedPlaceholder = map.get(sourcePlaceholder)
            || lowerMap.get(sourcePlaceholder.toLowerCase())
            || sourcePlaceholder;
        let scope = node.parentElement;
        for (let depth = 0; scope && depth < 4; depth++) {
            if (typeof scope.querySelector === 'function'
                && (scope.querySelector('[placeholder="' + sourcePlaceholder + '"]')
                    || scope.querySelector('[placeholder="' + translatedPlaceholder + '"]'))) {
                node.parentElement.style.whiteSpace = 'nowrap';
                return;
            }
            scope = scope.parentElement || scope.parentNode;
        }
    }
