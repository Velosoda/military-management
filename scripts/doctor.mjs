import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const packageJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const nodeMajor = Number.parseInt(process.versions.node.split('.')[0], 10);
const pnpmVersion = process.env.npm_config_user_agent?.match(/pnpm\/(\d+\.\d+\.\d+)/)?.[1];
const requiredFiles = [
  'package.json',
  'pnpm-workspace.yaml',
  'tsconfig.base.json',
  'vitest.config.mjs',
  'eslint.config.mjs',
  '.env.example',
  'README.md'
];
const requiredDirs = [
  'apps/desktop',
  'apps/ui',
  'packages/application',
  'packages/domain',
  'packages/persistence',
  'packages/scenarios',
  'packages/testing',
  'packages/shared'
];

const checks = [];

checks.push({
  name: 'Node engines',
  ok: nodeMajor >= 20 && nodeMajor < 25,
  detail: `node ${process.versions.node}`
});

checks.push({
  name: 'pnpm version',
  ok: Boolean(pnpmVersion) && Number.parseFloat(pnpmVersion) >= 9,
  detail: pnpmVersion ? `pnpm ${pnpmVersion}` : 'pnpm not detected via current process'
});

for (const file of requiredFiles) {
  checks.push({
    name: `required file: ${file}`,
    ok: fs.existsSync(path.join(rootDir, file)),
    detail: fs.existsSync(path.join(rootDir, file)) ? 'present' : 'missing'
  });
}

for (const dir of requiredDirs) {
  checks.push({
    name: `required dir: ${dir}`,
    ok: fs.existsSync(path.join(rootDir, dir)),
    detail: fs.existsSync(path.join(rootDir, dir)) ? 'present' : 'missing'
  });
}

const packageManagerMatches = packageJson.packageManager === 'pnpm@9.15.0';
checks.push({
  name: 'package manager metadata',
  ok: packageManagerMatches,
  detail: packageJson.packageManager ?? 'missing'
});

const failures = checks.filter((check) => !check.ok);
for (const check of checks) {
  const status = check.ok ? 'OK' : 'FAIL';
  console.log(`${status} | ${check.name} | ${check.detail}`);
}

if (failures.length > 0) {
  console.error(`\n${failures.length} environment check(s) failed.`);
  process.exit(1);
}

console.log('\nEnvironment validation passed. Bootstrap is ready for implementation work.');
