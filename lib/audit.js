const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { generateJs, generateLegacyDomScript } = require('./renderer');
const { readArchiveHeaderSync } = require('./asar');

function isBlockedPseudoPositive(text) {
    if (typeof text !== 'string' || text.trim().length < 3) return true;
    const str = text.trim();
    if (/^[A-Za-z0-9_-]+(?: [A-Za-z0-9_-]+){0,2}(?:\s*;\s*[A-Za-z0-9_-]+(?: [A-Za-z0-9_-]+){0,2})+$/.test(str)) return true;
    const sections = /^(?:general|appearance|notifications|permissions|models|customizations|browser|developer|shortcuts|advanced|editor|plugins|security)$/;
    const words = str.toLowerCase().split(/\s+/);
    if (words.length >= 3 && words.every(word => sections.test(word))) return true;
    if (/^\[(?:Selection|Language Server|Trace|Monaco|Debugger|IPC|Buffer|Worker|Transport)\]/i.test(str)) return true;
    if (/^(?:console\.(?:log|error|warn|debug|info)|Uncaught\s+[A-Za-z]+Error:|Assertion\s+failed:)/i.test(str)) return true;
    if (/^(?:return\s*\(?|import\s+[\{A-Za-z]|export\s+[\{A-Za-z]|(?:const|let|var)\s+[A-Za-z]|function\s*[\(A-Za-z]|class\s+[A-Za-z])/i.test(str)) return true;
    if (/=>|===|!==|\$\{.*?\}|<\/?[a-z0-9_-]+>|__esModule|\.\s*(?:prototype|toString|valueOf)\b|\b(?:toString|valueOf)\s*\(/i.test(str)) return true;
    if (/^(?:[a-z][a-z0-9+.-]*:\/\/|\/|[a-zA-Z]:\\)/i.test(str)) return true;
    if (/^(?:tools\/(?:list|call)|resources\/(?:list|read)|prompts\/(?:list|get)|(?:window|renderer):[a-z0-9_-]+)$/i.test(str)) return true;
    if (/^[a-z]+[A-Z0-9][a-zA-Z0-9]*$/.test(str) && str.length < 35) return true;
    return /^[\d.\-_+~#*&%$@!|/\\:;,\s]+$/.test(str);
}

function extractCandidatesFromText(text) {
    if (typeof text !== 'string') return [];
    const results = new Set();
    const add = raw => {
        const cleaned = raw.replace(/\s+/g, ' ').trim();
        // A ceiling on binary noise, not the old 120-character UI sentence limit.
        if (cleaned.length < 3 || cleaned.length > 4096 || !/[A-Za-z]/.test(cleaned)) return;
        if (/^[a-f0-9]{32,64}$/i.test(cleaned) || /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(cleaned)) return;
        results.add(cleaned);
    };
    for (const match of text.matchAll(/(["'`])((?:\\.|(?!\1)[^\r\n\\]){2,4096})\1/g)) {
        add(match[2].replace(/\\(?:u([a-f0-9]{4})|x([a-f0-9]{2})|([nrt"'`\\]))/gi, (_, unicode, hex, escaped) => {
            if (unicode || hex) return String.fromCharCode(parseInt(unicode || hex, 16));
            return ({ n: '\n', r: '\r', t: '\t' })[escaped] || escaped;
        }));
    }
    for (const segment of text.split(/[\r\n\0\x01-\x1f]+/)) {
        // Printable V8 cache records may not have source-code quote delimiters.
        if (!/["'`]/.test(segment) || /^[A-Za-z][^=;{}]*$/.test(segment)) add(segment);
    }
    return [...results];
}

function extractCandidatesFromBuffer(buffer) {
    const utf8 = buffer.toString('utf8');
    // V8 bytecode is not Latin-1 source. Delimit non-printable bytes before
    // parsing quotes, so a quote cannot join unrelated cache records or noise.
    const text = utf8.includes('\uFFFD')
        ? buffer.toString('latin1').replace(/[^\x20-\x7e\r\n]/g, '\n')
            .replace(/^["'`]|["'`]$/gm, '') : utf8;
    return extractCandidatesFromText(text);
}

function createTranslationEvaluator() {
    class Element {
        constructor() {
            Object.assign(this, { nodeType: 1, tagName: 'DIV', className: '', childNodes: [], parentElement: null, parentNode: null, shadowRoot: null });
            this.attributes = new Map();
        }
        getAttribute(name) { return this.attributes.get(name) ?? null; }
        setAttribute(name, value) { this.attributes.set(name, value); }
        getAttributeNames() { return [...this.attributes.keys()]; }
    }
    const body = new Element();
    body.tagName = 'BODY';
    const window = { addEventListener() {} };
    const script = (generateLegacyDomScript || generateJs)();
    const closure = script.lastIndexOf('})();');
    if (closure < 0) throw new Error('Generated renderer closure is missing');
    // Expose the actual functions only in this offline VM, never in the app.
    const hook = 'window.evaluate = text => { const node = { nodeType: 3, nodeValue: text, parentElement: document.body, parentNode: document.body }; translateNode(node); return { text: node.nodeValue, attribute: translateAttributeValue(text) }; };\n';
    vm.runInNewContext(script.slice(0, closure) + hook + script.slice(closure), {
        Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 }, Element,
        MutationObserver: class { observe() {} },
        document: { body, documentElement: body, readyState: 'complete', addEventListener() {} },
        window, console: { log() {}, warn() {}, error() {} }, setTimeout: () => 0,
    });
    return window.evaluate;
}

function hasResidualEnglish(text) {
    // Conservative review signal. Known technical tokens may remain;
    // arbitrary model names and prose still need human classification.
    const prose = text
        .replace(/(?:[a-z][a-z0-9+.-]*:\/\/\S+|(?:^|\s)\/\S+|\b[A-Z]:\\\S+)/gi, ' ')
        .replace(/\b(?:Gemini\s+[\d.]+(?:\s+(?:Flash|Pro))?|(?:Claude\s+)?(?:Opus|Sonnet|Haiku)\s+[\d.]+|GPT(?:-OSS)?(?:\s+[\d.]+[a-z-]*)?)\b/gi, ' ')
        .replace(/\b(?:Antigravity|IDE|Flash|Pro|Ultra|MCP|WSL|JSON|PDF|MB|GB|ms|Token|tokens|CONFIGURATION_ERROR|Rust)\b/g, ' ');
    return /[A-Za-z]{2,}/.test(prose);
}

function auditStringList(candidates, options = {}) {
    const unique = [...new Set(candidates)].sort();
    const evaluate = options.evaluateTranslation === false ? null : createTranslationEvaluator();
    const stats = { total: unique.length, excluded: 0, covered: 0, partial: 0, missing: 0, blocked: 0 };
    const details = { excluded: [], covered: [], partial: [], missing: [], blocked: [] };
    for (const text of unique) {
        if (isBlockedPseudoPositive(text)) {
            stats.excluded++;
            details.excluded.push(text);
            continue;
        }
        if (options.blockedTexts && options.blockedTexts.has(text)) {
            stats.blocked++;
            details.blocked.push({ text, reason: 'runtime-blocked-context' });
            continue;
        }
        const translations = evaluate ? { ...evaluate(text) } : { text, attribute: text };
        const classify = value => value !== text && /[一-鿿]/.test(value)
            ? (hasResidualEnglish(value) ? 'partial' : 'covered') : 'missing';
        const textStatus = classify(translations.text);
        const attrStatus = classify(translations.attribute);
        const status = textStatus === 'covered' && attrStatus === 'covered' ? 'covered'
            : textStatus !== 'missing' || attrStatus !== 'missing' ? 'partial' : 'missing';
        stats[status]++;
        details[status].push({ text, translations, surfaces: { text: textStatus, attribute: attrStatus } });
    }
    return { version: 1, candidates: unique, stats, details };
}

function auditFileOrDir(targetPath, options = {}) {
    const candidates = new Set();
    const sources = Object.create(null);
    const ignore = new Set((options.excludePaths || []).map(file => path.resolve(file)));
    const add = (buffer, source) => {
        for (const text of extractCandidatesFromBuffer(buffer)) {
            candidates.add(text);
            if (!sources[text]) sources[text] = [];
            if (!sources[text].includes(source)) sources[text].push(source);
        }
    };
    const walk = (dir, prefix = '') => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
            const file = path.join(dir, entry.name);
            const source = prefix ? prefix + '/' + entry.name : entry.name;
            if (ignore.has(path.resolve(file))) continue;
            if (entry.isDirectory()) walk(file, source);
            else if (entry.isFile()) add(fs.readFileSync(file), source);
            // Do not follow symlinks outside the selected input tree.
        }
    };
    const stat = fs.statSync(targetPath);
    if (stat.isFile() && path.extname(targetPath).toLowerCase() === '.json') {
        const exported = JSON.parse(fs.readFileSync(targetPath, 'utf8'));
        if (exported && exported.version === 1 && typeof exported.enabled === 'boolean' && Array.isArray(exported.items)) {
            if (!exported.items.every(item => item && typeof item.text === 'string' && ['unmatched', 'blocked'].includes(item.category) && Array.isArray(item.sources))) throw new Error('Invalid runtime audit export');
            const blockedTexts = new Set();
            for (const item of exported.items) {
                candidates.add(item.text);
                sources[item.text] = [...new Set([...(sources[item.text] || []), ...item.sources])];
                if (item.category === 'blocked') blockedTexts.add(item.text);
            }
            return { ...auditStringList([...candidates], { ...options, blockedTexts }), sources, runtime: { truncated: exported.truncated === true } };
        }
    }
    if (stat.isDirectory()) walk(targetPath);
    else if (/\.asar(?:\.bak)?$/i.test(targetPath)) {
        const fd = fs.openSync(targetPath, 'r');
        try {
            const prefix = Buffer.alloc(8);
            if (fs.readSync(fd, prefix, 0, 8, 0) !== 8 || prefix.readUInt32LE(4) > stat.size - 8) throw new Error('Invalid ASAR header size');
            const { header, dataOffset } = readArchiveHeaderSync(fd);
            const readEntry = (node, prefix = '') => {
                if (node.files) {
                    for (const name of Object.keys(node.files).sort()) readEntry(node.files[name], prefix ? prefix + '/' + name : name);
                } else if (/\.(?:[cm]?js|html|json|css|txt|md)$/.test(prefix)) {
                    if (node.unpacked) {
                        const base = fs.realpathSync(options.unpackedDir || targetPath + '.unpacked');
                        const file = path.resolve(base, prefix);
                        if (!file.startsWith(base + path.sep) || !fs.realpathSync(file).startsWith(base + path.sep)) throw new Error('Invalid unpacked ASAR path');
                        const buffer = fs.readFileSync(file);
                        if (buffer.length !== node.size) throw new Error('Unpacked ASAR size mismatch: ' + prefix);
                        if (node.integrity && (node.integrity.algorithm !== 'SHA256' || crypto.createHash('sha256').update(buffer).digest('hex') !== node.integrity.hash)) throw new Error('Unpacked ASAR hash mismatch: ' + prefix);
                        add(buffer, prefix);
                    } else if (node.offset !== undefined) {
                        const size = Number(node.size), offset = dataOffset + Number(node.offset);
                        if (!Number.isSafeInteger(size) || size < 0 || !Number.isSafeInteger(offset) || offset < dataOffset || offset + size > stat.size) throw new Error('Invalid ASAR entry bounds: ' + prefix);
                        const buffer = Buffer.alloc(size);
                        if (fs.readSync(fd, buffer, 0, size, offset) !== size) throw new Error('Incomplete ASAR entry: ' + prefix);
                        add(buffer, prefix);
                    }
                }
            };
            readEntry(header);
        } finally { fs.closeSync(fd); }
    } else add(fs.readFileSync(targetPath), path.basename(targetPath));
    return { ...auditStringList([...candidates], options), sources };
}

function compareBaseline(report, baseline) {
    if (!Array.isArray(baseline.candidates)) throw new Error('Baseline must be an audit report containing candidates');
    const old = new Set(baseline.candidates), current = new Set(report.candidates);
    return {
        added: report.candidates.filter(text => !old.has(text)),
        removed: baseline.candidates.filter(text => !current.has(text)).sort(),
        uncovered: [...report.details.missing, ...report.details.partial, ...report.details.blocked].map(item => item.text).sort(),
    };
}

function main(args) {
    if (!args.length || args.includes('--help') || args.includes('-h')) {
        console.log('用法: node lib/audit.js <app.asar | bundle目录 | Code Cache/js目录> [--json] [--missing-only] [--baseline 报告.json] [--output 报告.json] [--unpacked 目录]\n报告是候选规则匹配结果，不代表 UI 覆盖率；partial 项仍需人工复核。');
        return;
    }
    const target = args[0], options = {};
    for (let i = 1; i < args.length; i++) {
        const arg = args[i];
        if (arg === '--json' || arg === '--missing-only') options[arg] = true;
        else if (arg === '--output' || arg === '--baseline' || arg === '--unpacked') {
            if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error('Missing value for ' + arg);
            options[arg] = args[++i];
        } else throw new Error('Unknown argument: ' + arg);
    }
    const outputPath = options['--output'] && (fs.existsSync(options['--output']) ? fs.realpathSync(options['--output']) : path.resolve(options['--output']));
    if (outputPath && outputPath === fs.realpathSync(target)) throw new Error('Output cannot overwrite audit input');
    if (options['--baseline'] && outputPath && fs.realpathSync(options['--baseline']) === outputPath) throw new Error('Output cannot overwrite baseline');
    const baseline = options['--baseline'] ? JSON.parse(fs.readFileSync(options['--baseline'], 'utf8')) : null;
    const report = auditFileOrDir(target, { unpackedDir: options['--unpacked'], excludePaths: [options['--output'], options['--baseline']].filter(Boolean) });
    if (baseline) report.changes = compareBaseline(report, baseline);
    const json = JSON.stringify(report, null, 2);
    if (options['--output']) fs.writeFileSync(options['--output'], json + '\n', 'utf8');
    if (options['--json']) console.log(json);
    else {
        if (!options['--missing-only']) console.log('候选规则匹配统计（不代表 UI 覆盖率）: ' + JSON.stringify(report.stats));
        for (const item of [...report.details.missing, ...report.details.partial, ...report.details.blocked]) console.log(item.text);
    }
}

if (require.main === module) {
    try { main(process.argv.slice(2)); }
    catch (error) { console.error('[错误] ' + error.message); process.exitCode = 1; }
}

module.exports = { isBlockedPseudoPositive, extractCandidatesFromText, extractCandidatesFromBuffer, auditStringList, auditFileOrDir, compareBaseline };
