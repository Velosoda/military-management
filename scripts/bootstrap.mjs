import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { provision, rootDir, supportedNode } from './environment.mjs';

if (!supportedNode(process.versions.node)) {
  console.error('Use Node >=20.11.0 <25, then rerun bootstrap.');
  process.exit(1);
}
provision(rootDir);
console.log(
  'Repository directories and local configuration ready; existing config/data preserved.'
);
const database = spawnSync(
  process.execPath,
  [fileURLToPath(new URL('./db.mjs', import.meta.url)), 'bootstrap'],
  {
    cwd: rootDir,
    stdio: 'inherit',
    env: process.env,
    windowsHide: true
  }
);
if (database.error) console.error(database.error.message);
if (database.status !== 0) process.exit(database.status ?? 1);
console.log('Database schema ready. Gameplay scenario seeds remain ENV-06 work.');
console.log('Run pnpm run doctor and pnpm check. When native prerequisites pass, run pnpm dev.');
