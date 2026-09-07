#!/usr/bin/env node

const cmd = process.argv[2] ?? 'status';

const responses = {
  status:
    'Native SQLite connection is available; migrations and DB developer commands are not implemented yet (ENV-03-T02/T03).',
  migrate:
    'No migration runner is active in ENV-01 bootstrap. SQLite persistence begins in ENV-03.',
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
