const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');
const { SCHEME_PRIVILEGES, installFrontendDelivery, registerHub } = require('../lib/frontend-delivery');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function emulateAsarStats(t, { typeIsFile = true, sizeDelta = 0 } = {}) {
    const stat = fs.promises.stat;
    let inode = 0;
    const sizeTypes = [];
    fs.promises.stat = async function(filename, options) {
        const result = await stat.call(this, filename, options);
        if (!['native.js', 'manifest.json'].includes(path.basename(filename))) return result;
        // Electron 44.5.1 asar-fs-wrapper.ts: fake times and a new inode per stat;
        // bigint is honored, while the default Stats size is a Number.
        const value = number => options?.bigint ? BigInt(number) : number;
        sizeTypes.push(typeof value(Number(result.size)));
        return { dev: value(1), ino: value(++inode), size: value(Number(result.size) + sizeDelta),
            mtimeNs: options?.bigint ? 1000000000n : undefined, ctimeNs: options?.bigint ? 1000000000n : undefined,
            mtimeMs: value(1000), ctimeMs: value(1000), isFile: () => typeIsFile };
    };
    t.after(() => { fs.promises.stat = stat; });
    return sizeTypes;
}

async function fixture(t, overrides = {}, appVersion = '2.29.0') {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-frontend-delivery-'));
    const binary = path.join(root, 'language_server.exe'), assetPath = path.join(root, 'native.js'), manifestPath = path.join(root, 'manifest.json');
    const asset = Buffer.from('document.documentElement.setAttribute("data-ag-cn-native-frontend","test-native");\nconsole.log("中文");');
    fs.writeFileSync(binary, 'official synthetic language server'); fs.writeFileSync(assetPath, asset);
    const manifest = { version: '2.29.0', ownerSha256: sha(fs.readFileSync(binary)), sourceSha256: sha(asset), nativeId: 'test-native', ...overrides };
    fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    const handlers = new Map(), protocol = { handle: (name, handler) => handlers.set(name, handler),
        unhandle: name => handlers.delete(name), isProtocolHandled: async name => handlers.has(name) };
    let listener, filter;
    const session = { protocol, webRequest: { onBeforeRequest(first, second) { filter = second ? first : null; listener = second || null; } } };
    const app = new EventEmitter(); app.getVersion = () => appVersion;
    const process = { pid: 500, spawnfile: binary, exitCode: null, signalCode: null, killed: false };
    let owner = { process, port: 1234, binary };
    const hub = new EventEmitter(); Object.assign(hub, { id: 10, session, mainFrame: { url: 'https://127.0.0.1:1234/' },
        isDestroyed: () => false, getType: () => 'window' });
    const delivery = await installFrontendDelivery({ app, session, protocol }, { getOwner: () => owner, assetPath, manifestPath });
    t.after(() => { delivery.dispose(); fs.rmSync(root, { recursive: true, force: true }); });
    delivery.registerHub(hub);
    function details(changes = {}) {
        return { id: 1, method: 'GET', resourceType: 'script', url: 'https://127.0.0.1:1234/main.js',
            webContentsId: hub.id, webContents: hub, frame: hub.mainFrame, initiatorOrigin: 'https://127.0.0.1:1234', ...changes };
    }
    const request = record => new Promise(resolve => {
        if (!listener) return resolve({ cancel: false });
        listener(record || details(), resolve);
    });
    const response = (url, origin = 'https://127.0.0.1:1234') => handlers.get(SCHEME_PRIVILEGES.scheme)(Object.assign(new Request(url), { initiatorOrigin: origin }));
    return { root, binary, assetPath, manifestPath, asset, manifest, protocol, session, hub, process, app, delivery, details, request, response,
        handlers, setOwner(value) { owner = value; }, get filter() { return filter; }, get listener() { return listener; } };
}

test('only registered hub scripts redirect to one-use, origin-bound prevalidated bytes', async t => {
    const r = await fixture(t);
    assert.equal(SCHEME_PRIVILEGES.privileges.standard, true);
    assert.equal(SCHEME_PRIVILEGES.privileges.secure, true);
    assert.equal(SCHEME_PRIVILEGES.privileges.bypassCSP, undefined);
    assert.deepEqual(r.filter.urls, [
        'https://127.0.0.1:*/main.js',
        'https://127.0.0.1:*/main.js?v=*',
        'https://localhost:*/main.js',
        'https://localhost:*/main.js?v=*',
        'http://127.0.0.1:*/main.js',
        'http://127.0.0.1:*/main.js?v=*',
        'http://localhost:*/main.js',
        'http://localhost:*/main.js?v=*',
    ]);
    const result = await r.request();
    assert.match(result.redirectURL, /^ag-cn:\/\/frontend\/[a-f0-9]{48}\/main\.js$/);
    const response = await r.response(result.redirectURL);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.match(response.headers.get('content-type'), /javascript/);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), r.asset);
    assert.equal((await r.response(result.redirectURL)).status, 404);
    const next = await r.request();
    assert.equal((await r.response(next.redirectURL, 'https://third-party.invalid')).status, 404);
    const post = Object.assign(new Request(next.redirectURL, { method: 'POST' }), { initiatorOrigin: 'https://127.0.0.1:1234' });
    assert.equal((await r.handlers.get(SCHEME_PRIVILEGES.scheme)(post)).status, 404);
    assert.equal((await r.response(next.redirectURL)).status, 200, 'foreign requests cannot consume a legitimate ticket');
});

test('unowned or nonexact requests retain native network without fetch or credential access', async t => {
    const r = await fixture(t);
    for (const changes of [
        { method: 'POST' }, { resourceType: 'xhr' }, { webContentsId: 99 }, { webContents: {} }, { frame: { url: r.hub.mainFrame.url } },
        { frame: undefined }, { initiatorOrigin: undefined }, { initiatorOrigin: 'https://other.invalid' },
        { url: 'https://127.0.0.1:1234/main.js?v=1' }, { url: 'https://127.0.0.1:1234/main.js#x' },
        { url: 'https://user:pass@127.0.0.1:1234/main.js' }, { url: 'http://127.0.0.1:1234/main.js' },
        { url: 'https://127.0.0.1:9999/main.js' }, { url: 'https://third-party.invalid/main.js' },
    ]) assert.deepEqual(await r.request(r.details(changes)), { cancel: false });
    const record = r.details({ resourceType: 'xhr' });
    Object.defineProperty(record, 'requestHeaders', { get() { throw Error('credentials must not be accessed'); } });
    assert.deepEqual(await r.request(record), { cancel: false });
    assert.equal(r.handlers.has('https'), false);
    r.hub.emit('destroyed');
    assert.deepEqual(await r.request(), { cancel: false });
});

test('asset manifest and owner failures preserve the official request', async t => {
    const r = await fixture(t, { sourceSha256: '0'.repeat(64) });
    assert.deepEqual(await r.request(), { cancel: false });
});

for (const version of ['2.31.2', '2.32.0', '2.32.1', '2.32.2', '2.33.0', '2.34.0', '2.35.1', '2.35.2', '2.36.0', '2.37.0', '2.38.0']) {
    test(`${version} delivers the verified Native asset for the matching application version`, async t => {
        const r = await fixture(t, { version }, version);
        const { redirectURL } = await r.request();
        assert.match(redirectURL, /^ag-cn:/);
        const response = await r.response(redirectURL);
        assert.deepEqual(Buffer.from(await response.arrayBuffer()), r.asset);
    });
}

for (const [version, staleManifest] of [['2.32.0', '2.31.2'], ['2.33.0', '2.32.2'], ['2.34.0', '2.33.0']]) {
    test(`${version} keeps the official script when the manifest is from an older application version`, async t => {
        const r = await fixture(t, { version: staleManifest }, version);
        assert.deepEqual(await r.request(), { cancel: false });
    });
}

test('owner binding follows exact native child, port and stable binary rather than stale PID', async t => {
    const r = await fixture(t);
    for (const changes of [{ exitCode: 0 }, { killed: true }, { signalCode: 'SIGTERM' }, { spawnfile: process.execPath }, { pid: 0 }]) {
        r.setOwner({ process: { ...r.process, ...changes }, port: 1234, binary: r.binary });
        assert.deepEqual(await r.request(), { cancel: false });
    }
    r.setOwner({ process: r.process, port: 1234, binary: r.binary });
    assert((await r.request()).redirectURL);
    fs.writeFileSync(r.binary, 'modified synthetic server');
    assert.deepEqual(await r.request(), { cancel: false });
});

test('unchanged owner hashes once, new child or changed stat revalidates', async t => {
    const r = await fixture(t);
    const readFile = fs.promises.readFile;
    let binaryReads = 0;
    fs.promises.readFile = async function(file, ...args) { if (file === r.binary) binaryReads++; return readFile.call(this, file, ...args); };
    t.after(() => { fs.promises.readFile = readFile; });
    const results = await Promise.all([r.request(), r.request(), r.request()]);
    assert(results.every(result => result.redirectURL));
    assert.equal(binaryReads, 1);
    assert((await r.request()).redirectURL);
    assert.equal(binaryReads, 1);
    r.setOwner({ process: { ...r.process, pid: 501 }, port: 1234, binary: r.binary });
    assert((await r.request()).redirectURL);
    assert.equal(binaryReads, 2);
});

test('dispose and app quit remove owned handlers and pending redirects fall back', async t => {
    const r = await fixture(t);
    assert.equal(registerHub(r.hub), true);
    r.app.emit('will-quit');
    assert.equal(r.handlers.size, 0);
    assert.equal(r.listener, null);
    assert.equal(registerHub(r.hub), false);
    r.delivery.dispose();
    assert.deepEqual(await r.request(), { cancel: false });
});

test('an expired authorized ticket falls back after another request without a redirect loop', async t => {
    const r = await fixture(t), now = Date.now;
    const route = await r.request();
    Date.now = () => now() + 11000;
    try {
        assert((await r.request()).redirectURL, 'another request must not erase the old fallback URL');
        assert.equal((await r.response(route.redirectURL, 'https://third-party.invalid')).status, 404);
        const response = await r.response(route.redirectURL);
        assert.equal(response.status, 307);
        assert.equal(response.headers.get('location'), 'https://127.0.0.1:1234/main.js');
        assert.deepEqual(await r.request(), { cancel: false });
        assert.equal((await r.response(route.redirectURL)).status, 404, 'consumed tickets cannot replay');
    }
    finally { Date.now = now; }
});

test('foreign sessions and guests cannot register, and request credentials remain untouched', async t => {
    const r = await fixture(t);
    const foreign = Object.assign(new EventEmitter(), { ...r.hub, id: 11, session: {}, isDestroyed: () => false, getType: () => 'window' });
    assert.equal(r.delivery.registerHub(foreign), false);
    const guest = Object.assign(new EventEmitter(), { ...r.hub, id: 12, getType: () => 'webview' });
    assert.equal(r.delivery.registerHub(guest), false);
    const record = r.details();
    Object.defineProperty(record, 'requestHeaders', { get() { throw Error('credentials'); } });
    Object.defineProperty(record, 'uploadData', { get() { throw Error('payload'); } });
    assert((await r.request(record)).redirectURL);
});

test('unconsumed tickets remain bounded and hub destruction releases their records', async t => {
    const r = await fixture(t);
    const first = await r.request();
    for (let i = 1; i < 64; i++) assert((await r.request()).redirectURL);
    assert.deepEqual(await r.request(), { cancel: false }, 'full route table keeps the native request');
    r.hub.emit('destroyed');
    assert.equal((await r.response(first.redirectURL)).status, 404);
    const hub = new EventEmitter();
    Object.assign(hub, { id: 11, session: r.session, mainFrame: { url: 'https://127.0.0.1:1234/' },
        isDestroyed: () => false, getType: () => 'window' });
    assert.equal(r.delivery.registerHub(hub), true);
    assert((await r.request(r.details({ webContentsId: hub.id, webContents: hub, frame: hub.mainFrame }))).redirectURL);
});

test('local listener restarts require the new port and process generation', async t => {
    const r = await fixture(t), route = await r.request();
    r.setOwner({ process: { ...r.process, pid: 501 }, port: 1235, binary: r.binary });
    assert.deepEqual(await r.request(), { cancel: false });
    r.hub.mainFrame.url = 'https://localhost:1235/';
    const details = r.details({ url: 'https://localhost:1235/main.js', initiatorOrigin: 'https://localhost:1235' });
    const fresh = await r.request(details);
    assert(fresh.redirectURL);
    assert.equal((await r.response(fresh.redirectURL, 'https://localhost:1235')).status, 200);
    const stale = await r.response(route.redirectURL);
    assert.equal(stale.status, 307);
    assert.equal(stale.headers.get('location'), 'https://127.0.0.1:1234/main.js');
    assert.deepEqual(await r.request(details), { cancel: false }, 'native fallback cannot redirect in a loop');
});

test('a binary changed during its hash read is rejected by the second stat', async t => {
    const r = await fixture(t), readFile = fs.promises.readFile;
    fs.promises.readFile = async function(file, ...args) {
        const bytes = await readFile.call(this, file, ...args);
        if (file === r.binary) fs.writeFileSync(file, 'changed while reading');
        return bytes;
    };
    t.after(() => { fs.promises.readFile = readFile; });
    assert.deepEqual(await r.request(), { cancel: false });
});

test('validation deadline releases the original request once and ignores late IO', async t => {
    const r = await fixture(t), readFile = fs.promises.readFile;
    let release, entered;
    const reading = new Promise(resolve => { entered = resolve; });
    fs.promises.readFile = async function(file, ...args) {
        if (file !== r.binary) return readFile.call(this, file, ...args);
        entered();
        return new Promise(resolve => { release = resolve; });
    };
    t.after(() => { fs.promises.readFile = readFile; });
    let callbacks = 0;
    const result = new Promise(resolve => r.listener(r.details(), value => { callbacks++; resolve(value); }));
    await reading;
    assert.deepEqual(await result, { cancel: false });
    release(Buffer.from('official synthetic language server'));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(callbacks, 1);
});

test('a preexisting scheme handler is preserved rather than replaced or disposed', async t => {
    const r = await fixture(t);
    r.delivery.dispose();
    const foreign = () => new Response('foreign');
    r.protocol.handle(SCHEME_PRIVILEGES.scheme, foreign);
    const other = await installFrontendDelivery({ app: r.app, session: { defaultSession: r.session } }, {
        getOwner: () => ({ process: r.process, port: 1234, binary: r.binary }), assetPath: r.assetPath, manifestPath: r.manifestPath,
    });
    assert.equal(other.registerHub(r.hub), false);
    other.dispose();
    assert.equal(r.handlers.get(SCHEME_PRIVILEGES.scheme), foreign);
});

test('installation also accepts the synchronous boolean protocol query wrapper', async t => {
    const r = await fixture(t);
    r.delivery.dispose();
    r.protocol.isProtocolHandled = name => r.handlers.has(name);
    const pending = installFrontendDelivery({ app: r.app, session: r.session }, {
        getOwner: () => ({ process: r.process, port: 1234, binary: r.binary }), assetPath: r.assetPath, manifestPath: r.manifestPath,
    });
    assert.equal(typeof pending.then, 'function');
    const delivery = await pending;
    t.after(() => delivery.dispose());
    assert.equal(delivery.registerHub(r.hub), true);
    assert((await r.request()).redirectURL);
});

test('packaged assets accept Electron ASAR virtual inode and default Number size semantics', async t => {
    const sizeTypes = emulateAsarStats(t);
    const r = await fixture(t), redirect = await r.request();
    assert(redirect.redirectURL, 'ASAR synthetic inodes cannot invalidate verified asset bytes');
    const response = await r.response(redirect.redirectURL);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), r.asset);
    assert(sizeTypes.length >= 4);
    assert(sizeTypes.every(type => type === 'number'));
});

test('ASAR package metadata and content validation still fail closed', async t => {
    for (const [name, stats, manifest] of [
        ['non-file entry', { typeIsFile: false }, {}],
        ['size differs from bytes', { sizeDelta: 1 }, {}],
        ['oversized entry', { sizeDelta: 32 * 1024 * 1024 }, {}],
        ['wrong asset hash', {}, { sourceSha256: '0'.repeat(64) }],
        ['wrong owner hash', {}, { ownerSha256: '0'.repeat(64) }],
    ]) await t.test(name, async t => {
        emulateAsarStats(t, stats);
        const r = await fixture(t, manifest);
        assert.deepEqual(await r.request(), { cancel: false });
    });
});

test('ASAR-compatible asset reads do not weaken real owner replacement detection', async t => {
    emulateAsarStats(t);
    const r = await fixture(t), readFile = fs.promises.readFile;
    fs.promises.readFile = async function(file, ...args) {
        const bytes = await readFile.call(this, file, ...args);
        if (file === r.binary) {
            const replacement = file + '.replacement';
            fs.writeFileSync(replacement, bytes);
            fs.renameSync(replacement, file);
        }
        return bytes;
    };
    t.after(() => { fs.promises.readFile = readFile; });
    assert.deepEqual(await r.request(), { cancel: false }, 'same bytes in a replaced disk inode must be rejected');
});


test('2.32.1 rejects an old 2.32.0 manifest even when the frontend source is unchanged', async t => {
    const r = await fixture(t, { version: '2.32.0' }, '2.32.1');
    assert.deepEqual(await r.request(), { cancel: false });
});

test('2.32.2 rejects an old 2.32.1 manifest even when the frontend source is unchanged', async t => {
    const r = await fixture(t, { version: '2.32.1' }, '2.32.2');
    assert.deepEqual(await r.request(), { cancel: false });
});

for (const version of ['2.38.0', '2.39.0', '2.40.0', '2.40.1', '2.41.1', '2.41.2', '2.42.0', '2.43.0', '2.43.1']) {
    test(`delivery accepts ${version} manifest (version whitelist regression)`, async t => {
        const r = await fixture(t, { version }, version);
        assert.match((await r.request()).redirectURL, /^ag-cn:\/\/frontend\//);
    });
}

test('2.40.0 delivers Native frontend over local http loopback while still rejecting foreign origins', async t => {
    const r = await fixture(t, { version: '2.40.0' }, '2.40.0');
    const httpOrigin = 'http://127.0.0.1:1234';
    r.hub.mainFrame.url = `${httpOrigin}/index.html`;
    const result = await r.request(r.details({ url: `${httpOrigin}/main.js`, initiatorOrigin: httpOrigin }));
    assert.match(result.redirectURL, /^ag-cn:\/\/frontend\/[a-f0-9]{48}\/main\.js$/);
    const resp = await r.response(result.redirectURL, httpOrigin);
    assert.equal(resp.status, 200);
    assert.deepEqual(Buffer.from(await resp.arrayBuffer()), r.asset);
    assert.deepEqual(await r.request(r.details({ url: 'http://127.0.0.1:9999/main.js', initiatorOrigin: 'http://127.0.0.1:9999' })), { cancel: false });
    assert.deepEqual(await r.request(r.details({ url: 'http://example.com:1234/main.js', initiatorOrigin: 'http://example.com:1234' })), { cancel: false });

    // Upstream agy 1.5.30+ cache-busting ?v=<hex8-64> query param compatibility & strict rejection
    const versioned = await r.request(r.details({ url: `${httpOrigin}/main.js?v=4a38a056`, initiatorOrigin: httpOrigin }));
    assert.match(versioned.redirectURL, /^ag-cn:\/\/frontend\/[a-f0-9]{48}\/main\.js$/);
    assert.equal((await r.response(versioned.redirectURL, httpOrigin)).status, 200);
    for (const badUrl of [
        `${httpOrigin}/main.js?v=1234`,
        `${httpOrigin}/main.js?v=nothex12`,
        `${httpOrigin}/main.js?v=4a38a056&extra=1`,
        `${httpOrigin}/main.js?foo=bar`,
        `${httpOrigin}/main.js?v=4a38a056#frag`,
    ]) {
        assert.deepEqual(await r.request(r.details({ url: badUrl, initiatorOrigin: httpOrigin })), { cancel: false }, badUrl);
    }
});
