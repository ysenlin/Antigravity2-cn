const crypto = require('crypto');
const zlib = require('zlib');

const OFFICIAL_WINDOWS_2282_SHA256 = 'a51a80eb1b355dc523dd9a6d7cec098ad450e3c9fb30d6001806cac86814f37b';
const OFFICIAL_WINDOWS_2282_BYTES = 182867968;
// CodeView RSDS record of the language_server link, outside its ZIP and display prompts.
const WINDOWS_2282_BUILD_ID = Buffer.from('52534453e37614f2e82e96cb4c4c44205044422e01000000', 'hex');
const OFFICIAL_FRONTEND_SHA256 = 'c3c5c9bb6d418e8d919cb94aa7de4df9ba449056b7d6122c32279ce72e2d2bad';
const OFFICIAL_WINDOWS_2290_SHA256 = 'c98e7c331da5bcc37002a550e7d625b4c636f775fa2804f73777c6a500e1c3d5';
const OFFICIAL_WINDOWS_2290_BYTES = 187342336;
const WINDOWS_2290_BUILD_ID = Buffer.from('52534453e0dca51134ad162b4c4c44205044422e01000000', 'hex');
const OFFICIAL_FRONTEND_2290_SHA256 = '8d1196a22cd3eb9779e8faf5c31eb732d3df8d9d037b685733ed4e3d6cdfb5a2';
const OFFICIAL_WINDOWS_2291_SHA256 = 'dd122c1937d353f44920f306d36dee5542e036f8a9d4771373d6b2fc5d500dbb';
const OFFICIAL_WINDOWS_2291_BYTES = 187440128;
const WINDOWS_2291_BUILD_ID = Buffer.from('52534453b5bb497614d56a1e4c4c44205044422e01000000', 'hex');
const OFFICIAL_WINDOWS_2310_SHA256 = '77b76711786bd78b51a6879fa57e66f9f5d398ac5d369cf8b5b3e2fb5cfc741b';
const OFFICIAL_WINDOWS_2310_BYTES = 197971968;
const WINDOWS_2310_BUILD_ID = Buffer.from('52534453ae10defcc1a5118f4c4c44205044422e01000000', 'hex');
const OFFICIAL_FRONTEND_2310_SHA256 = '00c7aa77bcd1f0bce710f98a97be1e10c0b0fe91770d79216c94b47f2e591308';
const OFFICIAL_WINDOWS_2312_SHA256 = 'e40f0447109c43ece15e7025ca0864a138e0e16cb8864d4ccf64a00512a99e1a';
const OFFICIAL_WINDOWS_2312_BYTES = 197992960;
const WINDOWS_2312_BUILD_ID = Buffer.from('52534453b146eb74549277ff4c4c44205044422e01000000', 'hex');
const OFFICIAL_WINDOWS_2322_SHA256 = 'cad159f1b49ff5d9e8e0ea765184e1dd8f59fdb711babbdee9ae1013384f25b9';
const OFFICIAL_WINDOWS_2322_BYTES = 215543296;
const WINDOWS_2322_BUILD_ID = Buffer.from('52534453098c6c469b9c09134c4c44205044422e01000000', 'hex');
const OFFICIAL_WINDOWS_2330_SHA256 = 'eb6d986dfc5a859c6e9b1b36a0601f5c362993cc16eb8962ad554c9141defc9c';
const OFFICIAL_WINDOWS_2330_BYTES = 203692544;
const WINDOWS_2330_BUILD_ID = Buffer.from('525344539774c8fba821f51d4c4c44205044422e01000000', 'hex');
const OFFICIAL_WINDOWS_2340_SHA256 = 'cc94d648c39a67c293d0fdc8befc51e953d1a8f55617bf49fff69885ba475db9';
const OFFICIAL_WINDOWS_2340_BYTES = 207245312;
const WINDOWS_2340_BUILD_ID = Buffer.from('525344533a73400547b696f24c4c44205044422e01000000', 'hex');
const OFFICIAL_WINDOWS_2351_SHA256 = '73ce9a2405b455a93d1f13db2ae555da50406110217a349b6dd85c377fbdb9d1';
const OFFICIAL_WINDOWS_2351_BYTES = 208390656;
const WINDOWS_2351_BUILD_ID = Buffer.from('5253445317b3f8a42eb6a19b4c4c44205044422e01000000', 'hex');
const OFFICIAL_WINDOWS_2352_SHA256 = 'fcdf7454007c6edc8162e601628c28cc1e6f575be849f329bb864c41ba6e6b02';
const WINDOWS_2352_BUILD_ID = Buffer.from('525344536eff1450774c418b4c4c44205044422e01000000', 'hex');
const OFFICIAL_WINDOWS_2360_SHA256 = 'a8895eeba5c358b02ef369ce239e334aa4627b2a4e95763497b5242e098ebdee';
const WINDOWS_2360_BUILD_ID = Buffer.from('5253445336fa6312368017694c4c44205044422e01000000', 'hex');
const OFFICIAL_WINDOWS_2370_SHA256 = '777e6d1cce5c93a9802d6dd47d708e330bbe1526cbc0b6a57db2b3cc0bf3023c';
const WINDOWS_2370_BUILD_ID = Buffer.from('52534453eae1a3a2d29f6f9a4c4c44205044422e01000000', 'hex');
const OFFICIAL_WINDOWS_2380_SHA256 = '4faa9277c25164c81036012c6aa1c8ebfa49e1aa482f51a0ba64cd5ef0bf9fd4';
const WINDOWS_2380_BUILD_ID = Buffer.from('52534453f69c8b7e7d3cb59b4c4c44205044422e01000000', 'hex');
const OFFICIAL_WINDOWS_2390_SHA256 = '967e455eb334c50c37c213663dd805c78ddbf530f46c47c3ab16931541927f7c';
const WINDOWS_2390_BUILD_ID = Buffer.from('52534453ba7d1c9d1d3ff32f4c4c44205044422e01000000', 'hex');
const OFFICIAL_WINDOWS_2400_SHA256 = '9120f81fc34ad378eabe75d378384c25397c9d8c1a58cc0de1538afad9e49489';
const WINDOWS_2400_BUILD_ID = Buffer.from('525344535a7c583af15d4e944c4c44205044422e01000000', 'hex');
const OFFICIAL_WINDOWS_2401_SHA256 = 'ba3ffebc12424e1232275f1b64f5b580ccd0fa7faef214943442697865748feb';
const OFFICIAL_WINDOWS_2411_SHA256 = '2785daf651946782e1831d1ca6e4ad27ade7ce709c6a31a6cdfd430d3259f9e8';
const OFFICIAL_WINDOWS_2412_SHA256 = '6abd0be88f7091548d910f92d66f6d258531872d4f0e8c903748818f00ef8af3';
const OFFICIAL_WINDOWS_2420_SHA256 = '2d697d329d0653b2cc0252898e2bf59e877d977aa9e53e554c89f8a6dc91073c';
const WINDOWS_2401_BUILD_ID = Buffer.from('5253445312f6f2c8044073774c4c44205044422e01000000', 'hex');
const WINDOWS_2411_BUILD_ID = Buffer.from('52534453d75bc2601dfcf4054c4c44205044422e01000000', 'hex');
const WINDOWS_2412_BUILD_ID = Buffer.from('52534453e97f284fcd18cf574c4c44205044422e01000000', 'hex');
const WINDOWS_2420_BUILD_ID = Buffer.from('52534453f19dc2f1f5d0689f4c4c44205044422e01000000', 'hex');
const OFFICIAL_WINDOWS_2321_SHA256 = '65cdb8d132fc61056625081be7d07d4d22f57eba485de7edf0d24d98e77c891f';
const OFFICIAL_WINDOWS_2321_BYTES = 215547392;
const WINDOWS_2321_BUILD_ID = Buffer.from('525344535c67e00c75d7c5994c4c44205044422e01000000', 'hex');
const OFFICIAL_WINDOWS_2320_SHA256 = '9cb6c3a32159aa98d822b615ced73ea3d390d3e5a7b44b359d286b4d0de00533';
const OFFICIAL_WINDOWS_2320_BYTES = 215545856;
const WINDOWS_2320_BUILD_ID = Buffer.from('52534453bafb0dde23d00c144c4c44205044422e01000000', 'hex');
const OFFICIAL_FRONTEND_2312_SHA256 = OFFICIAL_FRONTEND_2310_SHA256;
const OFFICIAL_FRONTEND_2291_SHA256 = 'eec7297695f3b4f25d4e92f5f9d0bc4efeec86523cddcddddefc3410c5efe37a';
const OFFICIAL_DARWIN_2290_SHA256 = 'fb6e0fc3a1e091e773a3e91ce3e5a4dc93a5f0d30bf305a1ddd70008a2a26a74';
const OFFICIAL_DARWIN_2291_SHA256 = '4fc02a11d38ec400543ea47d00bb1d4922de26476758e1ab5c116defc3a2d206';
const OFFICIAL_DARWIN_2312_SHA256 = 'a0b891ef2415ca59442f088cd80aabc0469bcad26f2cbe31bdc4c895cbed98ad';
const OFFICIAL_DARWIN_2312_BYTES = 180194000;
const OFFICIAL_DARWIN_2320_SHA256 = '5084a59982e1ff3b6dc4cf2ca35680c72c23435450080c2921cd8996c8440aae';
const OFFICIAL_DARWIN_2330_SHA256 = '59f20c05e424a13a04d0a93c342e06ec61155b87fa040a5a280bab240ba8348b';
const OFFICIAL_DARWIN_2340_SHA256 = 'bf66ad9f32ea50cf47686b3a4265cdd596d7c91a34de362f82264a4f52be4a87';
const OFFICIAL_DARWIN_2351_SHA256 = 'c27cb2c84b7fbd7f9bc0aaf824bf77b5ae35744bf541280d1213bee6ce45c8a6';
const OFFICIAL_DARWIN_2352_SHA256 = '8b11ecde9d089ebbe4511871e75bd046e04f33865c27b617e29a3c237a2bd575';
const OFFICIAL_DARWIN_2360_SHA256 = '013cc1256879adca9be65e837c8ab167564e5160f760fbedd9816c874c3b2126';
const OFFICIAL_DARWIN_2370_SHA256 = '8246e1b23b51b650a208ceb6ae25a936f5c8208bfae20a755d3824220ca43c19';
const OFFICIAL_DARWIN_2380_SHA256 = '0d7240d37c78813e9b1f0a40b390f3314eddd0d392fc236ab08a2a78ed4a2dfa';
const OFFICIAL_DARWIN_2390_SHA256 = '7476206a145f1b9f18c5430a629ecec433f56b0f1bf31aee08ceba041bdb7397';
const OFFICIAL_DARWIN_2400_SHA256 = 'b24bcf18cf32821ab1ceff18f9c7bd3f5298f2eb83c7af7ec9f037f29f76c5c8';
const OFFICIAL_DARWIN_2401_SHA256 = '0855980ab5e82b244b26006e4bcafdea8d90b7bcbd0d2b3c97401f2bb7f529f8';
const OFFICIAL_DARWIN_2411_SHA256 = '452444bbb69646c8afea31e730710369c42be481ed10c4d7586c2ee8a0fab20e';
const OFFICIAL_DARWIN_2412_SHA256 = '1967ddff222a46bebe8b82896958be45c7d7e3e4fef546b54a903f88091a28f4';
const OFFICIAL_DARWIN_2420_SHA256 = '9280007552372f173c275e62891deec87361f016411e28ee97007771ec5cda81';
const PREVIOUS_TOOL_CARD_FRONTEND_HASHES = new Set([
    '134f1b4c5c0ccb5a6b2309cfd92bf1fb6b57296fbbbcfea153594cc19f96249b',
    'ded9f6132502d396a4af41795a67b062c38fa9113c6e3b5ad8dc383ebc78305c',
    'aa50b3b0701f65e48c80c6f8c50de45c1ee1abd846f52dee3fc2480a2f5eade3',
]);
const MAX_INFLATED_BYTES = 64 * 1024 * 1024;
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function readZip(buffer, end, readAllMembers) {
    if (end + 22 > buffer.length || buffer.readUInt16LE(end + 4) !== 0
        || buffer.readUInt16LE(end + 6) !== 0 || end + 22 + buffer.readUInt16LE(end + 20) > buffer.length) throw new Error('ZIP end boundary');
    const count = buffer.readUInt16LE(end + 10);
    const centralSize = buffer.readUInt32LE(end + 12);
    const centralOffset = buffer.readUInt32LE(end + 16);
    const base = end - centralSize - centralOffset;
    const centralStart = base + centralOffset;
    if (!count || count === 0xffff || count !== buffer.readUInt16LE(end + 8)
        || base < 0 || centralStart < base || centralStart >= end) throw new Error('ZIP directory boundary');
    const entries = [];
    const names = new Set();
    let cursor = centralStart;
    let inflatedBytes = 0;
    for (let index = 0; index < count; index++) {
        if (cursor + 46 > end || buffer.readUInt32LE(cursor) !== 0x02014b50) throw new Error('ZIP central entry');
        const nameLength = buffer.readUInt16LE(cursor + 28);
        const next = cursor + 46 + nameLength + buffer.readUInt16LE(cursor + 30) + buffer.readUInt16LE(cursor + 32);
        if (next > end || buffer.readUInt16LE(cursor + 34) !== 0) throw new Error('ZIP central entry boundary');
        const nameBytes = buffer.subarray(cursor + 46, cursor + 46 + nameLength);
        const name = nameBytes.toString('utf8');
        const flags = buffer.readUInt16LE(cursor + 8);
        const method = buffer.readUInt16LE(cursor + 10);
        const crc = buffer.readUInt32LE(cursor + 16);
        const compressedSize = buffer.readUInt32LE(cursor + 20);
        const size = buffer.readUInt32LE(cursor + 24);
        const local = base + buffer.readUInt32LE(cursor + 42);
        if (names.has(name) || flags !== 0 || ![0, 8].includes(method)
            || local < base || local + 30 > centralStart || buffer.readUInt32LE(local) !== 0x04034b50) throw new Error('ZIP unsupported or duplicate entry');
        names.add(name);
        const localNameLength = buffer.readUInt16LE(local + 26);
        const dataStart = local + 30 + localNameLength + buffer.readUInt16LE(local + 28);
        const dataEnd = dataStart + compressedSize;
        if (dataEnd > centralStart || dataStart > centralStart
            || !buffer.subarray(local + 30, local + 30 + localNameLength).equals(nameBytes)
            || buffer.readUInt16LE(local + 6) !== flags || buffer.readUInt16LE(local + 8) !== method
            || buffer.readUInt32LE(local + 14) !== crc || buffer.readUInt32LE(local + 18) !== compressedSize
            || buffer.readUInt32LE(local + 22) !== size) throw new Error('ZIP local/central mismatch');
        inflatedBytes += size;
        if (inflatedBytes > MAX_INFLATED_BYTES) throw new Error('ZIP inflated size exceeds limit');
        let bytes;
        if (readAllMembers || name === 'main.js' || name === 'i18n/zh-CN.json') {
            const compressed = buffer.subarray(dataStart, dataEnd);
            if (method === 8) {
                const inflated = zlib.inflateRawSync(compressed, { maxOutputLength: MAX_INFLATED_BYTES, info: true });
                if (inflated.engine.bytesWritten !== compressed.length) throw new Error('ZIP trailing compressed bytes');
                bytes = inflated.buffer;
            } else bytes = compressed;
            if (bytes.length !== size || crc32(bytes) !== crc) throw new Error('ZIP member size/CRC mismatch');
        }
        entries.push({ name, central: cursor, local, dataStart, dataEnd, bytes });
        cursor = next;
    }
    if (cursor !== end) throw new Error('ZIP directory size mismatch');
    const ordered = entries.slice().sort((a, b) => a.local - b.local);
    for (let index = 1; index < ordered.length; index++) {
        if (ordered[index].local < ordered[index - 1].dataEnd) throw new Error('ZIP overlapping members');
    }
    return { base, end, entries };
}

function readEmbeddedMainJs(buffer, readAllMembers = true) {
    const archives = [];
    const signature = Buffer.from([0x50, 0x4b, 0x05, 0x06]);
    let offset = -1;
    while ((offset = buffer.indexOf(signature, offset + 1)) !== -1) {
        try {
            const archive = readZip(buffer, offset, readAllMembers);
            if (archive.entries.some(entry => entry.name === 'main.js')) archives.push(archive);
        } catch {
            // A PE can contain unrelated signature bytes; only a complete ZIP is eligible.
        }
    }
    if (archives.length !== 1) throw new Error('expected exactly one valid embedded main.js ZIP');
    const archive = archives[0];
    return { ...archive, main: archive.entries.find(entry => entry.name === 'main.js') };
}

function replaceEmbeddedMainJs(buffer, expectedSourceSha256, transform) {
    const archive = readEmbeddedMainJs(buffer);
    const main = archive.main;
    if (sha256(main.bytes) !== expectedSourceSha256) throw new Error('embedded main.js source hash mismatch');
    const source = main.bytes.toString('utf8');
    if (!Buffer.from(source, 'utf8').equals(main.bytes)) throw new Error('embedded main.js is not UTF-8');
    const transformed = transform(source);
    if (typeof transformed !== 'string' || transformed === source) throw new Error('embedded main.js transform made no change');
    const bytes = Buffer.from(transformed, 'utf8');
    // This frozen archive needs memLevel 6 to fit; never move another member to make room.
    const compressed = zlib.deflateRawSync(bytes, { level: 9, memLevel: 6 });
    if (compressed.length > main.dataEnd - main.dataStart) throw new Error('embedded main.js exceeds its compressed byte budget');
    const patched = Buffer.from(buffer);
    patched.fill(0, main.dataStart, main.dataEnd);
    compressed.copy(patched, main.dataStart);
    for (const [offset, crcOffset] of [[main.local, 14], [main.central, 16]]) {
        patched.writeUInt32LE(crc32(bytes), offset + crcOffset);
        patched.writeUInt32LE(compressed.length, offset + crcOffset + 4);
        patched.writeUInt32LE(bytes.length, offset + crcOffset + 8);
    }
    const verified = readEmbeddedMainJs(patched);
    if (verified.base !== archive.base || verified.end !== archive.end || !verified.main.bytes.equals(bytes)
        || verified.entries.length !== archive.entries.length || patched.length !== buffer.length) throw new Error('embedded ZIP readback mismatch');
    for (let index = 0; index < archive.entries.length; index++) {
        const before = archive.entries[index];
        const after = verified.entries[index];
        if (before.name !== after.name || before.local !== after.local || before.central !== after.central
            || (before !== main && (!before.bytes.equals(after.bytes)
                || !buffer.subarray(before.local, before.dataEnd).equals(patched.subarray(after.local, after.dataEnd))))) throw new Error('embedded ZIP changed another member');
    }
    return patched;
}

const TOOL_CARD_SOURCE_MARKER = '/* --- ANTIGRAVITY TOOL CARD SOURCE --- */';

function patchWindowsToolCardArchiveBuffer(buffer) {
    // 2.31.0+ uses external Native frontend delivery (lib/frontend-assets.js); legacy <= 2.29.1 embedded ZIP rewriters have been retired.
    return buffer;
}

function isModifiedToolCardBuild(buffer, hash) {
    if (hash === OFFICIAL_WINDOWS_2352_SHA256 || hash === OFFICIAL_WINDOWS_2360_SHA256 || hash === OFFICIAL_WINDOWS_2370_SHA256 || hash === OFFICIAL_WINDOWS_2380_SHA256 || hash === OFFICIAL_WINDOWS_2390_SHA256 || hash === OFFICIAL_WINDOWS_2400_SHA256 || hash === OFFICIAL_WINDOWS_2401_SHA256 || hash === OFFICIAL_WINDOWS_2411_SHA256 || hash === OFFICIAL_WINDOWS_2412_SHA256 || hash === OFFICIAL_WINDOWS_2420_SHA256) return false;
    if (buffer.includes(WINDOWS_2352_BUILD_ID) || buffer.includes(WINDOWS_2360_BUILD_ID) || buffer.includes(WINDOWS_2370_BUILD_ID) || buffer.includes(WINDOWS_2380_BUILD_ID) || buffer.includes(WINDOWS_2390_BUILD_ID) || buffer.includes(WINDOWS_2400_BUILD_ID) || buffer.includes(WINDOWS_2401_BUILD_ID) || buffer.includes(WINDOWS_2411_BUILD_ID) || buffer.includes(WINDOWS_2412_BUILD_ID) || buffer.includes(WINDOWS_2420_BUILD_ID)) return true;
    if (hash === OFFICIAL_WINDOWS_2282_SHA256 || hash === OFFICIAL_WINDOWS_2290_SHA256 || hash === OFFICIAL_WINDOWS_2291_SHA256 || hash === OFFICIAL_WINDOWS_2310_SHA256 || hash === OFFICIAL_WINDOWS_2312_SHA256 || hash === OFFICIAL_WINDOWS_2320_SHA256 || hash === OFFICIAL_WINDOWS_2321_SHA256 || hash === OFFICIAL_WINDOWS_2322_SHA256 || hash === OFFICIAL_WINDOWS_2330_SHA256 || hash === OFFICIAL_WINDOWS_2340_SHA256 || hash === OFFICIAL_WINDOWS_2351_SHA256) return false;
    if (buffer.includes(WINDOWS_2282_BUILD_ID) || buffer.includes(WINDOWS_2290_BUILD_ID) || buffer.includes(WINDOWS_2291_BUILD_ID) || buffer.includes(WINDOWS_2310_BUILD_ID) || buffer.includes(WINDOWS_2312_BUILD_ID) || buffer.includes(WINDOWS_2320_BUILD_ID) || buffer.includes(WINDOWS_2321_BUILD_ID) || buffer.includes(WINDOWS_2322_BUILD_ID) || buffer.includes(WINDOWS_2330_BUILD_ID) || buffer.includes(WINDOWS_2340_BUILD_ID) || buffer.includes(WINDOWS_2351_BUILD_ID)) return true;
    if (buffer.length !== OFFICIAL_WINDOWS_2282_BYTES && buffer.length !== OFFICIAL_WINDOWS_2290_BYTES && buffer.length !== OFFICIAL_WINDOWS_2291_BYTES && buffer.length !== OFFICIAL_WINDOWS_2310_BYTES && buffer.length !== OFFICIAL_WINDOWS_2312_BYTES && buffer.length !== OFFICIAL_WINDOWS_2320_BYTES && buffer.length !== OFFICIAL_WINDOWS_2321_BYTES && buffer.length !== OFFICIAL_WINDOWS_2322_BYTES && buffer.length !== OFFICIAL_WINDOWS_2330_BYTES && buffer.length !== OFFICIAL_WINDOWS_2340_BYTES && buffer.length !== OFFICIAL_WINDOWS_2351_BYTES) return false;
    let archive;
    try { archive = readEmbeddedMainJs(buffer, false); } catch { return false; }
    return archive.main.bytes.includes(Buffer.from(TOOL_CARD_SOURCE_MARKER));
}

function isEquivalentPatchedToolCardArchive(current, expected, official, previousSourceHashes) {
    if (current.length !== expected.length || current.length !== official.length) return false;
    try {
        const before = readEmbeddedMainJs(official, false).main;
        const actual = readEmbeddedMainJs(current, false).main;
        const sourceMatches = previousSourceHashes ? previousSourceHashes.has(sha256(actual.bytes))
            : actual.bytes.equals(readEmbeddedMainJs(expected, false).main.bytes);
        if (!sourceMatches || actual.local !== before.local || actual.central !== before.central
            || actual.dataStart !== before.dataStart || actual.dataEnd > before.dataEnd
            || !current.subarray(actual.dataEnd, before.dataEnd).every(byte => byte === 0)) return false;
        // Different zlib versions may encode the exact same source differently.
        let cursor = 0;
        for (const [start, end] of [[before.local + 14, before.local + 26], [before.dataStart, before.dataEnd], [before.central + 16, before.central + 28]]) {
            if (!current.subarray(cursor, start).equals(expected.subarray(cursor, start))) return false;
            cursor = end;
        }
        return current.subarray(cursor).equals(expected.subarray(cursor));
    } catch { return false; }
}

module.exports = { OFFICIAL_WINDOWS_2420_SHA256, WINDOWS_2420_BUILD_ID, OFFICIAL_DARWIN_2420_SHA256,
    OFFICIAL_WINDOWS_2412_SHA256, WINDOWS_2412_BUILD_ID, OFFICIAL_DARWIN_2412_SHA256,
    OFFICIAL_WINDOWS_2411_SHA256, WINDOWS_2411_BUILD_ID, OFFICIAL_DARWIN_2411_SHA256,
    OFFICIAL_WINDOWS_2401_SHA256, WINDOWS_2401_BUILD_ID, OFFICIAL_DARWIN_2401_SHA256,
    OFFICIAL_WINDOWS_2400_SHA256, WINDOWS_2400_BUILD_ID, OFFICIAL_DARWIN_2400_SHA256,
    OFFICIAL_WINDOWS_2390_SHA256, WINDOWS_2390_BUILD_ID, OFFICIAL_DARWIN_2390_SHA256,
    OFFICIAL_WINDOWS_2380_SHA256, WINDOWS_2380_BUILD_ID, OFFICIAL_DARWIN_2380_SHA256,
    OFFICIAL_WINDOWS_2370_SHA256, WINDOWS_2370_BUILD_ID, OFFICIAL_DARWIN_2370_SHA256,
    OFFICIAL_WINDOWS_2360_SHA256, WINDOWS_2360_BUILD_ID, OFFICIAL_DARWIN_2360_SHA256,
    OFFICIAL_WINDOWS_2352_SHA256, WINDOWS_2352_BUILD_ID, OFFICIAL_DARWIN_2352_SHA256,
    OFFICIAL_WINDOWS_2351_SHA256, OFFICIAL_WINDOWS_2351_BYTES, WINDOWS_2351_BUILD_ID,
    OFFICIAL_WINDOWS_2340_SHA256, OFFICIAL_WINDOWS_2340_BYTES, WINDOWS_2340_BUILD_ID,
    OFFICIAL_WINDOWS_2330_SHA256, OFFICIAL_WINDOWS_2330_BYTES, WINDOWS_2330_BUILD_ID,
    OFFICIAL_WINDOWS_2322_SHA256, OFFICIAL_WINDOWS_2322_BYTES, WINDOWS_2322_BUILD_ID, OFFICIAL_WINDOWS_2321_SHA256, OFFICIAL_WINDOWS_2321_BYTES, WINDOWS_2321_BUILD_ID, OFFICIAL_WINDOWS_2320_SHA256, OFFICIAL_WINDOWS_2320_BYTES, WINDOWS_2320_BUILD_ID, OFFICIAL_WINDOWS_2282_SHA256, OFFICIAL_FRONTEND_SHA256, OFFICIAL_WINDOWS_2290_SHA256, OFFICIAL_FRONTEND_2290_SHA256,
    OFFICIAL_DARWIN_2290_SHA256, OFFICIAL_DARWIN_2291_SHA256, OFFICIAL_DARWIN_2312_SHA256, OFFICIAL_DARWIN_2312_BYTES, OFFICIAL_WINDOWS_2291_SHA256, OFFICIAL_FRONTEND_2291_SHA256, OFFICIAL_WINDOWS_2291_BYTES, WINDOWS_2291_BUILD_ID, OFFICIAL_WINDOWS_2310_SHA256, OFFICIAL_WINDOWS_2310_BYTES, WINDOWS_2310_BUILD_ID, OFFICIAL_FRONTEND_2310_SHA256, OFFICIAL_WINDOWS_2312_SHA256, OFFICIAL_WINDOWS_2312_BYTES, WINDOWS_2312_BUILD_ID, OFFICIAL_FRONTEND_2312_SHA256,
    OFFICIAL_DARWIN_2320_SHA256, OFFICIAL_DARWIN_2330_SHA256, OFFICIAL_DARWIN_2340_SHA256, OFFICIAL_DARWIN_2351_SHA256,
    PREVIOUS_TOOL_CARD_FRONTEND_HASHES, patchWindowsToolCardArchiveBuffer, isModifiedToolCardBuild,
    isEquivalentPatchedToolCardArchive, readEmbeddedMainJs, replaceEmbeddedMainJs };
