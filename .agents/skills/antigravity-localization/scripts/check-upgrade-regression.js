#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { isDeepStrictEqual } = require('node:util');

const REPO_ROOT = path.resolve(__dirname, '../../../..');
const { readEmbeddedMainJs } = require(path.join(REPO_ROOT, 'lib/tool-card-archive'));
const { buildFrontendTextSource } = require(path.join(REPO_ROOT, 'lib/frontend-text'));

const sha256 = v => crypto.createHash('sha256').update(v).digest('hex');

function usage() {
    console.log(`用法:
  node .agents/skills/antigravity-localization/scripts/check-upgrade-regression.js \\
    --phase <start|end> --old-rules <旧规则.json> --new <新版language_server或main.js> \\
    [--old <旧版language_server或main.js>] [--new-rules <新版规则.json>] \\
    [--new-locale-en <en.json>] [--new-locale-zh <zh-CN.json>] \\
    [--old-locale-en <en.json>] [--old-locale-zh <zh-CN.json>] \\
    [--allow <豁免.json>] [--top <数量>] [--json]

说明:
  --phase start  查找旧规则归零、新增消费点、迁入官方语言表的候选，并自动拆分旧版 i18n.overrides（可退还官方 / 仍未译 / 保留修订 / 已删除）与新版新增未译 ID。
  --phase end    重放规则、检查语法和残余英文，并核验语言表分类、调用键及译文占位符。
  二进制输入自动读取官方语言表。使用解包后的 main.js 时可显式传入语言表。
  JSON 默认输出完整报告。--top 只限制明细数量，问题总数和退出码保持完整。`);
}

function parseArgs(argv) {
    const opts = { json: false };
    const values = new Map([
        ['--phase', 'phase'], ['--old', 'old'], ['--new', 'new'],
        ['--old-rules', 'oldRules'], ['--new-rules', 'newRules'], ['--allow', 'allow'],
        ['--old-locale-en', 'oldLocaleEn'], ['--old-locale-zh', 'oldLocaleZh'],
        ['--new-locale-en', 'newLocaleEn'], ['--new-locale-zh', 'newLocaleZh'],
        ['--top', 'top'],
    ]);
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--help' || arg === '-h') { opts.help = true; continue; }
        if (arg === '--json') { opts.json = true; continue; }
        const key = values.get(arg);
        if (key) {
            const value = argv[++i];
            if (!value || value.startsWith('--')) throw new Error(arg + ' 缺少参数');
            opts[key] = key === 'top' ? Number(value) : value;
            continue;
        }
        throw new Error(`未知参数: ${arg}`);
    }
    if (opts.top !== undefined && (!Number.isSafeInteger(opts.top) || opts.top < 1)) {
        throw new Error('--top 必须是正整数');
    }
    opts.top ??= opts.json ? Infinity : 30;
    return opts;
}

function loadFrontend(targetPath, enPath, zhPath) {
    const buf = fs.readFileSync(targetPath);
    const archive = path.extname(targetPath).toLowerCase() === '.js' ? null : readEmbeddedMainJs(buf);
    const locale = (name, explicitPath) => {
        const embedded = archive?.entries.find(entry => entry.name === 'i18n/' + name + '.json')?.bytes;
        if (!explicitPath) return embedded;
        const supplied = fs.readFileSync(explicitPath);
        if (archive && !embedded?.equals(supplied)) throw new Error('语言表与内嵌 ZIP 不匹配: ' + name);
        return supplied;
    };
    return {
        source: (archive ? archive.main.bytes : buf).toString('utf8'),
        en: locale('en', enPath),
        zh: locale('zh-CN', zhPath),
    };
}

function applyManifestBody({ source, zh }, manifest, label) {
    const hash = sha256(source);
    if (manifest.inputSha256 && hash !== manifest.inputSha256) {
        throw new Error(`${label} inputSha256 不匹配: 实际 ${hash}，期望 ${manifest.inputSha256}`);
    }
    const helper = buildFrontendTextSource(manifest.catalogDisplay, manifest.version);
    if (manifest.helperSha256 && sha256(helper) !== manifest.helperSha256) {
        throw new Error(`${label} helperSha256 不匹配`);
    }
    const chunks = [];
    const scanChunks = manifest.i18n ? [] : null;
    let cursor = 0;
    const rules = manifest.i18n
        ? require(path.join(REPO_ROOT, 'lib/frontend-source-2290')).materializeFrontendRules(manifest, zh)
        : manifest.rules;
    for (let index = 0; index < rules.length; index++) {
        const { start, before, after } = rules[index];
        if (!Number.isSafeInteger(start) || start < cursor || source.slice(start, start + before.length) !== before) {
            throw new Error(`${label} 规则偏移或原文失配: start=${start}`);
        }
        const unchanged = source.slice(cursor, start);
        chunks.push(unchanged, after);
        // Validate the exact installed output, but count only executable
        // consumers. The inlined locale table is audited by message ID.
        if (scanChunks) scanChunks.push(unchanged, manifest.rules[index].after);
        cursor = start + before.length;
    }
    const tail = source.slice(cursor);
    chunks.push(tail);
    if (scanChunks) scanChunks.push(tail);
    const body = chunks.join('');
    if (manifest.outputSha256 && sha256(helper + body) !== manifest.outputSha256) {
        throw new Error(`${label} outputSha256 不匹配`);
    }
    if (label === 'new') new vm.Script(helper + body, { filename: 'localized/main.js' });
    const context = vm.createContext({});
    new vm.Script(helper).runInContext(context);
    const translate = vm.runInContext('__agFrontendText2290', context);
    return { body: scanChunks ? scanChunks.join('') : body, translate };
}

// Quote-only minifier changes should not hide a display string. Keep escaped
// and interpolated expressions exact unless we can safely read their value.
function literalValue(token) {
    const quote = token[0];
    if (!['"', "'", String.fromCharCode(96)].includes(quote) || token.at(-1) !== quote) return null;
    const inner = token.slice(1, -1);
    return inner.includes(quote) || /[\\\r\n]|\$\{/.test(inner) ? null : inner;
}

function scanOccurrences(haystack, needle, translate) {
    const result = { count: 0, displayCount: 0, fields: {}, samples: [] };
    const literal = literalValue(needle);
    const rawTokens = literal === null ? [needle] : ['"', "'", String.fromCharCode(96)]
        .filter(quote => !literal.includes(quote)).map(quote => quote + literal + quote);
    const knownMethods = ['announcement', 'modelLabel', 'onboardingGreeting', 'questionCount', 'quota', 'quotaLabel', 'scheduleClock'];
    const display = /(?:^|[,{])\s*(["']?)(label|title|caption|description|text|children|heading|tooltip|placeholder|aria-label|aria-description|alt|message)\1\s*:\s*$/;
    for (const token of rawTokens) {
        let pos = -1;
        while ((pos = haystack.indexOf(token, pos + 1)) !== -1) {
            // A matching escaped quote can be part of a wider string.
            if (literal !== null && haystack[pos - 1] === '\\') continue;
            const prefix = haystack.slice(Math.max(0, pos - 96), pos);
            const end = pos + token.length;
            const wrapped = translate && literal !== null
                && /^\s*\)/.test(haystack.slice(end, end + 18))
                && /(?<![\w$.])__agFrontendText2290(?:\.(\w+))?\s*\(\s*$/.exec(prefix);
            if (wrapped) {
                const method = wrapped[1];
                const translated = !method ? translate(literal) : knownMethods.includes(method) && translate[method](literal);
                if (translated !== literal && /\p{Script=Han}/u.test(translated)) continue;
            }
            const field = literal !== null && display.exec(prefix)?.[2];
            result.count++;
            if (field) {
                result.displayCount++;
                result.fields[field] = (result.fields[field] ?? 0) + 1;
            }
            if (result.samples.length < 2 || (field && !result.samples.some(sample => sample.field === field))) {
                const snippet = haystack.slice(Math.max(0, pos - 35), end + 35).replace(/\s+/g, ' ');
                result.samples.push({ offset: pos, snippet, ...(field ? { field } : {}) });
            }
        }
    }
    return result;
}

function groupRuleCounts(rules) {
    const map = new Map();
    for (const r of rules) {
        if (!r.before || r.before.length < 4) continue;
        map.set(r.before, (map.get(r.before) || 0) + 1);
    }
    return map;
}

function readLocale(buffer, label) {
    if (!buffer) return null;
    const entries = JSON.parse(buffer.toString('utf8'));
    if (!entries || Array.isArray(entries) || typeof entries !== 'object') throw new Error(label + ' 应为消息表');
    for (const [id, row] of Object.entries(entries)) {
        if (!row || typeof row.message !== 'string') throw new Error(label + ' 无效消息: ' + id);
    }
    return entries;
}

function findLocaleMoves(vanished, en) {
    const byMessage = new Map();
    for (const [id, { message }] of Object.entries(en)) {
        const ids = byMessage.get(message) ?? [];
        ids.push(id);
        byMessage.set(message, ids);
    }
    const moved = [];
    for (const { before, phrases } of vanished) {
        const messages = new Set([literalValue(before), ...phrases.map(phrase => literalValue(phrase.before))]);
        for (const message of messages) {
            const ids = byMessage.get(message);
            if (ids) moved.push({ before, message, ids });
        }
    }
    return moved;
}

// Chrome message substitutions and ICU arguments use different syntaxes.
// Traverse ICU branches so losing a variable or # in only one branch fails.
function placeholderSignature(message) {
    const parts = [];
    function scan(start, scope = '', branch = false, plural = false) {
        let index = start;
        while (index < message.length) {
            const char = message[index];
            if (branch && char === '}') return index + 1;
            if (char === "'" && /['{}#]/.test(message[index + 1] ?? '')) {
                const end = message.indexOf("'", index + 1);
                if (end !== -1) {
                    index = end + 1;
                    continue;
                }
            }
            if (plural && char === '#') parts.push(scope + '#');
            if (char === '$') {
                const named = /^(?:\$[A-Z0-9_]+\$|\$\d+)/i.exec(message.slice(index));
                if (named) {
                    parts.push(scope + named[0].toUpperCase());
                    index += named[0].length;
                    continue;
                }
            }
            if (char === '{') {
                const arg = /^\{\s*([A-Z0-9_]+)\s*([},])/i.exec(message.slice(index));
                if (arg?.[2] === '}') {
                    parts.push(scope + '{' + arg[1] + '}');
                    index += arg[0].length;
                    continue;
                }
                if (arg?.[2] === ',') {
                    const type = /^\s*(plural|selectordinal|select)\s*,\s*/.exec(message.slice(index + arg[0].length));
                    if (type) {
                        const head = scope + '{' + arg[1] + ',' + type[1] + ',';
                        index += arg[0].length + type[0].length;
                        const offset = /^offset:\s*\d+\s*/.exec(message.slice(index));
                        if (offset) index += offset[0].length;
                        parts.push(head + (offset?.[0].replace(/\s/g, '') ?? ''));
                        const selectors = new Set();
                        for (;;) {
                            const selector = /^\s*([\w-]+|=-?\d+)\s*\{/.exec(message.slice(index));
                            if (!selector) break;
                            if (selectors.has(selector[1])) throw new Error('重复的 ICU 分支');
                            selectors.add(selector[1]);
                            parts.push(head + selector[1]);
                            index = scan(index + selector[0].length, head + selector[1] + '}', true, plural || type[1] !== 'select');
                        }
                        index += /^\s*/.exec(message.slice(index))[0].length;
                        if (!selectors.has('other') || message[index] !== '}') throw new Error('无效的 ICU 分支');
                        index++;
                        continue;
                    }
                }
            }
            index++;
        }
        if (branch) throw new Error('未闭合的 ICU 分支');
        return index;
    }
    scan(0);
    return parts.sort().join('\n');
}

function auditLocale(en, zh, i18n, source, top) {
    if (!en && !zh && !i18n) return null;
    if (!en || !zh) throw new Error('语言表验收需要同时提供官方 en.json 和 zh-CN.json');
    if (!i18n || !i18n.overrides || typeof i18n.overrides !== 'object' || Array.isArray(i18n.overrides)
        || !Array.isArray(i18n.preserved)) {
        throw new Error('语言表验收需要 i18n.overrides 对象及 i18n.preserved 数组');
    }
    const { overrides } = i18n;
    const issues = [];
    const preserved = new Set();
    for (const id of i18n.preserved) {
        if (typeof id !== 'string' || !Object.hasOwn(en, id) || !Object.hasOwn(zh, id)) issues.push({ id, issue: 'unknown-preserved-id' });
        if (preserved.has(id)) issues.push({ id, issue: 'duplicate-preserved-id' });
        preserved.add(id);
    }
    const called = new Set([...source.matchAll(/\bchrome\s*\.\s*i18n\s*\.\s*getMessage\s*\(\s*(["'])([\w.-]+)\1\s*(?=[,)])/g)].map(m => m[2]));
    const missing = new Set([...Object.keys(en), ...Object.keys(zh), ...called]
        .filter(id => !Object.hasOwn(zh, id) || !Object.hasOwn(en, id)));
    for (const id of missing) issues.push({ id, issue: 'missing-key' });
    for (const [id, value] of Object.entries(overrides)) {
        if (missing.has(id) || !Object.hasOwn(en, id)) {
            issues.push({ id, issue: 'unknown-override-id' });
            continue;
        }
        if (preserved.has(id)) issues.push({ id, issue: 'conflicting-classification' });
        if (typeof value !== 'string' || !value.trim() || value === zh[id].message) {
            issues.push({ id, issue: 'invalid-override' });
        }
    }
    for (const [id, row] of Object.entries(en)) {
        if (missing.has(id)) continue;
        const value = Object.hasOwn(overrides, id) ? overrides[id] : zh[id].message;
        if (!isDeepStrictEqual(row.placeholders, zh[id].placeholders)) {
            issues.push({ id, issue: 'placeholder-metadata-mismatch' });
        }
        if (typeof value !== 'string' || !value.trim()) {
            if (!Object.hasOwn(overrides, id)) issues.push({ id, issue: 'empty-message' });
            continue;
        }
        try {
            if (placeholderSignature(row.message) !== placeholderSignature(value)) {
                issues.push({ id, issue: 'placeholder-mismatch', en: row.message, translation: value });
            }
        } catch (error) {
            issues.push({ id, issue: 'invalid-message-format', detail: error.message });
        }
        if (!preserved.has(id) && !Object.hasOwn(overrides, id)
            && (row.message === value || !/\p{Script=Han}/u.test(value))) {
            issues.push({ id, issue: 'unclassified', en: row.message, zh: value });
        }
    }
    return {
        englishCount: Object.keys(en).length,
        chineseCount: Object.keys(zh).length,
        directCallIdCount: called.size,
        overrideCount: Object.keys(overrides).length,
        preservedCount: preserved.size,
        issueCount: issues.length,
        issues: issues.slice(0, top),
        replayBlocked: issues.some(row => ['unknown-override-id', 'invalid-override', 'placeholder-mismatch', 'invalid-message-format'].includes(row.issue)),
    };
}

function classifyOverridesForUpgrade(oldI18n, oldEn, oldZh, newEn, newZh, top) {
    if (!newEn || !newZh) return null;
    const oldOverrides = oldI18n?.overrides ?? {};
    const oldPreserved = new Set(oldI18n?.preserved ?? []);
    const hasHan = text => typeof text === 'string' && /\p{Script=Han}/u.test(text);
    const isOfficialTranslated = (enTable, zhTable, id) => Boolean(
        enTable && zhTable && Object.hasOwn(enTable, id) && Object.hasOwn(zhTable, id)
        && zhTable[id].message !== enTable[id].message && hasHan(zhTable[id].message),
    );

    const retirableToOfficial = [];
    const customRevisions = [];
    const stillUntranslated = [];
    const removedIds = [];

    for (const [id, overrideText] of Object.entries(oldOverrides)) {
        if (!Object.hasOwn(newEn, id) || !Object.hasOwn(newZh, id)) {
            removedIds.push({ id, previousOverride: overrideText });
            continue;
        }
        const officialNew = newZh[id].message;
        const englishNew = newEn[id].message;
        if (!isOfficialTranslated(newEn, newZh, id)) {
            stillUntranslated.push({ id, en: englishNew, officialZh: officialNew, previousOverride: overrideText });
            continue;
        }
        const exactMatch = officialNew === overrideText;
        const wasOfficialTranslatedInOld = isOfficialTranslated(oldEn, oldZh, id);
        if (exactMatch || !wasOfficialTranslatedInOld) {
            retirableToOfficial.push({
                id,
                exactMatch,
                en: englishNew,
                officialZh: officialNew,
                previousOverride: overrideText,
            });
        } else {
            customRevisions.push({
                id,
                officialChanged: oldZh ? oldZh[id]?.message !== officialNew : null,
                en: englishNew,
                oldOfficialZh: oldZh ? (oldZh[id]?.message ?? null) : null,
                officialZh: officialNew,
                previousOverride: overrideText,
            });
        }
    }

    const newUntranslated = [];
    for (const [id, row] of Object.entries(newEn)) {
        if (!Object.hasOwn(newZh, id)) continue;
        const zhMsg = newZh[id].message;
        if ((row.message === zhMsg || !hasHan(zhMsg))
            && !Object.hasOwn(oldOverrides, id)
            && !oldPreserved.has(id)) {
            newUntranslated.push({ id, en: row.message, officialZh: zhMsg });
        }
    }

    return {
        previousOverrideCount: Object.keys(oldOverrides).length,
        retirableToOfficialCount: retirableToOfficial.length,
        retirableExactMatchCount: retirableToOfficial.filter(x => x.exactMatch).length,
        customRevisionCount: customRevisions.length,
        stillUntranslatedCount: stillUntranslated.length,
        removedIdCount: removedIds.length,
        newUntranslatedCount: newUntranslated.length,
        truncated: [retirableToOfficial, customRevisions, stillUntranslated, removedIds, newUntranslated]
            .some(rows => rows.length > top),
        retirableToOfficial: retirableToOfficial.slice(0, top),
        customRevisions: customRevisions.slice(0, top),
        stillUntranslated: stillUntranslated.slice(0, top),
        removedIds: removedIds.slice(0, top),
        newUntranslated: newUntranslated.slice(0, top),
    };
}

function runStartPhase(opts) {
    const oldRules = JSON.parse(fs.readFileSync(opts.oldRules, 'utf8'));
    const newRules = opts.newRules ? JSON.parse(fs.readFileSync(opts.newRules, 'utf8')) : null;
    const newFrontend = loadFrontend(opts.new, opts.newLocaleEn, opts.newLocaleZh);
    const oldFrontend = opts.old ? loadFrontend(opts.old, opts.oldLocaleEn, opts.oldLocaleZh) : null;
    const newSrc = newFrontend.source;
    const oldSrc = oldFrontend ? oldFrontend.source : null;
    const en = readLocale(newFrontend.en, 'en.json');
    const zh = readLocale(newFrontend.zh, 'zh-CN.json');
    const oldEn = oldFrontend ? readLocale(oldFrontend.en, 'old en.json') : (opts.oldLocaleEn ? readLocale(fs.readFileSync(opts.oldLocaleEn), 'old en.json') : null);
    const oldZh = oldFrontend ? readLocale(oldFrontend.zh, 'old zh-CN.json') : (opts.oldLocaleZh ? readLocale(fs.readFileSync(opts.oldLocaleZh), 'old zh-CN.json') : null);

    const oldCounts = groupRuleCounts(oldRules.rules);
    const newRuleCounts = newRules ? groupRuleCounts(newRules.rules) : null;

    const vanished = [];
    const expanded = [];
    const uncoveredDelta = [];

    for (const [before, oldRuleCount] of oldCounts.entries()) {
        const inNew = scanOccurrences(newSrc, before).count;
        const inOld = oldSrc ? scanOccurrences(oldSrc, before).count : null;
        const newRuleCount = newRuleCounts ? (newRuleCounts.get(before) || 0) : null;

        if (inNew === 0) {
            vanished.push({ before, oldRuleCount, inOld, inNew, phrases: [] });
            continue;
        }
        if (newRuleCounts && newRuleCount < oldRuleCount && inNew >= oldRuleCount) {
            uncoveredDelta.push({ before, oldRuleCount, newRuleCount, inNew });
        } else if (oldSrc && inNew > inOld && (!newRuleCounts || newRuleCount - oldRuleCount < inNew - inOld)) {
            expanded.push({ before, oldRuleCount, inOld, inNew, newRuleCount });
        } else if (!oldSrc && inNew > oldRuleCount && /^["'`]/.test(before) && /["'`]$/.test(before)) {
            expanded.push({ before, oldRuleCount, inNew, newRuleCount });
        }
    }

    const vanishedByRule = new Map(vanished.map(row => [row.before, row]));
    for (const { before, after } of oldRules.rules) {
        const row = vanishedByRule.get(before);
        if (!row || row.phrases.length) continue;
        row.phrases = extractTranslatedSubPhrases(before, after).map(phrase => ({
            before: phrase.before, ...scanOccurrences(newSrc, phrase.before),
        }));
    }
    const moved = en ? findLocaleMoves(vanished, en) : [];
    const overrideAudit = (en && zh && (oldRules.i18n || newRules?.i18n))
        ? classifyOverridesForUpgrade(oldRules.i18n, oldEn, oldZh, en, zh, opts.top)
        : null;
    const report = {
        phase: 'start',
        oldRulesCount: oldRules.rules.length,
        newRulesCount: newRules ? newRules.rules.length : null,
        vanishedCount: vanished.length,
        expandedCount: expanded.length,
        uncoveredDeltaCount: uncoveredDelta.length,
        truncated: [vanished, expanded, uncoveredDelta, moved].some(rows => rows.length > opts.top)
            || Boolean(overrideAudit?.truncated),
        vanished: vanished.slice(0, opts.top),
        expanded: expanded.slice(0, opts.top),
        uncoveredDelta: uncoveredDelta.slice(0, opts.top),
        ...(en ? {
            locale: {
                movedCount: moved.length,
                moved: moved.slice(0, opts.top),
                ...(overrideAudit ? { overrideAudit } : {}),
            },
        } : {}),
    };

    if (opts.json) {
        console.log(JSON.stringify(report, null, 2));
        return 0;
    }

    console.log(`[start] 旧规则数: ${report.oldRulesCount}` + (newRules ? ` | 初版新规则数: ${report.newRulesCount}` : ''));
    console.log(`1) 新版源码中完全消失的旧规则 (${vanished.length} 项，疑似改写法/删减):`);
    for (const item of report.vanished) {
        console.log(`   - ${item.before} (旧规则 ${item.oldRuleCount} 条)`);
    }
    console.log(`2) 新版源码出现次数增多、规则未同步覆盖 (${expanded.length} 项，疑似新增渲染入口):`);
    for (const item of report.expanded) {
        console.log(`   - ${item.before} (旧规则 ${item.oldRuleCount}, 旧源码 ${item.inOld ?? '-'}, 新源码 ${item.inNew}, 新规则 ${item.newRuleCount ?? '-'})`);
    }
    if (uncoveredDelta.length > 0) {
        console.log(`3) 初版新规则覆盖少于旧规则 (${uncoveredDelta.length} 项):`);
        for (const item of report.uncoveredDelta) {
            console.log(`   - ${item.before} (旧规则 ${item.oldRuleCount} -> 新规则 ${item.newRuleCount}, 新源码共 ${item.inNew})`);
        }
    }
    if (en) {
        console.log('4) 官方语言表中的旧规则原文 (' + moved.length + ' 项):');
        for (const row of report.locale.moved) console.log('   - ' + row.message + ' [' + row.ids.join(', ') + ']');
    }
    if (overrideAudit) {
        console.log(`5) 官方 i18n 瘦身分类 (旧 overrides ${overrideAudit.previousOverrideCount} 条):`
            + ` 可退还官方=${overrideAudit.retirableToOfficialCount} (同文=${overrideAudit.retirableExactMatchCount})`
            + ` | 保留修订=${overrideAudit.customRevisionCount}`
            + ` | 官方仍未译=${overrideAudit.stillUntranslatedCount}`
            + ` | 已删ID=${overrideAudit.removedIdCount}`
            + ` | 新版新增未译=${overrideAudit.newUntranslatedCount}`);
    }
    if (report.truncated) console.log('详细报告已截断，可用 --json 查看完整结果。');
    return 0;
}

function extractTranslatedSubPhrases(before, after) {
    if (literalValue(before) !== null) return [];
    const phrases = [];
    for (const [quoted, , inner] of before.matchAll(/(["'])([A-Za-z][A-Za-z0-9 ,.':/()&\-–—…!?]{3,})\1/g)) {
        // Discard matches that cross a quote inside the apparent literal.
        if (literalValue(quoted) === null) continue;
        if (!/[a-z]/.test(inner)) continue;
        if (/^(?:flex|grid|text-|bg-|px-|py-|border-|rounded-|hover:|data-|aria-|whitespace-|truncate|shrink-|min-w-|max-w-)/.test(inner)) continue;
        if (scanOccurrences(after, quoted).count >= scanOccurrences(before, quoted).count) continue;
        phrases.push({ before: JSON.stringify(inner), source: 'embedded-phrase' });
    }
    for (const [, template] of before.matchAll(/\x60([^\x60\\]*\$\{[^\x60\\]+)\x60/g)) {
        for (const part of template.split(/\$\{[^{}]+\}/g)) {
            if (!/^[ A-Za-z0-9,.':/()&\-–—…!?]+$/.test(part) || !/[A-Za-z]{4}/.test(part) || after.includes(part)) continue;
            phrases.push({ before: JSON.stringify(part), source: 'template-phrase' });
        }
    }
    return phrases;
}

function runEndPhase(opts) {
    if (!opts.newRules) throw new Error('--phase end 必须提供 --new-rules');
    const oldRules = JSON.parse(fs.readFileSync(opts.oldRules, 'utf8'));
    const newRules = JSON.parse(fs.readFileSync(opts.newRules, 'utf8'));
    const next = loadFrontend(opts.new, opts.newLocaleEn, opts.newLocaleZh);
    const old = opts.old ? loadFrontend(opts.old, null, opts.oldLocaleZh) : null;
    const allowList = new Set(opts.allow ? JSON.parse(fs.readFileSync(opts.allow, 'utf8')) : []);
    const locale = auditLocale(readLocale(next.en, 'en.json'), readLocale(next.zh, 'zh-CN.json'),
        newRules.i18n, next.source + '\n' + newRules.rules.map(rule => rule.after).join('\n'), opts.top);
    const newPatched = !locale?.replayBlocked ? applyManifestBody(next, newRules, 'new') : null;
    const oldPatched = newPatched && old ? applyManifestBody(old, oldRules, 'old') : null;

    const oldCounts = groupRuleCounts(oldRules.rules);
    const newCounts = groupRuleCounts(newRules.rules);
    const regressions = [];
    const checks = new Map();
    for (const [before, oldRuleCount] of oldCounts) {
        if (before.length >= 14 || /^["'`][A-Za-z0-9]/.test(before) && /["'`]$/.test(before)) {
            checks.set(before, { oldRuleCount });
        }
    }
    if (oldPatched) {
        for (const rule of oldRules.rules) {
            for (const phrase of extractTranslatedSubPhrases(rule.before, rule.after)) {
                const previous = checks.get(phrase.before);
                if (!previous) checks.set(phrase.before, { source: phrase.source, oldRuleCount: 1 });
                else if (previous.source) previous.oldRuleCount++;
            }
        }
    }
    for (const [before, check] of checks) {
        if (allowList.has(before)) continue;
        if (!newPatched) break;
        const nextResult = scanOccurrences(newPatched.body, before, newPatched.translate);
        if (!nextResult.count) continue;
        const oldResult = oldPatched ? scanOccurrences(oldPatched.body, before, oldPatched.translate) : null;
        const newRuleCount = newCounts.get(before) || 0;
        const newDisplayFields = oldResult
            ? Object.keys(nextResult.fields).filter(field => nextResult.fields[field] > (oldResult.fields[field] ?? 0)) : [];
        const grew = oldResult ? nextResult.count > oldResult.count || newDisplayFields.length > 0
            : newRuleCount < check.oldRuleCount;
        if (grew) {
            regressions.push({
                before, ...check, newRuleCount,
                oldResidue: oldResult?.count ?? null, newResidue: nextResult.count,
                oldDisplayResidue: oldResult?.displayCount ?? null, newDisplayResidue: nextResult.displayCount,
                newDisplayFields,
                samples: nextResult.samples,
            });
        }
    }

    const report = {
        phase: 'end',
        baselineMode: old ? 'old-vs-new-residue' : 'rule-drop-with-residue',
        replayChecked: newPatched !== null,
        regressionCount: regressions.length,
        truncated: regressions.length > opts.top || (locale?.issueCount ?? 0) > opts.top,
        regressions: regressions.slice(0, opts.top),
        ...(locale ? { locale } : {}),
    };
    const failed = regressions.length > 0 || (locale?.issueCount ?? 0) > 0;

    if (opts.json) {
        console.log(JSON.stringify(report, null, 2));
        return failed ? 1 : 0;
    }

    console.log(`[end] 基线模式: ${report.baselineMode} | 发现疑似回退/新增未译残余: ${regressions.length} 项`);
    for (const r of report.regressions) {
        console.log(`  [!] ${r.before}`);
        console.log(`      旧规则=${r.oldRuleCount} 新规则=${r.newRuleCount} 旧残余=${r.oldResidue ?? '-'} 新残余=${r.newResidue}`);
        for (const s of r.samples) {
            console.log(`      @${s.offset}: ${s.snippet}`);
        }
    }
    if (locale) {
        console.log('语言表问题: ' + locale.issueCount + ' 项');
        for (const issue of locale.issues) console.log('  [!] ' + issue.id + ': ' + issue.issue);
    }
    if (report.truncated) console.log('详细报告已截断，可用 --json 查看完整结果。');
    return failed ? 1 : 0;
}

function main() {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.help || !opts.phase || !opts.oldRules || !opts.new) {
        usage();
        process.exitCode = opts.help ? 0 : 2;
    }
    if (opts.phase === 'start') {
        process.exitCode = runStartPhase(opts);
    } else if (opts.phase === 'end') {
        process.exitCode = runEndPhase(opts);
    } else {
        throw new Error(`不支持的 --phase: ${opts.phase}`);
    }
}

if (require.main === module) {
    main();
}
