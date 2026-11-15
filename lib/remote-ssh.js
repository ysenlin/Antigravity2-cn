const fs = require('node:fs');
const path = require('node:path');
const dictionary = require('./dictionary');
const { writeFileWithRetry } = require('./io');

const RAW_SSH_DIALOG_FIELDS = 'antigravity.localization.rawSshDialogFields';
const SSH_TRANSLATION_MARKER = '/* --- SSH DISPLAY TRANSLATION --- */';
const asks = ['`${label} asks:`', '`${label} 请求输入：`'];
const SSH_FILES = [
    'disconnectedPage.js',
    'sshPrompts.js',
    'sshPromptPreload.js',
    'remoteManager.js',
    'sshErrorText.js',
    'sshArgs.js',
    'sshConnection.js',
    'sshBridge.js',
];

function sourceRules(dict) {
    const translated = key => {
        if (!Object.hasOwn(dict, key)) throw new Error(`SSH 文案缺少译文：${key}`);
        return dict[key];
    };
    const literal = source => [source, JSON.stringify(translated(source.slice(1, -1)))];
    const html = (prefix, label, suffix) => [prefix + label + suffix, prefix + translated(label) + suffix];
    return {
        'disconnectedPage.js': [
            ['<html lang="en">', '<html lang="zh-CN">'],
            literal("'Reconnecting…'"),
            literal("'Disconnected'"),
            ['`Reconnecting to ${host}…`', '`正在重新连接到 ${host}…`'],
            ['`Disconnected from ${host}`', '`已断开与 ${host} 的连接`'],
            ['`Agents keep running on ${host}.`', '`智能体会继续在 ${host} 上运行。`'],
            ['`Agents keep running on ${host} unless its server stopped.`', '`只要服务器未停止，智能体就会继续在 ${host} 上运行。`'],
            html('href="${action(\'reconnect\')}">', 'Reconnect', '</a>'),
            html('href="${action(\'close\')}">', 'Close', '</a>'),
        ],
        'sshPrompts.js': [
            ['<html${dark', '<html lang="zh-CN"${dark'],
            html('<div id="retry" class="note" hidden>', 'Asked again: your last answer may not have worked.', '</div>'),
            html('<div id="long" class="note" hidden>', "That's too long.", '</div>'),
            html('<button id="cancel">', 'Cancel', '</button>'),
            html('<button id="continue">', 'Continue', '</button>'),
            asks,
            ['detail: message,\n            buttons:',
                `detail: message, [Symbol.for(${JSON.stringify(RAW_SSH_DIALOG_FIELDS)})]: ['detail'],\n            buttons:`],
        ],
        'sshPromptPreload.js': [
            [`asks.textContent = ${asks[0]};`, `asks.textContent = ${asks[1]};`],
        ],
        'remoteManager.js': [
            ['`Stop the Antigravity server on ${entry.label}?`', '`要停止 ${entry.label} 上的 Antigravity 服务器吗？`'],
            ['`Not connected to ${label}`', '`未连接到 ${label}`'],
            literal("'Reconnect first, then stop its server.'"),
            ['`Sign in to your organization for ${entry.label}?`', '`要为 ${entry.label} 登录你的组织账号吗？`'],
            ['\'Continue only if you just chose to sign in with your organization \' +\n                `in this window. ${entry.label} will get access to your ` +\n                "organization\'s Google Cloud account.\\n" +',
                '`只有在此窗口中主动选择了组织账号登录时才继续。${entry.label} 将获得你组织的 Google Cloud 账号访问权限。\\n` +'],
            ['`Workforce pool: ${names[1]}  Provider: ${names[2]}`', '`员工身份池：${names[1]}  提供方：${names[2]}`'],
            ['`Identity provider: ${provider}`', '`身份提供方：${provider}`'],
            ['await electron_1.dialog.showMessageBox(parent, options);',
                `await electron_1.dialog.showMessageBox(parent, { ...options, [Symbol.for(${JSON.stringify(RAW_SSH_DIALOG_FIELDS)})]: ['message', 'detail'] });`],
        ],
        'sshErrorText.js': [
            ['`Error code: ${err.code}\\nLogs: ${logPath()}`', '`错误代码：${err.code}\\n日志：${logPath()}`'],
            ['`${label} reported: ${text}`', '`${label} 报告：${text}`'],
            literal("'The connection was closed before it finished.'"),
            ['`${what}\\nFile: ${note} on ${label}`', '`${what}\\n${label} 上的文件：${note}`'],
            ['`${text}\\nLogs: ${logPath()}`', '`${text}\\n日志：${logPath()}`'],
        ],
        'sshArgs.js': [
            ...[
                '"That SSH host isn\'t valid. Enter an alias from your SSH config or a host like user@host or user@host:2222."',
                "'SSH authentication failed. Check your password, code or keys, then try again.'",
                "'SSH authentication failed. Click Reconnect to sign in again.'",
                '"SSH authentication failed. Antigravity can\'t answer password or code prompts on Windows yet: set up key-based login with ssh-agent, then try again."',
                '"The host\'s SSH key is unknown or has changed. Save it with ssh in a terminal. If it changed, ask the host\'s owner first: the connection may be intercepted."',
                '"The host\'s SSH key has changed or isn\'t trusted. If it changed, ask the host\'s owner first: the connection may be intercepted."',
                "'SSH port forwarding failed. Make sure the server allows TCP forwarding (AllowTcpForwarding) for your account, then try again.'",
                '"The SSH host isn\'t supported. Antigravity needs Linux on x64 or arm64 with glibc 2.26 or newer."',
                "'Another host that shares your home directory runs the Antigravity server. Connect to that host instead.'",
                '"Couldn\'t install the Antigravity server on the SSH host. Make sure it has free disk space, and that it or this computer can download from the internet."',
                "'The Antigravity server on the SSH host stopped. Reconnect to start it again.'",
                "'The SSH connection closed. Check your network connection, then reconnect.'",
                "'The connection was cancelled.'",
                '"Couldn\'t connect to the SSH host. Try ssh to it in a terminal, and see the Antigravity log for details."',
            ].map(literal),
            ['`Couldn\'t connect to the SSH host (${String(code)}).`', '`无法连接到 SSH 主机（${String(code)}）。`'],
            ['`Couldn\'t connect to the SSH host. Check its name, your network and ssh config (e.g. a ProxyCommand), and that ssh to it works in a terminal${prompts === \'no\' ? \' without a prompt\' : \'\'}.`',
                '`无法连接到 SSH 主机。请检查主机名、网络及 SSH 配置（如 ProxyCommand），并确认在终端中可以${prompts === \'no\' ? \'免交互\' : \'\'}使用 ssh 连接。`'],
            ['`The Antigravity server failed to start on the SSH host. See its log in ~/${types_1.REMOTE_INSTALL_ROOT}/data on that host.`',
                '`SSH 主机上的 Antigravity 服务器启动失败。请查看该主机上 ~/${types_1.REMOTE_INSTALL_ROOT}/data 中的日志。`'],
        ],
        'sshConnection.js': [
            ['`Connecting to ${this.label}…`', '`正在连接到 ${this.label}…`'],
            ['`Uploading the Antigravity server to ${this.label}…`', '`正在将 Antigravity 服务器上传到 ${this.label}…`'],
            ['`Connecting to the Antigravity server on ${this.label}…`', '`正在连接到 ${this.label} 上的 Antigravity 服务器…`'],
            ['`Checking ${label}…`', '`正在检查 ${label}…`'],
            ['`Waiting for another window to finish installing on ${label}…`', '`正在等待另一个窗口完成在 ${label} 上的安装…`'],
            ['`Replacing an invalid server binary on ${label}…`', '`正在替换 ${label} 上无效的服务器二进制文件…`'],
            ['`Downloading the Antigravity server on ${label}…`', '`正在 ${label} 上下载 Antigravity 服务器…`'],
            ['`Installed the Antigravity server on ${label}.`', '`已在 ${label} 上安装 Antigravity 服务器。`'],
            ['`Starting the Antigravity server on ${label}…`', '`正在启动 ${label} 上的 Antigravity 服务器…`'],
            ['`Connecting to the running server on ${label}…`', '`正在连接到 ${label} 上运行的服务器…`'],
        ],
        'sshBridge.js': [
            literal("'Enter an SSH host, for example \"devbox\" or \"user@host\".'"),
            literal("'The SSH config file must be a path of at most 4 KiB.'"),
        ],
    };
}

function localizeRemoteSshSource(file, source, rules = sourceRules(dictionary.loadDictionary())) {
    const occurrences = text => source.split(text).length - 1;
    const marked = occurrences(SSH_TRANSLATION_MARKER);
    if (marked > 1) throw new Error(`SSH ${file} 汉化标记重复`);
    let result = source;
    for (const [before, after] of rules[file]) {
        if (occurrences(before) !== 1 - marked || occurrences(after) !== marked) {
            throw new Error(`SSH ${file} 文案锚点缺失、重复或已部分修改：${before}`);
        }
        if (!marked) result = result.replace(before, () => after);
    }
    if (marked) return source;
    const newline = source.includes('\r\n') ? '\r\n' : '\n';
    return result + (result.endsWith(newline) ? '' : newline) + SSH_TRANSLATION_MARKER + newline;
}

function remoteSshSurfaces(tempDir) {
    const dist = path.join(tempDir, 'dist');
    const remote = path.join(dist, 'remote');
    const main = path.join(dist, 'main.js');
    const importsSsh = fs.existsSync(main) && /require\(["']\.\/remote\/(?:remoteManager|sshBridge)["']\)/.test(fs.readFileSync(main, 'utf8'));
    if (!importsSsh && !fs.existsSync(remote)) return [];
    return SSH_FILES.map(file => `dist/remote/${file}`);
}

function localizeRemoteSshBundles(tempDir) {
    const surfaces = remoteSshSurfaces(tempDir);
    if (!surfaces.length) return;
    const rules = sourceRules(dictionary.loadDictionary());
    const planned = surfaces.map(relativePath => {
        const target = path.join(tempDir, relativePath);
        const original = fs.readFileSync(target, 'utf8');
        return [target, localizeRemoteSshSource(path.basename(target), original, rules)];
    });
    for (const [target, source] of planned) writeFileWithRetry(target, source, 'utf8');
}

module.exports = { RAW_SSH_DIALOG_FIELDS, remoteSshSurfaces, localizeRemoteSshSource, localizeRemoteSshBundles };
