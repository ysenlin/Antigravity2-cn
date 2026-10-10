    // 用户消息和显式禁区是强边界；即使穿过 Shadow DOM，也不处理其正文或属性。
    function isInLocalizationSkipZone(node) {
        let curr = node.nodeType === Node.TEXT_NODE ? (node.parentElement || node.parentNode) : node;
        while (curr) {
            if (curr.nodeType === Node.ELEMENT_NODE && typeof curr.getAttribute === 'function') {
                if (curr.getAttribute('data-testid') === 'user-input-step') return true;
                if (curr.getAttribute('aria-label') === 'File path breadcrumbs') return true;
                if (curr.getAttribute('data-resource-name') !== null) return true;
                if (curr.getAttribute('data-resource-uri') !== null) return true;

                const className = (typeof curr.className === 'string' && curr.className)
                    || (typeof curr.getAttribute === 'function' ? curr.getAttribute('class') : '')
                    || '';
                if (className.includes('breadcrumbs-picker')
                    || className.includes('explorer-folders-view')
                    || className.includes('folder-icon')
                    || className.includes('file-icon')
                    || className.includes('rootfolder-icon')) {
                    return true;
                }

                if (curr.getAttribute('role') === 'tree') {
                    if (className.includes('breadcrumbs') || className.includes('explorer')) return true;
                    let scope = curr;
                    for (let depth = 0; scope && depth < 4; depth++) {
                        if (scope.tagName && scope.tagName.toUpperCase() === 'BODY') break;
                        if (typeof scope.querySelector === 'function'
                            && (scope.querySelector('[aria-label="File path breadcrumbs"]') || scope.querySelector('.breadcrumbs-picker'))) return true;
                        scope = scope.parentElement
                            || (scope.parentNode && scope.parentNode.host)
                            || scope.host;
                    }
                }
                if (curr.getAttribute('data-ag-localization-skip') !== null) return true;
            }
            curr = curr.parentElement
                || (curr.parentNode && curr.parentNode.host)
                || curr.host;
        }
        return false;
    }

    // 核心隔离判断：回溯检查当前节点是否逻辑上属于“禁止汉化区”
    function isInBlockedZone(node) {
        let curr = node.nodeType === Node.TEXT_NODE ? (node.parentElement || node.parentNode) : node;
        let depth = 0;
        while (curr && depth < 12) { // 向上回溯 12 层
            if (curr.nodeType === Node.ELEMENT_NODE) {
                const tag = curr.tagName.toUpperCase();
                const id = curr.getAttribute('id') || '';
                if (id.startsWith('fastpick-show-more-')) return false;
                if (/^Show (\d+) more(\.\.\.|…)$/i.test(norm(curr.textContent))) return false;
                if (BLOCKED_TAGS.includes(tag)) return true;
                if (curr.getAttribute('contenteditable') === 'true') return true;

                const className = curr.className || '';
                if (typeof className === 'string') {
                    if (BLOCKED_CLASSES.some(cls => className.includes(cls))) return true;
                }
            }
            curr = curr.parentElement || (curr.parentNode && curr.parentNode.host) || curr.host; // 支持 Shadow DOM 穿透
            depth++;
        }
        return false;
    }
