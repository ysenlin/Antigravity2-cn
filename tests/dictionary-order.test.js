const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
    CANONICAL_DICTIONARY_FILES,
    loadDictionary,
    loadDictionaryFromDir,
    validateCanonicalDictionaryFiles,
} = require('../lib/dictionary');

const DICTS_DIR = path.join(__dirname, '..', 'dicts');

function dictionaryFiles() {
    return fs.readdirSync(DICTS_DIR)
        .filter(file => file.endsWith('.json'))
        .sort();
}

test('canonical dictionary files are complete and ordered by their filenames', () => {
    const files = dictionaryFiles();
    assert.deepEqual(
        files.filter(file => CANONICAL_DICTIONARY_FILES.includes(file)),
        CANONICAL_DICTIONARY_FILES,
    );
    assert.doesNotThrow(() => validateCanonicalDictionaryFiles(files));

    for (const requiredFile of CANONICAL_DICTIONARY_FILES) {
        assert.throws(
            () => validateCanonicalDictionaryFiles(files.filter(file => file !== requiredFile)),
            /词典目录缺少必需文件/,
            requiredFile,
        );
    }

    for (const obsoleteFile of ['common.json', 'page_settings.json']) {
        assert.throws(
            () => validateCanonicalDictionaryFiles([...files, obsoleteFile]),
            /词典旧整文件已废弃/,
        );
    }
});

test('canonical loader wiring rejects a missing shard or legacy container', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-canonical-dictionary-'));
    try {
        for (const [index, file] of CANONICAL_DICTIONARY_FILES.entries()) {
            fs.writeFileSync(
                path.join(tempDir, file),
                JSON.stringify({ [`canonical-key-${index}`]: String(index) }),
                'utf8',
            );
        }

        const loaded = loadDictionaryFromDir(tempDir, { requireCanonicalFiles: true });
        assert.equal(Object.keys(loaded).length, CANONICAL_DICTIONARY_FILES.length);

        const missingFile = CANONICAL_DICTIONARY_FILES[0];
        fs.rmSync(path.join(tempDir, missingFile));
        assert.throws(
            () => loadDictionaryFromDir(tempDir, { requireCanonicalFiles: true }),
            /词典目录缺少必需文件/,
        );

        fs.writeFileSync(path.join(tempDir, missingFile), JSON.stringify({ restored: '恢复' }), 'utf8');
        fs.writeFileSync(path.join(tempDir, 'common.json'), JSON.stringify({ legacy: '旧' }), 'utf8');
        assert.throws(
            () => loadDictionaryFromDir(tempDir, { requireCanonicalFiles: true }),
            /词典旧整文件已废弃/,
        );
    } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
    }
});

test('generic dictionary loading preserves shard order, normalized overwrites, and case order', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'antigravity-dictionary-'));
    try {
        fs.writeFileSync(
            path.join(tempDir, '01-first.json'),
            JSON.stringify({
                '  Shared  ': 'first',
                Case: 'upper-key',
                case: 'lower-key',
                First: 'first-key',
            }),
            'utf8',
        );
        fs.writeFileSync(
            path.join(tempDir, '02-second.json'),
            JSON.stringify({ Shared: 'second' }),
            'utf8',
        );

        assert.deepEqual(Object.entries(loadDictionaryFromDir(tempDir)), [
            ['Shared', 'second'],
            ['Case', 'upper-key'],
            ['case', 'lower-key'],
            ['First', 'first-key'],
        ]);
    } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
    }

    assert.ok(Object.keys(loadDictionary()).length > 0);
});

test('canonical dictionary shards contain zero normalized duplicate keys', () => {
    const { normalizeText } = require('../lib/dictionary');
    const seen = new Map();
    for (const file of CANONICAL_DICTIONARY_FILES) {
        const raw = JSON.parse(fs.readFileSync(path.join(DICTS_DIR, file), 'utf8'));
        for (const key of Object.keys(raw)) {
            const normKey = normalizeText(key);
            assert.ok(normKey.length > 0, `${file} contains an empty normalized key`);
            assert.equal(
                seen.has(normKey),
                false,
                `Duplicate normalized dictionary key "${normKey}" in ${file} (already owned by ${seen.get(normKey)})`,
            );
            seen.set(normKey, file);
        }
    }
});
