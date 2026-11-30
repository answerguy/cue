const path = require('node:path');
const fs = require('node:fs');
const cp = require('node:child_process');

const SHELL_AND_SCRIPT_HOSTS = new Set([
  'powershell.exe',
  'pwsh.exe',
  'cmd.exe',
  'conhost.exe',
  'windowsterminal.exe',
  'wt.exe',
  'bash.exe',
  'sh.exe',
  'zsh.exe',
  'mintty.exe',
  'wscript.exe',
  'cscript.exe',
  'mshta.exe',
  'node.exe',
  'electron.exe',
  'code.exe',
  'cursor.exe',
  'python.exe',
  'python3.exe'
]);

function resolveStealthInputExePath() {
  const inputPath = path.join(__dirname, 'native', 'input.exe');
  const legacyPath = path.join(__dirname, 'native', 'stealth-input.exe');

  if (inputPath.includes('app.asar')) {
    const unpacked = inputPath.replace('app.asar', 'app.asar.unpacked');
    if (fs.existsSync(unpacked)) return unpacked;
    const legacyUnpacked = legacyPath.replace('app.asar', 'app.asar.unpacked');
    if (fs.existsSync(legacyUnpacked)) return legacyUnpacked;
  }

  if (fs.existsSync(inputPath)) return inputPath;
  if (fs.existsSync(legacyPath)) return legacyPath;
  return null;
}

function getWindowsParentChain(startPid = process.pid) {
  if (process.platform !== 'win32') return [];
  const exePath = resolveStealthInputExePath();
  if (!exePath) return [];
  try {
    const out = cp.execFileSync(exePath, ['--parent-chain', String(startPid)], {
      timeout: 1500,
      windowsHide: true,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    });
    const parsed = JSON.parse((out || '').trim() || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function parseLaunchedByArg(argv) {
  if (!Array.isArray(argv)) return null;
  for (let i = 0; i < argv.length; i++) {
    const arg = String(argv[i] || '');
    if (arg.startsWith('--launched-by=')) {
      return arg.slice('--launched-by='.length).trim();
    }
    if (arg === '--launched-by' && i + 1 < argv.length) {
      return String(argv[i + 1] || '').trim();
    }
  }
  return null;
}

/**
 * Determines whether Cue was explicitly launched by a user double-clicking
 * the executable in Windows Explorer, versus launched via install.ps1, a
 * shell/terminal, another script, or an unknown origin.
 *
 * Fail-safe contract: if origin cannot be safely determined, returns
 * `isManualExeLaunch: false` so callers assume portable behavior and clean
 * up the same-directory config file.
 */
function detectLaunchOrigin(options = {}) {
  const {
    platform = process.platform,
    isPackaged = false,
    argv = process.argv,
    env = process.env,
    pid = process.pid,
    ppid = process.ppid,
    stdinIsTTY = Boolean(process.stdin && process.stdin.isTTY),
    stdoutIsTTY = Boolean(process.stdout && process.stdout.isTTY),
    getParentChain = getWindowsParentChain
  } = options;

  const launchedByArg = parseLaunchedByArg(argv);
  if (launchedByArg) {
    return { isManualExeLaunch: false, reason: 'cli-launched-by', launchedBy: launchedByArg };
  }
  if (Array.isArray(argv) && argv.includes('--portable')) {
    return { isManualExeLaunch: false, reason: 'cli-portable' };
  }

  if (env && env.CUE_PORTABLE_MODE === '1') {
    return { isManualExeLaunch: false, reason: 'env-portable-mode' };
  }
  if (env && typeof env.CUE_LAUNCHED_BY === 'string' && env.CUE_LAUNCHED_BY.trim()) {
    return { isManualExeLaunch: false, reason: 'env-launched-by', launchedBy: env.CUE_LAUNCHED_BY.trim() };
  }
  if (env && (env.CUE_CONFIG_PATH || env.CUE_PORTABLE_CONFIG_PATH)) {
    return { isManualExeLaunch: false, reason: 'env-config-path' };
  }

  if (env && (env.WT_SESSION || env.TERM_PROGRAM || env.ConEmuPID || env.ANSICON || env.CI || env.PROMPT)) {
    return { isManualExeLaunch: false, reason: 'env-terminal' };
  }
  if (stdinIsTTY || stdoutIsTTY) {
    return { isManualExeLaunch: false, reason: 'tty-attached' };
  }

  if (!isPackaged) {
    return { isManualExeLaunch: false, reason: 'unpackaged-dev' };
  }
  if (platform !== 'win32') {
    return { isManualExeLaunch: false, reason: 'non-win32' };
  }

  let chain = [];
  try {
    chain = getParentChain(pid) || [];
  } catch (_) {
    chain = [];
  }

  if (!Array.isArray(chain) || chain.length < 2 || !chain[1]) {
    return { isManualExeLaunch: false, reason: 'parent-unknown' };
  }

  const selfEntry = chain[0];
  const parentEntry = chain[1];
  if (ppid && parentEntry.pid && parentEntry.pid !== ppid) {
    return { isManualExeLaunch: false, reason: 'parent-pid-mismatch', chain };
  }
  if (selfEntry && selfEntry.ppid && parentEntry.pid && selfEntry.ppid !== parentEntry.pid) {
    return { isManualExeLaunch: false, reason: 'parent-chain-mismatch', chain };
  }

  const parentName = String(parentEntry.name || '').trim().toLowerCase();
  if (!parentName) {
    return { isManualExeLaunch: false, reason: 'parent-unknown', chain };
  }

  // Case 1: Direct unpacked .exe launched directly by Windows Explorer
  if (parentName === 'explorer.exe') {
    return { isManualExeLaunch: true, reason: 'parent-explorer', parentName, chain };
  }

  // Case 2: Single-file NSIS portable .exe launched by Windows Explorer
  // (outer wrapper exe spawns inner unpacked exe and sets PORTABLE_EXECUTABLE_*)
  const hasPortableWrapperEnv = Boolean(env && (env.PORTABLE_EXECUTABLE_FILE || env.PORTABLE_EXECUTABLE_DIR));
  if (hasPortableWrapperEnv && !SHELL_AND_SCRIPT_HOSTS.has(parentName)) {
    const portableFile = env && env.PORTABLE_EXECUTABLE_FILE
      ? path.basename(String(env.PORTABLE_EXECUTABLE_FILE)).toLowerCase()
      : '';
    const wrapperMatches = !portableFile || parentName === portableFile;
    const grandparentEntry = chain[2];
    if (
      wrapperMatches &&
      grandparentEntry &&
      grandparentEntry.pid === parentEntry.ppid
    ) {
      const grandparentName = String(grandparentEntry.name || '').trim().toLowerCase();
      if (grandparentName === 'explorer.exe') {
        return {
          isManualExeLaunch: true,
          reason: 'grandparent-explorer',
          parentName,
          grandparentName,
          chain
        };
      }
      return {
        isManualExeLaunch: false,
        reason: grandparentName ? `grandparent-${grandparentName}` : 'grandparent-unknown',
        parentName,
        grandparentName,
        chain
      };
    }
  }

  return { isManualExeLaunch: false, reason: `parent-${parentName}`, parentName, chain };
}

module.exports = {
  SHELL_AND_SCRIPT_HOSTS,
  resolveStealthInputExePath,
  getWindowsParentChain,
  parseLaunchedByArg,
  detectLaunchOrigin
};
