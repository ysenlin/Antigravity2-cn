const { translateToolCardLabel } = require('./tool-card-labels');
const { getFixedToolCardReplacements } = require('./tool-card-fixed');
const { getBrowserToolCardReplacements } = require('./tool-card-browser');
const { getToolCardPayloadReplacements } = require('./tool-card-payloads');
const TOOL_CARD_SOURCE_MARKER = 'tooltipText:f,__agToolCard:g,__agPrefix:h';

const title = String.raw`function wZ({prefix:a,content:b,progressMessage:c,customTitle:d,tooltipText:f}){if(d)return A.createElement("div",{className:"flex flex-row items-center gap-1 overflow-hidden whitespace-nowrap text-muted-foreground [&_.text-foreground]:text-muted-foreground"},typeof d==="string"?A.createElement("span",{className:"truncate"},d):d);d=typeof b==="string";return A.createElement("div",{className:"flex flex-row items-center gap-1 overflow-hidden whitespace-nowrap text-muted-foreground"},a&&A.createElement("span",
{className:"text-muted-foreground"},typeof a==="string"?A.createElement(vZ,{text:a}):a),A.createElement("span",{className:Hi(d?"truncate":"inline-flex","text-muted-foreground","[&_.text-foreground]:text-muted-foreground"),title:f??(d?b:void 0)},d?A.createElement(vZ,{text:b}):b),c&&A.createElement(A.Fragment,null,A.createElement("span",{className:"text-muted-foreground"},"\u2014"),A.createElement("span",{className:"truncate text-muted-foreground text-xs"},c)))};`;

function replacements() {
    const quote = (tool, field, text) => JSON.stringify(translateToolCardLabel(tool, field, text));
    const controlledTitle = title
        .replace('tooltipText:f}', TOOL_CARD_SOURCE_MARKER + '}')
        .replace('{className:"truncate"},d)', '{className:"truncate","data-ag-localization-skip":g?"":void 0},d)')
        .replace('{className:"text-muted-foreground"},typeof a', '{className:"text-muted-foreground","data-ag-localization-skip":h?"":void 0},typeof a')
        .replace('{className:"truncate text-muted-foreground text-xs"},c)', '{className:"truncate text-muted-foreground text-xs","data-ag-localization-skip":g&&typeof c==="string"?"":void 0},c)')
        .replace('title:f??(d?b:void 0)', '"data-ag-tool-card-raw-title":g?"true":void 0,"data-ag-localization-skip":g&&d?"":void 0,title:f??(d?b:void 0)');
    const changes = [[title, controlledTitle]];
    changes.push(['(wZ,{prefix:"Run",tooltipText:h', '(wZ,{__agToolCard:1,__agPrefix:1,prefix:' + quote('runCommand', 'prefix', 'Run') + ',tooltipText:h']);
    changes.push(['(wZ,{prefix:t,content:d,tooltipText:h', '(wZ,{__agToolCard:1,__agPrefix:!!t,prefix:t==="Canceled"?' + quote('runCommand', 'prefix', 'Canceled') + ':t==="Errored"?' + quote('runCommand', 'prefix', 'Errored') + ':t==="Rejected"?' + quote('runCommand', 'prefix', 'Rejected') + ':t,content:d,tooltipText:h']);
    const buildContent = ',content:A.createElement("span",\n{className:"truncate",title:n.join(", ")},q)';
    changes.push(['(wZ,{prefix:k?"Building":m?"Failed to build":"Built"' + buildContent, '(wZ,{__agToolCard:1,__agPrefix:1,prefix:k?' + quote('blazeBuildTargets', 'prefix', 'Building') + ':m?' + quote('blazeBuildTargets', 'prefix', 'Failed to build') + ':' + quote('blazeBuildTargets', 'prefix', 'Built') + buildContent.replace('{className:', '{"data-ag-localization-skip":"",className:')]);
    for (const [tool, variable, running, done] of [
        ['browserMoveMouse', 'b', 'Moving Mouse in Browser', 'Moved Mouse in Browser'],
        ['browserInput', 'b', 'Typing into Browser', 'Typed into Browser'],
        ['browserScroll', 'a', 'Scrolling in Browser', 'Scrolled in Browser'],
        ['browserScrollDown', 'a', 'Scrolling down in Browser', 'Scrolled down in Browser'],
        ['openBrowserUrl', 'b', 'Opening URL in Browser', 'Opened URL in Browser'],
        ['browserRefreshPage', 'a', 'Refreshing Browser page', 'Refreshed Browser page'],
    ]) {
        changes.push(['(wZ,{content:QY(' + variable + ')?' + JSON.stringify(running) + ':' + JSON.stringify(done),
            '(wZ,{__agToolCard:1,content:QY(' + variable + ')?' + quote(tool, 'content', running) + ':' + quote(tool, 'content', done)]);
    }
    // These nodes contain only command payload in the frozen source.
    for (const chunk of [
        '{className:"truncate font-mono text-[13px] mt-px ml-px text-muted-foreground"},c.commandLine||"terminal"',
        '{className:"text-[13px] font-mono mr-px mt-px ml-px"},\nc.commandLine||"terminal"',
    ]) changes.push([chunk, chunk.replace('{className:', '{"data-ag-localization-skip":"",className:')]);
    const status = 'A.createElement("span",{className:"shrink-0"},b===J.CortexStepStatus.RUNNING?a.waitDurationSeconds>0?`Waiting for command completion (up to ${a.waitDurationSeconds} seconds)`:\n"Checking command status":"Checked command status")';
    changes.push([status, status.replace('{className:', '{"data-ag-localization-skip":"",className:')
        .replace('Waiting for command completion (up to ${a.waitDurationSeconds} seconds)', '正在等待命令完成（最多 ${a.waitDurationSeconds} 秒）')
        .replace('"Checking command status"', '"正在检查命令状态"').replace('"Checked command status"', quote('commandStatus', 'statusLabel', 'Checked command status'))]);
    return changes.concat(getFixedToolCardReplacements(), getBrowserToolCardReplacements(), getToolCardPayloadReplacements());
}

function patchToolCardSource(source) {
    if (typeof source !== 'string') throw new TypeError('Tool-card source must be a string');
    const changes = replacements();
    const counts = text => changes.map(([before, after]) => [text.split(before).length - 1, text.split(after).length - 1]);
    const state = counts(source);
    if (state.every(([before, after]) => before === 0 && after === 1)) return source;
    if (!state.every(([before, after]) => before === 1 && after === 0)) throw new Error('Tool-card source anchors missing, duplicated or partially patched');
    let result = source;
    for (const [before, after] of changes) result = result.replace(before, () => after);
    if (!counts(result).every(([before, after]) => before === 0 && after === 1)) throw new Error('Tool-card source patch validation failed');
    return result;
}

module.exports = { patchToolCardSource, TOOL_CARD_SOURCE_MARKER, getToolCardSourceReplacements: replacements };
