import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  rootDir,
  requiredDirs,
  requiredFiles,
  supportedNode,
  supportedPnpm
} from './environment.mjs';

function command(name, args) {
  const result = spawnSync(name, args, {
    cwd: rootDir,
    encoding: 'utf8',
    timeout: 15000,
    windowsHide: true
  });
  return {
    ok: result.status === 0,
    output: (result.stdout || result.stderr || result.error?.message || '').trim()
  };
}

const checks = [];
function check(name, ok, detail) {
  checks.push({ name, ok, detail });
}
check(
  'Node',
  supportedNode(process.versions.node),
  `${process.versions.node}; required >=20.11.0 <25`
);
const pnpmVersion = process.env.npm_config_user_agent?.match(/pnpm\/([^ ]+)/)?.[1];
check(
  'pnpm',
  supportedPnpm(pnpmVersion),
  pnpmVersion ?? 'Run through corepack pnpm run doctor (pnpm 9.x required).'
);
for (const file of requiredFiles)
  check(
    file,
    fs.existsSync(path.join(rootDir, file)),
    'Restore missing tracked files from version control.'
  );
for (const dir of requiredDirs)
  check(
    dir,
    fs.existsSync(path.join(rootDir, dir)),
    'Run pnpm bootstrap to provision missing directories.'
  );
check(
  '.env.local',
  fs.existsSync(path.join(rootDir, '.env.local')),
  'Run pnpm bootstrap; existing config is preserved.'
);
check(
  'Dependencies',
  fs.existsSync(path.join(rootDir, 'node_modules/typescript/package.json')),
  'Run corepack pnpm install --frozen-lockfile.'
);
const rust = command('rustc', ['-vV']);
const cargo = command('cargo', ['--version']);
check('Rust', rust.ok, rust.output || 'Install Rust via rustup.');
check('Cargo', cargo.ok, cargo.output || 'Install Rust via rustup.');
if (process.platform === 'win32') {
  check(
    'Windows Rust host',
    rust.ok && /host: .*pc-windows-msvc/.test(rust.output),
    'Tauri requires MSVC. Install stable-msvc with rustup, then set a repository-scoped override. See README.'
  );
  const native = command('powershell.exe', [
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-File',
    path.join(rootDir, 'scripts/check-windows.ps1')
  ]);
  check('Windows native prerequisites', native.ok, native.output);
} else {
  // This repo has not yet verified non-Windows native packaging.
  check(
    'Native platform verification',
    false,
    'macOS/Linux bootstrap companion exists; native prerequisite verification awaits ENV-01-T04/T06. See https://v2.tauri.app/start/prerequisites/.'
  );
}
for (const item of checks)
  console.log(`${item.ok ? 'OK' : 'FAIL'} | ${item.name} | ${item.detail}`);
console.log(
  'PENDING | Database readiness/migrations/scenarios | Native SQLite connection exists; readiness integration remains ENV-03-T05. No campaign database was opened or changed.'
);
const failures = checks.filter((item) => !item.ok).length;
console.log(
  failures
    ? `${failures} environment check(s) failed.`
    : 'Shell environment checks passed. Full EPIC-00 readiness remains pending.'
);
process.exitCode = failures ? 1 : 0;
