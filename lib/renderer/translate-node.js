    // Grouped rule contract: null means no rule matched. A matching rule may return value unchanged.
    function translateDynamicText(valNorm, originalVal) {
        const announcementResult = translateAnnouncementRules(valNorm);
        if (announcementResult !== null) return announcementResult === valNorm ? originalVal : announcementResult;

        const quotaResult = translateQuotaSettingsRules(valNorm, originalVal);
        if (quotaResult !== null) return quotaResult === valNorm ? originalVal : quotaResult;

        const countResult = translateCountTimeRules(valNorm);
        if (countResult !== null) return countResult === valNorm ? originalVal : countResult;

        const labelResult = runtimeLabels.translateLabel(originalVal);
        if (labelResult !== null) return labelResult;

        const activityResult = translateActivityErrorRules(valNorm, originalVal);
        return activityResult === valNorm ? originalVal : activityResult;
    }
    function translateNode(node) {
        try {
            if (!node) return;
            if (isInLocalizationSkipZone(node)) {
                if (!isInLocalizationSkipZone(node, true) && !isInBlockedZone(node)) {
                    translateUserMessageControlLabel(node);
                    if (node.nodeType === 11) observer.observe(node, obsOpts);
                    if (node.shadowRoot) translateNode(node.shadowRoot);
                    for (const child of node.childNodes || []) translateNode(child);
                }
                return;
            }

            if (node.nodeType === 11) {
                observer.observe(node, obsOpts);
                for (const child of node.childNodes) translateNode(child);
                return;
            }

            // Preserve plain DIV/Markdown payload without blocking descendant
            // control roots such as the inline comment editor.
            if (isFileViewerPayload(node)) {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    if (node.shadowRoot) translateNode(node.shadowRoot);
                    for (const child of node.childNodes) translateNode(child);
                }
                return;
            }

            if (node.nodeType === Node.ELEMENT_NODE) {
                const tag = node.tagName.toUpperCase();
                if (translateFastpickShowMoreElement(node)) {
                    translateAttributes(node);
                    return;
                }
                // 1. 快速排除基础禁止标签
                if (BLOCKED_TAGS.includes(tag)) {
                    // 对于 INPUT 和 TEXTAREA，虽然不翻译其子元素或内容，但需要翻译其 placeholder 等属性
                    if (tag === 'INPUT' || tag === 'TEXTAREA') {
                        translateAttributes(node, isInBlockedZone(node.parentElement) ? 'blocked' : 'unmatched');
                    }
                    return;
                }

                if (node.getAttribute('contenteditable') === 'true') {
                    translateAttributes(node, isInBlockedZone(node.parentElement) ? 'blocked' : 'unmatched');
                    return;
                }

                // 2. 只有当确实不在禁区时，才翻译其属性
                translateAttributes(node, isInBlockedZone(node) ? 'blocked' : 'unmatched');
                translateSplitCountSuffix(node);

                if (node.shadowRoot) translateNode(node.shadowRoot);
                for (const child of node.childNodes) translateNode(child);

            } else if (node.nodeType === Node.TEXT_NODE) {
                let originalVal = node.nodeValue;
                if (!originalVal || originalVal.trim().length < 1) return;

                // 核心：在处理文本节点前，必须确认其不在“禁止区”。
                // 候选框中的少量固定 UI 文案采用精确白名单，避免放开代码补全内容。
                const normalizedOriginal = norm(originalVal);
                if (isInBlockedZone(node) && !isAllowedBlockedUiText(normalizedOriginal)) {
                    recordMissingTranslation(originalVal, 'text', 'blocked');
                    return;
                }

                if (translatedValues.get(node) === originalVal) return;

                let newVal = originalVal;
                const valNorm = normalizedOriginal;
                const valLower = valNorm.toLowerCase();
                keepPickerLabelOnOneLine(node, valNorm);
                const translatedSettingsOverrideFragment = translateSettingsOverrideFragment(node, originalVal);
                const translatedDeleteMcpFragment = translateSplitDeleteMcpFragment(node, originalVal);
                const translatedDeleteProjectFragment = translateSplitDeleteProjectFragment(node, originalVal);
                const translatedPermissionsFragment = translatePermissionsSplitFragment(node, originalVal);
                const translatedProjectExistsFragment = translateSplitProjectExistsFragment(node, originalVal);
                const translatedScheduledModelSplitFragment = translateScheduledModelSplitFragment(node, originalVal);
                const translatedSplitTaskActivityText = translateSplitTaskActivityText(node, originalVal);
                const translatedAskedQuestionText = translateAskedQuestionText(node, originalVal);
                const translatedSplitSendAllFragment = translateSplitSendAllFragment(node, originalVal);
                const translatedSplitSeeAllFragment = translateSplitSeeAllFragment(node, originalVal);
                const translatedSplitPlanHintFragment = translateSplitPlanHintFragment(node, originalVal);
                const translatedSplitMoreLinesFragment = translateSplitMoreLinesFragment(node, originalVal);
                const translatedTaskActivityText = translateTaskActivityText(node, originalVal);
                const translatedThinkingPrefix = translateThinkingPrefix(originalVal);
                const translatedStablePrefix = translateStablePrefix(originalVal);
                const translatedShortcutTooltip = translateQueueShortcutTooltip(originalVal);
                const translatedSearchNoticeFragment = translateConversationSearchNoticeFragment(node, originalVal);
                const splitRuntimeFragment = translateSplitRuntimeFragment(node, originalVal);

                // 只翻译稳定文字前缀，原样保留数量和平台快捷键等动态后缀。
                // plan 提示句：可返回原文以保留 / 、 plan 命令名，并阻止落入订阅计划短键。
                if (splitRuntimeFragment !== null) {
                    newVal = splitRuntimeFragment;
                } else if (translatedSplitSendAllFragment !== null) {
                    newVal = translatedSplitSendAllFragment;
                } else if (translatedSearchNoticeFragment !== null) {
                    newVal = translatedSearchNoticeFragment;
                } else if (translatedSplitPlanHintFragment !== null) {
                    newVal = translatedSplitPlanHintFragment;
                } else if (translatedSplitMoreLinesFragment !== null) {
                    newVal = translatedSplitMoreLinesFragment;
                } else if (translatedScheduledModelSplitFragment !== null) {
                    newVal = translatedScheduledModelSplitFragment;
                } else if (translatedSettingsOverrideFragment !== originalVal) {
                    newVal = translatedSettingsOverrideFragment;
                } else if (translatedDeleteMcpFragment !== null) {
                    newVal = translatedDeleteMcpFragment;
                } else if (translatedDeleteProjectFragment !== null) {
                    newVal = translatedDeleteProjectFragment;
                } else if (translatedPermissionsFragment !== null) {
                    newVal = translatedPermissionsFragment;
                } else if (translatedProjectExistsFragment !== null) {
                    newVal = translatedProjectExistsFragment;
                } else if (translatedSplitTaskActivityText !== null) {
                    newVal = translatedSplitTaskActivityText;
                } else if (translatedAskedQuestionText !== originalVal) {
                    newVal = translatedAskedQuestionText;
                } else if (translatedSplitSeeAllFragment !== originalVal) {
                    newVal = translatedSplitSeeAllFragment;
                } else if (translatedThinkingPrefix !== originalVal) {
                    newVal = translatedThinkingPrefix;
                } else if (isSplitThinkingDuration(node, originalVal)) {
                    newVal = translateThinkingDurationText(originalVal);
                } else if (translatedStablePrefix !== originalVal) {
                    newVal = translatedStablePrefix;
                } else if (translatedShortcutTooltip !== originalVal) {
                    newVal = translatedShortcutTooltip;
                // 1. 精确匹配（含大小写自动纠正）
                } else if (map.has(valNorm)) {
                    newVal = map.get(valNorm);
                } else if (lowerMap.has(valLower)) {
                    newVal = lowerMap.get(valLower);
                } else if (translateScheduledModelSentence(valNorm) !== valNorm) {
                    newVal = translateScheduledModelSentence(valNorm);
                } else if (translatedTaskActivityText !== originalVal) {
                    newVal = translatedTaskActivityText;
                } else if (translateCompositeErrorText(originalVal) !== originalVal) {
                    newVal = translateCompositeErrorText(originalVal);
                } else if (/^(?:%[0-9a-f]{2}){3,}$/i.test(valNorm)) {
                    try {
                        const decoded = decodeURIComponent(valNorm);
                        if (decoded !== valNorm) newVal = decoded;
                    } catch (e) {}
                } else if (/^Updated\s+(.+)$/i.test(valNorm)) {
                    const prefix = map.get('Updated') || lowerMap.get('updated') || 'Updated';
                    newVal = valNorm.replace(/^Updated\s+/i, prefix + ' ');
                } else if (translateModelLevelLabel(valNorm) !== valNorm) {
                    newVal = translateModelLevelLabel(valNorm);
                } else if (/^(?:Rules|Skills|Mcp Tools):\s*[\d,]+\s+tokens?$/i.test(valNorm)) {
                    newVal = translateAttributeValue(valNorm);
                } else {
                    const groupedResult = translateDynamicText(valNorm, originalVal);
                    if (groupedResult !== null) newVal = groupedResult;
                }

                if (newVal !== originalVal) {
                    translatedValues.set(node, newVal);
                    node.nodeValue = newVal;
                } else {
                    recordMissingTranslation(originalVal, 'text');
                }
            }
        } catch (e) {}
    }
