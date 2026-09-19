import type { FormationTemplate, MilitaryType } from './templates';
import { createPerson, type Person, serviceState } from '../person/person';

export const FORMATION_KINDS = ['team', 'squad', 'platoon', 'company', 'battalion'] as const;
export type FormationKind = (typeof FORMATION_KINDS)[number];
export type FormationTargets = Readonly<{
  personnel: number | null;
  children: number;
}>;

/** Rifle core only; higher-level totals exclude headquarters/support. See GDD sources. */
export const INFANTRY_FORMATION_TARGETS: Readonly<Record<FormationKind, FormationTargets>> =
  Object.freeze({
    team: Object.freeze({ personnel: 4, children: 0 }),
    squad: Object.freeze({ personnel: 9, children: 2 }),
    platoon: Object.freeze({ personnel: null, children: 3 }),
    company: Object.freeze({ personnel: null, children: 3 }),
    battalion: Object.freeze({ personnel: null, children: 3 })
  });

export type Formation = Readonly<{
  id: string;
  campaignId: string;
  countryId: string;
  name: string;
  kind: FormationKind;
  purpose: 'training' | 'operational';
  parentId: string | null;
  leaderId: string | null;
  /** Reserved until persistent cell identity and starting locations are implemented. */
  locationCellId: null;
  targets: FormationTargets;
  /** Absent for legacy formations; never inferred from their names. */
  militaryType?: MilitaryType;
  template?: FormationTemplate;
}>;

export function createFormation(
  input: Formation,
  references: { parent?: Formation; leader?: Person } = {}
): Formation {
  validateFormationStructure(input, references.parent);
  validateLeader(input, references.leader);
  return Object.freeze({ ...input, targets: Object.freeze({ ...input.targets }) });
}

/** Structural validation does not revalidate unchanged leader/person state. */
export function validateFormationStructure(input: Formation, parent?: Formation): void {
  validateFields(input);
  validateParent(input, parent);
}

function validateFields(input: Formation): void {
  validateIdentity(input);
  validateClassification(input);
  if (input.template) {
    if (
      input.militaryType !== 'infantry' ||
      input.template.militaryType !== input.militaryType ||
      input.template.kind !== input.kind ||
      input.template.purpose !== input.purpose
    )
      throw new Error('Formation does not match its template');
  } else if (input.militaryType !== undefined)
    throw new Error('Military type requires a template snapshot');
  validateTargets(input);
  if (input.locationCellId !== null)
    throw new Error('Formation location requires persistent cells');
}

function validateIdentity(input: Formation): void {
  for (const value of [input.id, input.campaignId, input.countryId, input.name]) {
    if (typeof value !== 'string' || !value.trim() || value.includes('\0'))
      throw new Error('Formation identity and name must be nonblank text without NUL');
  }
}

function validateClassification(input: Formation): void {
  if (input.kind === 'team' && input.purpose !== 'operational')
    throw new Error('Training formations do not create combat teams');
  if (!FORMATION_KINDS.includes(input.kind)) throw new Error('Invalid formation kind');
  if (!['training', 'operational'].includes(input.purpose))
    throw new Error('Invalid formation purpose');
}

function validateTargets(input: Formation): void {
  for (const target of [input.targets.personnel, input.targets.children]) {
    if (target !== null && (!Number.isInteger(target) || target < 0 || target > 0xffffffff))
      throw new RangeError('Formation targets must be nonnegative uint32 integers');
  }
  if (input.targets.children === null) throw new Error('Child target must be explicit');
  if (input.kind === 'team' && input.targets.children !== 0)
    throw new Error('Teams cannot contain child formations');
}

function validateParent(input: Formation, parent: Formation | undefined): void {
  if (input.parentId === null) {
    if (input.kind === 'team') throw new Error('Teams require a squad parent');
    if (parent) throw new Error('Unexpected formation parent');
    return;
  }
  if (!parent || parent.id !== input.parentId) throw new Error('Formation parent must exist');
  validateFields(parent);
  if (input.id === parent.id) throw new Error('Formation cannot contain itself');
  if (input.campaignId !== parent.campaignId || input.countryId !== parent.countryId)
    throw new Error('Formation parent must belong to the same campaign and country');
  if (input.purpose !== parent.purpose) throw new Error('Formation parent must share its purpose');
  if (input.template || parent.template) {
    if (
      !input.template ||
      !parent.template ||
      !parent.template.compatibleChildren.some(
        (child) =>
          child.templateId === input.template!.id && child.revision === input.template!.revision
      )
    )
      throw new Error('Parent does not accept this template revision');
  }
  if (FORMATION_KINDS.indexOf(parent.kind) !== FORMATION_KINDS.indexOf(input.kind) + 1)
    throw new Error('Formation hierarchy must use adjacent levels');
}

function validateLeader(input: Formation, leader: Person | undefined): void {
  if (input.leaderId === null) {
    if (leader) throw new Error('Unexpected formation leader');
    return;
  }
  if (!leader || leader.id !== input.leaderId) throw new Error('Formation leader must exist');
  createPerson(leader);
  if (
    leader.campaignId !== input.campaignId ||
    leader.militaryService?.countryId !== input.countryId ||
    serviceState(leader) !== 'current' ||
    leader.healthStatus !== 'healthy'
  )
    throw new Error('Formation leader must be available and serving the same country');
}
