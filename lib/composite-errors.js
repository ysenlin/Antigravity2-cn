// Shared by renderer and Electron main-process notifications.

function translateCompositeErrorText(text) {
    const normalized = String(text || '').replace(/\s+/g, ' ').trim();
    const branchMatch = normalized.match(/^Branch\s+(\S+)$/i);
    if (branchMatch) {
        return `分支 ${branchMatch[1]}`;
    }
    const allChangesMatch = normalized.match(/^All changes since\s+(\S+)$/i);
    if (allChangesMatch) {
        return `自 ${allChangesMatch[1]} 以来的所有更改`;
    }
    const pushCommitsMatch = normalized.match(/^Push\s+(\d+)\s+commits?\s+to\s+(\S+)$/i);
    if (pushCommitsMatch) {
        return `将 ${pushCommitsMatch[1]} 个提交推送到 ${pushCommitsMatch[2]}`;
    }
    const fileLimitMatch = normalized.match(/^File exceeds the (\d+(?:\.\d+)?)\s*MB display limit \((\d+(?:\.\d+)?)\s*MB\)\.$/i);
    if (fileLimitMatch) {
        return `文件超过 ${fileLimitMatch[1]} MB 显示上限（${fileLimitMatch[2]} MB）。`;
    }
    const recordingLimitMatch = normalized.match(/^Recording exceeds (\d+(?:\.\d+)?)\s*MB limit \((\d+(?:\.\d+)?)\s*MB\)\.$/i);
    if (recordingLimitMatch) {
        return `录音超过 ${recordingLimitMatch[1]} MB 上限（${recordingLimitMatch[2]} MB）。`;
    }

    const match = normalized.match(/^failed to get (tools|resources|prompts):\s*calling\s+"([^"]+)":\s*([A-Z][A-Z0-9_]+):\s*(.+)$/i);
    if (!match) return text;

    const nouns = {
        tools: '工具',
        resources: '资源',
        prompts: '提示词',
    };
    const codeDescriptions = {
        CONFIGURATION_ERROR: '配置错误',
        INTERNAL_ERROR: '内部错误',
        CONNECTION_ERROR: '连接错误',
        AUTHENTICATION_ERROR: '身份验证错误',
        PERMISSION_DENIED: '权限不足',
        UNAVAILABLE: '服务不可用',
        TIMEOUT: '超时',
    };
    const detailTranslations = {
        'rust mcp request failed': 'Rust MCP 请求失败',
        'request failed': '请求失败',
        'connection refused': '连接被拒绝',
        'context deadline exceeded': '请求超时（context deadline exceeded）',
        'i/o timeout': 'I/O 超时（i/o timeout）',
        'invalid request': '无效请求',
        'authentication failed': '身份验证失败',
        'permission denied': '权限不足',
    };

    const noun = nouns[match[1].toLowerCase()] || match[1];
    const method = match[2];
    const code = match[3];
    const codeDescription = codeDescriptions[code.toUpperCase()];
    const detail = detailTranslations[match[4].toLowerCase()] || match[4];
    const localizedCode = codeDescription ? `${code}（${codeDescription}）` : code;
    return `获取${noun}失败：调用 "${method}" 时发生 ${localizedCode}：${detail}`;
}

module.exports = {
    translateCompositeErrorText
};
