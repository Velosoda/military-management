import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { createCountry, countrySideId, MIN_MONEY_MINOR, MAX_MONEY_MINOR } from './country';

const input = {
  id: 'country-a',
  campaignId: 'campaign',
  name: 'Country A',
  controller: 'player' as const,
  governmentId: null,
  procurementBalanceMinor: 0n
};

describe('WORLD-02-T01 countries', () => {
  it('keeps each country its own side with immutable, explicit identity', () => {
    const country = createCountry(input);
    const other = createCountry({ ...input, id: 'country-b', controller: 'ai' });
    expect(countrySideId(country)).toBe('country-a');
    expect(countrySideId(other)).toBe('country-b');
    expect(country).toEqual(input);
    expect(Object.isFrozen(country)).toBe(true);
  });
  it('preserves all signed balances exactly including debt and amounts above Number precision', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: MIN_MONEY_MINOR, max: MAX_MONEY_MINOR }), (balance) => {
        expect(
          createCountry({ ...input, procurementBalanceMinor: balance }).procurementBalanceMinor
        ).toBe(balance);
      })
    );
    for (const balance of [MIN_MONEY_MINOR, MAX_MONEY_MINOR, -1n, 0n, 9007199254740993n]) {
      expect(
        createCountry({ ...input, procurementBalanceMinor: balance }).procurementBalanceMinor
      ).toBe(balance);
    }
  });
  it('rejects invalid identities, unsupported government references and lossy balances', () => {
    for (const field of ['id', 'campaignId', 'name']) {
      for (const value of ['', '  ', '\t', 'bad\0text', null]) {
        expect(() => createCountry({ ...input, [field]: value })).toThrow();
      }
    }
    expect(() => createCountry({ ...input, controller: 'neutral' as never })).toThrow('controller');
    expect(() => createCountry({ ...input, governmentId: 'not-built' as never })).toThrow(
      'Government'
    );
    for (const balance of [MIN_MONEY_MINOR - 1n, MAX_MONEY_MINOR + 1n, 0.5, 1, '42', null]) {
      expect(() => createCountry({ ...input, procurementBalanceMinor: balance as bigint })).toThrow(
        'balance'
      );
    }
  });
});
