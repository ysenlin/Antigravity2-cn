const fs = require('fs');
const path = require('path');

function readArchiveHeaderSync(fd) {
    const sizeBuf = Buffer.alloc(8);
    const sizeRead = fs.readSync(fd, sizeBuf, 0, 8, 0);
    if (sizeRead !== 8) {
        throw new Error('Unable to read asar header size');
    }
    const headerSize = sizeBuf.readUInt32LE(4);
    const headerBuf = Buffer.alloc(headerSize);
    const headerRead = fs.readSync(fd, headerBuf, 0, headerSize, 8);
    if (headerRead !== headerSize) {
        throw new Error('Unable to read asar header');
    }
    const jsonLength = headerBuf.readUInt32LE(4);
    const header = JSON.parse(headerBuf.subarray(8, 8 + jsonLength).toString('utf8'));
    return { headerSize, header, dataOffset: 8 + headerSize };
}

function createSizeBuffer(headerBufLength) {
    const buf = Buffer.alloc(8);
    buf.writeUInt32LE(4, 0);
    buf.writeUInt32LE(headerBufLength, 4);
    return buf;
}

function createHeaderBuffer(headerJson) {
    const jsonBytes = Buffer.from(headerJson, 'utf8');
    const pad = (4 - (jsonBytes.length % 4)) % 4;
    const payloadSize = 4 + jsonBytes.length + pad;
    const buf = Buffer.alloc(8 + jsonBytes.length + pad);
    buf.writeUInt32LE(payloadSize, 0);
    buf.writeUInt32LE(jsonBytes.length, 4);
    jsonBytes.copy(buf, 8);
    return buf;
}

function walkFiles(dir, prefix, entries) {
    const names = fs.readdirSync(dir).sort();
    for (const name of names) {
        const abs = path.join(dir, name);
        const rel = prefix ? `${prefix}/${name}` : name;
        const st = fs.statSync(abs);
        if (st.isDirectory()) {
            walkFiles(abs, rel, entries);
        } else if (st.isFile()) {
            entries.push({ rel, abs, size: st.size });
        }
    }
}

function insertFileNode(root, relParts, fileNode) {
    let node = root;
    for (let i = 0; i < relParts.length - 1; i++) {
        const part = relParts[i];
        if (!node.files[part]) node.files[part] = { files: {} };
        node = node.files[part];
    }
    node.files[relParts[relParts.length - 1]] = fileNode;
}

function extractAll(src, dest) {
    const fd = fs.openSync(src, 'r');
    try {
        const { header, dataOffset } = readArchiveHeaderSync(fd);
        fs.mkdirSync(dest, { recursive: true });
        function walk(node, prefix) {
            if (node.files) {
                for (const [name, child] of Object.entries(node.files)) {
                    walk(child, prefix ? path.posix.join(prefix, name) : name);
                }
                return;
            }
            if (node.offset === undefined) return;
            const size = Number(node.size);
            const offset = dataOffset + Number(node.offset);
            const target = path.join(dest, prefix);
            fs.mkdirSync(path.dirname(target), { recursive: true });
            const buf = Buffer.alloc(size);
            const read = fs.readSync(fd, buf, 0, size, offset);
            if (read !== size) {
                throw new Error(`Unable to read asar entry ${prefix}: ${read}/${size}`);
            }
            fs.writeFileSync(target, buf);
        }
        walk(header, '');
    } finally {
        fs.closeSync(fd);
    }
}

function pack(srcDir, destFile) {
    const entries = [];
    walkFiles(srcDir, '', entries);
    const header = { files: {} };
    const chunks = [];
    let offset = 0;
    for (const entry of entries) {
        const content = fs.readFileSync(entry.abs);
        const relParts = entry.rel.split('/');
        insertFileNode(header, relParts, {
            size: content.length,
            offset: String(offset),
        });
        chunks.push(content);
        offset += content.length;
    }
    const headerBuf = createHeaderBuffer(JSON.stringify(header));
    const sizeBuf = createSizeBuffer(headerBuf.length);
    fs.mkdirSync(path.dirname(path.resolve(destFile)), { recursive: true });
    fs.writeFileSync(destFile, Buffer.concat([sizeBuf, headerBuf, ...chunks]));
}

module.exports = {
    extractAll,
    pack,
    readArchiveHeaderSync,
    createHeaderBuffer,
    createSizeBuffer,
};
