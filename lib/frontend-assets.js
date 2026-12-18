const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const {
    OFFICIAL_WINDOWS_2290_SHA256,
    OFFICIAL_WINDOWS_2291_SHA256,
    OFFICIAL_WINDOWS_2310_SHA256,
    OFFICIAL_WINDOWS_2312_SHA256,
    OFFICIAL_WINDOWS_2320_SHA256,
    OFFICIAL_WINDOWS_2321_SHA256,
    OFFICIAL_WINDOWS_2322_SHA256,
    OFFICIAL_WINDOWS_2330_SHA256,
    OFFICIAL_WINDOWS_2340_SHA256,
    OFFICIAL_WINDOWS_2351_SHA256,
    OFFICIAL_WINDOWS_2352_SHA256,
    OFFICIAL_WINDOWS_2360_SHA256,
    OFFICIAL_WINDOWS_2370_SHA256,
    OFFICIAL_WINDOWS_2380_SHA256,
    OFFICIAL_WINDOWS_2390_SHA256,
    OFFICIAL_WINDOWS_2400_SHA256,
    OFFICIAL_WINDOWS_2401_SHA256,
    OFFICIAL_WINDOWS_2411_SHA256,
    OFFICIAL_WINDOWS_2412_SHA256,
    OFFICIAL_WINDOWS_2420_SHA256,
    OFFICIAL_DARWIN_2290_SHA256,
    OFFICIAL_DARWIN_2291_SHA256,
    OFFICIAL_DARWIN_2312_SHA256,
    OFFICIAL_DARWIN_2320_SHA256,
    OFFICIAL_DARWIN_2330_SHA256,
    OFFICIAL_DARWIN_2340_SHA256,
    OFFICIAL_DARWIN_2351_SHA256,
    OFFICIAL_DARWIN_2352_SHA256,
    OFFICIAL_DARWIN_2360_SHA256,
    OFFICIAL_DARWIN_2370_SHA256,
    OFFICIAL_DARWIN_2380_SHA256,
    OFFICIAL_DARWIN_2390_SHA256,
    OFFICIAL_DARWIN_2400_SHA256,
    OFFICIAL_DARWIN_2401_SHA256,
    OFFICIAL_DARWIN_2411_SHA256,
    OFFICIAL_DARWIN_2412_SHA256,
    OFFICIAL_DARWIN_2420_SHA256,
    readEmbeddedMainJs,
} = require('./tool-card-archive');
const {
    inspectLanguageServerForInstall,
    resignLanguageServerOnMac,
    SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256,
    SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256,
} = require('./title-prompt');

const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
const MACHO_MAGICS = [0xfeedfacf, 0xcffaedfe];
const NATIVE_ONLY_VERSIONS = new Set(['2.33.0', '2.34.0', '2.35.1', '2.35.2', '2.36.0', '2.37.0', '2.38.0', '2.39.0', '2.40.0', '2.40.1', '2.41.1', '2.41.2', '2.42.0']);
const OFFICIAL_OWNER_SHA256 = {
    win32: new Map([
        ['2.29.0', OFFICIAL_WINDOWS_2290_SHA256],
        ['2.29.1', OFFICIAL_WINDOWS_2291_SHA256],
        ['2.31.0', OFFICIAL_WINDOWS_2310_SHA256],
        ['2.31.2', OFFICIAL_WINDOWS_2312_SHA256],
        ['2.32.0', OFFICIAL_WINDOWS_2320_SHA256],
        ['2.32.1', OFFICIAL_WINDOWS_2321_SHA256],
        ['2.32.2', OFFICIAL_WINDOWS_2322_SHA256],
        ['2.33.0', OFFICIAL_WINDOWS_2330_SHA256],
        ['2.34.0', OFFICIAL_WINDOWS_2340_SHA256],
        ['2.35.1', OFFICIAL_WINDOWS_2351_SHA256],
        ['2.35.2', OFFICIAL_WINDOWS_2352_SHA256],
        ['2.36.0', OFFICIAL_WINDOWS_2360_SHA256],
        ['2.37.0', OFFICIAL_WINDOWS_2370_SHA256],
        ['2.38.0', OFFICIAL_WINDOWS_2380_SHA256],
        ['2.39.0', OFFICIAL_WINDOWS_2390_SHA256],
        ['2.40.0', OFFICIAL_WINDOWS_2400_SHA256],
        ['2.40.1', OFFICIAL_WINDOWS_2401_SHA256],
        ['2.41.1', OFFICIAL_WINDOWS_2411_SHA256],
        ['2.41.2', OFFICIAL_WINDOWS_2412_SHA256],
        ['2.42.0', OFFICIAL_WINDOWS_2420_SHA256],
    ]),
    darwin: new Map([
        ['2.29.0', OFFICIAL_DARWIN_2290_SHA256],
        ['2.29.1', OFFICIAL_DARWIN_2291_SHA256],
        ['2.31.2', OFFICIAL_DARWIN_2312_SHA256],
        ['2.32.0', OFFICIAL_DARWIN_2320_SHA256],
        ['2.33.0', OFFICIAL_DARWIN_2330_SHA256],
        ['2.34.0', OFFICIAL_DARWIN_2340_SHA256],
        ['2.35.1', OFFICIAL_DARWIN_2351_SHA256],
        ['2.35.2', OFFICIAL_DARWIN_2352_SHA256],
        ['2.36.0', OFFICIAL_DARWIN_2360_SHA256],
        ['2.37.0', OFFICIAL_DARWIN_2370_SHA256],
        ['2.38.0', OFFICIAL_DARWIN_2380_SHA256],
        ['2.39.0', OFFICIAL_DARWIN_2390_SHA256],
        ['2.40.0', OFFICIAL_DARWIN_2400_SHA256],
        ['2.40.1', OFFICIAL_DARWIN_2401_SHA256],
        ['2.41.1', OFFICIAL_DARWIN_2411_SHA256],
        ['2.41.2', OFFICIAL_DARWIN_2412_SHA256],
        ['2.42.0', OFFICIAL_DARWIN_2420_SHA256],
    ]),
};
function requiredNativeOwnerSha256(version, platform = process.platform) {
    return NATIVE_ONLY_VERSIONS.has(version) ? OFFICIAL_OWNER_SHA256[platform]?.get(version) : undefined;
}

const HOSTS = [
    ['main.js', '(0, customScheme_1.registerCustomSchemeHandlers)();', 'init'],
    ['utils.js', 'registerWindowWebContents(win, hubContents);', 'hub'],
    ['customScheme.js', 'electron_1.protocol.registerSchemesAsPrivileged([', 'scheme'],
];

function patchFrontendHostSource(source, anchor, body, name) {
    const start = `/* --- NATIVE FRONTEND ${name} START --- */`;
    const end = `/* --- NATIVE FRONTEND ${name} END --- */`;
    const count = token => source.split(token).length - 1;
    const starts = count(start);
    const ends = count(end);
    if (starts || ends) {
        if (starts !== 1 || ends !== 1 || source.indexOf(end) < source.indexOf(start)) throw new Error('Invalid native frontend marker');
        source = source.slice(0, source.indexOf(start)) + source.slice(source.indexOf(end) + end.length);
    }
    if (body === null) return source;
    if (source.split(anchor).length !== 2) throw new Error(`Native frontend ${name} anchor must be unique`);
    return source.replace(anchor, () => anchor + start + body + end);
}

function markNativeFrontend(source) {
    if (typeof source !== 'string' || !source) throw new Error('Native frontend source is empty');
    const nativeId = sha256(source);
    // Append after successful execution so the original strict-mode directives stay intact.
    const marked = source + `\n;document.documentElement.setAttribute('data-ag-cn-native-frontend',${JSON.stringify(nativeId)});\n`;
    new vm.Script(marked, { filename: 'ag-cn/main.js' });
    return { source: marked, nativeId, sourceSha256: sha256(marked) };
}

function prepareNativeFrontend(tempDir, resourcesDir, options = {}) {
    for (const [file, anchor, name] of HOSTS) {
        const target = path.join(tempDir, 'dist', file);
        if (fs.existsSync(target)) fs.writeFileSync(target, patchFrontendHostSource(fs.readFileSync(target, 'utf8'), anchor, null, name));
    }
    if ((process.platform !== 'win32' && process.platform !== 'darwin') || !resourcesDir) return null;
    const pkg = JSON.parse(fs.readFileSync(path.join(tempDir, 'package.json'), 'utf8'));
    const expectedOfficialSha256 = OFFICIAL_OWNER_SHA256[process.platform].get(pkg.version);
    if (!expectedOfficialSha256) {
        console.log(`[前端] 当前版本 ${pkg.version} 尚未登记 Native 白名单，将回退到 DOM 汉化兼容模式。`);
        return null;
    }
    const requiredOfficialSha256 = requiredNativeOwnerSha256(pkg.version);
    const binaryName = process.platform === 'win32' ? 'language_server.exe' : 'language_server';
    const binary = path.join(resourcesDir, 'bin', binaryName);
    if (!requiredOfficialSha256) {
        if (!fs.existsSync(binary)) return null;
        const official = fs.readFileSync(fs.existsSync(binary + '.bak') ? binary + '.bak' : binary);
        if (sha256(official) !== expectedOfficialSha256) return null;
    }
    const supportedSha256 = process.platform === 'win32' ? SUPPORTED_OFFICIAL_WINDOWS_LANGUAGE_SERVER_SHA256 : SUPPORTED_OFFICIAL_DARWIN_LANGUAGE_SERVER_SHA256;
    const { official, expectedPatched } = inspectLanguageServerForInstall(binary, supportedSha256, { ...options, requiredOfficialSha256 });
    const archive = readEmbeddedMainJs(expectedPatched, false);
    const input = archive.main.bytes.toString('utf8');
    const locale = archive.entries.find(entry => entry.name === 'i18n/zh-CN.json');
    const { patchFrontendSource2290 } = require('./frontend-source-2290');
    const { SCHEME_PRIVILEGES } = require('./frontend-delivery');
    const asset = markNativeFrontend(patchFrontendSource2290(input, locale?.bytes));
    let ownerSha256 = sha256(expectedPatched);
    if (process.platform === 'darwin' && options.resign !== false && official.length >= 4 && MACHO_MAGICS.includes(official.readUInt32LE(0))) {
        const tempSignDir = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-frontend-sign-'));
        try {
            const tempBinary = path.join(tempSignDir, 'language_server');
            fs.writeFileSync(tempBinary, expectedPatched, { mode: 0o755 });
            if (!resignLanguageServerOnMac(tempBinary, options)) {
                throw new Error('language_server 临时签名校验失败');
            }
            ownerSha256 = sha256(fs.readFileSync(tempBinary));
        } finally {
            fs.rmSync(tempSignDir, { recursive: true, force: true });
        }
    }
    const manifest = { version: pkg.version, ownerSha256, sourceSha256: asset.sourceSha256, nativeId: asset.nativeId };
    const destination = path.join(tempDir, 'dist', 'ag-cn');
    fs.mkdirSync(destination, { recursive: true });
    fs.writeFileSync(path.join(destination, 'main.js'), asset.source, 'utf8');
    fs.writeFileSync(path.join(destination, 'manifest.json'), JSON.stringify(manifest), 'utf8');
    fs.copyFileSync(path.join(__dirname, 'frontend-delivery.js'), path.join(destination, 'delivery.js'));
    const bodies = [
        `await require('./ag-cn/delivery').installFrontendDelivery({app:electron_1.app,session:electron_1.session,protocol:electron_1.protocol},{getOwner:()=>({process:(0,languageServer_1.getLsProcess)(),port:(0,languageServer_1.getLsPort)(),binary:languageServer_1.LS_BINARY}),assetPath:require('path').join(__dirname,'ag-cn','main.js'),manifestPath:require('path').join(__dirname,'ag-cn','manifest.json')});`,
        `require('./ag-cn/delivery').registerHub(hubContents);`,
        `${JSON.stringify(SCHEME_PRIVILEGES)},`,
    ];
    HOSTS.forEach(([file, anchor, name], index) => {
        const target = path.join(tempDir, 'dist', file);
        fs.writeFileSync(target, patchFrontendHostSource(fs.readFileSync(target, 'utf8'), anchor, bodies[index], name));
    });
    console.log(requiredOfficialSha256
        ? '[前端] 已生成 Native 中文源码，当前版本不启用 DOM 汉化引擎。'
        : '[前端] 已生成加载前中文源码；成功交付后不启动 DOM 汉化引擎。');
    return manifest;
}

module.exports = { patchFrontendHostSource, markNativeFrontend, prepareNativeFrontend, requiredNativeOwnerSha256 };
