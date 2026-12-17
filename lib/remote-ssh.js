const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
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

function sourceRules(dict, file, modern = false) {
    const translated = key => {
        if (!Object.hasOwn(dict, key)) throw new Error(`SSH 文案缺少译文：${key}`);
        return dict[key];
    };
    const literal = source => [source, JSON.stringify(translated(source.slice(1, -1)))];
    const html = (prefix, label, suffix) => [prefix + label + suffix, prefix + translated(label) + suffix];
    if (file === 'signInCallback.js') {
        const failureTitle = JSON.stringify(translated("Sign-in didn't finish"));
        const successTitle = JSON.stringify(translated('You have successfully authenticated.'));
        const successBody = JSON.stringify(translated('You can close this tab and return to Antigravity.'));
        return { [file]: [
            ['<!doctype html><html lang="en">', '<!doctype html><html lang="zh-CN">'],
            ["page('You have successfully authenticated.', 'You can close this tab and return to Antigravity.')",
                `page(${successTitle}, ${successBody})`],
            ["respond(res, 404, 'text/plain; charset=utf-8', 'Not found\\n');",
                `respond(res, 404, 'text/plain; charset=utf-8', ${JSON.stringify(translated('Not found') + '\n')});`],
            ['page("Sign-in didn\'t finish", `Antigravity couldn\'t reach ${host} to finish signing in. ` +\n        \'Sign in again from Antigravity.\')',
                'page(' + failureTitle + ', `Antigravity 无法连接到 ${host} 完成登录。请从 Antigravity 重新登录。`)'],
            ['page("Sign-in didn\'t finish", \'This sign-in came back from another server than the sign-in page you \' +\n        `agreed to, so Antigravity didn\'t pass it on to ${host}.`)',
                'page(' + failureTitle + ', `登录结果来自未经你确认的服务器，Antigravity 未将登录结果转发到 ${host}。`)'],
            ['page("Sign-in didn\'t finish", `Antigravity on ${host} couldn\'t finish signing in (HTTP ${status}). ` +\n        \'Sign in again from Antigravity.\')',
                'page(' + failureTitle + ', `${host} 上的 Antigravity 未能完成登录（HTTP ${status}）。请从 Antigravity 重新登录。`)'],
        ] };
    }
    const rules = {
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
    if (!modern) return rules;
    rules['disconnectedPage.js'] = rules['disconnectedPage.js'].slice(0, -2).concat([
        literal("'Reconnect'"), literal("'Stop Server'"), literal("'Close'"),
        literal("'Restarting…'"),
        literal("'This window opens it again once it has started.'"),
        ['`Restarting the Antigravity server on ${host}…`', '`正在重启 ${host} 上的 Antigravity 服务器…`'],
        ['`Its server on ${host} stopped, and its agents with it.`', '`${host} 上的服务器已停止，其智能体也随之停止。`'],
        ['`Its agents on ${host} stopped with it.`', '`${host} 上的智能体已随服务器停止。`'],
    ]);
    rules['sshPrompts.js'] = [
        ['<html lang="en"${dark', '<html lang="zh-CN"${dark'],
        rules['sshPrompts.js'][1],
        html('<div id="long" class="note" role="alert" hidden>', "That's too long.", '</div>'),
        html('<button id="cancel" class="secondary">', 'Cancel', '</button>'),
        html('<button id="continue" class="primary">', 'Continue', '</button>'),
        ['<p class="context">Connecting to <span', '<p class="context">正在连接到 <span'],
        ['message: title,\n            detail: text,\n            buttons:', `message: title,\n            detail: text, [Symbol.for(${JSON.stringify(RAW_SSH_DIALOG_FIELDS)})]: ['message', 'detail'],\n            buttons:`],
        ['`Trust ${hostName(host.split(\' (\')[0])}?`', '`信任 ${hostName(host.split(\' (\')[0])}？`'],
        ['`Connect to ${hostName(host)} anyway?`', '`仍要连接到 ${hostName(host)} 吗？`'],
        ['`Add ${baseName(key.split(\' (\')[0])} to ssh-agent?`', '`将 ${baseName(key.split(\' (\')[0])} 添加到 ssh-agent 吗？`'],
        literal("'Accept updated host keys?'"),
        literal("'Touch your security key'"),
        ['`Question from ${who}`', '`来自 ${who} 的问题`'],
        ['`Verification code for ${who}`', '`${who} 的验证码`'],
        ['`Password for ${who}`', '`${who} 的密码`'],
        ['`PIN for ${who}`', '`${who} 的 PIN`'],
        ['`Sign in to ${who}`', '`登录 ${who}`'],
        ['`${asked[0]} for ${hostPromptsMarked ? asked[1] : label}`', '`${hostPromptsMarked ? asked[1] : label} 的${' + JSON.stringify(Object.fromEntries(['Password', 'Current password', 'New password', 'Confirm new password', 'Passphrase', 'PIN'].map(key => [key, translated(key)]))) + '[asked[0]] ?? asked[0]}`'],
    ];
    rules['sshErrorText.js'] = rules['sshErrorText.js'].filter(([before]) => !before.includes('File: ${note}')).concat([
        ["`Windows SSH hosts aren't supported yet. ${sshArgs_1.LINUX_HOST_NEEDED}`", '`暂不支持 Windows SSH 主机。${sshArgs_1.LINUX_HOST_NEEDED}`'],
    ]);
    rules['sshArgs.js'] = rules['sshArgs.js'].filter(([before]) => !before.includes('The SSH host isn\'t supported.') && !before.includes('Another host that shares')).concat([
        literal("'Antigravity needs a Linux host on x64 or arm64 with glibc 2.26 or newer.'"),
        literal('"SSH can\'t use your SSH config file. Fix the problem ssh reports, or choose another config file."'),
        literal("'Another host that shares your home directory runs the Antigravity server. Connect to that host, or connect again and choose Take Over.'"),
        ["`The SSH host isn't supported. ${exports.LINUX_HOST_NEEDED} Windows and macOS hosts aren't supported yet.`", '`不支持此 SSH 主机。${exports.LINUX_HOST_NEEDED} 暂不支持 Windows 和 macOS 主机。`'],
    ]);
    rules['remoteManager.js'].push(
        ['`Finish this sign-in on ${entry.label}?`', '`要在 ${entry.label} 上完成此次登录吗？`'],
        ['`Continue only if you just chose to sign in from the ${entry.label} ` +\n                \'window. Your browser opens the sign-in page; once you sign in, \' +\n                `${entry.label} gets access to that account.\\n` +\n                `Sign-in page: ${(0, types_1.sanitizeRemoteText)(new URL(origin).host, 200)}`',
            '`只有在刚刚从 ${entry.label} 窗口主动选择了登录时才继续。浏览器将打开登录页面；登录后，${entry.label} 将获得该账号的访问权限。\\n登录页面：${(0, types_1.sanitizeRemoteText)(new URL(origin).host, 200)}`'],
        ["`This window's Antigravity server runs on ${host}, another machine that shares your home directory.`", '`此窗口的 Antigravity 服务器运行在与你共享主目录的另一台机器 ${host} 上。`'],
        ['`Your Antigravity server runs on ${host}, another machine that shares your home directory.`', '`你的 Antigravity 服务器运行在与你共享主目录的另一台机器 ${host} 上。`'],
        ['`${host}, another machine that shares your home directory, started your Antigravity server.`', '`与你共享主目录的另一台机器 ${host} 启动了你的 Antigravity 服务器。`'],
        ['`${label} reached ${here} this time. Cancel and reconnect to try again for ${host}, or take over to stop the server on ${host}, and its agents, and run it on ${here} instead.`', '`${label} 本次连接到了 ${here}。取消并重新连接可尝试连接到 ${host}；也可以接管，停止 ${host} 上的服务器及其智能体，转而在 ${here} 上运行。`'],
        ['`${label} reached ${here}. Take over to stop the server on ${host}, and its agents, and run it on ${here} instead. To keep it running, connect to ${host}.`', '`${label} 连接到了 ${here}。接管将停止 ${host} 上的服务器及其智能体，转而在 ${here} 上运行。如需保持其运行，请连接到 ${host}。`'],
        ['`${label} reached ${here}. Take over only if that server no longer runs, for example if ${host} was shut down or replaced: if it still runs, both servers would write the same files. To check, connect to ${host}.`', '`${label} 连接到了 ${here}。仅在原服务器已停止运行时接管，例如 ${host} 已关机或被替换：如果它仍在运行，两台服务器将写入同一组文件。请连接到 ${host} 进行确认。`'],
    );
    if (modern === 'restartSheet') {
        rules['remoteManager.js'].push(
            ['`${entry.label} still runs Antigravity server ${running}.`', '`${entry.label} 仍在运行 Antigravity 服务器 ${running}。`'],
            ['`${label} is running server ${running}; this app is ${expected}. Restart the server now?`', '`${label} 正在运行服务器 ${running}；此应用的版本为 ${expected}。现在重启服务器吗？`'],
            ["`Any ${what} still running on it stops. The server starts again with this app's version.`", '`仍在其上运行的所有${terminals === 0 ? \'智能体或任务\' : \'智能体、任务或终端\'}都将停止。服务器将以此应用的版本重新启动。`'],
        );
    } else if (modern === 'autoReplace' || modern === 'rendererFailurePage') {
        rules['remoteManager.js'].push(
            ['`${entry.label} is still running an older Antigravity server (${(0, types_1.sanitizeRemoteText)(running.version, 64)}) instead of ${sshSession.expectedVersion}.`', '`${entry.label} 仍在运行旧版 Antigravity 服务器（${(0, types_1.sanitizeRemoteText)(running.version, 64)}），而非 ${sshSession.expectedVersion}。`'],
        );
    }
    if (modern === 'rendererFailurePage') {
        rules['remoteManager.js'].push(
            ['detail: `Could not load ${label} (${errorDescription || errorCode}).`', 'detail: `无法加载 ${label}（${errorDescription || errorCode}）。`'],
            ['detail: `The window stopped unexpectedly (${reason}).`', 'detail: `窗口意外停止（${reason}）。`'],
        );
    }
    return rules;
}

function isModernSource(file, source) {
    if (file === 'disconnectedPage.js') {
        return source.includes('const BUTTON_LABELS =') || source.includes('const BODY_BUTTON_LABELS =');
    }
    if (file === 'remoteManager.js') {
        if (!source.includes('function takeOverSheet(')) return false;
        if (source.includes('function restartSheet(')) return 'restartSheet';
        if (source.includes("contents.on('did-fail-load',") || source.includes("contents.on('render-process-gone',")) return 'rendererFailurePage';
        if (source.includes('SERVER_TOO_OLD')) return 'autoReplace';
        return true;
    }
    const anchors = { 'sshPrompts.js': 'exports.promptTitle =', 'sshErrorText.js': 'const WINDOWS_UNAME =', 'sshArgs.js': 'exports.LINUX_HOST_NEEDED =' };
    return !!anchors[file] && source.includes(anchors[file]);
}

function localizeRemoteSshSource(file, source, rules) {
    // 2.33.0's preload only passes raw host, localized title and raw message through.
    if (file === 'sshPromptPreload.js' && source.includes('heading.textContent = title;')) {
        if (createHash('sha256').update(source).digest('hex') !== '3da66b3c8b47ce2d010d0604c5c24ae1e5c1a4f401acde908352a36a88588603') throw new Error('SSH sshPromptPreload.js 未知透传结构');
        return source;
    }
    rules ??= sourceRules(dictionary.loadDictionary(), file, isModernSource(file, source));
    const fileRules = [...rules[file]];
    if (file === 'remoteManager.js') {
        if (source.includes("title: 'Microphone access'") || source.includes("title: '麦克风权限'")) {
            fileRules.push(
                ["title: 'Microphone access',", "title: '麦克风权限',"],
                ['message: `Allow ${label} to use your microphone?`,', 'message: `允许 ${label} 使用您的麦克风吗？`,'],
                ["detail: `The page in this window comes from ${label}. If you allow it, that ` +\n                \"host can use this computer's microphone for voice whenever one of \" +\n                'its windows is open. Antigravity asks again after you quit it.',",
                    "detail: `此窗口中的页面来自 ${label}。如果允许，只要打开了该主机的任一窗口，它就可以使用此计算机的麦克风进行语音输入。退出 Antigravity 后将再次询问。`,"],
            );
        }
        if (source.includes("title: 'Choose another SSH config file'") || source.includes("title: '选择其他 SSH 配置文件'")) {
            fileRules.push(
                ["title: 'Choose another SSH config file',", "title: '选择其他 SSH 配置文件',"],
                ["buttons: ['Choose Another File…', 'Cancel'],", "buttons: ['选择其他文件…', '取消'],"],
                ["message: `${name} can't be the SSH config file`,", "message: `${name} 不能作为 SSH 配置文件`,"],
            );
        }
    }
    const occurrences = text => source.split(text).length - 1;
    const marked = occurrences(SSH_TRANSLATION_MARKER);
    if (marked > 1) throw new Error(`SSH ${file} 汉化标记重复`);
    let result = source;
    for (const [before, after] of fileRules) {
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
    const files = SSH_FILES.map(file => `dist/remote/${file}`);
    if (fs.existsSync(path.join(remote, 'signInCallback.js')) || ['sshConnection.js', 'signInUrls.js'].some(file => {
        const importer = path.join(remote, file);
        return fs.existsSync(importer) && /require\(["']\.\/signInCallback["']\)/.test(fs.readFileSync(importer, 'utf8'));
    })) files.push('dist/remote/signInCallback.js');
    return files;
}

function localizeRemoteSshBundles(tempDir) {
    const surfaces = remoteSshSurfaces(tempDir);
    if (!surfaces.length) return;
    const dict = dictionary.loadDictionary();
    const planned = surfaces.map(relativePath => {
        const target = path.join(tempDir, relativePath);
        const original = fs.readFileSync(target, 'utf8');
        const file = path.basename(target);
        return [target, localizeRemoteSshSource(file, original, sourceRules(dict, file, isModernSource(file, original)))];
    });
    for (const [target, source] of planned) writeFileWithRetry(target, source, 'utf8');
}

module.exports = { RAW_SSH_DIALOG_FIELDS, remoteSshSurfaces, localizeRemoteSshSource, localizeRemoteSshBundles };
