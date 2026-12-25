const fs = require('fs');
const path = require('path');
const { loadDictionary } = require('./dictionary');
const { translateCompositeErrorText } = require('./composite-errors');
const { createMissingTranslationAudit } = require('./runtime-audit');
const { createRuntimeLabelTranslator } = require('./runtime-labels');
const { modelBadgeLabels } = require('./static-ui-labels');
const { SIGNATURE_START, SIGNATURE_END } = require('./constants');

// Production preload bundle: notification translation + shared pure helpers only.
// No DOM observer, no DOM guard/traversal code, and no duplicate dictionary copy.
const PRELOAD_SHARED_FILES = Object.freeze([
    'bootstrap.js',
    'time.js',
    'task-status.js',
    'text-context.js',
    'settings.js',
    'task-activity.js',
    'labels.js',
    'dynamic-quota-settings.js',
    'dynamic-counts-time.js',
    'dynamic-activity-errors.js',
    'dynamic-announcements.js',
    'attributes.js',
    'translate-node.js',
]);

// Legacy DOM traversal bundle retained strictly for offline audit & historical DOM tests.
const LEGACY_DOM_FILES = Object.freeze([
    'bootstrap.js',
    'time.js',
    'task-status.js',
    'text-context.js',
    'settings.js',
    'task-activity.js',
    'labels.js',
    'dynamic-quota-settings.js',
    'dynamic-counts-time.js',
    'dynamic-activity-errors.js',
    'dynamic-announcements.js',
    'guards.js',
    'attributes.js',
    'translate-node.js',
]);

function readRendererSource(file, { pureOnly = false } = {}) {
    const source = fs.readFileSync(path.join(__dirname, 'renderer', file), 'utf8').replace(/\r\n/g, '\n');
    if (pureOnly && file === 'translate-node.js') {
        const marker = '    let localizationTraversalVisited';
        const index = source.indexOf(marker);
        if (index < 0) throw new Error('Expected translate-node traversal boundary marker');
        return source.slice(0, index);
    }
    return source;
}

function buildRendererBundle(files, { pureOnly = false, compact = false } = {}) {
    const fullDict = loadDictionary();
    const dictJson = compact ? JSON.stringify(fullDict) : JSON.stringify(fullDict, null, 4);
    const body = files.map(file => readRendererSource(file, { pureOnly })).join('\n')
        .replace('COMPOSITE_ERROR_TRANSLATOR_PLACEHOLDER', () => translateCompositeErrorText.toString())
        .replace('RUNTIME_AUDIT_PLACEHOLDER', () => createMissingTranslationAudit.toString());
    const sharedLabels = `${createRuntimeLabelTranslator.toString()}\nconst runtimeLabels = createRuntimeLabelTranslator(Object.fromEntries(map));\nconst { isPureCountDetails, translateCountDetails } = runtimeLabels;\n`;
    const jsSource = `${SIGNATURE_START}\n(() => {\nconst modelBadgeLabels = ${JSON.stringify(modelBadgeLabels)};\n${body.replace('RUNTIME_LABELS_PLACEHOLDER', () => sharedLabels)}})();\n${SIGNATURE_END}`;
    return jsSource.replace('DICT_PLACEHOLDER', () => dictJson);
}

function generateJs(nativeFrontendId) {
    if (nativeFrontendId !== undefined && !/^[a-f0-9]{64}$/.test(nativeFrontendId)) {
        throw new Error('Invalid native frontend identity');
    }
    return buildRendererBundle(PRELOAD_SHARED_FILES, { pureOnly: true, compact: true });
}

function generateLegacyDomScript() {
    return buildRendererBundle(LEGACY_DOM_FILES, { pureOnly: false, compact: false });
}

module.exports = { generateJs, generateLegacyDomScript };
