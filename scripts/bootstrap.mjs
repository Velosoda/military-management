import { provision, rootDir, supportedNode } from './environment.mjs';

if (!supportedNode(process.versions.node)) {
  console.error('Use Node >=20.11.0 <25, then rerun bootstrap.');
  process.exit(1);
}
provision(rootDir);
console.log(
  'Repository directories and local configuration ready; existing config/data preserved.'
);
console.log(
  'SQLite, migrations and scenario seeding await ENV-03/ENV-06; this is shell-only setup.'
);
console.log('Run pnpm run doctor and pnpm check. When native prerequisites pass, run pnpm dev.');
