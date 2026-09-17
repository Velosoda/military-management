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
export type MilitaryService = Readonly<{
  countryId: string;
  careerTrack: 'enlisted' | 'officer';
  trainingStage: 'recruit' | 'qualified';
  rankId: string;
  joinedAt: number;
  separationReason: 'retired' | 'discharged' | null;
}>;
export type Person = Readonly<{
  id: string;
  campaignId: string;
  citizenshipCountryId: string;
  name: string;
  birthDay: number;
  healthStatus: 'healthy' | 'wounded' | 'recovering' | 'dead' | 'unknown';
  woundSeverity: 'minor' | 'major' | 'severe' | null;
  attributes: Attributes;
  experience: number;
  deathAt: number | null;
  createdAt: number;
  updatedAt: number;
  militaryService: MilitaryService | null;
}>;
export function personStatus(person: Person) {
  if (person.healthStatus === 'dead') return 'killed';
  const separation = person.militaryService?.separationReason;
  if (separation) return separation;
  if (person.healthStatus === 'healthy') return 'available';
  return person.healthStatus;
}
export function serviceState(person: Person): 'none' | 'current' | 'former' {
  if (!person.militaryService) return 'none';
  return person.militaryService.separationReason !== null || person.healthStatus === 'dead'
    ? 'former'
    : 'current';
}

/** Birth day is a whole Gregorian calendar day since 1970-01-01, not an age. */
export function createPerson(input: Person): Person {
  validateIdentity(input);
  validateRecordDates(input);
  if (!['healthy', 'wounded', 'recovering', 'dead', 'unknown'].includes(input.healthStatus))
    throw new Error('Invalid health status');
  validateMilitaryService(input);
  validateDeathDate(input);
  validateWound(input);
  if (!Number.isSafeInteger(input.experience) || input.experience < 0)
    throw new RangeError('Experience must be a nonnegative safe integer');

  return Object.freeze({
    ...input,
    attributes: validatedAttributes(input.attributes),
    militaryService:
      input.militaryService === null ? null : Object.freeze({ ...input.militaryService })
  });
}

function validateIdentity(input: Person): void {
  for (const value of [input.id, input.campaignId, input.citizenshipCountryId, input.name]) {
    if (typeof value !== 'string' || !value.trim() || value.includes('\0'))
      throw new Error('Person references and name must be nonblank text without NUL');
  }
}

function validateRecordDates(input: Person): void {
  for (const time of [input.createdAt, input.updatedAt]) {
    if (!Number.isInteger(time) || Math.abs(time) > MAX_CAMPAIGN_TIME_MINUTES)
      throw new RangeError('Person timestamps must be supported whole game minutes');
  }
  if (
    !Number.isInteger(input.birthDay) ||
    Math.abs(input.birthDay) > MAX_CAMPAIGN_TIME_MINUTES / 1440 ||
    input.birthDay > Math.floor(input.createdAt / 1440)
  )
    throw new RangeError('Birth day must be a supported day no later than record creation');
  if (input.createdAt > input.updatedAt) throw new RangeError('Person timestamps must be ordered');
}

function validateMilitaryService(person: Person): void {
  const service = person.militaryService;
  if (service === null) return;
  if (
    !service ||
    [service.countryId, service.rankId].some(
      (v) => typeof v !== 'string' || !v.trim() || v.includes('\0')
    )
  )
    throw new Error('Service references must be nonblank text without NUL');
  if (
    !['enlisted', 'officer'].includes(service.careerTrack) ||
    !['recruit', 'qualified'].includes(service.trainingStage)
  )
    throw new Error('Invalid career track or training stage');
  if (
    service.separationReason !== null &&
    !['retired', 'discharged'].includes(service.separationReason)
  )
    throw new Error('Invalid separation reason');
  if (
    !Number.isInteger(service.joinedAt) ||
    service.joinedAt < person.birthDay * 1440 ||
    service.joinedAt > person.updatedAt ||
    (person.deathAt !== null && service.joinedAt > person.deathAt)
  )
    throw new RangeError(
      'Service entry must be between birth and last update, no later than death'
    );
}

function validateDeathDate(person: Person): void {
  if (person.deathAt === null) return;
  if (
    !Number.isInteger(person.deathAt) ||
    person.healthStatus !== 'dead' ||
    person.deathAt < person.birthDay * 1440 ||
    person.deathAt > person.updatedAt
  )
    throw new Error('Recorded death requires dead health status and a supported life timestamp');
}

function validateWound(person: Person): void {
  const injured = person.healthStatus === 'wounded' || person.healthStatus === 'recovering';
  if (!injured && person.woundSeverity === null) return;
  if (injured && ['minor', 'major', 'severe'].includes(person.woundSeverity ?? '')) return;
  throw new Error('Active wound severity must match injury status');
}

function validatedAttributes(input: Attributes): Attributes {
  const attributes = {} as Record<(typeof ATTRIBUTE_NAMES)[number], number>;
  for (const name of ATTRIBUTE_NAMES) {
    const value = input?.[name];
    if (!Number.isInteger(value) || value < 0 || value > 100)
      throw new RangeError(`${name} must be an integer from 0 to 100`);
    attributes[name] = value;
  }
  return Object.freeze(attributes);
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
