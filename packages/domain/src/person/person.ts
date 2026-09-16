import { MAX_CAMPAIGN_TIME_MINUTES } from '../campaign/campaign';

export const ATTRIBUTE_NAMES = [
  'marksmanship',
  'fieldcraft',
  'fitness',
  'discipline',
  'technical',
  'leadership'
] as const;
export type Attributes = Readonly<Record<(typeof ATTRIBUTE_NAMES)[number], number>>;
export type Person = Readonly<{
  id: string;
  campaignId: string;
  countryId: string;
  citizenshipCountryId: string;
  name: string;
  birthDay: number;
  careerTrack: 'enlisted' | 'officer';
  trainingStage: 'recruit' | 'qualified';
  rankId: string;
  status: 'available' | 'wounded' | 'recovering' | 'retired' | 'discharged' | 'killed';
  woundSeverity: 'minor' | 'major' | 'severe' | null;
  attributes: Attributes;
  experience: number;
  deathAt: number | null;
  joinedAt: number;
  createdAt: number;
  updatedAt: number;
}>;

/** Birth day is a whole Gregorian calendar day since 1970-01-01, not an age. */
export function createPerson(input: Person): Person {
  for (const value of [
    input.id,
    input.campaignId,
    input.countryId,
    input.citizenshipCountryId,
    input.name,
    input.rankId
  ]) {
    if (typeof value !== 'string' || !value.trim() || value.includes('\0'))
      throw new Error('Person references and name must be nonblank text without NUL');
  }
  for (const time of [input.joinedAt, input.createdAt, input.updatedAt]) {
    if (!Number.isInteger(time) || Math.abs(time) > MAX_CAMPAIGN_TIME_MINUTES)
      throw new RangeError('Person timestamps must be supported whole game minutes');
  }
  if (
    !Number.isInteger(input.birthDay) ||
    Math.abs(input.birthDay) > MAX_CAMPAIGN_TIME_MINUTES / 1440 ||
    input.birthDay > Math.floor(input.joinedAt / 1440)
  )
    throw new RangeError('Birth day must be a supported day no later than service entry');
  if (input.joinedAt > input.createdAt || input.createdAt > input.updatedAt)
    throw new RangeError('Person timestamps must be ordered');
  if (
    !['enlisted', 'officer'].includes(input.careerTrack) ||
    !['recruit', 'qualified'].includes(input.trainingStage)
  )
    throw new Error('Invalid career track or training stage');
  if (
    !['available', 'wounded', 'recovering', 'retired', 'discharged', 'killed'].includes(
      input.status
    )
  )
    throw new Error('Invalid person status');
  if (
    input.deathAt !== null &&
    (!Number.isInteger(input.deathAt) ||
      input.status !== 'killed' ||
      input.deathAt < input.joinedAt ||
      input.deathAt > input.updatedAt)
  )
    throw new Error('Recorded death requires killed status and a supported service timestamp');
  const injured = input.status === 'wounded' || input.status === 'recovering';
  if (
    injured
      ? !['minor', 'major', 'severe'].includes(input.woundSeverity ?? '')
      : input.woundSeverity !== null
  )
    throw new Error('Active wound severity must match injury status');
  if (!Number.isSafeInteger(input.experience) || input.experience < 0)
    throw new RangeError('Experience must be a nonnegative safe integer');
  const attributes = {} as Record<(typeof ATTRIBUTE_NAMES)[number], number>;
  for (const name of ATTRIBUTE_NAMES) {
    const value = input.attributes?.[name];
    if (!Number.isInteger(value) || value < 0 || value > 100)
      throw new RangeError(`${name} must be an integer from 0 to 100`);
    attributes[name] = value;
  }
  return Object.freeze({ ...input, attributes: Object.freeze(attributes) });
}

/** UTC is only calendar arithmetic; the caller supplies authoritative game time. */
export function personAge(person: Person, gameTimeMinutes: number): number {
  createPerson(person);
  if (
    !Number.isInteger(gameTimeMinutes) ||
    Math.abs(gameTimeMinutes) > MAX_CAMPAIGN_TIME_MINUTES ||
    gameTimeMinutes < person.birthDay * 1440
  )
    throw new RangeError('Age requires supported campaign time on or after birth');
  const birth = new Date(person.birthDay * 86400000);
  const now = new Date(gameTimeMinutes * 60000);
  const beforeBirthday =
    now.getUTCMonth() < birth.getUTCMonth() ||
    (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() < birth.getUTCDate());
  return now.getUTCFullYear() - birth.getUTCFullYear() - Number(beforeBirthday);
}
