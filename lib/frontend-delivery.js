const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const SCHEME_PRIVILEGES = Object.freeze({ scheme: 'ag-cn', privileges: Object.freeze({ standard: true, secure: true }) });
const SUPPORTED_DELIVERY_VERSIONS = Object.freeze(['2.29.0', '2.29.1', '2.31.0', '2.31.2', '2.32.0', '2.32.1', '2.32.2', '2.33.0', '2.34.0', '2.35.1', '2.35.2', '2.36.0', '2.37.0', '2.38.0', '2.39.0', '2.40.0', '2.40.1', '2.41.1', '2.41.2', '2.42.0', '2.43.0', '2.43.1']);
const TIMEOUT_MS = 3000;
const ROUTE_LIFETIME_MS = 10000;
let activeDelivery = null;

const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const fingerprint = stat => [stat.dev, stat.ino, stat.size, stat.mtimeNs, stat.ctimeNs].join(':');
const normalizedPath = filename => process.platform === 'win32' ? path.resolve(filename).toLowerCase() : path.resolve(filename);

async function readStable(filename, limit, signal) {
    const before = await fs.promises.stat(filename, { bigint: true });
    if (!before.isFile() || before.size > BigInt(limit)) throw Error('file size');
    const bytes = await fs.promises.readFile(filename, { signal });
    const after = await fs.promises.stat(filename, { bigint: true });
    if (signal.aborted || fingerprint(before) !== fingerprint(after) || BigInt(bytes.length) !== after.size) throw Error('file changed');
    return { bytes, stamp: fingerprint(after) };
}

async function readPackagedFile(filename, limit, signal) {
    const before = await fs.promises.stat(filename);
    if (!before.isFile() || !Number.isSafeInteger(before.size) || before.size < 0 || before.size > limit) throw Error('asset size');
    const bytes = await fs.promises.readFile(filename, { signal });
    const after = await fs.promises.stat(filename);
    // ASAR inodes change on every stat and its timestamps are synthetic.
    if (signal.aborted || !after.isFile() || before.size !== after.size || bytes.length !== after.size) throw Error('asset changed');
    return bytes;
}

function bounded(work) {
    const controller = new AbortController();
    let timer;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => { controller.abort(); reject(Error('timeout')); }, TIMEOUT_MS);
    });
    return Promise.race([Promise.resolve().then(() => work(controller.signal)), timeout]).finally(() => clearTimeout(timer));
}

async function installFrontendDelivery({ app, session }, { getOwner, assetPath, manifestPath }) {
    const targetSession = session.defaultSession || session;
    if (activeDelivery) return activeDelivery.api;
    const hubs = new Map(), routes = new Map();
    const protocol = targetSession.protocol;
    let disposed = false, disabled = false, installed = false, assets = null, ownerCache = null, ownerJob = null;
    const api = { registerHub: registerOwnedHub, dispose };

    const assetJob = bounded(async signal => {
        const [manifestBytes, assetBytes] = await Promise.all([
            readPackagedFile(manifestPath, 4096, signal), readPackagedFile(assetPath, 32 * 1024 * 1024, signal),
        ]);
        const manifest = JSON.parse(manifestBytes.toString('utf8'));
        if (!SUPPORTED_DELIVERY_VERSIONS.includes(manifest.version) || app.getVersion() !== manifest.version
            || !/^[a-f0-9]{64}$/.test(manifest.ownerSha256) || !/^[a-f0-9]{64}$/.test(manifest.sourceSha256)
            || typeof manifest.nativeId !== 'string' || !/^[A-Za-z0-9._-]{1,128}$/.test(manifest.nativeId)
            || sha256(assetBytes) !== manifest.sourceSha256) throw Error('manifest');
        if (!disposed) assets = { manifest, bytes: assetBytes };
    }).catch(() => {});

    function captureOwner() {
        const value = getOwner(), child = value?.process;
        if (!child || !Number.isSafeInteger(child.pid) || child.pid <= 0 || child.exitCode !== null
            || child.signalCode !== null || child.killed !== false || typeof child.spawnfile !== 'string'
            || typeof value.binary !== 'string' || !path.isAbsolute(value.binary) || !path.isAbsolute(child.spawnfile)
            || normalizedPath(child.spawnfile) !== normalizedPath(value.binary)
            || !Number.isInteger(value.port) || value.port < 1 || value.port > 65535) throw Error('owner');
        return { child, pid: child.pid, binary: value.binary, port: value.port };
    }

    function sameOwner(before, after) {
        return before.child === after.child && before.pid === after.pid && before.port === after.port
            && normalizedPath(before.binary) === normalizedPath(after.binary);
    }

    async function verifyOwner(owner, signal) {
        const before = await fs.promises.stat(owner.binary, { bigint: true });
        const stamp = fingerprint(before);
        const matches = item => item && sameOwner(item.owner, owner) && item.stamp === stamp;
        if (matches(ownerCache)) return;
        if (matches(ownerJob)) return ownerJob.promise;
        const job = { owner, stamp };
        job.promise = (async () => {
            const file = await readStable(owner.binary, 256 * 1024 * 1024, signal);
            if (!assets || file.stamp !== stamp || sha256(file.bytes) !== assets.manifest.ownerSha256
                || !sameOwner(owner, captureOwner()) || disposed || signal.aborted) throw Error('owner changed');
            ownerCache = { owner, stamp };
        })();
        ownerJob = job;
        try { await job.promise; }
        finally { if (ownerJob === job) ownerJob = null; }
    }

    function registerOwnedHub(contents) {
        try {
            if (disposed || !installed || contents.session !== targetSession || contents.isDestroyed()
                || !['window', 'browserView'].includes(contents.getType()) || !contents.mainFrame
                || !Number.isSafeInteger(contents.id)) return false;
            const existing = hubs.get(contents.id);
            if (existing) return existing.contents === contents;
            const onDestroyed = () => {
                hubs.delete(contents.id);
                for (const [url, route] of routes) if (route.hub === contents) routes.delete(url);
            };
            contents.once('destroyed', onDestroyed);
            hubs.set(contents.id, { contents, onDestroyed });
            return true;
        } catch { return false; }
    }

    function eligible(details) {
        if (disposed || disabled || details.method !== 'GET' || details.resourceType !== 'script') return null;
        const hub = hubs.get(details.webContentsId)?.contents;
        if (!hub || hub.isDestroyed() || hub.session !== targetSession || (details.webContents && details.webContents !== hub)
            || !details.frame || details.frame !== hub.mainFrame) return null;
        const url = new URL(details.url), owner = captureOwner();
        const validSearch = url.search === '' || /^\?v=[0-9a-f]{8,64}$/.test(url.search);
        if ((url.protocol !== 'https:' && url.protocol !== 'http:') || !['127.0.0.1', 'localhost'].includes(url.hostname)
            || url.port !== String(owner.port) || !validSearch || details.url !== url.origin + '/main.js' + url.search
            || details.initiatorOrigin !== url.origin || new URL(details.frame.url).origin !== url.origin) return null;
        return { hub, owner, origin: url.origin, originalUrl: details.url };
    }

    function beforeRequest(details, callback) {
        let match;
        try { match = eligible(details); } catch {}
        if (!match) { callback({ cancel: false }); return; }
        bounded(async signal => {
            await assetJob;
            if (!assets || disposed || disabled) throw Error('unavailable');
            await verifyOwner(match.owner, signal);
            if (disposed || disabled || signal.aborted || !eligible(details) || !sameOwner(match.owner, captureOwner())) throw Error('changed');
            // shortcut: abandoned grants occupy at most 64 slots until Hub close; refine if cancellation churn is measured.
            if (routes.size >= 64) throw Error('busy');
            const url = SCHEME_PRIVILEGES.scheme + '://frontend/' + crypto.randomBytes(24).toString('hex') + '/main.js';
            routes.set(url, { ...match, bytes: assets.bytes, expires: Date.now() + ROUTE_LIFETIME_MS });
            return url;
        }).then(redirectURL => callback(disposed ? { cancel: false } : { redirectURL }), () => callback({ cancel: false }));
    }

    function handle(request) {
        const route = routes.get(request.url);
        const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
        if (!route || disposed || request.method !== 'GET'
            || request.initiatorOrigin !== route.origin) return new Response(null, { status: 404, headers });
        routes.delete(request.url);
        try {
            if (route.expires <= Date.now() || route.hub.isDestroyed() || !sameOwner(route.owner, captureOwner())) throw Error('owner');
        } catch {
            // Stop redirecting before sending this request back to its native URL.
            disabled = true;
            return Response.redirect(route.originalUrl, 307);
        }
        return new Response(route.bytes, { headers: { ...headers, 'content-type': 'application/javascript; charset=utf-8', 'content-length': String(route.bytes.length) } });
    }

    function dispose() {
        if (disposed) return;
        disposed = true;
        if (installed) {
            targetSession.webRequest.onBeforeRequest(null);
            protocol.unhandle(SCHEME_PRIVILEGES.scheme);
            installed = false;
        }
        for (const { contents, onDestroyed } of hubs.values()) contents.removeListener('destroyed', onDestroyed);
        hubs.clear(); routes.clear(); assets = ownerCache = ownerJob = null;
        app.removeListener('will-quit', dispose);
        if (activeDelivery?.api === api) activeDelivery = null;
    }

    try {
        if (await bounded(() => protocol.isProtocolHandled(SCHEME_PRIVILEGES.scheme))) return api;
        protocol.handle(SCHEME_PRIVILEGES.scheme, handle);
        try {
            targetSession.webRequest.onBeforeRequest({
                urls: [
                    'https://127.0.0.1:*/main.js',
                    'https://127.0.0.1:*/main.js?v=*',
                    'https://localhost:*/main.js',
                    'https://localhost:*/main.js?v=*',
                    'http://127.0.0.1:*/main.js',
                    'http://127.0.0.1:*/main.js?v=*',
                    'http://localhost:*/main.js',
                    'http://localhost:*/main.js?v=*',
                ],
            }, beforeRequest);
        }
        catch (error) { protocol.unhandle(SCHEME_PRIVILEGES.scheme); throw error; }
        installed = true;
        activeDelivery = { api };
        app.once('will-quit', dispose);
    } catch { disabled = true; }
    return api;
}

function registerHub(contents) { return activeDelivery?.api.registerHub(contents) || false; }

module.exports = { SCHEME_PRIVILEGES, SUPPORTED_DELIVERY_VERSIONS, installFrontendDelivery, registerHub };
