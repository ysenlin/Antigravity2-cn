// These are display expressions in the hash-locked Windows frontend, evaluated at installation.
function getBrowserToolCardReplacements() {
    const changes = [];
    function content(before, after, space = '') {
        const prefix = '(wZ,' + space + '{';
        changes.push([prefix + 'content:' + before + '})', prefix + '__agToolCard:1,content:' + after + '})']);
    }
    for (const [test, running, done, zhRunning, zhDone, space] of [
        ['b','Selecting Option in Browser','Selected Option in Browser','正在浏览器中选择选项','已在浏览器中选择选项','\n'],
        ['a','Scrolling up in Browser','Scrolled up in Browser','正在浏览器中向上滚动','已在浏览器中向上滚动'],
        ['a','Resizing Browser window','Resized Browser window','正在调整浏览器窗口大小','已调整浏览器窗口大小','\n'],
        ['b','Dragging in Browser','Dragged in Browser','正在浏览器中拖动','已在浏览器中拖动'],
        ['b','Reading Browser Page in Browser','Read Browser Page in Browser','正在读取浏览器页面','已读取浏览器页面'],
        ['b','Retrieving Browser Pages','Retrieved Browser Pages','正在获取浏览器页面','已获取浏览器页面'],
        ['b','Retrieving Console Logs from Browser','Retrieved Console Logs from Browser','正在获取浏览器控制台日志','已获取浏览器控制台日志'],
    ]) {
        const condition = 'QY(' + test + ')?';
        content(condition + JSON.stringify(running) + ':' + JSON.stringify(done),
            condition + JSON.stringify(zhRunning) + ':' + JSON.stringify(zhDone), space);
    }
    content(`(QY(b)?"Clicking":"Clicked")+' element "'+(a.description||"in Browser")+'"'`,
        `(QY(b)?"正在点击元素":"已点击元素")+'“'+(a.description||"浏览器内元素")+'”'`, '\n');
    // An explanation is supplied by the tool. Preserve upstream tense handling and translate only its absent-value fallback.
    content('f?g?f.replace(/^Captured/,"Capturing"):f:g?"Taking Screenshot":\n"Took Screenshot"',
        'f?g?f.replace(/^Captured/,"Capturing"):f:g?"正在截取屏幕":"已截取屏幕"');
    content('d?f?d.replace(/^Clicked/,\n"Clicking"):d:f?"Clicking in Browser":"Clicked in Browser"',
        'd?f?d.replace(/^Clicked/,\n"Clicking"):d:f?"正在浏览器中点击":"已在浏览器中点击"');
    content('"Mouse button released"', '"已松开鼠标按键"');
    content('"Mouse button pressed"', '"已按下鼠标按键"');
    const keyText = 'QY(b)?`Typing \'${a.text}\' in Browser`:`Typed \'${a.text}\' in Browser`';
    changes.push([keyText, 'QY(b)?`正在浏览器中输入“${a.text}”`:`已在浏览器中输入“${a.text}”`']);
    changes.push(['f=QY(b)?"Pressing":"Pressed",d=wMb', 'f=QY(b)?"正在浏览器中按下":"已在浏览器中按下",d=wMb']);
    changes.push(['f+" "+d.join("+")+" in Browser",node:A.createElement(A.Fragment,null,f," ",xMb(d)," in Browser")',
        'f+" "+d.join("+"),node:A.createElement(A.Fragment,null,f," ",xMb(d))']);
    changes.push(['f={text:QY(b)?"Simulating Key Press in Browser":"Simulated Key Press in Browser"}',
        'f={text:QY(b)?"正在浏览器中模拟按键":"已在浏览器中模拟按键"}']);
    content('f.node?A.createElement("span",{title:f.text,className:"truncate"},f.node):f.text',
        'f.node?A.createElement("span",{"data-ag-localization-skip":"",title:f.text,className:"truncate"},f.node):f.text');
    changes.push(['d.push(`${c}px horizontally`);a!==0&&d.push(`${a}px vertically`)',
        'd.push(`水平 ${c}px`);a!==0&&d.push(`垂直 ${a}px`)']);
    for (const amount of ['"0px"', 'd.join(",")']) {
        const before = '(wZ,{prefix:"Scrolled",content:A.createElement("span",{className:"font-medium"},' + amount + ')})';
        changes.push([before, before.replace('prefix:"Scrolled"', '__agToolCard:1,__agPrefix:1,prefix:"已滚动"')]);
    }
    for (const [running, done, zhRunning, zhDone, space] of [
        ['Extracting DOM elements','Extracted DOM elements','正在提取 DOM 元素','已提取 DOM 元素',''],
        ['Fetching network requests','Fetched network requests','正在获取网络请求列表','已获取网络请求列表','\n'],
        ['Fetching network request','Fetched network request','正在获取网络请求详情','已获取网络请求详情',''],
    ]) {
        const head = 'A.createElement("span",' + space + 'null,QY(b)?';
        changes.push([head + JSON.stringify(running) + ':' + JSON.stringify(done) + ')',
            head + JSON.stringify(zhRunning) + ':' + JSON.stringify(zhDone) + ')']);
    }
    for (const [en, zh, space] of [
        ['Open extracted DOM in editor','在编辑器中打开提取的 DOM','\n'],
        ['View network requests','查看网络请求列表',''], ['View network request','查看网络请求详情',''],
    ]) {
        const tooltip = 'className:"max-w-[45vw] whitespace-normal break-words"},' + space;
        changes.push([tooltip + JSON.stringify(en), tooltip + JSON.stringify(zh)]);
    }
    // External page metadata can equal a translated label such as "Run".
    for (const [css, value] of [
        ['min-w-0 truncate whitespace-nowrap', 'a.pageTitle||a.url'],
        ['min-w-0 flex-1 overflow-hidden truncate whitespace-nowrap text-right text-xs text-secondary-foreground', 'a.url'],
    ]) {
        const leaf = 'A.createElement("span",{className:' + JSON.stringify(css) + '},' + value + ')';
        changes.push([leaf, leaf.replace('{className:', '{"data-ag-localization-skip":"",className:')]);
    }
    for (const [before, after] of [
        ['title:"Mention Page",Icon:t=>', 'title:"引用页面",Icon:t=>'],
        ['title:"Capture Screenshot",Icon:t=>', 'title:"截取屏幕",Icon:t=>'],
        ['title:"Capture Console Logs",Icon:t=>', 'title:"获取控制台日志",Icon:t=>'],
        ['"select-none text-muted-foreground"},"Page contents"', '"select-none text-muted-foreground"},"页面内容"'],
        ['"text-muted-foreground"},"Fetched network requests for page."', '"text-muted-foreground"},"已获取此页面的网络请求列表。"'],
        ['"text-muted-foreground"},"Fetched network request for page."', '"text-muted-foreground"},"已获取此页面的网络请求详情。"'],
        ['"px-1 text-xs font-medium text-secondary-foreground"},"No browser pages open"', '"px-1 text-xs font-medium text-secondary-foreground"},"没有打开的浏览器页面"'],
        ['"Captured DOM tree for ",A.createElement("code",null,a.pageId),"."', '"已捕获页面 ",A.createElement("code",null,a.pageId)," 的 DOM 树。"'],
        ['?"Auto-Captured":a.userRejected?"Manually Rejected":"Manually Captured"', '?"已自动截取":a.userRejected?"已手动拒绝":"已手动截取"'],
    ]) changes.push([before, after]);
    return changes;
}

module.exports = { getBrowserToolCardReplacements };
