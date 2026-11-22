const fs = require('fs');
const path = require('path');

// The macOS HUD loads its own data: page. Translate only display values, including
// dynamic templates, while leaving state fields, app names and console messages intact.
const rules = {
    'hud.js': [
        ['<title>AGY Desktop HUD</title>', '<title>AGY 桌面控制浮层</title>'],
        ["title: 'AGY Desktop HUD'", "title: 'AGY 桌面控制浮层'"],
        ['id="status">AGY is controlling your Mac</div>', 'id="status">AGY 正在控制你的 Mac</div>'],
        ['id="stop">Stop</button>', 'id="stop">停止</button>'],
        ["end.textContent = 'Stopped'", "end.textContent = '已停止'"],
        ["end.textContent = 'Stop'", "end.textContent = '停止'"],
    ],
    'hudState.js': [
        ["text: 'Agent idle'", "text: '智能体空闲'"],
        ["text: 'AGY is controlling your Mac'", "text: 'AGY 正在控制你的 Mac'"],
        ['`AGY working in ${name} (background)`', '`AGY 正在后台操作 ${name}`'],
        ["'AGY working in the background'", "'AGY 正在后台运行'"],
    ],
    'hudAgents.js': [
        ["${app || 'starting'} · ${stopped ? 'stopped' : paused ? 'paused' : m}", "${app || '正在启动'} · ${stopped ? '已停止' : paused ? '已暂停' : m === 'foreground' ? '前台' : '后台'}"],
        ['`${working} AGY agents working`', '`${working} 个 AGY 智能体正在运行`'],
        ["stopped === 1 ? 'Agent stopped' : `${stopped} agents stopped`", "stopped === 1 ? '智能体已停止' : `${stopped} 个智能体已停止`"],
        ['`${text} (+${stopped} stopped)`', '`${text}（另有 ${stopped} 个已停止）`'],
    ],
};

const versionRules = {
    '2.33.0': {
        'hud.js': [
            ['id="resume">Resume</button>', 'id="resume">继续</button>'],
        ],
        'hudState.js': [
            ["text: 'Agent paused — you have control'", "text: '智能体已暂停，你可以操作电脑'"],
        ],
    },
    '2.34.0': {
        'hud.js': [
            ['id="resume" title="Let agents use this Mac again. The stopped task does not restart.">Allow again</button>',
                'id="resume" title="允许智能体再次使用此 Mac。已停止的任务不会重新启动。">重新允许</button>'],
        ],
        'hudState.js': [
            ["? 'You took over — agent stopped'", "? '你已接管，智能体已停止'"],
            [": 'Agent stopped';", ": '智能体已停止';"],
        ],
    },
};

function localizeDesktopHudSource(file, source, version = '2.33.0') {
    for (const [before, after] of [...rules[file], ...(versionRules[version][file] || [])]) {
        const originalCount = source.split(before).length - 1;
        const localizedCount = source.split(after).length - 1;
        if (originalCount === 0 && localizedCount === 1) continue;
        if (originalCount !== 1 || localizedCount !== 0) {
            throw new Error(`未能唯一识别桌面控制浮层 ${file} 的文案：${before}`);
        }
        source = source.replace(before, () => after);
    }
    return source;
}

function localizeDesktopHudBundles(tempDir, version) {
    for (const file of Object.keys(rules)) {
        const target = path.join(tempDir, 'dist', 'computer', file);
        fs.writeFileSync(target, localizeDesktopHudSource(file, fs.readFileSync(target, 'utf8'), version), 'utf8');
    }
}

module.exports = { localizeDesktopHudSource, localizeDesktopHudBundles };
