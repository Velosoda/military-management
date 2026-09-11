# Structured development logging (ENV-05-T02)

The shared source entry point exports `createDevelopmentLogger`, `DevelopmentLogger`, `LogContext` and `DevelopmentLogRecord`. The logger writes one JSON line per call to a caller-supplied sink; it imports no console, filesystem, React, Tauri or network API.

```typescript
const logger = createDevelopmentLogger(writeLine, {
  campaignId: 'campaign:1',
  day: 2,
  gameTime: 'tick:16',
  seed: 42n,
  simulationVersion: 'fixture-v1',
  rngVersion: RNG_VERSION
});
const detection = logger.child({
  system: 'detection',
  phase: 'resolve',
  entityId: 'entity:7',
  streamKeys: ['campaign:1', 'tick:16', 'detection', 'entity:7']
});
detection.log('error', 'Detection failed', error);
```

`writeLine` is an application-owned synchronous output function, such as a development console or a test capture. There is no automatic global logger or file destination. Each call includes level (`debug`, `info`, `warn`, `error`), message and context; errors add name, message and stack when available. Non-Error thrown values use a string representation. Newlines within messages are escaped so each record occupies one JSON line.

Context fields are optional because early startup may have no campaign. At simulation boundaries, supply the available campaign, day/game time, entity, system/phase, exact root seed, complete RNG stream keys and relevant versions. Seeds are accepted as bigint and emitted as exact decimal strings, including the full unsigned 64-bit range. The logger does not invent IDs, timestamps, seeds or game-time conventions.

Child loggers inherit context and can override it without modifying parents or siblings. Context and stream-key arrays are copied on creation. Create a new child for a later tick/phase rather than expecting mutations to a previously supplied object to update the logger.

This is diagnostic infrastructure, not a saved campaign, command journal or authoritative event history. Reproduction still requires matching initial state, commands and simulation/configuration versions. Logging does not consume RNG draws or read wall clocks. Output failures propagate to the caller; application boundaries must choose their fallback policy rather than silently assuming diagnostics were stored. Applications should only attach development sinks where appropriate; this ticket adds no production telemetry or automatic UI logging.

## Validation

`corepack pnpm check` discovers the logger tests. They verify full error/context structure, lossless seed serialization and RNG recreation, context isolation, line framing, non-Error values, absence of clock/random calls and visible sink failures. File retention/export remains ENV-05-T03 and later application integration belongs to its feature tickets.
