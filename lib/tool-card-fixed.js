// Frozen UI expressions only. Runtime values in these expressions remain untouched.
function getFixedToolCardReplacements() {
    const changes = [];
    const add = (before, after) => changes.push([before, after]);
    const fixed = (before, labels, control = true) => {
        let after = before;
        for (const [en, zh] of Object.entries(labels)) after = after.replaceAll(JSON.stringify(en), JSON.stringify(zh));
        if (control) after = after.replace('(wZ,{', '(wZ,{__agToolCard:1,__agPrefix:1,').replace('(wZ,\n{', '(wZ,\n{__agToolCard:1,__agPrefix:1,');
        add(before, after);
    };
    const analysis = { Analyzing: '正在分析', Analyzed: '已分析' };
    fixed('(wZ,{prefix:k?"Testing":m?"Test failed":"Tested",content:A.createElement("span",{className:"truncate",title:n.join(", ")},q)}', { Testing: '正在测试', 'Test failed': '测试失败', Tested: '已测试' });
    changes.at(-1)[1] = changes.at(-1)[1].replace('{className:"truncate",title:', '{"data-ag-localization-skip":"",className:"truncate",title:');
    fixed('(wZ,{content:"Unknown edit"}', { 'Unknown edit': '未知编辑' });
    fixed('(wZ,{content:"Unknown file edit"}', { 'Unknown file edit': '未知文件编辑' });
    fixed('(wZ,{prefix:"Analyzed",content:k}', analysis);
    fixed('(wZ,{prefix:r?"Analyzing":"Analyzed",content:`cl/${m}`}', analysis);
    fixed('(wZ,{prefix:l?"Analyzing":"Analyzed",content:A.createElement("span",{className:"truncate",title:d.join(", ")},d.join(", "))}', analysis);
    // Keep URI text and its tooltip together in the leaf payload span.
    const uri = changes.at(-1);
    uri[1] = uri[1].replace('{className:"truncate",title:', '{"data-ag-localization-skip":"",className:"truncate",title:');
    fixed('(wZ,{prefix:h?"Build Cleaner completed for":"Build Cleaner is running on",content:A.createElement("span",{className:"truncate"},l.join(", "))}', {
        'Build Cleaner completed for': 'Build Cleaner 已完成', 'Build Cleaner is running on': 'Build Cleaner 正在运行于',
    });
    changes.at(-1)[1] = changes.at(-1)[1].replace('{className:"truncate"}', '{"data-ag-localization-skip":"",className:"truncate"}');
    fixed('(wZ,{prefix:n?"Searching Moma for":"Searched Moma for",content:`"${d}"`}', { 'Searching Moma for': '正在 Moma 中搜索', 'Searched Moma for': '已在 Moma 中搜索' });
    fixed('(wZ,{prefix:b?"Searching Moma for":"Searched Moma for",\ncontent:A.createElement("span",null,\'"\',c,\'"\')}', { 'Searching Moma for': '正在 Moma 中搜索', 'Searched Moma for': '已在 Moma 中搜索' });
    changes.at(-1)[1] = changes.at(-1)[1].replace('("span",null,', '("span",{"data-ag-localization-skip":""},');
    fixed('(wZ,{prefix:r?"Retrieving findings for":"Retrieved findings for",content:`cl/${m}`}', { 'Retrieving findings for': '正在获取问题发现', 'Retrieved findings for': '已获取问题发现' });
    fixed('(wZ,{prefix:k?"Analyzing":"Analyzed",content:A.createElement(uE,', analysis);
    fixed('(wZ,\n{content:c?.toolSummary||(k?"Analyzing Task Log":"Analyzed Task Log")}', { 'Analyzing Task Log': '正在分析任务日志', 'Analyzed Task Log': '已分析任务日志' });
    fixed('(wZ,{prefix:w,content:A.createElement(A.Fragment,null,A.createElement(uE,', {});
    fixed('(wZ,{prefix:b,content:A.createElement(uE,{fileUri:g})}', {});
    for (const suffix of ['notebook', 'notebook cells']) {
        const before = '(wZ,{prefix:`${c?"Failed to execute":b?"Executing":"Executed"} ' + suffix + '`,content:';
        add(before, '(wZ,{__agToolCard:1,__agPrefix:1,prefix:(c?"执行失败":b?"正在执行":"已执行")+' + JSON.stringify(suffix === 'notebook' ? '笔记本' : '笔记本单元格') + ',content:');
    }
    fixed('(wZ,{prefix:QY(a)?"Editing":g?"Failed to edit":"Edited",content:b?A.createElement(uE,{fileUri:b}):"Unknown Notebook"}', {
        Editing: '正在编辑', 'Failed to edit': '编辑失败', Edited: '已编辑', 'Unknown Notebook': '未知笔记本',
    });
    fixed('(wZ,{prefix:a===J.CortexStepStatus.ERROR?"Failed to read":\nb?"Reading":"Read",content:g?A.createElement(uE,{fileUri:g}):"Notebook"}', {
        'Failed to read': '读取失败', Reading: '正在读取', Read: '已读取', Notebook: '笔记本',
    });
    for (const variable of ['d', 'f']) {
        const chunk = 'content:' + variable + '?A.createElement(uE,{fileUri:' + variable + '}):A.createElement("span",null,"Unknown Notebook")';
        add(chunk, chunk.replace('("span",null,"Unknown Notebook")', '("span",{"data-ag-localization-skip":""},"未知笔记本")'));
    }
    const action = String.raw`switch(t){case "command":case "sed":w=u?"Editing":v?"Canceled edit to":"Edited";break;case "createFile":w=b.actionSpec?.spec.value?.overwrite?u?"Editing":v?"Canceled edit to":"Edited":u?
"Creating":v?"Canceled creation of":"Created";break;case "deleteFile":w=u?"Deleting":v?"Canceled deletion of":"Deleted"}`;
    const actionLabels = { Editing: '正在编辑', 'Canceled edit to': '已取消编辑', Edited: '已编辑', Creating: '正在创建', 'Canceled creation of': '已取消创建', Created: '已创建', Deleting: '正在删除', 'Canceled deletion of': '已取消删除', Deleted: '已删除' };
    fixed(action, actionLabels, false);
    const bookmark = String.raw`SMb=(a,b,c)=>{if(!a)return"";var d=QY(b);b=b===J.CortexStepStatus.CANCELED;c=!!c&&FB(c);switch(a.spec.case){case "command":case "sed":return c?d?"Bookmarking":b?"Canceled bookmark of":"Bookmarked":d?"Editing":b?"Canceled edit to":"Edited";case "createFile":return c?d?"Bookmarking":b?"Canceled bookmark of":"Bookmarked":a.spec.value?.overwrite?d?"Editing":b?"Canceled edit to":"Edited":d?"Creating":b?"Canceled creation of":"Created";case "deleteFile":return c?d?"Removing bookmark":b?"Canceled removal of bookmark":
"Removed bookmark":d?"Deleting":b?"Canceled deletion of":"Deleted";default:return""}}`;
    fixed(bookmark, { ...actionLabels, Bookmarking: '正在添加书签', 'Canceled bookmark of': '已取消添加书签', Bookmarked: '已添加书签', 'Removing bookmark': '正在移除书签', 'Canceled removal of bookmark': '已取消移除书签', 'Removed bookmark': '已移除书签' }, false);
    const send = String.raw`var f=a.terminate?"termination request":"input";f=a.userRejected?` + '`Rejected sending ${f} to command`:b===J.CortexStepStatus.DONE?`Sent ${f} to command`:b===J.CortexStepStatus.WAITING?`Suggested sending ${f} to command`:b===J.CortexStepStatus.ERROR?`Error sending ${f} to command`:\n`Sending ${f} to command`';
    add(send, 'var f=a.terminate?"终止请求":"输入";f=a.userRejected?`已拒绝向命令发送${f}`:b===J.CortexStepStatus.DONE?`已向命令发送${f}`:b===J.CortexStepStatus.WAITING?`建议向命令发送${f}`:b===J.CortexStepStatus.ERROR?`向命令发送${f}时出错`:\n`正在向命令发送${f}`');
    fixed('(wZ,{content:f}),loading:QY(b),status:b,errorView:', {});
    const ask = '(wZ,{prefix:a?"Asking":"Asked",content:`${g.length} question${g.length===1?"":"s"}`}';
    add(ask, '(wZ,{__agToolCard:1,__agPrefix:1,prefix:a?"正在询问":"已询问",content:`${g.length} 个问题`}');
    const image = String.raw`d=QY(b)?` + '`Generating with ${g} \\ud83c\\udf4c`:\n' + 'd?`Generated with ${g} \\ud83c\\udf4c`:`Generate with ${g} \\ud83c\\udf4c`';
    add(image, image.replace('Generating with ', '正在使用 ').replace('Generated with ', '已使用 ').replace('Generate with ', '使用 ').replaceAll(' \\ud83c', ' 生成 \\ud83c'));
    fixed('(wZ,{prefix:f?A.createElement("span",{className:"text-xs bg-secondary rounded px-1 py-px"},"New"):void 0,content:d}', { New: '新' });
    fixed('(wZ,{prefix:A.createElement(A.Fragment,\nnull,"Inspected commit"," ",A.createElement("span",{className:"font-mono"},a.commitHash.substring(0,7))),content:a.commitMessage}', { 'Inspected commit': '已检查提交' });
    fixed('(wZ,{prefix:A.createElement("span",{className:"text-xs bg-secondary rounded px-1 py-px shrink-0"},"Preview"),content:l}', { Preview: '预览' });
    const checkpoint = String.raw`(wZ,
{content:` + '`${d!==void 0&&d!==null?`Checkpoint #${d}`:"Checkpoint"}${a.includedStepIndexStart!==void 0&&a.includedStepIndexEnd!==void 0&&a.includedStepIndexEnd>a.includedStepIndexStart?` (Steps ${a.includedStepIndexStart}\\u2013${a.includedStepIndexEnd-1})`:""}${a.intentOnly?" (Intent Only)":""}`';
    add(checkpoint, checkpoint.replace('{content:', '{__agToolCard:1,content:').replaceAll('Checkpoint', '检查点').replace('Steps ', '步骤 ').replace('Intent Only', '仅意图'));
    add('"Waiting for user input",\nA.createElement(PKb,null)', '"等待用户输入",\nA.createElement(PKb,null)');
    add('A.createElement("span",null,g?"Starting":"Started"),\na.length===1?a[0]:A.createElement("span",null,a.length," subagents")', 'A.createElement("span",{"data-ag-localization-skip":""},g?"正在启动":"已启动"),\na.length===1?a[0]:A.createElement("span",{"data-ag-localization-skip":""},a.length," 个子智能体")');
    add('"Read resource: "),A.createElement("span",{className:"truncate"},a.uri)', '"读取资源："),A.createElement("span",{"data-ag-localization-skip":"",className:"truncate"},a.uri)');
    add('"List resources: "),A.createElement("span",null,a.serverName)', '"资源列表："),A.createElement("span",{"data-ag-localization-skip":""},a.serverName)');
    add('A.createElement("span",null,d.length," ",d.length===1?"text resource":"text resources")', 'A.createElement("span",null,d.length," 个文本资源")');
    add('A.createElement("span",null,c.length," ",c.length===1?"image":"images")', 'A.createElement("span",null,c.length," 张图片")');
    add('className:"p-3 text-center text-gray-500"},"No resources available"', 'className:"p-3 text-center text-gray-500"},"暂无资源"');
    add('className:"px-2 py-1 text-secondary-foreground"},"No content available for this resource"', 'className:"px-2 py-1 text-secondary-foreground"},"此资源没有可用内容"');
    add('a.contents.length>0?"border-t border-border":"")},"Some non-image binary content was truncated."', 'a.contents.length>0?"border-t border-border":"")},"部分非图片二进制内容已被截断。"');
    add('c?"Show fewer resources":"Show all resources"', 'c?"收起资源":"显示全部资源"');
    add('h.name||h.uri||"Unnamed resource"', 'h.name||h.uri||"未命名资源"');
    add('A.createElement("span",{className:"shrink-0"},k),l&&A.createElement("span",{className:"truncate text-muted-foreground",\n"data-tooltip-id":h.uri},l),A.createElement(iA,{id:h.uri},l)', 'A.createElement("span",{"data-ag-localization-skip":"",className:"shrink-0"},k),l&&A.createElement("span",{"data-ag-localization-skip":"",className:"truncate text-muted-foreground",\n"data-tooltip-id":h.uri},l),A.createElement(iA,{id:h.uri},A.createElement("span",{"data-ag-localization-skip":""},l))');
    add('`${c?"Reading":"Read"} terminal:`),A.createElement("span",null,` ${a.name}`)', 'c?"正在读取终端：":"已读取终端："),A.createElement("span",{"data-ag-localization-skip":""},` ${a.name}`)');
    add('"Found references to"),A.createElement(uE,', '"已找到引用"),A.createElement(uE,');
    for (const [before, after] of [
        ['a.resources.length," result",a.resources.length===1?"":"s"', 'a.resources.length," 项结果"'],
        ['d.length," result",d.length===1?"":"s"," "', 'd.length," 项结果"," "'],
        ['n," ",n===1?"file":"files"," ","updated"', 'n," 个文件已更新"'],
        ['`${t}`," finding",t===1?"":"s"', '`${t}`," 项发现"'],
        ['`${m}`," result",m===1?"":"s"', '`${m}`," 项结果"'],
    ]) add(before, after);
    for (const head of ['onClick:m,className:"flex items-center gap-1 pl-1 text-sm font-normal"},', 'A.createElement("div",{className:"flex items-center gap-1 pl-1 text-sm"},', 'onClick:n,className:"flex items-center gap-1 pl-1 text-sm font-normal"},']) {
        add(head + '`${q}`," result",q===1?"":"s"', head + '`${q}`," 项结果"');
    }
    fixed('(wZ,{prefix:QY(a)?"Searching":"Searched",content:A.createElement(A.Fragment,null,k,A.createElement("span",\n{className:"text-secondary-foreground mx-1"},"for"),A.createElement("span",null,\'"\',b.query,\'"\'))}', { Searching: '正在搜索', Searched: '已搜索', for: '内容' });
    changes.at(-1)[1] = changes.at(-1)[1].replace('("span",null,\'"\',b.query', '("span",{"data-ag-localization-skip":""},\'"\',b.query');
    add('b.searchType===J.SearchWebType.IMAGE?"images":"web"', 'b.searchType===J.SearchWebType.IMAGE?"图片":"网页"');
    add('rel:"noreferrer",className:"underline"},b.domain)', 'rel:"noreferrer","data-ag-localization-skip":"",className:"underline"},b.domain)');
    add('"Web search prioritized results from ",b.domain,". The LLM decided that this would yield the best results. If this is not desired, you can simply tell the agent to search without a domain filter."', '"网页搜索优先使用以下域名的结果：",A.createElement("span",{"data-ag-localization-skip":""},b.domain),"。模型认为这样能获得最佳结果。如不符合预期，请告诉智能体不要使用域名筛选。"');
    fixed('(wZ,{prefix:QY(a)?"Analyzing content":"Analyzed content",content:', { 'Analyzing content': '正在分析内容', 'Analyzed content': '已分析内容' });
    add('k=g.length>1?`${g.length} chunks`:g[0]', 'k=g.length>1?`${g.length} 个分块`:g[0]');
    add('A.createElement("span",null,k||l||`Chunk ${b.position}`)', 'A.createElement("span",{"data-ag-localization-skip":""},k||l||`分块 ${b.position}`)');
    add('l&&A.createElement("p",null,"Page title: ",l)', 'l&&A.createElement("p",null,"页面标题：",A.createElement("span",{"data-ag-localization-skip":""},l))');
    add('"A chunk is a section of the page. Long pages are chunked so that only the sections that are relevant to your query are read."', '"分块是页面的一个部分。长页面会被分块，以便仅读取与查询相关的部分。"');
    add('"In this case, ",\ng.length," chunks were collapsed into one. Chunks included in this read:"', '"此次将 ",\ng.length," 个分块合并为一个。本次读取包含以下分块："');
    add('g.map(m=>A.createElement("li",{key:m},m))', 'g.map(m=>A.createElement("li",{key:m,"data-ag-localization-skip":""},m))');
    add('A.createElement("p",null,"Section header: ",k||`Chunk ${b.position}`)', 'A.createElement("p",null,"章节标题：",A.createElement("span",{"data-ag-localization-skip":""},k||`分块 ${b.position}`))');
    fixed('(wZ,{prefix:d?"Reading page":n>1?"Created outline":"Read page",content:', { 'Reading page': '正在读取页面', 'Created outline': '已创建大纲', 'Read page': '已读取页面' });
    add('A.createElement("span",{className:"text-secondary-foreground"},l)))),A.createElement(iA', 'A.createElement("span",{"data-ag-localization-skip":"",className:"text-secondary-foreground"},l)))),A.createElement(iA');
    add('A.createElement("b",null,m.title)', 'A.createElement("b",{"data-ag-localization-skip":""},m.title)');
    add('A.createElement("i",{className:"italic"},m.summary)', 'A.createElement("i",{"data-ag-localization-skip":"",className:"italic"},m.summary)');
    add('A.createElement("button",{className:"underline",onClick:q=>', 'A.createElement("button",{"data-ag-localization-skip":"",className:"underline",onClick:q=>');
    add('"Long pages like this one will be broken down into outlines and read as needed. Read more at our",\n" ",A.createElement("a",{href:g,className:"underline"},"docs"),"."):"Page was short enough to be read as a single document."', '"此类长页面会分成大纲并按需读取。更多信息请参阅",\n" ",A.createElement("a",{href:g,className:"underline"},"文档"),"。" ):"页面较短，已作为单个文档读取。"');
    add('title:"View Page"},"View Page"', 'title:"查看页面"},"查看页面"');
    // Expanded results: mark the native payload leaves, leaving links and controls active.
    add('{className:"text-nowrap inline-block max-w-[calc(100%-38px)] overflow-x-clip text-ellipsis text-secondary-foreground"},t.title)', '{"data-ag-localization-skip":"",className:"text-nowrap inline-block max-w-[calc(100%-38px)] overflow-x-clip text-ellipsis text-secondary-foreground"},t.title)');
    add('q.title?q.title:q.binaryContent?"Binary file":""', 'q.title?q.title:q.binaryContent?"二进制文件":""');
    add('{className:"text-nowrap inline-block max-w-[calc(100%-38px)] overflow-x-clip text-ellipsis text-secondary-foreground"},r.title)', '{"data-ag-localization-skip":"",className:"text-nowrap inline-block max-w-[calc(100%-38px)] overflow-x-clip text-ellipsis text-secondary-foreground"},r.title)');
    add('{className:"text-nowrap inline-block max-w-[calc(100%-38px)] overflow-x-clip text-ellipsis text-secondary-foreground"},t)', '{"data-ag-localization-skip":"",className:"text-nowrap inline-block max-w-[calc(100%-38px)] overflow-x-clip text-ellipsis text-secondary-foreground"},t)');
    add('{className:"truncate text-secondary-foreground min-w-0"},v.category)', '{"data-ag-localization-skip":"",className:"truncate text-secondary-foreground min-w-0"},v.category)');
    add('className:"text-nowrap flex-shrink-0"},"Actionable"', 'className:"text-nowrap flex-shrink-0"},"可采取行动"');
    add('{className:"text-nowrap inline-block max-w-full overflow-x-clip text-ellipsis text-secondary-foreground","data-tooltip-id":w},v)', '{"data-ag-localization-skip":"",className:"text-nowrap inline-block max-w-full overflow-x-clip text-ellipsis text-secondary-foreground","data-tooltip-id":w},v)');
    add('{className:"max-w-md break-all"},v)', '{"data-ag-localization-skip":"",className:"max-w-md break-all"},v)');
    add('{className:"text-nowrap inline-block max-w-full overflow-x-clip text-ellipsis text-secondary-foreground"},r)', '{"data-ag-localization-skip":"",className:"text-nowrap inline-block max-w-full overflow-x-clip text-ellipsis text-secondary-foreground"},r)');
    add('{className:"text-sm whitespace-pre-wrap"},a.task)', '{"data-ag-localization-skip":"",className:"text-sm whitespace-pre-wrap"},a.task)');
    for (const [field, space] of [['userIntent', ''], ['sessionSummary', '\n'], ['codeChangeSummary', '']]) {
        const before = 'A.createElement("div",{className:"text-sm"},A.createElement(c,' + space + 'null,a.' + field + '))';
        add(before, before.replace('{className:', '{"data-ag-localization-skip":"",className:'));
    }
    // The official markdown header's own UI remains localized inside raw checkpoint wrappers.
    for (const [before, after] of [
        ['"aria-label":h?"Copied":"Copy code","data-tooltip-id":n', '"aria-label":h?"已复制":"复制代码","data-tooltip-id":n'],
        ['A.createElement(iA,{id:n,place:"top"},h?"Copied":"Copy code")', 'A.createElement(iA,{id:n,place:"top"},h?"已复制":"复制代码")'],
        ['"aria-label":"Markdown view mode","data-testid":"code-block-preview-toggle"', '"aria-label":"Markdown 显示模式","data-testid":"code-block-preview-toggle"'],
        ['"data-testid":"code-block-preview-button"},"Preview"', '"data-testid":"code-block-preview-button"},"预览"'],
        ['"data-testid":"code-block-raw-button"},"Raw"', '"data-testid":"code-block-raw-button"},"原文"'],
        ['"aria-label":"Insert in terminal","data-tooltip-id":l', '"aria-label":"插入终端","data-tooltip-id":l'],
        ['A.createElement(iA,{id:l,place:"top"},"Insert in Terminal")', 'A.createElement(iA,{id:l,place:"top"},"插入终端")'],
        ['"aria-label":"At mention code block","data-tooltip-id":m', '"aria-label":"引用代码块","data-tooltip-id":m'],
        ['A.createElement(iA,{id:m,place:"top"},"At Mention Code Block")', 'A.createElement(iA,{id:m,place:"top"},"引用代码块")'],
    ]) add(before, after);
    return changes;
}

module.exports = { getFixedToolCardReplacements };
