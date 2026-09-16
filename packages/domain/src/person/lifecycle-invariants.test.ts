import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  createInvariantRegistry,
  assertInvariants,
  InvariantViolationError
} from '../../../shared/src/invariants';
import { createScenarioRegistry } from '../../../scenarios/src/scenario';
import { generateRecruit } from './recruit';
import { type Person, type MilitaryService } from './person';
import {
  personnelLifecycleInvariants,
  type PersonnelLifecycleSnapshot,
  type PersonnelAssignmentSnapshot
} from './lifecycle-invariants';

const registry = createInvariantRegistry(personnelLifecycleInvariants);
function person(
  status: 'available' | 'wounded' | 'recovering' | 'retired' | 'discharged' | 'killed' = 'available'
): Person {
  const recruit = generateRecruit(
    {
      id: 'alex',
      campaignId: 'campaign',
      countryId: 'home',
      citizenshipCountryId: 'home',
      name: 'Alex',
      birthDay: 5000,
      careerTrack: 'enlisted',
      rankId: 'recruit',
      joinedAt: 18400000
    },
    42n
  );
  return {
    ...recruit,
    healthStatus: fixtureHealth(status),
    militaryService: {
      ...recruit.militaryService!,
      separationReason: status === 'retired' || status === 'discharged' ? status : null
    },
    woundSeverity: status === 'wounded' || status === 'recovering' ? 'minor' : null
  };
}
function fixtureHealth(status: string): Person['healthStatus'] {
  switch (status) {
    case 'killed':
      return 'dead';
    case 'wounded':
      return 'wounded';
    case 'recovering':
      return 'recovering';
    default:
      return 'healthy';
  }
}
function assignment(
  id = 'primary',
  changes: Partial<PersonnelAssignmentSnapshot> = {}
): PersonnelAssignmentSnapshot {
  return { id, campaignId: 'campaign', personId: 'alex', active: true, primary: true, ...changes };
}
function snapshot(
  people: readonly Person[] = [person()],
  assignments: readonly PersonnelAssignmentSnapshot[] = [assignment()]
): PersonnelLifecycleSnapshot {
  return { campaignId: 'campaign', people, assignments };
}
function failed(state: PersonnelLifecycleSnapshot) {
  return registry.run(state).results.filter((result) => result.status === 'failed');
}

describe('personnel lifecycle invariants', () => {
  it('accepts available recruits and officers, empty rosters and retained history without mutating snapshots', () => {
    const states = [
      snapshot([], []),
      snapshot(),
      snapshot([
        {
          ...person(),
          militaryService: {
            ...(person().militaryService as MilitaryService),
            careerTrack: 'officer'
          }
        }
      ]),
      snapshot([person('killed')], [assignment('past', { active: false })]),
      snapshot(
        [person()],
        [
          assignment(),
          assignment('secondary', { primary: false }),
          assignment('past', { active: false })
        ]
      )
    ];
    for (const state of states) {
      const before = structuredClone(state);
      expect(registry.run(state).passed).toBe(true);
      expect(state).toEqual(before);
    }
  });
  it.each(['wounded', 'recovering', 'retired', 'discharged', 'killed'] as const)(
    'rejects active positions for %s people and preserves inactive history',
    (status) => {
      expect(failed(snapshot([person(status)]))).toEqual([
        {
          id: 'personnel-active-availability',
          description: 'Only available personnel occupy active positions',
          status: 'failed',
          issues: [
            {
              entityId: 'alex',
              path: 'assignments[0].active',
              message: `${status} person cannot occupy active assignment primary`
            }
          ]
        }
      ]);
      expect(
        registry.run(snapshot([person(status)], [assignment('past', { active: false })])).passed
      ).toBe(true);
      expect(
        failed(snapshot([person(status)], [assignment('secondary', { primary: false })]))[0].id
      ).toBe('personnel-active-availability');
    }
  );
  it('reports the exact conflicting assignment and allows a completed transfer', () => {
    expect(failed(snapshot([person()], [assignment('old'), assignment('new')]))).toEqual([
      {
        id: 'personnel-single-primary-assignment',
        description: 'A person has at most one active primary assignment',
        status: 'failed',
        issues: [
          {
            entityId: 'alex',
            path: 'assignments[1].primary',
            message: 'Active primary assignments conflict: old and new'
          }
        ]
      }
    ]);
    expect(
      registry.run(snapshot([person()], [assignment('old', { active: false }), assignment('new')]))
        .passed
    ).toBe(true);
    const other = { ...person(), id: 'other' };
    expect(
      registry.run(
        snapshot(
          [person(), other],
          [assignment(), assignment('other-position', { personId: 'other' })]
        )
      ).passed
    ).toBe(true);
  });
  it('rejects missing references and cross-campaign data, including inactive assignments', () => {
    expect(failed(snapshot([], [assignment('past', { active: false })]))[0]).toMatchObject({
      id: 'personnel-reference-integrity',
      issues: [
        {
          entityId: 'past',
          path: 'assignments[0].personId',
          message: 'Missing or cross-campaign person reference'
        }
      ]
    });
    expect(failed(snapshot([{ ...person(), campaignId: 'foreign' }]))[0]).toMatchObject({
      issues: [
        {
          entityId: 'alex',
          path: 'people[0].campaignId',
          message: 'Person belongs to another campaign'
        },
        {
          entityId: 'primary',
          path: 'assignments[0].personId',
          message: 'Missing or cross-campaign person reference'
        }
      ]
    });
    expect(
      failed(snapshot([person()], [assignment('foreign', { campaignId: 'foreign' })]))[0]
    ).toMatchObject({
      issues: [
        {
          entityId: 'foreign',
          path: 'assignments[0].campaignId',
          message: 'Assignment belongs to another campaign'
        },
        {
          entityId: 'foreign',
          path: 'assignments[0].personId',
          message: 'Missing or cross-campaign person reference'
        }
      ]
    });
  });
  it('rejects ambiguous identities and invalid Person records', () => {
    expect(failed(snapshot([person(), person()], []))[0]).toMatchObject({
      issues: [{ path: 'people[1].id', message: 'Duplicate person ID' }]
    });
    for (const id of ['', '  ', 'bad\0id'])
      expect(failed(snapshot([person()], [assignment(id)]))[0].id).toBe(
        'personnel-reference-integrity'
      );
    expect(failed(snapshot([person()], [assignment(), assignment()]))[0]).toMatchObject({
      issues: [{ path: 'assignments[1].id' }]
    });
    expect(
      failed(
        snapshot([{ ...person(), attributes: { ...person().attributes, fitness: 101 } }], [])
      )[0]
    ).toMatchObject({
      issues: [
        { entityId: 'alex', path: 'people[0]', message: 'fitness must be an integer from 0 to 100' }
      ]
    });
  });
  it('checks every primary conflict across generated active and historical assignments', () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({ active: fc.boolean(), primary: fc.boolean() }), { maxLength: 40 }),
        (flags) => {
          const assignments = flags.map((flag, index) => assignment(`assignment-${index}`, flag));
          const count = flags.filter((flag) => flag.active && flag.primary).length;
          const report = registry.run(snapshot([person()], assignments));
          expect(report.passed).toBe(count <= 1);
          const result = report.results.find(
            (result) => result.id === 'personnel-single-primary-assignment'
          );
          if (count > 1) {
            expect(result?.status).toBe('failed');
            if (result?.status === 'failed') expect(result.issues).toHaveLength(count - 1);
          }
        }
      ),
      { seed: 42, numRuns: 100 }
    );
  });
  it('stops a named invalid scenario before stepping and exposes structured assertion failure', () => {
    const scenarios = createScenarioRegistry<PersonnelLifecycleSnapshot>();
    scenarios.register({
      id: 'retired-person-in-active-position',
      name: 'Retired person in active position',
      description: 'Regression fixture for unavailable personnel assigned to active work',
      tags: ['personnel'],
      seed: 42n,
      build: () => snapshot([person('retired')]),
      step: () => {
        throw new Error('Invalid state must never step');
      },
      invariants: personnelLifecycleInvariants
    });
    const result = scenarios.build('retired-person-in-active-position').run(10);
    expect(result.reason).toBe('invariant-failed');
    expect(result.steps).toBe(0);
    expect(() => assertInvariants(result.invariants)).toThrow(InvariantViolationError);
    expect(() => assertInvariants(result.invariants)).toThrow(
      'personnel-active-availability: retired person cannot occupy active assignment primary'
    );
  });
});

it('excludes people without service or known healthy status from active assignments', () => {
  for (const p of [
    { ...person(), militaryService: null },
    { ...person(), healthStatus: 'unknown' as const },
    { ...person('retired'), healthStatus: 'wounded' as const, woundSeverity: 'minor' as const }
  ]) {
    expect(failed(snapshot([p]))[0].id).toBe('personnel-active-availability');
    expect(registry.run(snapshot([p], [])).passed).toBe(true);
  }
});
