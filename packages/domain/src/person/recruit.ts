import { createRng } from '../../../shared/src/rng';
import { ATTRIBUTE_NAMES, createPerson, type Attributes, type Person } from './person';

/** Initial tuning, versioned to keep generation changes deliberate. */
export const RECRUIT_GENERATION = Object.freeze({
  version: 'recruit-v1',
  ordinaryMax: 10,
  strengthMin: 11,
  strengthMax: 30,
  strengthChancePercent: 10
});
export type RecruitIdentity = Pick<
  Person,
  | 'id'
  | 'campaignId'
  | 'countryId'
  | 'citizenshipCountryId'
  | 'name'
  | 'birthDay'
  | 'careerTrack'
  | 'rankId'
  | 'joinedAt'
>;

/** Caller owns identity/demographics; per-person streams make batch order irrelevant. */
export function generateRecruit(identity: RecruitIdentity, seed: bigint): Person {
  const attributes = {} as Record<(typeof ATTRIBUTE_NAMES)[number], number>;
  const policy = RECRUIT_GENERATION;
  const rng = createRng(seed, [policy.version, identity.campaignId, identity.id]);
  for (const name of ATTRIBUTE_NAMES) {
    const stream = rng.derive(name);
    attributes[name] =
      stream.integer(100) < policy.strengthChancePercent
        ? policy.strengthMin + stream.integer(policy.strengthMax - policy.strengthMin + 1)
        : stream.integer(policy.ordinaryMax + 1);
  }
  return createPerson({
    ...identity,
    attributes: attributes as Attributes,
    trainingStage: 'recruit',
    status: 'available',
    woundSeverity: null,
    deathAt: null,
    experience: 0,
    createdAt: identity.joinedAt,
    updatedAt: identity.joinedAt
  });
}
