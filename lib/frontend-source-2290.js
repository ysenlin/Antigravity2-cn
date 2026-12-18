const crypto = require('node:crypto');
let manifest2370 = null;
try { manifest2370 = require('./frontend-rules-2370.json'); } catch {}
let manifest2380 = null;
try { manifest2380 = require('./frontend-rules-2380.json'); } catch {}
let manifest2390 = null;
try { manifest2390 = require('./frontend-rules-2390.json'); } catch {}
let manifest2400 = null;
try { manifest2400 = require('./frontend-rules-2400.json'); } catch {}
const manifest2411 = require('./frontend-rules-2411.json');
const manifest2420 = require('./frontend-rules-2420.json');
const manifests = [manifest2420, manifest2411, manifest2400, manifest2390, manifest2380, manifest2370].filter(Boolean);
const { buildFrontendTextSource } = require('./frontend-text');
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

// 2.41+ keeps the actual catalog in the signed language server. Embed it once
// during installation so the renderer never waits for a second HTTP request.
function materializeFrontendRules(manifest, localeBytes) {
    if (!manifest.i18n) return manifest.rules;
    if (!Buffer.isBuffer(localeBytes) || sha256(localeBytes) !== manifest.i18n.localeSha256) {
        throw new Error('Frontend zh-CN catalog missing or hash mismatch');
    }
    const catalog = JSON.parse(localeBytes.toString('utf8'));
    const tokens = text => (text.match(/\$[\w]+\$|\$\d+/g) || []).sort().join('|');
    for (const [id, message] of Object.entries(manifest.i18n.overrides)) {
        if (!Object.hasOwn(catalog, id) || typeof message !== 'string' || !message.trim()
            || tokens(catalog[id].message) !== tokens(message)) {
            throw new Error(`Invalid frontend catalog key or placeholder: ${id}`);
        }
        catalog[id].message = message;
    }
    const marker = '__AG_ZH_CN_CATALOG__';
    const targets = manifest.rules.filter(rule => rule.after.includes(marker));
    if (targets.length !== 1 || targets[0].after.split(marker).length !== 2) {
        throw new Error('Expected one zh-CN catalog marker');
    }
    return manifest.rules.map(rule => rule !== targets[0] ? rule : {
        ...rule, after: rule.after.replace(marker, () => JSON.stringify(catalog)),
    });
}

function patchFrontendSource2290(source, localeBytes) {
    if (typeof source !== 'string') throw new TypeError('Frontend source must be a string');
    const hash = sha256(source);
    if (manifests.some(manifest => hash === manifest.outputSha256)) return source;
    const manifest = manifests.find(candidate => hash === candidate.inputSha256);
    if (!manifest) throw new Error('Frontend source identity mismatch');
    const helper = buildFrontendTextSource(manifest.catalogDisplay, manifest.version);
    if (sha256(helper) !== manifest.helperSha256) throw new Error('Frontend helper hash mismatch');
    const chunks = [helper];
    let cursor = 0;
    for (const { start, before, after } of materializeFrontendRules(manifest, localeBytes)) {
        if (!Number.isSafeInteger(start) || start < cursor || typeof before !== 'string' || !before
            || typeof after !== 'string' || source.slice(start, start + before.length) !== before) {
            throw new Error('Frontend source rule mismatch or overlap');
        }
        chunks.push(source.slice(cursor, start), after);
        cursor = start + before.length;
    }
    chunks.push(source.slice(cursor));
    const result = chunks.join('');
    if (sha256(result) !== manifest.outputSha256) throw new Error('Frontend output hash mismatch');
    return result;
}

module.exports = { patchFrontendSource2290, materializeFrontendRules };
