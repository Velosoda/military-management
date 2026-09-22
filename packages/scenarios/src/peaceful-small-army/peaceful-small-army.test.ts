import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  buildPeacefulArmy,
  DEFAULT_ARMY_CONFIGURATION,
  exportArmyPlan,
  parseArmyConfiguration,
  peacefulSmallArmy
} from './index';
import { createScenarioRegistry } from '../scenario';

describe('configurable starting army', () => {
  it('builds distinct people for both countries with explicit graduate qualifications', () => {
    const state = buildPeacefulArmy(42n);
    expect(state.people).toHaveLength(1298);
    expect(new Set(state.people.map((p) => p.person.name)).size).toBe(1298);
    for (const country of state.config.countries) {
      const people = state.people.filter((p) => p.person.militaryService?.countryId === country.id);
      expect(people).toHaveLength(649);
      expect(
        people.filter((p) => p.person.militaryService?.careerTrack === 'officer')
      ).toHaveLength(40);
      expect(people.filter((p) => p.certificates.includes('basic_training'))).toHaveLength(640);
      expect(people.filter((p) => p.purpose === 'training')).toHaveLength(9);
      expect(
        people.every((p) => p.person.healthStatus === 'healthy' && p.person.deathAt === null)
      ).toBe(true);
    }
    expect(state.unsupportedSystems).toContain('formation-locations');
    expect(exportArmyPlan(state).people[0].person).toHaveProperty('marksmanship');
    expect(exportArmyPlan(state).people[0].person).not.toHaveProperty('attributes');
  });

  it('replays across seeds and bounds recruit/graduate attributes without using save IDs', () => {
    const config = {
      countries: [
        { ...DEFAULT_ARMY_CONFIGURATION.countries[0], enlisted: 4, officers: 2, recruits: 3 }
      ]
    };
    fc.assert(
      fc.property(fc.bigInt({ min: 0n, max: (1n << 64n) - 1n }), (seed) => {
        const a = buildPeacefulArmy(seed, config);
        expect(a).toEqual(buildPeacefulArmy(seed, config));
        for (const entry of a.people) {
          expect(entry.person.birthDay * 1440).toBeLessThan(entry.person.militaryService!.joinedAt);
          for (const value of Object.values(entry.person.attributes))
            expect(value).toBeGreaterThanOrEqual(0);
          const ceiling = entry.purpose === 'training' ? 30 : 100;
          expect(Object.values(entry.person.attributes).every((value) => value <= ceiling)).toBe(
            true
          );
        }
      }),
      { numRuns: 20, seed: 4242 }
    );
    expect(buildPeacefulArmy(1n, config).people).not.toEqual(buildPeacefulArmy(2n, config).people);
  });

  it('registers a definition and validates custom asymmetric countries', () => {
    const config = {
      countries: DEFAULT_ARMY_CONFIGURATION.countries.map((c, i) => ({
        ...c,
        enlisted: i + 2,
        officers: 1,
        recruits: 0,
        battalions: i,
        procurementBalanceMinor: '-123'
      }))
    };
    const registry = createScenarioRegistry<ReturnType<typeof buildPeacefulArmy>>();
    const expected = buildPeacefulArmy(23n, config);
    registry.register(peacefulSmallArmy(config));
    config.countries[0].enlisted = 99;
    const scenario = registry.build('peaceful-small-army', 23n);
    expect(scenario.snapshot().invariants.passed).toBe(true);
    expect(scenario.snapshot().state.people).toHaveLength(7);
    expect(scenario.reset().state).toEqual(expected);
    expect(() => scenario.run(1)).toThrow('normal campaign engine');
  });

  it('rejects invalid counts, duplicate countries, ambiguous controllers and unsupported fields', () => {
    const country = DEFAULT_ARMY_CONFIGURATION.countries[0];
    for (const value of [
      null,
      {},
      { countries: [] },
      { countries: [country, country] },
      { countries: [{ ...country, controller: 'ai' }] },
      ...[-1, 0.5, 2001].map((enlisted) => ({ countries: [{ ...country, enlisted }] })),
      { countries: [{ ...country, procurementBalanceMinor: '01' }] },
      { countries: [{ ...country, id: '../bad' }] },
      { countries: [{ ...country, unknown: true }] }
    ])
      expect(() => parseArmyConfiguration(value)).toThrow();
    expect(() => buildPeacefulArmy(1n << 64n)).toThrow();
    expect(() =>
      buildPeacefulArmy(-1n, { countries: [{ ...country, enlisted: 0, officers: 0, recruits: 0 }] })
    ).toThrow();
  });
});
