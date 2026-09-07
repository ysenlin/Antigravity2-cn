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
