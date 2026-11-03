// Only call with a verified UI field at the identified tool renderer; never scan payloads.
const toolCardLabels = {
    runCommand: { prefix: { Run: '运行', Rejected: '已拒绝', Canceled: '已取消', Errored: '出错' } },
    blazeBuildTargets: { prefix: { Building: '正在构建', 'Failed to build': '构建失败', Built: '已构建' } },
    browserMoveMouse: { content: { 'Moving Mouse in Browser': '正在浏览器中移动鼠标', 'Moved Mouse in Browser': '已在浏览器中移动鼠标' } },
    browserInput: { content: { 'Typing into Browser': '正在浏览器中输入', 'Typed into Browser': '已在浏览器中输入' } },
    browserScroll: { content: { 'Scrolling in Browser': '正在浏览器中滚动', 'Scrolled in Browser': '已在浏览器中滚动' } },
    browserScrollDown: { content: { 'Scrolling down in Browser': '正在浏览器中向下滚动', 'Scrolled down in Browser': '已在浏览器中向下滚动' } },
    openBrowserUrl: { content: { 'Opening URL in Browser': '正在浏览器中打开 URL', 'Opened URL in Browser': '已在浏览器中打开 URL' } },
    browserRefreshPage: { content: { 'Refreshing Browser page': '正在刷新浏览器页面', 'Refreshed Browser page': '已刷新浏览器页面' } },
    // statusLabel names the verified visible bypass label, not a protocol/status enum.
    commandStatus: { statusLabel: { 'Checked command status': '已检查命令状态' } },
};

function translateToolCardLabel(tool, field, value) {
    if (typeof value !== 'string' || !Object.hasOwn(toolCardLabels, tool)) return value;
    const fields = toolCardLabels[tool];
    if (!Object.hasOwn(fields, field)) return value;
    const labels = fields[field];
    return Object.hasOwn(labels, value) ? labels[value] : value;
}

module.exports = { translateToolCardLabel };
