const fs = require('node:fs');
const path = require('node:path');
const { createRuntimeLabelTranslator } = require('./runtime-labels');
const { systemNotificationLabels } = require('./tool-card-labels');

// Frozen official 2.29.0 functions: only UI-computed labels change, never step metadata.
const activity = "function vhc(a,b){var c=Kf(a),d=M_({toolAction:c.metadata?.toolAction,toolSummary:c.metadata?.toolSummary,isRunning:!0});if(d&&!yg(d))return d;(c=uhc(a,c))==null&&(c=iU(a)&&mU(a)!==\"terminal\"?Ag(xg(a))||void 0:void 0);if(c)return c;switch(mU(a)){case \"terminal\":return\"Running command\";case \"edit\":return`Editing ${gDb([a],b)}`;default:return\"Exploring\"}}\nfunction whc({steps:a,isRunning:b,artifactsDir:c}){var d=a.filter(g=>!nU(g)&&!g.error);if(b)return b=[...d].reverse().find(iU),a=a[a.length-1],b||!a||a.error||If(a)!==\"plannerResponse\"?(d=b??d[d.length-1])?vhc(d,c):\"Working\":\"Thinking\";b=d.filter(g=>mU(g)===\"other\");a=d.filter(g=>mU(g)===\"terminal\");var f=d.filter(g=>mU(g)===\"edit\");d=[];b.length>0&&(b=gDb(b,c),d.push(b?`Explored ${b}`:\"Explored\"));a.length>0&&d.push(`${d.length===0?\"Ran\":\"ran\"} ${a.length===1?\"command\":\"commands\"}`);f.length>0&&\n(c=gDb(f,c),d.push(`${d.length===0?\"Edited\":\"edited\"} ${c}`));return d.length>0?d.join(\", \"):\"Done\"}";

function getActivityHeader2290Replacements() {
    const timeSource = fs.readFileSync(path.join(__dirname, 'renderer/time.js'), 'utf8').replace(/\r\n/g, '\n');
    const timeEnd = timeSource.indexOf('    function translateTimerScheduleDescription(');
    if (!timeSource.startsWith('    function translateTimeSpan(') || timeEnd < 0) throw new Error('Shared activity time source changed');
    const time = timeSource.slice(0, timeEnd).trim().replace('translateTimeSpan', '__agActivity2290Time');
    // Preserve the frozen factory bytes across LF/CRLF checkouts.
    const helpers = `${time}\nconst __agActivity2290Labels=(${createRuntimeLabelTranslator.toString().replace(/\r?\n/g, '\r\n')})({});\n`
        + 'function __agActivity2290Worked(value){const time=__agActivity2290Time(value);return time===null?`Worked for ${value}`:"已工作 "+time}\n'
        + 'function __agActivity2290Raw(a){return typeof a==="string"?A.createElement("span",{"data-ag-localization-skip":"",title:a},a):a}\n'
        + 'function __agActivity2290Label(value){return value==="Explored"?"已探索":__agActivity2290Labels.translateLabel(value)??value}\n';
    const localized = activity
        .replace('return"Running command"', 'return"正在运行命令"')
        .replace('return`Editing ${gDb([a],b)}`', 'return __agActivity2290Label(`Editing ${gDb([a],b)}`)')
        .replace('return"Exploring"', 'return"正在探索"')
        .replace(':"Working":"Thinking"', ':"正在工作":"正在思考"')
        .replace('return d.length>0?d.join(", "):"Done"', 'return d.length>0?__agActivity2290Label(d.join(", ")):"完成"');
    return [
        [activity, helpers + localized],
        ['`Worked for ${Pv(a)}`', '__agActivity2290Worked(Pv(a))'],
        ['`Worked for ${Pv(l.lastModifiedAtMs-l.createdAtMs)}`', '__agActivity2290Worked(Pv(l.lastModifiedAtMs-l.createdAtMs))'],
        ['function LCb(a){return a.active?"Working":a.durationMs!==void 0&&a.durationMs>0?`Worked for ${Pv(a.durationMs)}`:"Worked"}',
            'function LCb(a){return a.active?"正在工作":a.durationMs!==void 0&&a.durationMs>0?__agActivity2290Worked(Pv(a.durationMs)):"已工作"}'],
        ['const Q6b=a=>{var b=a.renderInfo,c=a.eventType,d=a.message;a=K_(b);if(a!==void 0)return(b=b?.titlePrefix)?typeof a==="string"?`${b} ${a}`:A.createElement("span",{className:"inline-flex items-center gap-1"},b,a):a;',
            'const Q6b=a=>{var b=a.renderInfo,c=a.eventType,d=a.message;a=K_(b);'
            + 'if(c==="task_notification"&&!b?.titlePrefix&&!b?.titleParts?.length&&typeof a==="string"&&a.endsWith(" finished")&&a.slice(0,-9).trim())'
            + 'return __agActivity2290Raw(a.slice(0,-9)+" "+' + JSON.stringify(systemNotificationLabels.task.finished) + ');'
            + 'if(a!==void 0)return __agActivity2290Raw((b=b?.titlePrefix)?typeof a==="string"?`${b} ${a}`:A.createElement("span",{className:"inline-flex items-center gap-1"},__agActivity2290Raw(b),a):a);'],
    ];
}

module.exports = { getActivityHeader2290Replacements };
