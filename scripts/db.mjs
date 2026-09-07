#!/usr/bin/env node

const cmd = process.argv[2] ?? 'status';

const responses = {
  status:
    'Native SQLite connection and migrations are available; DB developer commands are not implemented yet (ENV-03-T03).',
  migrate:
    'The native migration runner exists; this CLI bridge is not implemented yet (ENV-03-T03).',
  reset: 'Reset is intentionally explicit and not enabled during ENV-01 bootstrap.',
  bootstrap:
    'Database bootstrap is intentionally deferred until the SQLite foundation is implemented.'
};

const message =
  responses[cmd] ??
  'Unknown database command. Supported commands: status, migrate, reset, bootstrap.';
console.log(message);

if (cmd !== 'status') {
  process.exit(1);
}
