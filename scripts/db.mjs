#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { rootDir } from './environment.mjs';

const [command = 'status', ...extra] = process.argv.slice(2);
if (
  ![
    'status',
    'migrate',
    'seed',
    'bootstrap',
    'health',
    'reset',
    'personnel-fixture',
    'military-fixture'
  ].includes(command) ||
  extra.length
) {
  console.error('Usage: pnpm db:status | db:migrate | db:seed | db:reset | db:bootstrap.');
  process.exit(1);
}
const result = spawnSync(
  'cargo',
  [
    'run',
    '--quiet',
    '--locked',
    '--manifest-path',
    path.join(rootDir, 'packages/persistence/Cargo.toml'),
    '--target-dir',
    path.join(rootDir, 'apps/desktop/src-tauri/target'),
    '--bin',
    'mm-db',
    '--',
    command
  ],
  { cwd: rootDir, stdio: 'inherit', env: process.env }
);
if (result.error)
  console.error(
    `Unable to run database tooling: ${result.error.message}. Check the Rust toolchain.`
  );
process.exit(result.status ?? 1);
