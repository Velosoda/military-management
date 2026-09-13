/** Calendar representation, independent of host clock and timezone (WORLD-01-T01). */
export const DEFAULT_CAMPAIGN_TIME_MINUTES = Date.UTC(2005, 0, 1) / 60_000;
export const MAX_CAMPAIGN_TIME_MINUTES = 144_000_000_000;

export type Campaign = {
  readonly id: string;
  readonly name: string;
  readonly seed: bigint;
  readonly gameTimeMinutes: number;
  readonly schemaVersion: number;
  readonly simulationVersion: string;
  readonly status: 'active';
};

/** Validate explicit data; no ID generation, randomness, clock reads or persistence. */
export function createCampaign(
  input: Omit<Campaign, 'gameTimeMinutes' | 'status'> & {
    gameTimeMinutes?: number;
    status?: Campaign['status'];
  }
): Campaign {
  for (const [field, value] of [
    ['id', input.id],
    ['name', input.name],
    ['simulationVersion', input.simulationVersion]
  ]) {
    if (typeof value !== 'string' || !value.trim() || value.includes('\0')) {
      throw new Error(`Campaign ${field} must be nonblank text without NUL characters`);
    }
  }
  if (typeof input.seed !== 'bigint' || input.seed < 0n || input.seed > 0xffffffffffffffffn) {
    throw new RangeError('Campaign seed must be an unsigned 64-bit integer');
  }
  const gameTimeMinutes = input.gameTimeMinutes ?? DEFAULT_CAMPAIGN_TIME_MINUTES;
  if (!Number.isInteger(gameTimeMinutes) || Math.abs(gameTimeMinutes) > MAX_CAMPAIGN_TIME_MINUTES) {
    throw new RangeError('Campaign time must be whole minutes within the supported calendar range');
  }
  if (
    !Number.isInteger(input.schemaVersion) ||
    input.schemaVersion < 1 ||
    input.schemaVersion > 0xffffffff
  ) {
    throw new RangeError('Campaign schema version must be a positive uint32');
  }
  const status = input.status ?? 'active';
  if (status !== 'active') throw new Error('Unsupported campaign status');
  return Object.freeze({
    id: input.id,
    name: input.name,
    seed: input.seed,
    gameTimeMinutes,
    schemaVersion: input.schemaVersion,
    simulationVersion: input.simulationVersion,
    status
  });
}
