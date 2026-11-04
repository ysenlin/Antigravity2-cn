const crypto = require('node:crypto');
const manifest = require('./frontend-rules-2290.json');
const { buildFrontendTextSource } = require('./frontend-text');
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

function patchFrontendSource2290(source) {
    if (typeof source !== 'string') throw new TypeError('Frontend source must be a string');
    const hash = sha256(source);
    if (hash === manifest.outputSha256) return source;
    if (hash !== manifest.inputSha256) throw new Error('Frontend source identity mismatch');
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
