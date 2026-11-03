    // 用户消息正文和显式禁区是强边界；仅为已知消息操作按钮单独检查属性。
    function isInLocalizationSkipZone(node, ignoreUserMessage = false) {
        let curr = node.nodeType === Node.TEXT_NODE ? (node.parentElement || node.parentNode) : node;
        while (curr) {
            if (curr.nodeType === Node.ELEMENT_NODE && typeof curr.getAttribute === 'function') {
                if (curr.getAttribute('data-ag-localization-skip') !== null) return true;
                if (!ignoreUserMessage && curr.getAttribute('data-testid') === 'user-input-step') return true;
                if (curr.getAttribute('data-testid') === 'comment-card-text') return true;
                if (curr !== node && curr.getAttribute('contenteditable') === 'true') return true;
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

    function translateUserMessageControlLabel(node) {
        if (node.nodeType !== Node.ELEMENT_NODE || node.tagName.toUpperCase() !== 'BUTTON'
            || node.getAttribute('data-no-scroll-jump') !== 'true') return;
        const tooltip = node.getAttribute('data-tooltip-id') || '';
        if (!tooltip.startsWith('copy-user-message-')
            && !(node.getAttribute('data-testid') === 'revert-button' && tooltip.startsWith('undo-tooltip-'))) return;
        // Only the official control's accessible label is UI. Never translate
        // message text, arbitrary attributes, tooltip IDs, or unknown labels.
        const label = node.getAttribute('aria-label');
        if (map.has(label)) node.setAttribute('aria-label', map.get(label));
    }

    function isFileViewerPayload(node) {
        let curr = node.nodeType === Node.TEXT_NODE ? (node.parentElement || node.parentNode) : node;
        let control = false;
        let inCodeLine = false;
        while (curr) {
            if (curr.nodeType === Node.ELEMENT_NODE && typeof curr.getAttribute === 'function') {
                const id = curr.getAttribute('data-testid') || '';
                const className = (typeof curr.className === 'string' && curr.className)
                    || (typeof curr.getAttribute === 'function' ? curr.getAttribute('class') : '') || '';
                if (className.includes('line-content') || className.includes('code-line') || className.includes('view-line')) {
                    inCodeLine = true;
                }
                // Official 2.23 control roots. Their labels/attributes use the
                // shared translator; everything else inside a viewer is payload.
                if (['comment-box', 'comment-card', 'gutter-comment-button',
                    'selection-comment-button', 'selection-popup-quote-button', 'selection-code-search-button'].includes(id)
                    || (curr.tagName.toUpperCase() === 'BUTTON' && (id.startsWith('folded-badge-') || !inCodeLine))
                    || (curr.getAttribute('role') === 'button' && !inCodeLine)
                    || String(curr.getAttribute('class') || '').split(/\s+/).includes('selection-popup')) control = true;
                if (['File Viewer', '文件查看器', 'Virtual File Viewer', '虚拟文件查看器'].includes(curr.getAttribute('aria-label'))) {
                    return curr !== node && (!control || inCodeLine);
                }
            }
            curr = curr.parentElement || (curr.parentNode && curr.parentNode.host) || curr.host;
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
                const children = Array.from(curr.childNodes || []);
                const elementChildren = children.filter(n => n && n.nodeType === Node.ELEMENT_NODE);
                if (elementChildren.length <= 3 && !elementChildren.some(el => (el.childNodes || []).length > 3)
                    && /^Show (\d+) more(\.\.\.|…)$/i.test(norm(curr.textContent))) return false;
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
