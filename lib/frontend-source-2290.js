const crypto = require('node:crypto');
let manifest2370 = null;
try { manifest2370 = require('./frontend-rules-2370.json'); } catch {}
let manifest2380 = null;
try { manifest2380 = require('./frontend-rules-2380.json'); } catch {}
let manifest2390 = null;
try { manifest2390 = require('./frontend-rules-2390.json'); } catch {}
let manifest2400 = null;
try { manifest2400 = require('./frontend-rules-2400.json'); } catch {}
const manifests = [manifest2400, manifest2390, manifest2380, manifest2370].filter(Boolean);
const { buildFrontendTextSource } = require('./frontend-text');
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

function patchFrontendSource2290(source) {
    if (typeof source !== 'string') throw new TypeError('Frontend source must be a string');
    const hash = sha256(source);
    if (manifests.some(manifest => hash === manifest.outputSha256)) return source;
    const manifest = manifests.find(candidate => hash === candidate.inputSha256);
    if (!manifest) throw new Error('Frontend source identity mismatch');
    const helper = buildFrontendTextSource(manifest.catalogDisplay);
    if (sha256(helper) !== manifest.helperSha256) throw new Error('Frontend helper hash mismatch');
    const chunks = [helper];
    let cursor = 0;
    for (const { start, before, after } of manifest.rules) {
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

module.exports = { patchFrontendSource2290 };
