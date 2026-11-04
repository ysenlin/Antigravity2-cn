const { genericToolLabels } = require('./tool-card-labels');

const title = String.raw`function t_({prefix:a,content:b,progressMessage:c,customTitle:d,tooltipText:f}){if(d)return A.createElement("div",{className:"flex flex-row items-center gap-1 overflow-hidden whitespace-nowrap text-muted-foreground [&_.text-foreground]:text-muted-foreground"},typeof d==="string"?A.createElement("span",{className:"truncate"},d):d);d=typeof b==="string";return A.createElement("div",{className:"flex flex-row items-center gap-1 overflow-hidden whitespace-nowrap text-muted-foreground"},a&&A.createElement("span",
{className:"text-muted-foreground"},typeof a==="string"?A.createElement(s_,{text:a}):a),A.createElement("span",{className:dj(d?"truncate":"inline-flex","text-muted-foreground","[&_.text-foreground]:text-muted-foreground"),title:f??(d?b:void 0)},d?A.createElement(s_,{text:b}):b),c&&A.createElement(A.Fragment,null,A.createElement("span",{className:"text-muted-foreground"},"\u2014"),A.createElement("span",{className:"truncate text-muted-foreground text-xs"},c)))}`;

function getToolCard2290Replacements() {
    const changes = [], add = (before, after) => changes.push([before, after]);
    const leaf = before => add(before, before.replace('{className:', '{"data-ag-localization-skip":"",className:'));
    add(title, title.replace('tooltipText:f}', 'tooltipText:f,__agToolCard:g,__agPrefix:h}')
        .replace('{className:"truncate"},d)', '{className:"truncate","data-ag-localization-skip":g?"":void 0},d)')
        .replace('{className:"text-muted-foreground"},typeof a', '{className:"text-muted-foreground","data-ag-localization-skip":h?"":void 0},typeof a')
        .replace('title:f??(d?b:void 0)', '"data-ag-tool-card-raw-title":g?"true":void 0,"data-ag-localization-skip":g&&d?"":void 0,title:f??(d?b:void 0)')
        .replace('{className:"truncate text-muted-foreground text-xs"},c)', '{className:"truncate text-muted-foreground text-xs","data-ag-localization-skip":g&&typeof c==="string"?"":void 0},c)'));

    // Capture the verified protocol name before the official renderer reuses its props variable.
    add('function H1b(a){var b=a.step', 'function H1b(a){var __agTask=!!a.taskDetails,__agKnownTool=!a.toolNameOverride||a.toolNameOverride===a.metadata?.toolCall?.name;var b=a.step');
    const before = 'l=(u?"Rejected":C?"Canceled":E?"Interrupted":void 0)||(l&&F==="Running"?"Ran":F);';
    const tail = 'E=f?.interaction?.case==="permission"?f.interaction.value.actionDescription:void 0;';
    const labels = Object.fromEntries(['run_command', 'read_file', 'edit_file', 'write_file'].map(tool => [tool, genericToolLabels[tool]]));
    // taskDetails changes Running to Ran in the official UI; retain this precedence.
    add(before + tail, before + 'if(u)l=' + JSON.stringify(genericToolLabels.common.Rejected)
        + ';else if(C)l=' + JSON.stringify(genericToolLabels.common.Canceled)
        + ';else if(E)l=' + JSON.stringify(genericToolLabels.common.Interrupted)
        + ';else if(__agKnownTool){let __agLabels=' + JSON.stringify(labels)
        + ',__agState=c===K.CortexStepStatus.DONE||c===K.CortexStepStatus.RUNNING&&__agTask&&F==="Running"?"DONE":c===K.CortexStepStatus.RUNNING?"RUNNING":"";'
        + 'l=Object.hasOwn(__agLabels,a)&&Object.hasOwn(__agLabels[a],__agState)&&Object.hasOwn(__agLabels[a][__agState],l)?__agLabels[a][__agState][l]:l}' + tail);
    const renderedTitle = 'g=K_(n,c===K.CortexStepStatus.DONE?{cascadeId:B,stepIndex:z}:void 0)??g;B=J_(n,h);';
    // Only the independently sampled final title part owns the command exit label.
    add(renderedTitle, renderedTitle.replace('B=J_(n,h);',
        'if(__agKnownTool&&!k&&!u&&a==="run_command"&&c===K.CortexStepStatus.DONE&&n?.titlePrefix==="Ran"&&typeof g==="string"&&n.titleParts?.length>1){'
        + 'let __agExit=n.titleParts.at(-1).part;if(__agExit?.case==="text"&&/^· Exited with code -?\\d+$/.test(__agExit.value))'
        + 'g=g.replace(/ · Exited with code (-?\\d+)$/,' + JSON.stringify(genericToolLabels.common.exitCodeSuffix + '$1') + ')}B=J_(n,h);'));
    for (const tail of ['),supplementaryView:C', '),supplementaryView:h']) {
        add('A.createElement(t_,{prefix:l,content:g})' + tail,
            'A.createElement(t_,{__agToolCard:1,__agPrefix:1,prefix:l,content:g})' + tail);
    }
    leaf('A.createElement("span",\n{className:"truncate font-mono text-xs mt-px ml-px"},g)');
    leaf('A.createElement("div",{className:"text-xs text-muted-foreground mt-1"},f.progressMessage)');
    leaf('A.createElement("span",{className:"min-w-0 whitespace-pre-wrap break-words"},\nr)');
    leaf('A.createElement("pre",{className:"px-3 py-2 bg-muted rounded-md text-sm font-mono overflow-x-auto whitespace-pre-wrap break-words max-h-[200px]"},b)');
    leaf('A.createElement("span",{className:"truncate min-w-0 text-muted-foreground"},a.part.value)');
    add('"inline-flex items-center gap-0.5 text-muted-foreground shrink-0",title:a.tooltip||void 0}',
        '"inline-flex items-center gap-0.5 text-muted-foreground shrink-0","data-ag-tool-card-raw-title":"true",title:a.tooltip||void 0}');
    leaf('A.createElement("span",{className:"text-xs"},a.label)');
    add('A.createElement(t_,{prefix:"Analyzed",content:k})',
        'A.createElement(t_,{__agToolCard:1,__agPrefix:1,prefix:' + JSON.stringify(genericToolLabels.read_file.DONE.Analyzed) + ',content:k})');
    add('A.createElement(t_,{prefix:k?"Analyzing":"Analyzed",content:A.createElement(KD,',
        'A.createElement(t_,{__agToolCard:1,__agPrefix:1,prefix:k?' + JSON.stringify(genericToolLabels.read_file.RUNNING.Analyzing)
        + ':' + JSON.stringify(genericToolLabels.read_file.DONE.Analyzed) + ',content:A.createElement(KD,');
    add('A.createElement(t_,\n{content:c?.toolSummary||(k?"Analyzing Task Log":"Analyzed Task Log")})',
        'A.createElement(t_,\n{__agToolCard:1,content:c?.toolSummary||(k?"正在分析任务日志":"已分析任务日志")})');
    leaf('A.createElement("div",{className:"whitespace-nowrap truncate"},t.name)');
    return changes;
}

module.exports = { getToolCard2290Replacements };
