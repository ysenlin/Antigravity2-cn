const crypto = require('node:crypto');
const manifest2290 = require('./frontend-rules-2290.json');
let manifest2291 = null;
try { manifest2291 = require('./frontend-rules-2291.json'); } catch {}
let manifest2310 = null;
try { manifest2310 = require('./frontend-rules-2310.json'); } catch {}
let manifest2312 = null;
try { manifest2312 = require('./frontend-rules-2312.json'); } catch {}
let manifest2320 = null;
try { manifest2320 = require('./frontend-rules-2320.json'); } catch {}
let manifest2330 = null;
try { manifest2330 = require('./frontend-rules-2330.json'); } catch {}
let manifest2340 = null;
try { manifest2340 = require('./frontend-rules-2340.json'); } catch {}
let manifest2351 = null;
try { manifest2351 = require('./frontend-rules-2351.json'); } catch {}
let manifest2352 = null;
try { manifest2352 = require('./frontend-rules-2352.json'); } catch {}
let manifest2360 = null;
try { manifest2360 = require('./frontend-rules-2360.json'); } catch {}
let manifest2370 = null;
try { manifest2370 = require('./frontend-rules-2370.json'); } catch {}
const manifests = [manifest2370, manifest2360, manifest2352, manifest2351, manifest2340, manifest2330, manifest2320, manifest2312, manifest2310, manifest2291, manifest2290].filter(Boolean);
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
