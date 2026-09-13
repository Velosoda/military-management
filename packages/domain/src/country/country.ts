/** WORLD-02-T01: one country is one side; money is exact, signed minor units. */
export const MIN_MONEY_MINOR = -(1n << 63n);
export const MAX_MONEY_MINOR = (1n << 63n) - 1n;
export const MONEY_MINOR_PER_UNIT = 100n;

export type Country = {
  readonly id: string;
  readonly campaignId: string;
  readonly name: string;
  readonly controller: 'player' | 'ai';
  readonly governmentId: null;
  readonly procurementBalanceMinor: bigint;
};

export function createCountry(input: Country): Country {
  for (const [field, value] of [
    ['id', input.id],
    ['campaignId', input.campaignId],
    ['name', input.name]
  ]) {
    if (typeof value !== 'string' || !value.trim() || value.includes('\0')) {
      throw new Error(`Country ${field} must be nonblank text without NUL characters`);
    }
  }
  if (input.controller !== 'player' && input.controller !== 'ai') {
    throw new Error('Country controller must be player or ai');
  }
  if (input.governmentId !== null) {
    throw new Error('Government assignment requires the government system');
  }
  if (
    typeof input.procurementBalanceMinor !== 'bigint' ||
    input.procurementBalanceMinor < MIN_MONEY_MINOR ||
    input.procurementBalanceMinor > MAX_MONEY_MINOR
  ) {
    throw new RangeError('Country balance must be signed 64-bit minor units');
  }
  return Object.freeze({
    id: input.id,
    campaignId: input.campaignId,
    name: input.name,
    controller: input.controller,
    governmentId: null,
    procurementBalanceMinor: input.procurementBalanceMinor
  });
}

export function countrySideId(country: Country): string {
  return country.id;
}
