# SQLite transactions (ENV-03-T04)

`Database::transaction` runs a synchronous unit of repository work. It commits only when the callback returns `Ok` and SQLite accepts the commit. Callback errors are propagated after explicit rollback; SQL errors must be propagated by repository methods. A commit-time constraint failure also rolls back, using rusqlite's rollback-on-drop behavior. The callback's success value is returned only after commit succeeds.

## Repository boundary

The callback receives a `TransactionContext`. Its connection accessor is crate-private, so typed repository operations inside persistence can share one transaction without exposing SQL or connection handles to application code or React. Future command handlers should pass the same context to all participating repositories, including event/history writes. The context cannot outlive the transaction.

No gameplay entities, commands, or AdvanceDay pipeline are introduced here. Tests use disposable tables to prove atomic record-plus-event writes. Existing migration and development-reset transactions remain separate because they own schema/foreign-key setup policies.

## Locking and failure policy

- Write transactions use SQLite `IMMEDIATE` mode, acquiring the writer reservation before repository work. Contention from other connections uses the existing five-second SQLite busy timeout.
- A connection already in use is rejected immediately by the helper rather than waiting on its own mutex. This includes nested calls and simultaneous callers on the same `Database` instance. Reuse the context for nested repository work.
- Do not call other `Database` methods from inside the callback, start/commit transactions manually, change connection PRAGMAs, or perform external side effects there. SQL rollback cannot undo filesystem/network actions or mutations to application memory.
- The callback is never automatically retried. A future application command can choose an appropriate retry policy without accidentally repeating side effects.
- Unexpected Rust panics unwind through the transaction, rolling back pending SQLite writes. The connection mutex is poisoned and must not be silently reused; reopen from a controlled application error boundary. This is not crash recovery for process termination or `panic=abort`.
- If explicit rollback itself fails, the returned diagnostic includes both the callback error and rollback error. Ordinary callback errors retain their boxed concrete type for structured handling.

## Verification

Run `corepack pnpm check` or `corepack pnpm test:native`. Real file-backed SQLite tests cover successful multi-table commit and returned values, forced callback failure, SQL failure after earlier writes, deferred-constraint failure at commit, panic unwinding, and nested transaction rejection. Reopening the file verifies committed state and rollback durability; retry after normal errors verifies the connection remains usable.

The implementation follows [SQLite transaction semantics](https://www.sqlite.org/lang_transaction.html) and [rusqlite transaction ownership](https://docs.rs/rusqlite/0.40.2/rusqlite/struct.Transaction.html). No new dependency is needed.

Validated on Windows on 2026-09-08: `corepack pnpm check` passed formatting, lint, strict TypeScript, 37 frontend/environment tests, 21 native unit tests, and two compiled-CLI tests (60 total). The desktop test build, Rust formatting, and diff checks passed. No production packaging or fresh-machine verification was performed for this persistence-only change.
