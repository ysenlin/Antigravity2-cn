const fs = require('fs');
const path = require('path');
const child_process = require('child_process');

function runCommandSync(cmd) {
    try {
        const out = child_process.execSync(cmd, { encoding: 'utf-8', stdio: 'pipe' });
        return { success: true, stdout: out, stderr: '' };
    } catch (e) {
        return { success: false, stdout: e.stdout || '', stderr: e.stderr || e.message };
    }
}

function runCommandFileSync(command, args) {
    try {
        const out = child_process.execFileSync(command, args, { encoding: 'utf-8', stdio: 'pipe' });
        return { success: true, stdout: out, stderr: '' };
    } catch (e) {
        return { success: false, stdout: e.stdout || '', stderr: e.stderr || e.message };
    }
}

function sleepSync(milliseconds) {
    if (milliseconds <= 0) return;
    const lock = new Int32Array(new SharedArrayBuffer(4));
    Atomics.wait(lock, 0, 0, milliseconds);
}

function retryFileOperation(operation, description) {
    let lastError;
    for (let attempt = 1; attempt <= 3; attempt++) {
        try {
            return operation();
        } catch (error) {
            lastError = error;
            if (attempt < 3) sleepSync(250);
        }
    }
    throw new Error(`${description} failed after 3 attempts: ${lastError.message}`);
}

function copyFileWithRetry(source, target) {
    return retryFileOperation(() => fs.copyFileSync(source, target), `copy ${source} to ${target}`);
}

function writeFileWithRetry(filePath, data, encoding) {
    return retryFileOperation(() => fs.writeFileSync(filePath, data, encoding), `write ${filePath}`);
}

function findNpmCli(tool) {
    const cliName = `${tool}-cli.js`;
    const candidates = [];
    if (tool === 'npm' && process.env.npm_execpath) {
        candidates.push(process.env.npm_execpath);
    }
    candidates.push(path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', cliName));

    if (process.platform === 'win32') {
        const whereResult = runCommandFileSync('where.exe', [`${tool}.cmd`]);
        if (whereResult.success) {
            for (const executable of whereResult.stdout.split(/\r?\n/).map(value => value.trim()).filter(Boolean)) {
                candidates.push(path.join(path.dirname(executable), 'node_modules', 'npm', 'bin', cliName));
            }
        }
    }

    return candidates.find(candidate => fs.existsSync(candidate)) || '';
}

function runNpmTool(tool, args) {
    const cli = findNpmCli(tool);
    if (cli) return runCommandFileSync(process.execPath, [cli, ...args]);
    const command = process.platform === 'win32' ? `${tool}.cmd` : tool;
    return runCommandFileSync(command, args);
}

function runNpxCommand(args) {
    return runNpmTool('npx', args);
}

module.exports = {
    runCommandSync,
    runCommandFileSync,
    sleepSync,
    retryFileOperation,
    copyFileWithRetry,
    writeFileWithRetry,
    runNpmTool,
    runNpxCommand
};
