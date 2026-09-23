const SPLASH_MARKER_START = '/* --- WSL SPLASH TRANSLATION START --- */';
const SPLASH_MARKER_END = '/* --- WSL SPLASH TRANSLATION END --- */';

function translateWslSplashStatus(text) {
    if (typeof text !== 'string') return text;
    if (text === 'Downloading the Antigravity binary…') {
        return '正在下载 Antigravity 二进制文件…';
    }

    const installing = /^Installing into ([^\r\n]+)…$/.exec(text);
    if (installing) return `正在安装到 ${installing[1]}…`;
    return text;
}

function countOccurrences(content, value) {
    return content.split(value).length - 1;
}

function localizeWslProvisionSplash(content) {
    if (typeof content !== 'string') {
        throw new TypeError('Expected official dist/provisionSplash.js source text');
    }

    const markersStart = countOccurrences(content, SPLASH_MARKER_START);
    const markersEnd = countOccurrences(content, SPLASH_MARKER_END);
    if (markersStart || markersEnd) {
        const localizedHeading = '正在设置 WSL： ${escapeHtml(distro)}';
        const localizedStatus = 'JSON.stringify(translateWslSplashStatus(text))';
        const helper = `${SPLASH_MARKER_START}\n${translateWslSplashStatus.toString()}\n${SPLASH_MARKER_END}\n`;
        if (markersStart !== 1 || markersEnd !== 1 ||
            content.indexOf(SPLASH_MARKER_START) > content.indexOf(SPLASH_MARKER_END) ||
            countOccurrences(content, helper) !== 1 ||
            countOccurrences(content, localizedHeading) !== 1 ||
            countOccurrences(content, localizedStatus) !== 1) {
            throw new Error('Invalid or partial WSL splash translation markers');
        }
        return content;
    }

    const heading = 'Setting up WSL: ${escapeHtml(distro)}';
    const statusHook = 'JSON.stringify(text)';
    const helperAnchor = 'function createProvisionSplash(distro) {';
    if (countOccurrences(content, heading) !== 1) {
        throw new Error('Expected exactly one official WSL splash heading');
    }
    if (countOccurrences(content, statusHook) !== 1) {
        throw new Error('Expected exactly one official WSL splash status hook');
    }
    if (countOccurrences(content, helperAnchor) !== 1) {
        throw new Error('Expected exactly one official WSL splash function');
    }

    const helper = `${SPLASH_MARKER_START}\n${translateWslSplashStatus.toString()}\n${SPLASH_MARKER_END}\n`;
    return content
        .replace(helperAnchor, `${helper}${helperAnchor}`)
        .replace(heading, '正在设置 WSL： ${escapeHtml(distro)}')
        .replace(statusHook, 'JSON.stringify(translateWslSplashStatus(text))');
}

module.exports = {
    localizeWslProvisionSplash,
    translateWslSplashStatus,
};
