const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');

const { detectLaunchOrigin, getWindowsParentChain } = require('../src/launch-origin');

function cleanArgs(overrides = {}) {
  return {
    platform: 'win32',
    isPackaged: true,
    argv: ['C:\\Users\\test\\EdgeUpdater.exe'],
    env: {},
    pid: 1000,
    ppid: 2000,
    stdinIsTTY: false,
    stdoutIsTTY: false,
    ...overrides
  };
}

test('detectLaunchOrigin returns isManualExeLaunch=true when direct unpacked exe is launched by explorer.exe', () => {
  const res = detectLaunchOrigin(cleanArgs({
    getParentChain: () => [
      { pid: 1000, ppid: 2000, name: 'EdgeUpdater.exe' },
      { pid: 2000, ppid: 500, name: 'explorer.exe' }
    ]
  }));
  assert.equal(res.isManualExeLaunch, true);
  assert.equal(res.reason, 'parent-explorer');
});

test('detectLaunchOrigin returns isManualExeLaunch=true when NSIS portable exe is double-clicked in explorer.exe', () => {
  const res = detectLaunchOrigin(cleanArgs({
    env: {
      PORTABLE_EXECUTABLE_DIR: 'C:\\Users\\test\\Desktop',
      PORTABLE_EXECUTABLE_FILE: 'C:\\Users\\test\\Desktop\\cue-win-x64.exe'
    },
    getParentChain: () => [
      { pid: 1000, ppid: 2000, name: 'EdgeUpdater.exe' },
      { pid: 2000, ppid: 3000, name: 'cue-win-x64.exe' },
      { pid: 3000, ppid: 500, name: 'explorer.exe' }
    ]
  }));
  assert.equal(res.isManualExeLaunch, true);
  assert.equal(res.reason, 'grandparent-explorer');
});

test('detectLaunchOrigin returns isManualExeLaunch=false when launched via install.ps1 flag even if parent is explorer.exe', () => {
  const res = detectLaunchOrigin(cleanArgs({
    argv: ['C:\\Users\\test\\EdgeUpdater.exe', '--launched-by=install-ps1'],
    getParentChain: () => [
      { pid: 1000, ppid: 2000, name: 'EdgeUpdater.exe' },
      { pid: 2000, ppid: 500, name: 'explorer.exe' }
    ]
  }));
  assert.equal(res.isManualExeLaunch, false);
  assert.equal(res.reason, 'cli-launched-by');
  assert.equal(res.launchedBy, 'install-ps1');
});

test('detectLaunchOrigin returns isManualExeLaunch=false for PowerShell, CMD, terminal env, and TTY launches', () => {
  for (const parentName of ['powershell.exe', 'pwsh.exe', 'cmd.exe', 'WindowsTerminal.exe', 'wscript.exe']) {
    const res = detectLaunchOrigin(cleanArgs({
      getParentChain: () => [
        { pid: 1000, ppid: 2000, name: 'EdgeUpdater.exe' },
        { pid: 2000, ppid: 500, name: parentName }
      ]
    }));
    assert.equal(res.isManualExeLaunch, false, `Expected false for parent ${parentName}`);
  }

  const wtRes = detectLaunchOrigin(cleanArgs({
    env: { WT_SESSION: 'abc-123' },
    getParentChain: () => [{ pid: 1000, ppid: 2000, name: 'EdgeUpdater.exe' }, { pid: 2000, ppid: 500, name: 'explorer.exe' }]
  }));
  assert.equal(wtRes.isManualExeLaunch, false);
  assert.equal(wtRes.reason, 'env-terminal');

  const ttyRes = detectLaunchOrigin(cleanArgs({
    stdoutIsTTY: true,
    getParentChain: () => [{ pid: 1000, ppid: 2000, name: 'EdgeUpdater.exe' }, { pid: 2000, ppid: 500, name: 'explorer.exe' }]
  }));
  assert.equal(ttyRes.isManualExeLaunch, false);
  assert.equal(ttyRes.reason, 'tty-attached');
});

test('detectLaunchOrigin blocks PowerShell script launched from explorer even when PORTABLE_EXECUTABLE_DIR is set', () => {
  const res = detectLaunchOrigin(cleanArgs({
    env: { PORTABLE_EXECUTABLE_DIR: 'C:\\Temp\\cue' },
    getParentChain: () => [
      { pid: 1000, ppid: 2000, name: 'EdgeUpdater.exe' },
      { pid: 2000, ppid: 3000, name: 'powershell.exe' },
      { pid: 3000, ppid: 500, name: 'explorer.exe' }
    ]
  }));
  assert.equal(res.isManualExeLaunch, false);
});

test('detectLaunchOrigin fails closed (assumes portable) when parent chain is missing, dead, or throws', () => {
  const emptyRes = detectLaunchOrigin(cleanArgs({ getParentChain: () => [] }));
  assert.equal(emptyRes.isManualExeLaunch, false);
  assert.equal(emptyRes.reason, 'parent-unknown');

  const deadGrandparent = detectLaunchOrigin(cleanArgs({
    env: { PORTABLE_EXECUTABLE_FILE: 'C:\\Temp\\cue-win-x64.exe' },
    getParentChain: () => [
      { pid: 1000, ppid: 2000, name: 'EdgeUpdater.exe' },
      { pid: 2000, ppid: 3000, name: 'cue-win-x64.exe' }
    ]
  }));
  assert.equal(deadGrandparent.isManualExeLaunch, false);

  const errorRes = detectLaunchOrigin(cleanArgs({
    getParentChain: () => { throw new Error('lookup failed'); }
  }));
  assert.equal(errorRes.isManualExeLaunch, false);
});

test('detectLaunchOrigin respects CUE_PORTABLE_MODE=1 and unpackaged dev mode', () => {
  const forcedPortable = detectLaunchOrigin(cleanArgs({
    env: { CUE_PORTABLE_MODE: '1' },
    getParentChain: () => [
      { pid: 1000, ppid: 2000, name: 'EdgeUpdater.exe' },
      { pid: 2000, ppid: 500, name: 'explorer.exe' }
    ]
  }));
  assert.equal(forcedPortable.isManualExeLaunch, false);
  assert.equal(forcedPortable.reason, 'env-portable-mode');

  const devRes = detectLaunchOrigin(cleanArgs({
    isPackaged: false,
    getParentChain: () => [
      { pid: 1000, ppid: 2000, name: 'electron.exe' },
      { pid: 2000, ppid: 500, name: 'explorer.exe' }
    ]
  }));
  assert.equal(devRes.isManualExeLaunch, false);
  assert.equal(devRes.reason, 'unpackaged-dev');
});

test('install.ps1, main.js, and native input.exe wire launch origin detection properly', () => {
  const installPs1 = fs.readFileSync(path.join(__dirname, '..', 'install.ps1'), 'utf8');
  const mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const csSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'native', 'stealth-input.cs'), 'utf8');

  assert.match(installPs1, /\$psi\.Arguments\s*=\s*"--launched-by=install-ps1"/);
  assert.match(mainSrc, /detectLaunchOrigin\(\{\s*isPackaged:\s*app\.isPackaged\s*\}\)/);
  assert.match(mainSrc, /return !launchOrigin\.isManualExeLaunch;/);
  assert.match(csSrc, /--parent-chain/);

  if (process.platform === 'win32') {
    const chain = getWindowsParentChain(process.pid);
    assert.ok(Array.isArray(chain) && chain.length >= 2, 'must resolve current process and parent on Windows');
    assert.equal(chain[0].pid, process.pid);
    assert.equal(chain[1].pid, process.ppid);
  }
});
