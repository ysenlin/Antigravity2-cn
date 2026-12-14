#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const REPO_ROOT = path.resolve(__dirname, '../../../..');
const { readEmbeddedMainJs } = require(path.join(REPO_ROOT, 'lib/tool-card-archive'));
const { buildFrontendTextSource } = require(path.join(REPO_ROOT, 'lib/frontend-text'));

const sha256 = v => crypto.createHash('sha256').update(v).digest('hex');

function usage() {
    console.log(`用法:
  node .agents/skills/antigravity-localization/scripts/check-upgrade-regression.js \\
    --phase <start|end> --old-rules <旧规则.json> --new <新版language_server或main.js> \\
    [--old <旧版language_server或main.js>] [--new-rules <新版规则.json>] \\
    [--allow <豁免.json>] [--top <数量>] [--json]

说明:
  --phase start  版本适配开始时运行，对比旧规则与新版源码，输出“规则归零/写法变化”和“新版出现次数增多”的待核对清单。
  --phase end    版本适配结束时运行，执行新版规则替换并剥离注入 helper，检查已汉化词条的残余英文是否大于基线；发现新增残余返回非零退出码。`);
}

function parseArgs(argv) {
    const opts = { top: 30, json: false };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--help' || arg === '-h') { opts.help = true; continue; }
        if (arg === '--json') { opts.json = true; continue; }
        if (arg === '--phase') { opts.phase = argv[++i]; continue; }
        if (arg === '--old') { opts.old = argv[++i]; continue; }
        if (arg === '--new') { opts.new = argv[++i]; continue; }
        if (arg === '--old-rules') { opts.oldRules = argv[++i]; continue; }
        if (arg === '--new-rules') { opts.newRules = argv[++i]; continue; }
        if (arg === '--allow') { opts.allow = argv[++i]; continue; }
        if (arg === '--top') { opts.top = Number(argv[++i]) || 30; continue; }
        throw new Error(`未知参数: ${arg}`);
    }
    return opts;
}

function loadMainJs(targetPath) {
    const buf = fs.readFileSync(targetPath);
    if (path.extname(targetPath).toLowerCase() === '.js') {
        return buf.toString('utf8');
    }
    const { main } = readEmbeddedMainJs(buf);
    return main.bytes.toString('utf8');
}

function applyManifestBody(source, manifest, label) {
    const hash = sha256(source);
    if (manifest.inputSha256 && hash !== manifest.inputSha256) {
        throw new Error(`${label} inputSha256 不匹配: 实际 ${hash}，期望 ${manifest.inputSha256}`);
    }
    const helper = buildFrontendTextSource(manifest.catalogDisplay);
    if (manifest.helperSha256 && sha256(helper) !== manifest.helperSha256) {
        throw new Error(`${label} helperSha256 不匹配`);
    }
    const chunks = [];
    let cursor = 0;
    for (const { start, before, after } of manifest.rules) {
        if (!Number.isSafeInteger(start) || start < cursor || source.slice(start, start + before.length) !== before) {
            throw new Error(`${label} 规则偏移或原文失配: start=${start}`);
        }
        chunks.push(source.slice(cursor, start), after);
        cursor = start + before.length;
    }
    chunks.push(source.slice(cursor));
    const body = chunks.join('');
    if (manifest.outputSha256 && sha256(helper + body) !== manifest.outputSha256) {
        throw new Error(`${label} outputSha256 不匹配`);
    }
    return body;
}

function isWrappedByFrontendHelper(haystack, pos) {
    const prefix = haystack.slice(Math.max(0, pos - 28), pos);
    return prefix.endsWith('__agFrontendText2290(')
        || prefix.endsWith('__agFrontendText2290.announcement(')
        || prefix.endsWith('__agFrontendCatalog2290.group(');
}

function countUnwrappedOccurrences(haystack, needle) {
    if (!needle) return 0;
    let count = 0;
    let pos = 0;
    while ((pos = haystack.indexOf(needle, pos)) !== -1) {
        if (!isWrappedByFrontendHelper(haystack, pos)) count++;
        pos += needle.length;
    }
    return count;
}

function findContexts(haystack, needle, limit = 2) {
    const contexts = [];
    let pos = 0;
    while ((pos = haystack.indexOf(needle, pos)) !== -1 && contexts.length < limit) {
        if (!isWrappedByFrontendHelper(haystack, pos)) {
            const snippet = haystack.slice(Math.max(0, pos - 35), pos + needle.length + 35).replace(/\s+/g, ' ');
            contexts.push({ offset: pos, snippet });
        }
        pos += needle.length;
    }
    return contexts;
}

function groupRuleCounts(rules) {
    const map = new Map();
    for (const r of rules) {
        if (!r.before || r.before.length < 4) continue;
        map.set(r.before, (map.get(r.before) || 0) + 1);
    }
    return map;
}

function runStartPhase(opts) {
    const oldRules = JSON.parse(fs.readFileSync(opts.oldRules, 'utf8'));
    const newRules = opts.newRules ? JSON.parse(fs.readFileSync(opts.newRules, 'utf8')) : null;
    const newSrc = loadMainJs(opts.new);
    const oldSrc = opts.old ? loadMainJs(opts.old) : null;

    const oldCounts = groupRuleCounts(oldRules.rules);
    const newRuleCounts = newRules ? groupRuleCounts(newRules.rules) : null;

    const vanished = [];
    const expanded = [];
    const uncoveredDelta = [];

    for (const [before, oldRuleCount] of oldCounts.entries()) {
        const inNew = countUnwrappedOccurrences(newSrc, before);
        const inOld = oldSrc ? countUnwrappedOccurrences(oldSrc, before) : null;
        const newRuleCount = newRuleCounts ? (newRuleCounts.get(before) || 0) : null;

        if (inNew === 0) {
            vanished.push({ before, oldRuleCount, inOld, inNew });
            continue;
        }
        if (newRuleCounts && newRuleCount < oldRuleCount && inNew >= oldRuleCount) {
            uncoveredDelta.push({ before, oldRuleCount, newRuleCount, inNew });
        } else if (oldSrc && inNew > inOld && (!newRuleCounts || newRuleCount <= oldRuleCount)) {
            expanded.push({ before, oldRuleCount, inOld, inNew, newRuleCount });
        } else if (!oldSrc && inNew > oldRuleCount && /^["'`]/.test(before) && /["'`]$/.test(before)) {
            expanded.push({ before, oldRuleCount, inNew, newRuleCount });
        }
    }

    const report = {
        phase: 'start',
        oldRulesCount: oldRules.rules.length,
        newRulesCount: newRules ? newRules.rules.length : null,
        vanishedCount: vanished.length,
        expandedCount: expanded.length,
        uncoveredDeltaCount: uncoveredDelta.length,
        vanished: vanished.slice(0, opts.top),
        expanded: expanded.slice(0, opts.top),
        uncoveredDelta: uncoveredDelta.slice(0, opts.top),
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
    return 0;
}

function extractTranslatedSubPhrases(before, after) {
    // 提取复合表达式/getter/模板规则中被实际翻译掉的内嵌英文可见字面量，防止压缩变量改名后整串匹配归零漏检
    if (/^["'][^"'\n]+["']$/.test(before)) return [];
    const phrases = [];
    const re = /"([A-Za-z][A-Za-z0-9 ,.':/()&\-–—…!?]{5,120})"/g;
    let m;
    while ((m = re.exec(before)) !== null) {
        const quoted = m[0];
        const inner = m[1];
        if (!/[a-z]/.test(inner)) continue;
        if (/^(?:flex|grid|text-|bg-|px-|py-|border-|rounded-|hover:|data-|aria-|whitespace-|truncate|shrink-|min-w-|max-w-)/.test(inner)) continue;
        if (after.includes(quoted)) continue;
        phrases.push(quoted);
    }
    return phrases;
}

function runEndPhase(opts) {
    if (!opts.newRules) throw new Error('--phase end 必须提供 --new-rules');
    const oldRules = JSON.parse(fs.readFileSync(opts.oldRules, 'utf8'));
    const newRules = JSON.parse(fs.readFileSync(opts.newRules, 'utf8'));
    const newSrc = loadMainJs(opts.new);
    const oldSrc = opts.old ? loadMainJs(opts.old) : null;
    const allowList = new Set(opts.allow ? JSON.parse(fs.readFileSync(opts.allow, 'utf8')) : []);

    const newPatchedBody = applyManifestBody(newSrc, newRules, 'new');
    const oldPatchedBody = oldSrc ? applyManifestBody(oldSrc, oldRules, 'old') : null;

    const oldCounts = groupRuleCounts(oldRules.rules);
    const newCounts = groupRuleCounts(newRules.rules);
    const regressions = [];
    const checkedTokens = new Set();

    for (const [before, oldRuleCount] of oldCounts.entries()) {
        if (allowList.has(before)) continue;
        // 只对纯可见字符串字面量或明确组件/属性片段做残余计数，避免短关键字干扰
        if (!(/^["'`][A-Za-z0-9]/.test(before) && /["'`]$/.test(before)) && before.length < 14) continue;

        checkedTokens.add(before);
        const newResidue = countUnwrappedOccurrences(newPatchedBody, before);
        if (newResidue === 0) continue;

        const oldResidue = oldPatchedBody ? countUnwrappedOccurrences(oldPatchedBody, before) : null;
        const newRuleCount = newCounts.get(before) || 0;

        if (oldPatchedBody !== null) {
            if (newResidue > oldResidue) {
                regressions.push({
                    before, oldRuleCount, newRuleCount, oldResidue, newResidue,
                    samples: findContexts(newPatchedBody, before, 2),
                });
            }
        } else if (newRuleCount < oldRuleCount || newResidue > 0) {
            // 无旧版源码对比时，仅报告“旧规则原本存在，但在新版规则中减少且仍有残余”的项
            if (newRuleCount < oldRuleCount) {
                regressions.push({
                    before, oldRuleCount, newRuleCount, oldResidue: null, newResidue,
                    samples: findContexts(newPatchedBody, before, 2),
                });
            }
        }
    }

    // 二次防线：对旧版复合表达式规则提取被翻译掉的内嵌英文短语，防止变量名/函数名变化导致整串归零漏检
    if (oldPatchedBody !== null) {
        const phraseRuleCounts = new Map();
        for (const r of oldRules.rules) {
            for (const phrase of extractTranslatedSubPhrases(r.before, r.after)) {
                if (checkedTokens.has(phrase) || allowList.has(phrase)) continue;
                phraseRuleCounts.set(phrase, (phraseRuleCounts.get(phrase) || 0) + 1);
            }
        }
        for (const [phrase, oldRuleCount] of phraseRuleCounts.entries()) {
            const newResidue = countUnwrappedOccurrences(newPatchedBody, phrase);
            if (newResidue === 0) continue;
            const oldResidue = countUnwrappedOccurrences(oldPatchedBody, phrase);
            if (newResidue > oldResidue) {
                regressions.push({
                    before: phrase,
                    source: 'embedded-phrase',
                    oldRuleCount,
                    newRuleCount: newCounts.get(phrase) || 0,
                    oldResidue,
                    newResidue,
                    samples: findContexts(newPatchedBody, phrase, 2),
                });
            }
        }
    }

    const report = {
        phase: 'end',
        baselineMode: oldPatchedBody !== null ? 'old-vs-new-residue' : 'rule-drop-with-residue',
        regressionCount: regressions.length,
        regressions: regressions.slice(0, opts.top),
    };

    if (opts.json) {
        console.log(JSON.stringify(report, null, 2));
        return regressions.length > 0 ? 1 : 0;
    }

    console.log(`[end] 基线模式: ${report.baselineMode} | 发现疑似回退/新增未译残余: ${regressions.length} 项`);
    for (const r of report.regressions) {
        console.log(`  [!] ${r.before}`);
        console.log(`      旧规则=${r.oldRuleCount} 新规则=${r.newRuleCount} 旧残余=${r.oldResidue ?? '-'} 新残余=${r.newResidue}`);
        for (const s of r.samples) {
            console.log(`      @${s.offset}: ${s.snippet}`);
        }
    }
    return regressions.length > 0 ? 1 : 0;
}

function main() {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.help || !opts.phase || !opts.oldRules || !opts.new) {
        usage();
        process.exit(opts.help ? 0 : 2);
    }
    if (opts.phase === 'start') {
        process.exit(runStartPhase(opts));
    } else if (opts.phase === 'end') {
        process.exit(runEndPhase(opts));
    } else {
        throw new Error(`不支持的 --phase: ${opts.phase}`);
    }
}

if (require.main === module) {
    main();
}
