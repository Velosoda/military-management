import type { Invariant, InvariantIssue } from '../../../shared/src/invariants';
import { createPerson, personStatus, serviceState, type Person } from './person';

/** Validation projection, not the future persisted assignment entity. */
export type PersonnelAssignmentSnapshot = Readonly<{
  id: string;
  campaignId: string;
  personId: string;
  active: boolean;
  primary: boolean;
}>;
export type PersonnelLifecycleSnapshot = Readonly<{
  campaignId: string;
  people: readonly Person[];
  assignments: readonly PersonnelAssignmentSnapshot[];
}>;

/** PERS-01-T04: pure checks reusable by tests and later command/tick adapters. */
export const personnelLifecycleInvariants: readonly Invariant<PersonnelLifecycleSnapshot>[] = [
  {
    id: 'personnel-reference-integrity',
    description: 'Personnel and assignment references resolve uniquely within the campaign',
    check(state) {
      const issues: InvariantIssue[] = [];
      const people = new Map<string, Person>();
      state.people.forEach((person, index) => {
        const path = `people[${index}]`;
        try {
          createPerson(person);
        } catch (error) {
          issues.push({
            entityId: person.id,
            path,
            message: error instanceof Error ? error.message : 'Invalid person'
          });
        }
        if (people.has(person.id))
          issues.push({ entityId: person.id, path: `${path}.id`, message: 'Duplicate person ID' });
        people.set(person.id, person);
        if (person.campaignId !== state.campaignId)
          issues.push({
            entityId: person.id,
            path: `${path}.campaignId`,
            message: 'Person belongs to another campaign'
          });
      });
      const assignments = new Set<string>();
      state.assignments.forEach((assignment, index) => {
        const path = `assignments[${index}]`;
        if (!assignment.id.trim() || assignment.id.includes('\0') || assignments.has(assignment.id))
          issues.push({
            entityId: assignment.id,
            path: `${path}.id`,
            message: 'Assignment ID must be nonblank, unique and contain no NUL'
          });
        assignments.add(assignment.id);
        const person = people.get(assignment.personId);
        if (assignment.campaignId !== state.campaignId)
          issues.push({
            entityId: assignment.id,
            path: `${path}.campaignId`,
            message: 'Assignment belongs to another campaign'
          });
        if (!person || person.campaignId !== assignment.campaignId)
          issues.push({
            entityId: assignment.id,
            path: `${path}.personId`,
            message: 'Missing or cross-campaign person reference'
          });
      });
      return issues;
    }
  },
  {
    id: 'personnel-active-availability',
    description: 'Only available personnel occupy active positions',
    check(state) {
      const people = new Map(state.people.map((person) => [person.id, person]));
      return state.assignments.flatMap((assignment, index) => {
        const person = people.get(assignment.personId);
        if (!assignment.active || !person) return [];
        const available = serviceState(person) === 'current' && person.healthStatus === 'healthy';
        if (available) return [];

        const status = person.militaryService ? personStatus(person) : 'No-service';
        return [
          {
            entityId: person.id,
            path: `assignments[${index}].active`,
            message: `${status} person cannot occupy active assignment ${assignment.id}`
          }
        ];
      });
    }
  },
  {
    id: 'personnel-single-primary-assignment',
    description: 'A person has at most one active primary assignment',
    check(state) {
      const first = new Map<string, string>();
      const issues: InvariantIssue[] = [];
      state.assignments.forEach((assignment, index) => {
        if (!assignment.active || !assignment.primary) return;
        const existing = first.get(assignment.personId);
        if (existing !== undefined)
          issues.push({
            entityId: assignment.personId,
            path: `assignments[${index}].primary`,
            message: `Active primary assignments conflict: ${existing} and ${assignment.id}`
          });
        else first.set(assignment.personId, assignment.id);
      });
      return issues;
    }
  }
];
