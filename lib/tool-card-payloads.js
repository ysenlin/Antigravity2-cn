const { genericToolLabels: GTL, systemNotificationLabels: SNL, messageHeaderLabels: MHL } = require('./tool-card-labels');

function getToolCardPayloadReplacements() {
    const changes = [];
    const add = (before, after) => changes.push([before, after]);
    const leaf = before => add(before, before.replace('{className:', '{"data-ag-localization-skip":"",className:'));
    for (const [before, after] of Object.entries({
        'Invalid tool call': '工具调用无效',
        'Error while editing': '编辑时出错', 'Error editing file': '编辑文件时出错',
        'Error while viewing': '查看时出错', 'Error viewing file': '查看文件时出错',
        'Error while editing notebook': '编辑笔记本时出错', 'Error editing notebook': '编辑笔记本时出错',
        'Error while reading notebook': '读取笔记本时出错', 'Error reading notebook': '读取笔记本时出错',
        'Error while searching': '搜索时出错', 'Error while searching filesystem': '搜索文件系统时出错',
        'Error while running command': '运行命令时出错', 'Error while semantic searching': '语义搜索时出错',
        'Error while analyzing directory': '分析目录时出错', 'Error while searching the web': '搜索网页时出错',
        'Error while running MCP tool': '运行 MCP 工具时出错', 'Error during tool execution': '执行工具时出错',
    })) {
        const tail = {
            'Error while editing notebook': ',A.createElement(uE', 'Error editing notebook': ';case "readNotebook"',
            'Error while reading notebook': ',A.createElement(uE', 'Error reading notebook': ';case "generic"',
        }[before] || '';
        add(JSON.stringify(before) + tail, JSON.stringify(after) + tail);
    }
    add('case "errorMessage":return"Error";default:return', 'case "errorMessage":return"错误";default:return');
    add('`Error while ${c.toLowerCase()}`,d.map(f=>A.createElement(uE', 'A.createElement("span",{"data-ag-localization-skip":""},`执行出错：${c.toLowerCase()}`),d.map(f=>A.createElement(uE');
    add('return c?`Error while ${oda(b)}`:`Error while running: ${b}`', 'return c?`执行出错：${oda(b)}`:`运行出错：${b}`');
    add('return`Error while running: ${oda(c)}`', 'return`运行出错：${oda(c)}`');
    add('`Error while running ${a}`', '`运行出错：${a}`');
    add('case "text":return F.part.value;case "fileUri":', 'case "text":return A.createElement("span",{"data-ag-localization-skip":""},F.part.value);case "fileUri":');
    leaf('A.createElement("span",{className:"text-secondary-foreground"},H.hostname)');
    add('{className:"flex-row flex-wrap items-center gap-1"},w,x.map(u)', '{className:"flex-row flex-wrap items-center gap-1"},A.createElement("span",{"data-ag-localization-skip":""},w),x.map(u)');
    add('var G=C,H=h?.userTier?.upgradeSubscriptionUri', 'var G=typeof C==="string"?A.createElement("span",{"data-ag-localization-skip":""},C):C,H=h?.userTier?.upgradeSubscriptionUri');
    add('v||"The agent has encountered an internal error."', 'v||"智能体遇到内部错误。"');
    add('"Details: ",b.shortError),c&&E)', '"详情：",A.createElement("span",{"data-ag-localization-skip":""},b.shortError)),c&&E)');
    add('A.createElement("div",null,"Error ID: ",b.errorId)', 'A.createElement("div",null,"错误 ID：",A.createElement("span",{"data-ag-localization-skip":""},b.errorId))');
    add('(wZ,{prefix:YKb(a),content:C||""})', '(wZ,{__agToolCard:1,__agPrefix:1,prefix:YKb(a),content:C||""})');
    add('(wZ,{prefix:A.createElement(b,{className:"h-4 w-4 shrink-0"}),content:c,progressMessage:d})', '(wZ,{__agToolCard:1,prefix:A.createElement(b,{className:"h-4 w-4 shrink-0"}),content:c,progressMessage:d})');

    // Metadata text is opaque even when it happens to equal a known action label.
    leaf('A.createElement("span",{className:"truncate min-w-0 text-muted-foreground"},a.part.value)');
    add('"inline-flex items-center gap-0.5 text-muted-foreground shrink-0",title:a.tooltip||void 0}', '"inline-flex items-center gap-0.5 text-muted-foreground shrink-0","data-ag-tool-card-raw-title":"true",title:a.tooltip||void 0}');
    leaf('A.createElement("span",{className:"text-xs"},a.label)');
    add('(wZ,{prefix:g?.titlePrefix||void 0,content:h})', '(wZ,{__agToolCard:1,__agPrefix:1,prefix:g?.titlePrefix||void 0,content:h})');
    // Only built-in tool, state and prefix combinations observed in actual generic steps.
    const manageDoneJson = JSON.stringify(GTL.manage_task.DONE);
    const manageRunningJson = JSON.stringify(GTL.manage_task.RUNNING);
    const subagentStatusJson = JSON.stringify(SNL.subagent);
    add('l=(l&&D==="Running"?"Ran":D)||(a?"Rejected":C?"Canceled":void 0)',
        'if(!a&&!k&&z===d?.toolCall?.name){'
        + 'if(c===J.CortexStepStatus.DONE){'
        + `if(z==="run_command"&&D==="Ran")D="${GTL.run_command.DONE.Ran}";if(z==="read_file"&&D==="Analyzed")D="${GTL.read_file.DONE.Analyzed}";`
        + `if((z==="edit_file"||z==="write_file")&&D==="Edited")D="${GTL.edit_file.DONE.Edited}";if(z==="write_file"&&D==="Created")D="${GTL.write_file.DONE.Created}";`
        + `if(z==="manage_task")D=${manageDoneJson}[D]||D;`
        + `if(z==="schedule"&&D==="Timed")D="${GTL.schedule.DONE.Timed}";`
        + `if(z==="send_message"&&D==="Messaged")D="${GTL.send_message.DONE.Messaged}"}`
        + 'else if(c===J.CortexStepStatus.RUNNING){'
        + `if(z==="run_command"&&D==="Running")D="${GTL.run_command.RUNNING.Running}";if(z==="read_file"&&D==="Analyzing")D="${GTL.read_file.RUNNING.Analyzing}";`
        + `if(z==="edit_file"&&D==="Editing")D="${GTL.edit_file.RUNNING.Editing}";if(z==="write_file"&&D==="Writing")D="${GTL.write_file.RUNNING.Writing}";`
        + `if(z==="manage_task")D=${manageRunningJson}[D]||D;`
        + `if(z==="send_message"&&D==="Messaging")D="${GTL.send_message.RUNNING.Messaging}"}`
        + `else if(c===J.CortexStepStatus.WAITING){if(z==="schedule"&&D==="Waiting")D="${GTL.schedule.WAITING.Waiting}"}`
        + `else if(C){if(z==="schedule"&&D==="Timed")D="${GTL.schedule.CANCELED.Timed}";if(D==="Canceled")D="${GTL.common.Canceled}"}}`
        + `l=(l&&D==="Running"?"${GTL.run_command.DONE.Ran}":D)||(a?"${GTL.common.Rejected}":C?"${GTL.common.Canceled}":void 0)`);
    add('x=PZ(n,c===J.CortexStepStatus.DONE?{cascadeId:y,stepIndex:x}:void 0)??g;y=OZ(n,h);',
        'x=PZ(n,c===J.CortexStepStatus.DONE?{cascadeId:y,stepIndex:x}:void 0)??g;'
        + 'if(!a&&!k&&z===d?.toolCall?.name&&typeof x==="string"){'
        + `if(z==="run_command"&&l==="${GTL.run_command.DONE.Ran}"&&n?.titleParts?.length>1)x=x.replace(/ \\u00b7 Exited with code (-?\\d+)$/," \\u00b7 退出代码 $1");`
        + `else if(z==="schedule"&&(l==="${GTL.schedule.DONE.Timed}"||l==="${GTL.schedule.WAITING.Waiting}")&&/^\\d+\\s*(?:hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)(?:\\s+\\d+\\s*(?:hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s))*$/i.test(x))`
        + 'x=x.replace(/(\\d+)\\s*(hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\\b/gi,(_,F,G)=>`${F} ${{h:"小时",m:"分钟",s:"秒"}[G[0].toLowerCase()]}`)}'
        + 'y=OZ(n,h);');
    add('z=a.toolNameOverride||d?.toolCall?.name||"Generic Tool"', 'z=a.toolNameOverride||d?.toolCall?.name||"通用工具"');
    leaf('A.createElement("span",{className:"truncate font-mono text-xs mt-px ml-px"},g)');
    for (const space of ['', '\n']) add('(wZ,' + space + '{prefix:l,content:x})', '(wZ,' + space + '{__agToolCard:1,__agPrefix:1,prefix:l,content:x})');
    leaf('A.createElement("div",{className:"text-xs text-muted-foreground mt-1"},z.progressMessage)');
    leaf('A.createElement("span",{className:"min-w-0 whitespace-pre-wrap break-words"},q)');
    add('(wZ,{customTitle:PZ(a.renderInfo),content:A.createElement(A.Fragment,null,x,a.serverName&&A.createElement("span",{className:"text-muted-foreground"},\nx?` \\u00b7 ${a.serverName}`:a.serverName)),progressMessage:g?a.progressMessage:void 0})',
        '(wZ,{__agToolCard:1,customTitle:PZ(a.renderInfo),content:A.createElement(A.Fragment,null,A.createElement("span",{"data-ag-localization-skip":""},x),a.serverName&&A.createElement("span",{"data-ag-localization-skip":"",className:"text-muted-foreground"},\nx?` \\u00b7 ${a.serverName}`:a.serverName)),progressMessage:g?a.progressMessage:void 0})');
    add('{className:"overflow-hidden text-ellipsis"},a||"Agent encountered an internal error."', '{"data-ag-localization-skip":"",className:"overflow-hidden text-ellipsis"},a||"智能体遇到内部错误。"');
    add('f=A.createElement(wZ,{content:f});\nreturn a?', 'f=A.createElement(wZ,{__agToolCard:1,content:f});\nreturn a?');
    add('a=PZ(b);if(a!==void 0)',
        `if(c==="subagent_notification"&&b?.titleParts?.length===2&&b.titleParts[0].part?.case==="agent"){let f=${subagentStatusJson}[b.titleParts[1].part?.value];if(f)b={...b,titleParts:[b.titleParts[0],{part:{case:"text",value:f}}]}}`
        + 'a=PZ(b);'
        + `if(c==="agent_message"&&!b?.titlePrefix&&typeof a==="string"&&a.startsWith("Message from ")){let _m=a.match(/^Message from (.+?)(?:\\s+([v])|\\s*([>›˅∨\\^▼▶▸▾⌄]))?$/i);if(_m){let _r=_m[1]==="Parent Agent"?"主智能体":_m[1]==="Subagent"?"子智能体":_m[1];let _b=_r==="主智能体"||_r==="子智能体"?\`来自\${_r}的消息\`:\`来自 \${_r} 的消息\`;let _a=_m[2]||_m[3];a=_a?\`\${_b} \${_a}\`:_b;}}`
        + 'else if(c==="task_notification"&&!b?.titlePrefix&&typeof a==="string"){'
        + 'if(/^(\\d+\\s*(?:hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)(?:\\s+\\d+\\s*(?:hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s))*)\\s+timer:\\s*Timer (has expired|Cancelled)$/i.test(a))'
        + `a=a.replace(/^(.+?)\\s+timer:\\s*Timer (has expired|Cancelled)$/i,(_,f,g)=>\`\${f.replace(/(\\d+)\\s*(hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\\b/gi,(__,h,k)=>\`\${h} \${{h:"小时",m:"分钟",s:"秒"}[k[0].toLowerCase()]}\`)}定时器：\${/expired/i.test(g)?"${SNL.task.timerExpired}":"${SNL.task.timerCancelled}"}\`);`
        + `else if(/^.+:\\s*Timer (has expired|Cancelled)$/i.test(a))a=a.replace(/^(.+?):\\s*Timer (has expired|Cancelled)$/i,(_,f,g)=>\`\${f}：\${/expired/i.test(g)?"${SNL.task.timerExpired}":"${SNL.task.timerCancelled}"}\`);`
        + `else if(a.endsWith(" finished"))a=a.slice(0,-9)+" ${SNL.task.finished}";`
        + `else if(a.endsWith(" was canceled"))a=a.slice(0,-13)+" ${SNL.task.wasCanceled}"}`
        + 'if(a!==void 0)');
    add('case "goal_stop":return"Goal Verification";case "idle_no_message":return"Idle Guard Warning";case "fork_notice":return"Fork Environment Notice";',
        'case "goal_stop":return"目标验证";case "idle_no_message":return"空闲保护警告";case "fork_notice":return"分叉环境通知";');
    add('57)+"...":b||"System Message"):"System Message"', '57)+"...":b||"系统消息"):"系统消息"');

    // Preserve names at their text leaves; rich children can still contain UI controls.
    add('if(d)return d;if(k)return A.createElement("span",{className:"flex items-center gap-1"},A.createElement("span",null,u)',
        'if(d)return typeof d==="string"?A.createElement("span",{"data-ag-localization-skip":""},d):d;if(k)return A.createElement("span",{className:"flex items-center gap-1"},A.createElement("span",{"data-ag-localization-skip":""},u)');
    add('A.createElement("span",null,fa,X&&A.createElement("span",{className:"text-muted-foreground ml-0.5"},X))',
        'A.createElement("span",{"data-ag-localization-skip":""},fa,X&&A.createElement("span",{className:"text-muted-foreground ml-0.5"},X))');
    add('A.createElement("span",null,da.displayName,X&&A.createElement("span",{className:"text-muted-foreground ml-0.5"},X))',
        'A.createElement("span",{"data-ag-localization-skip":""},da.displayName,X&&A.createElement("span",{className:"text-muted-foreground ml-0.5"},X))');
    add('m=b||c||"Subagent",n=k?b&&c?`Open Subagent: ${b} (${c})`:`Open Subagent: ${m}`', 'm=(b==="Parent Agent"?"主智能体":b)||c||"子智能体",n=k?b&&c?`打开子智能体：${b} (${c})`:`打开子智能体：${m}`');
    add('"aria-label":k?n:void 0,"data-tooltip-id":n?l:void 0', '"aria-label":k?n:void 0,"data-ag-tool-card-raw-label":"true","data-tooltip-id":n?l:void 0');
    leaf('A.createElement("span",{className:"truncate min-w-0 text-muted-foreground group-hover/agent-ref:text-foreground transition-colors"},m)');
    add('m)),n&&A.createElement(iA,{id:l},n))', 'm)),n&&A.createElement(iA,{id:l},A.createElement("span",{"data-ag-localization-skip":""},n)))');

    add('A.createElement("p",null,b.message),b.mode==="url"?', 'A.createElement("p",{"data-ag-localization-skip":""},b.message),b.mode==="url"?');
    leaf('A.createElement("span",{className:"font-mono text-sm break-all underline-offset-4 group-hover:underline bg-muted px-2 rounded-md self-start"},a)');
    add('A.createElement("label",{className:"text-sm",htmlFor:a.title},a.title)', 'A.createElement("label",{"data-ag-localization-skip":"",className:"text-sm",htmlFor:a.title},a.title)');
    leaf('A.createElement("p",{className:"text-xs text-secondary-foreground mt-0.5"},a.description)');
    add('A.createElement("label",{htmlFor:a,className:"ml-2 text-sm select-none cursor-pointer"},b.title||"Enabled")', 'A.createElement("label",{"data-ag-localization-skip":"",htmlFor:a,className:"ml-2 text-sm select-none cursor-pointer"},b.title||"已启用")');
    add('A.createElement("option",{key:f.value,value:f.value},f.title)', 'A.createElement("option",{"data-ag-localization-skip":"",key:f.value,value:f.value},f.title)');
    add('A.createElement("label",{htmlFor:`${a}-${g.value}`,className:"ml-2 text-sm select-none cursor-pointer"},g.title)', 'A.createElement("label",{"data-ag-localization-skip":"",htmlFor:`${a}-${g.value}`,className:"ml-2 text-sm select-none cursor-pointer"},g.title)');
    for (const chunk of [
        'checked:c,onChange:f=>d(f.target.checked),placeholder:b.title||a',
        'f===""?d(void 0):d(Number(f))},placeholder:b.title||a',
        'value:c,onChange:g=>d(g.target.value),placeholder:b.title||a',
    ]) add(chunk, chunk.replace('placeholder:', '"data-ag-localization-skip":"",placeholder:'));
    leaf('A.createElement("p",{className:"text-red-500 text-xs pl-1"},f)');
    add('m[u]="This field is required"', 'm[u]="此字段为必填项"');
    for (const [before, after] of [
        ['Minimum length is ${v.minLength}', '最小长度为 ${v.minLength}'], ['Maximum length is ${v.maxLength}', '最大长度为 ${v.maxLength}'],
        ['Input must match ${v.pattern}', '输入必须匹配 ${v.pattern}'], ['Minimum value is ${v.minimum}', '最小值为 ${v.minimum}'],
        ['Maximum value is ${v.maximum}', '最大值为 ${v.maximum}'], ['Select at least ${v.minItems} items', '至少选择 ${v.minItems} 项'],
        ['Select at most ${v.maxItems} items', '最多选择 ${v.maxItems} 项'],
    ]) add('m[u]=`' + before + '`', 'm[u]=`' + after + '`');
    return changes;
}

module.exports = { getToolCardPayloadReplacements };
