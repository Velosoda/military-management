import { createPerson, generateRecruit, type Person } from '../../../domain/src/index';
import { createRng } from '../../../shared/src/index';
import type { CountrySetup } from './config';

const GIVEN = [
  'James',
  'Olivia',
  'Noah',
  'Amelia',
  'Ethan',
  'Sophia',
  'Daniel',
  'Charlotte',
  'Benjamin',
  'Isabella',
  'Samuel',
  'Maya',
  'Gabriel',
  'Grace',
  'Nathan',
  'Elena',
  'Lucas',
  'Chloe',
  'Henry',
  'Zoe'
];
const FAMILY = [
  'Carter',
  'Bennett',
  'Sullivan',
  'Foster',
  'Hayes',
  'Brooks',
  'Rivera',
  'Chen',
  'Patel',
  'Davis',
  'Williams',
  'Reed',
  'Nguyen',
  'Morgan',
  'Wilson',
  'Hughes',
  'Cooper',
  'Fisher',
  'Ward',
  'Reyes'
];
const NAME_COUNT = GIVEN.length * FAMILY.length * 26;
export const SCENARIO_CAMPAIGN_ID = 'scenario:peaceful-small-army';
export const SCENARIO_START = 18_408_960;

export function scenarioPerson(
  seed: bigint,
  country: CountrySetup,
  kind: 'enlisted' | 'officer' | 'recruit',
  index: number,
  nameIndex: number
): Person {
  const id = `${country.id}:${kind}:${String(index).padStart(4, '0')}`;
  const rng = createRng(seed, ['peaceful-small-army', 'v1', country.id, id]);
  // A permutation gives distinct names across the export without a rejection loop.
  const slot =
    (createRng(seed, ['peaceful-small-army', 'names-v1']).integer(NAME_COUNT) + nameIndex * 7919) %
    NAME_COUNT;
  const name = `${GIVEN[slot % GIVEN.length]} ${String.fromCharCode(65 + (Math.floor(slot / GIVEN.length) % 26))}. ${FAMILY[Math.floor(slot / (GIVEN.length * 26))]}`;
  const recruit = generateRecruit(
    {
      id,
      campaignId: SCENARIO_CAMPAIGN_ID,
      citizenshipCountryId: country.id,
      name,
      birthDay: Math.floor(SCENARIO_START / 1440) - 20 * 365 - rng.integer(365 * 10),
      countryId: country.id,
      careerTrack: kind === 'officer' ? 'officer' : 'enlisted',
      rankId: kind === 'officer' ? 'second_lieutenant' : 'private',
      joinedAt: SCENARIO_START - (kind === 'recruit' ? 0 : 90 * 1440)
    },
    seed
  );
  if (kind === 'recruit') return recruit;
  const base = {
    marksmanship: 50,
    fieldcraft: 45,
    fitness: 65,
    discipline: 50,
    technical: 30,
    leadership: 40
  };
  const attributes = { ...base };
  for (const key of Object.keys(base) as (keyof typeof base)[])
    attributes[key] += rng.derive(key).integer(16);
  return createPerson({
    ...recruit,
    updatedAt: SCENARIO_START,
    attributes,
    militaryService: { ...recruit.militaryService!, trainingStage: 'qualified' }
  });
}
