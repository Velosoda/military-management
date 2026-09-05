import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const rootDir = fileURLToPath(new URL('..', import.meta.url));
export const packageNames = [
  'application',
  'domain',
  'simulation',
  'persistence',
  'shared',
  'scenarios'
];
export const requiredDirs = [
  'apps/desktop',
  ...packageNames.map((name) => `packages/${name}`),
  'tests/integration',
  'tests/simulation',
  'tests/regression',
  'tests/e2e',
  'dev-data'
];
export const requiredFiles = [
  'package.json',
  'pnpm-workspace.yaml',
  'tsconfig.base.json',
  'vitest.config.mjs',
  'eslint.config.mjs',
  '.env.example',
  'README.md',
  'AGENTS.md',
  'apps/desktop/package.json',
  'apps/desktop/src-tauri/tauri.conf.json',
  ...packageNames.map((name) => `packages/${name}/package.json`)
];

export function supportedNode(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) return false;
  const [, major, minor] = match.map(Number);
  return major >= 20 && major < 25 && (major !== 20 || minor >= 11);
}

export function supportedPnpm(version) {
  return /^9\.\d+\.\d+$/.test(version ?? '');
}

export function provision(root) {
  // Validate tracked inputs before making changes. Never fabricate missing application manifests.
  for (const file of requiredFiles) {
    if (!fs.existsSync(path.join(root, file)))
      throw new Error(`Missing tracked file: ${file}. Restore it from version control.`);
  }
  for (const dir of requiredDirs) fs.mkdirSync(path.join(root, dir), { recursive: true });
  try {
    fs.copyFileSync(
      path.join(root, '.env.example'),
      path.join(root, '.env.local'),
      fs.constants.COPYFILE_EXCL
    );
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
}
