const fs = require('fs');
const path = require('path');
const DICTS_FOLDER = 'dicts';

function normalizeText(text) {
    if (!text) return "";
    return text.replace(/\s+/g, ' ')
               .trim()
               .replace(/’/g, "'")
               .replace(/‘/g, "'")
               .replace(/“/g, '"')
               .replace(/”/g, '"');
}

function loadDictionaryFromDir(dictsDir) {
    if (!fs.existsSync(dictsDir) || !fs.statSync(dictsDir).isDirectory()) {
        throw new Error(`词典目录不存在: ${dictsDir}`);
    }

    const totalMap = {};
    const files = fs.readdirSync(dictsDir).filter(file => file.endsWith('.json')).sort();
    if (files.length === 0) {
        throw new Error(`词典目录中没有 JSON 文件: ${dictsDir}`);
    }

    for (const file of files) {
        const filePath = path.join(dictsDir, file);
        let data;
        try {
            data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        } catch (error) {
            throw new Error(`词典 ${file} 读取或解析失败: ${error.message}`);
        }
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
            throw new Error(`词典 ${file} 必须是 JSON 对象`);
        }
        for (const [k, v] of Object.entries(data)) {
            const normK = normalizeText(k);
            if (normK) {
                totalMap[normK] = v;
            }
        }
    }
    return totalMap;
}

function loadDictionary() {
    return loadDictionaryFromDir(path.join(__dirname, '..', DICTS_FOLDER));
}

module.exports = {
    normalizeText,
    loadDictionaryFromDir,
    loadDictionary
};
