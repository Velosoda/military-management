import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { ATTRIBUTE_NAMES, createPerson, personAge, personStatus, serviceState } from './person';
import { generateRecruit } from './recruit';
const identity = {
  id: 'recruit',
  campaignId: 'campaign',
  countryId: 'serving',
  citizenshipCountryId: 'home',
  name: 'Alex',
  birthDay: Date.UTC(1985, 5, 15) / 86400000,
  careerTrack: 'enlisted' as const,
  rankId: 'recruit',
  joinedAt: Date.UTC(2005, 0, 1) / 60000
};
describe('person foundation', () => {
  it('derives age at the birthday using game time and retains independent training and injury state', () => {
    const person = generateRecruit(identity, 1n);
    expect(personAge(person, Date.UTC(2005, 5, 14, 23, 59) / 60000)).toBe(19);
    expect(personAge(person, Date.UTC(2005, 5, 15) / 60000)).toBe(20);
    const recovering = createPerson({
      ...person,
      healthStatus: 'recovering',
      woundSeverity: 'major'
    });
    expect(recovering.militaryService?.trainingStage).toBe('recruit');
    expect(recovering.attributes).toEqual(person.attributes);
    expect(Object.isFrozen(recovering.attributes)).toBe(true);
  });
  it('handles leap-day birthdays on March 1 in non-leap years and historical dates', () => {
    const person = generateRecruit({ ...identity, birthDay: Date.UTC(1984, 1, 29) / 86400000 }, 1n);
    expect(personAge(person, Date.UTC(2005, 1, 28) / 60000)).toBe(20);
    expect(personAge(person, Date.UTC(2005, 2, 1) / 60000)).toBe(21);
    const historical = generateRecruit(
      {
        ...identity,
        birthDay: Date.UTC(1880, 1, 1) / 86400000,
        joinedAt: Date.UTC(1900, 0, 1) / 60000
      },
      1n
    );
    expect(personAge(historical, historical.militaryService!.joinedAt)).toBe(19);
  });
  it('rejects invalid attributes, dates, experience and inconsistent active wounds', () => {
    const person = generateRecruit(identity, 1n);
    for (const key of ATTRIBUTE_NAMES)
      for (const value of [-1, 101, 1.5, NaN])
        expect(() =>
          createPerson({ ...person, attributes: { ...person.attributes, [key]: value } })
        ).toThrow();
    for (const change of [
      { birthDay: 1e9 },
      { birthDay: Math.floor(person.militaryService!.joinedAt / 1440) + 1 },
      { updatedAt: person.createdAt - 1 },
      { experience: -1 },
      { healthStatus: 'wounded' as const },
      { woundSeverity: 'minor' as const },
      { name: '  ' }
    ])
      expect(() => createPerson({ ...person, ...change })).toThrow();
    expect(() => personAge(person, person.birthDay * 1440 - 1)).toThrow();
    expect(() => personAge(person, NaN)).toThrow();
  });
  it('generates bounded reproducible recruits for both career tracks without batch-order dependence', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: 0n, max: 0xffffffffffffffffn }), (seed) => {
        const first = generateRecruit(identity, seed);
        generateRecruit({ ...identity, id: 'another' }, seed);
        expect(generateRecruit(identity, seed)).toEqual(first);
        expect(generateRecruit({ ...identity, careerTrack: 'officer' }, seed).attributes).toEqual(
          first.attributes
        );
        for (const value of Object.values(first.attributes))
          expect(value >= 0 && value <= 30 && Number.isInteger(value)).toBe(true);
        expect(first.militaryService?.trainingStage).toBe('recruit');
        expect(first.experience).toBe(0);
      }),
      { seed: 17, numRuns: 100 }
    );
  });
  it('strongly favors low values but produces individual strengths and varied recruits', () => {
    const recruits = Array.from({ length: 1000 }, (_, i) =>
      generateRecruit({ ...identity, id: `person-${i}` }, 42n)
    );
    const values = recruits.flatMap((p) => Object.values(p.attributes));
    const strengths = values.filter((v) => v > 10).length / values.length;
    expect(strengths).toBeGreaterThan(0.07);
    expect(strengths).toBeLessThan(0.13);
    expect(recruits.some((p) => p.attributes.fitness > 10 && p.attributes.marksmanship <= 10)).toBe(
      true
    );
    expect(new Set(values).size).toBeGreaterThan(20);
    expect(generateRecruit(identity, 1n).attributes).not.toEqual(
      generateRecruit(identity, 2n).attributes
    );
  });
});

it('validates recorded death without inventing dates for unknown deaths', () => {
  const person = generateRecruit(identity, 1n);
  expect(createPerson({ ...person, healthStatus: 'dead' }).deathAt).toBeNull();
  expect(
    createPerson({ ...person, healthStatus: 'dead', deathAt: person.militaryService!.joinedAt })
      .deathAt
  ).toBe(person.militaryService!.joinedAt);
  expect(() => createPerson({ ...person, deathAt: person.militaryService!.joinedAt })).toThrow();
  for (const deathAt of [
    person.militaryService!.joinedAt - 1,
    person.updatedAt + 1,
    NaN,
    Infinity,
    1.5
  ])
    expect(() => createPerson({ ...person, healthStatus: 'dead', deathAt })).toThrow();
});

it('keeps shared identity and attributes without requiring military service', () => {
  const recruit = generateRecruit(identity, 42n);
  const civilian = createPerson({ ...recruit, militaryService: null });
  expect(civilian.militaryService).toBeNull();
  expect(serviceState(civilian)).toBe('none');
  expect(civilian.attributes).toEqual(recruit.attributes);
  expect(personAge(civilian, civilian.updatedAt)).toBe(19);
  const laterService = createPerson({
    ...civilian,
    updatedAt: civilian.updatedAt + 1440,
    militaryService: { ...recruit.militaryService!, joinedAt: civilian.updatedAt + 1440 }
  });
  expect(serviceState(laterService)).toBe('current');
  expect(laterService.id).toBe(civilian.id);
  expect(Object.isFrozen(laterService.militaryService)).toBe(true);
});
it('retains former service independently of later injury or death', () => {
  const recruit = generateRecruit(identity, 42n);
  const retired = createPerson({
    ...recruit,
    militaryService: { ...recruit.militaryService!, separationReason: 'retired' },
    healthStatus: 'wounded',
    woundSeverity: 'severe'
  });
  expect(serviceState(retired)).toBe('former');
  expect(personStatus(retired)).toBe('retired');
  const dead = createPerson({ ...retired, healthStatus: 'dead', woundSeverity: null });
  expect(personStatus(dead)).toBe('killed');
  expect(dead.militaryService?.separationReason).toBe('retired');
  expect(serviceState(createPerson({ ...dead, militaryService: null }))).toBe('none');
});
it('allows a civilian death before materialization but not before birth', () => {
  const recruit = generateRecruit(identity, 42n);
  const civilian = createPerson({
    ...recruit,
    militaryService: null,
    healthStatus: 'dead',
    deathAt: recruit.createdAt - 1440
  });
  expect(civilian.deathAt).toBe(recruit.createdAt - 1440);
  expect(() => createPerson({ ...civilian, deathAt: civilian.birthDay * 1440 - 1 })).toThrow();
});
it('rejects malformed optional service and inconsistent military dates', () => {
  const recruit = generateRecruit(identity, 42n);
  for (const change of [
    { countryId: '' },
    { rankId: '\t' },
    { careerTrack: 'civilian' },
    { trainingStage: 'invalid' },
    { separationReason: 'invalid' },
    { joinedAt: recruit.birthDay * 1440 - 1 },
    { joinedAt: recruit.updatedAt + 1 },
    { joinedAt: NaN }
  ]) {
    expect(() =>
      createPerson({
        ...recruit,
        militaryService: { ...recruit.militaryService!, ...change }
      } as Parameters<typeof createPerson>[0])
    ).toThrow();
  }
  expect(() =>
    createPerson({ ...recruit, militaryService: undefined } as unknown as Parameters<
      typeof createPerson
    >[0])
  ).toThrow();
});
