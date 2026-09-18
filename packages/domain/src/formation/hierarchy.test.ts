import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { type Formation, type FormationKind, INFANTRY_FORMATION_TARGETS } from './formation';
import {
  type FormationHierarchy,
  reparentFormation,
  validateFormationHierarchy
} from './hierarchy';

function unit(id: string, kind: FormationKind, parentId: string | null = null): Formation {
  return {
    id,
    kind,
    parentId,
    campaignId: 'campaign',
    countryId: 'home',
    name: id,
    purpose: 'operational',
    leaderId: null,
    locationCellId: null,
    targets: INFANTRY_FORMATION_TARGETS[kind]
  };
}
function hierarchy(
  formations: readonly Formation[] = [
    unit('battalion', 'battalion'),
    unit('company', 'company', 'battalion'),
    unit('other-company', 'company', 'battalion'),
    unit('platoon', 'platoon', 'company'),
    unit('squad', 'squad', 'platoon')
  ]
): FormationHierarchy {
  return { campaignId: 'campaign', countryId: 'home', formations };
}

describe('formation hierarchy edits', () => {
  it('transfers a subtree without changing descendants or the input snapshot', () => {
    const original = hierarchy();
    const before = structuredClone(original);
    const result = reparentFormation(original, {
      formationId: 'platoon',
      expectedParentId: 'company',
      parentId: 'other-company'
    });
    expect(result.change).toEqual({
      formationId: 'platoon',
      previousParentId: 'company',
      parentId: 'other-company',
      changed: true
    });
    expect(result.hierarchy.formations.filter((f) => f.parentId === 'company')).toEqual([]);
    expect(
      result.hierarchy.formations.filter((f) => f.parentId === 'other-company').map((f) => f.id)
    ).toEqual(['platoon']);
    expect(result.hierarchy.formations.find((f) => f.id === 'squad')).toEqual(before.formations[4]);
    expect(original).toEqual(before);
    expect(Object.isFrozen(result.hierarchy.formations)).toBe(true);
    expect(Object.isFrozen(result.hierarchy.formations[3].targets)).toBe(true);
  });

  it('detaches and reattaches while preserving the whole formation and its subtree', () => {
    const detached = reparentFormation(hierarchy(), {
      formationId: 'company',
      expectedParentId: 'battalion',
      parentId: null
    });
    expect(detached.hierarchy.formations).toHaveLength(5);
    expect(detached.hierarchy.formations.find((f) => f.id === 'platoon')?.parentId).toBe('company');
    const attached = reparentFormation(detached.hierarchy, {
      formationId: 'company',
      expectedParentId: null,
      parentId: 'battalion'
    });
    expect(attached.hierarchy).toEqual(hierarchy());
  });

  it('reports a matching request as unchanged but rejects a stale expectation', () => {
    const result = reparentFormation(hierarchy(), {
      formationId: 'platoon',
      expectedParentId: 'company',
      parentId: 'company'
    });
    expect(result.change.changed).toBe(false);
    expect(result.hierarchy).toEqual(hierarchy());
    expect(() =>
      reparentFormation(hierarchy(), {
        formationId: 'platoon',
        expectedParentId: null,
        parentId: 'company'
      })
    ).toThrow('refresh');
  });

  it.each([
    ['platoon', 'company', 'platoon', 'cycle'],
    ['company', 'battalion', 'squad', 'cycle'],
    ['squad', 'platoon', 'company', 'adjacent'],
    ['platoon', 'company', 'missing', 'parent must exist'],
    ['missing', null, 'company', 'does not exist']
  ] as const)(
    'rejects invalid transfer of %s from %s to %s without modifying input',
    (formationId, expectedParentId, parentId, message) => {
      const original = hierarchy();
      const before = structuredClone(original);
      expect(() =>
        reparentFormation(original, { formationId, expectedParentId, parentId })
      ).toThrow(message);
      expect(original).toEqual(before);
    }
  );

  it('rejects mixing training and operational parents', () => {
    const state = hierarchy([
      ...hierarchy().formations,
      { ...unit('training', 'company'), purpose: 'training' }
    ]);
    expect(() =>
      reparentFormation(state, {
        formationId: 'platoon',
        expectedParentId: 'company',
        parentId: 'training'
      })
    ).toThrow('purpose');
  });

  it('allows organizational edits above target size and retains leader references', () => {
    const state = hierarchy(
      hierarchy().formations.map((f) => ({
        ...f,
        leaderId: 'retained-person-reference',
        targets: { ...f.targets, children: 0 }
      }))
    );
    const result = reparentFormation(state, {
      formationId: 'platoon',
      expectedParentId: 'company',
      parentId: 'other-company'
    });
    expect(
      result.hierarchy.formations.every((f) => f.leaderId === 'retained-person-reference')
    ).toBe(true);
  });

  it('keeps references, identities and acyclic structure through arbitrary valid transfers', () => {
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom('company', 'other-company', null), { maxLength: 80 }),
        (parents) => {
          let state = hierarchy();
          let previous: string | null = 'company';
          for (const parentId of parents) {
            state = reparentFormation(state, {
              formationId: 'platoon',
              expectedParentId: previous,
              parentId
            }).hierarchy;
            validateFormationHierarchy(state);
            expect(state.formations.map((f) => f.id)).toEqual(
              hierarchy().formations.map((f) => f.id)
            );
            expect(state.formations.find((f) => f.id === 'squad')?.parentId).toBe('platoon');
            previous = parentId;
          }
        }
      )
    );
  });
});

describe('formation hierarchy invariants', () => {
  it('allows an empty hierarchy', () =>
    expect(() => validateFormationHierarchy(hierarchy([]))).not.toThrow());
  it.each([
    [unit('duplicate', 'squad'), unit('duplicate', 'squad')],
    [unit('child', 'squad', 'missing')],
    [unit('self', 'squad', 'self')],
    [unit('a', 'company', 'b'), unit('b', 'platoon', 'a')],
    [{ ...unit('foreign', 'squad'), countryId: 'other' }],
    [{ ...unit('foreign', 'squad'), campaignId: 'other' }]
  ])('rejects malformed graph %j', (...formations) => {
    expect(() => validateFormationHierarchy(hierarchy(formations))).toThrow();
  });
  it.each(['', ' ', '\0'])('rejects invalid scope %j even when empty', (scope) => {
    expect(() => validateFormationHierarchy({ ...hierarchy([]), campaignId: scope })).toThrow(
      'scope'
    );
    expect(() => validateFormationHierarchy({ ...hierarchy([]), countryId: scope })).toThrow(
      'scope'
    );
  });
});
