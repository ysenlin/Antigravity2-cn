const fs = require('node:fs');
const path = require('node:path');
const { loadDictionary } = require('./dictionary');
const { createRuntimeLabelTranslator } = require('./runtime-labels');
const { translateCompositeErrorText } = require('./composite-errors');
const { modelBadgeLabels } = require('./static-ui-labels');

function getDefaultCatalog() {
    try { return require('./frontend-rules-2390.json').catalogDisplay; } catch {}
    try { return require('./frontend-rules-2380.json').catalogDisplay; } catch {}
    try { return require('./frontend-rules-2370.json').catalogDisplay; } catch {}
    return { items: [], groups: [] };
}

function buildFrontendTextSource(catalog = getDefaultCatalog() ?? { items: [], groups: [] }, version) {
    const dictionary = loadDictionary();
    // Keep frozen helper and output hashes for bundles predating the service message catalog.
    if (['2.37.0', '2.38.0', '2.39.0', '2.40.0'].includes(version)) {
        for (const key of Object.keys(require('../dicts/page_settings.09-service-messages.json'))) delete dictionary[key];
    }
    const read = name => fs.readFileSync(path.join(__dirname, 'renderer', name), 'utf8').replace(/\r\n/g, '\n');
    const files = ['time.js', 'task-status.js', 'text-context.js', 'settings.js', 'task-activity.js', 'labels.js',
        'dynamic-quota-settings.js', 'dynamic-counts-time.js', 'dynamic-activity-errors.js', 'dynamic-announcements.js', 'attributes.js'];
    const runtime = `${createRuntimeLabelTranslator.toString().replace(/\r?\n/g, '\r\n')}\nconst runtimeLabels=createRuntimeLabelTranslator(Object.fromEntries(map));\nconst {isPureCountDetails,translateCountDetails}=runtimeLabels;`;
    const dispatcher = read('translate-node.js').split('    let localizationTraversalVisited')[0];
    const catalogHasGroupIds = catalog.groups.some(group => typeof group.id === 'string');
    const allowPartialGroupMatch = catalog.allowPartialGroupMatch === true;
    const groupMatch = catalogHasGroupIds
        ? 'x.id===group.id&&x.displayName===group.displayName&&(x.description===group.description||x.descriptionVariants?.includes(group.description))'
        : 'x.displayName===group.displayName&&x.description===group.description';
    const groupTranslation = catalogHasGroupIds
        ? '(field==="displayName"?row.translatedName:row.description===group.description?row.translatedDescription:__agFrontendText2290(group.description))'
        : 'row[field==="displayName"?"translatedName":"translatedDescription"]';
    const groupItemsCheck = allowPartialGroupMatch
        ? ''
        : '&&Array.isArray(group.items)&&group.items.length>0&&group.items.every(known)';
    const category = catalogHasGroupIds
        ? ',category:(id,label)=>data.groups.find(x=>x.id===id&&x.displayName===label)?.translatedName??label'
        : '';
    const remoteDescription = catalog.remoteItems?.length
        ? ',remoteDescription:item=>data.remoteItems.find(x=>x.pluginId===item.pluginId&&x.displayName===item.displayName&&x.description===item.description)?.translatedDescription??item.description'
        : '';
    return '\'use strict\';\nconst __agFrontendModelBadgeLabels2290=Object.freeze(' + JSON.stringify(modelBadgeLabels) + ');\nconst __agFrontendText2290=(()=>{\n'
        + `const map=new Map(Object.entries(${JSON.stringify(dictionary)})),lowerMap=new Map();\n`
        + `const announcementKeys=new Set(${JSON.stringify(Object.keys(require('../dicts/common.12-transitional-notices.json')))});\n`
        + 'for(const [k,v]of map)if(k.length>3)lowerMap.set(k.toLowerCase(),v);\n'
        + 'const translatedValues=new WeakMap(),longEntries=[...map].sort((a,b)=>b[0].length-a[0].length),modelBadgeLabels=__agFrontendModelBadgeLabels2290;\n'
        + 'function norm(s){return s?s.replace(/\\s+/g," ").replace(/[‘’]/g,"\'").replace(/[“”]/g,\'"\').trim():""}\n'
        + translateCompositeErrorText.toString().replace(/\r?\n/g, '\r\n') + '\n'
        + files.map(read).join('\n').replace('RUNTIME_LABELS_PLACEHOLDER', () => runtime)
        + '\n' + dispatcher
        + '\nconst translate=value=>{if(typeof value!=="string")return value;const t=norm(value);if(map.has(t))return map.get(t);if(lowerMap.has(t.toLowerCase()))return lowerMap.get(t.toLowerCase());const wait=value.match(/^Waiting for command completion \\(up to (\\d+) seconds\\)$/);if(wait)return "正在等待命令完成（最多 "+wait[1]+" 秒）";const dynamic=translateDynamicText(t,value);return dynamic===null?translateAttributeValue(value):dynamic===t?value:dynamic};\n'
        // Action labels can start with a task verb. Never rewrite a custom label as a task summary.
        + (version === '2.42.0' ? 'translate.serviceLabel=value=>map.get(value)??value;\n' : '')
        + 'translate.scheduleClock=translateScheduleClock;\n'
        + 'translate.onboardingGreeting=value=>translatePersonaGreeting(value)??value;\n'
        + 'translate.modelLabel=translateModelLevelLabel;\n'
        + 'translate.questionCount=value=>typeof value==="string"?value.replace(/^(\\d+) questions?$/i,"$1 个问题"):value;\n'
        + 'translate.announcement=value=>{if(typeof value!=="string")return value;const t=norm(value);if(announcementKeys.has(t))return map.get(t);const result=translateAnnouncementRules(t);return result===null||result===t?value:result};\n'
        + 'translate.quota=value=>{if(typeof value!=="string")return value;const t=norm(value);if(!/^(?:You have (?:used some of your|hit your) (?:weekly|5-hour) limit,|Your (?:plan\'s )?baseline quota will refresh (?:on|in) |You need (?:at least \\d+|more) AI Credits to send messages\\.|To continue using this model now, enable AI Credit overages(?:\\.|$))/i.test(t))return value;const result=translateQuotaSettingsRules(t,value);return result===null||result===t?value:result};\n'
        + 'const quotaLabels=new Map(["Gemini Models","Claude and GPT models","Weekly Limit Remaining","Five Hour Limit Remaining","Weekly Limit","Five Hour Limit","Models within this group:","Models within this group","You can upgrade to a Google AI Ultra plan to receive higher rate limits.","You can upgrade to the Google AI Ultra plan to receive the highest rate limits."].map(k=>[k,map.get(k)||k]));'
        + 'translate.quotaLabel=value=>{if(typeof value!=="string")return value;if(quotaLabels.has(value))return quotaLabels.get(value);const t=norm(value);if(quotaLabels.has(t))return quotaLabels.get(t);if(!t||!/\\s/.test(t))return value;if(/(?:Weekly Limit Remaining|Weekly Limit|(?:5-Hour|Five Hour) Limit Remaining|(?:5-Hour|Five Hour) Limit|Limit Remaining)$/i.test(t)){if(map.has(t))return map.get(t);}let m;if((m=t.match(/^(.+?)\\s+Weekly Limit Remaining$/i)))return m[1]+" 每周限额剩余";if((m=t.match(/^(.+?)\\s+Weekly Limit$/i)))return m[1]+" 每周限额";if((m=t.match(/^(?:(.+?)\\s+)?(?:5-Hour|Five Hour)\\s+Limit Remaining$/i)))return (m[1]?m[1]+" ":"")+"5 小时限额剩余";if((m=t.match(/^(?:(.+?)\\s+)?(?:5-Hour|Five Hour)\\s+Limit$/i)))return (m[1]?m[1]+" ":"")+"5 小时限额";if((m=t.match(/^(?:(.+?)\\s+)?Limit Remaining$/i)))return (m[1]?m[1]+" ":"")+"限额剩余";return value;};return translate;\n})();\n'
        + 'const __agFrontendCatalog2290=(()=>{const data=' + JSON.stringify(catalog) + ';const items=new Map(data.items.map(x=>[x.id,x]));function known(item){const row=item&&items.get(item.id);return row&&item.kind?.case==="plugin"&&row.marketplace===item.marketplace&&row.displayName===item.displayName&&(row.description===item.description||row.descriptionVariants?.includes(item.description))?row:null}return {description:(item,text)=>{if(typeof text!=="string")return text;const row=known(item);if(row&&text.trim()===item.description)return row.description===item.description?row.translatedDescription:__agFrontendText2290(item.description);if(item&&(item.name==="swarm"||item.pluginId==="swarm"||item.id==="swarm")&&item.displayName==="Swarm"&&text.trim()==="Unlock the power of agent swarms.")return __agFrontendText2290(text);return text},group:(group,field)=>{const row=data.groups.find(x=>' + groupMatch + ');return row' + groupItemsCheck + '?' + groupTranslation + ':group[field]}' + category + remoteDescription + '}})();\n';
}

module.exports = { buildFrontendTextSource };
