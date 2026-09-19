import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  createFormation,
  FORMATION_KINDS,
  INFANTRY_FORMATION_TARGETS,
  type Formation,
  type FormationKind
} from './formation';
import type { Person } from '../person/person';

function formation(kind: FormationKind = 'squad', changes: Partial<Formation> = {}): Formation {
  return {
    id: kind,
    campaignId: 'campaign',
    countryId: 'country',
    name: kind,
    kind,
    purpose: 'operational',
    parentId: null,
    leaderId: null,
    locationCellId: null,
    targets: INFANTRY_FORMATION_TARGETS[kind],
    ...changes
  };
}
function leader(changes: Partial<Person> = {}): Person {
  return {
    id: 'leader',
    campaignId: 'campaign',
    citizenshipCountryId: 'other',
    name: 'Alex',
    birthDay: 5000,
    healthStatus: 'healthy',
    woundSeverity: null,
    deathAt: null,
    createdAt: 18408960,
    updatedAt: 18408960,
    experience: 0,
    attributes: {
      marksmanship: 4,
      fieldcraft: 3,
      fitness: 20,
      discipline: 2,
      technical: 0,
      leadership: 10
    },
    militaryService: {
      countryId: 'country',
      rankId: 'sergeant',
      careerTrack: 'enlisted',
      trainingStage: 'qualified',
      joinedAt: 18408960,
      separationReason: null
    },
    ...changes
  };
}

describe('formation construction', () => {
  it.each(FORMATION_KINDS.filter((kind) => kind !== 'team'))(
    'permits a standalone empty %s with no leader',
    (kind) => {
      expect(createFormation(formation(kind))).toEqual(formation(kind));
    }
  );

  it.each(['training', 'operational'] as const)(
    'builds the full %s chain without filling vacancies',
    (purpose) => {
      const battalion = createFormation(formation('battalion', { purpose }));
      const company = createFormation(formation('company', { purpose, parentId: battalion.id }), {
        parent: battalion
      });
      const platoon = createFormation(formation('platoon', { purpose, parentId: company.id }), {
        parent: company
      });
      const squad = createFormation(formation('squad', { purpose, parentId: platoon.id }), {
        parent: platoon
      });
      expect(squad.parentId).toBe(platoon.id);
      expect(squad.targets.personnel).toBe(9);
    }
  );

  it('accepts only adjacent parent-child levels for every combination', () => {
    for (const childKind of FORMATION_KINDS) {
      for (const parentKind of FORMATION_KINDS) {
        const parent = formation(parentKind, { id: 'parent' });
        const build = () =>
          createFormation(formation(childKind, { parentId: parent.id }), { parent });
        const adjacent =
          FORMATION_KINDS.indexOf(parentKind) === FORMATION_KINDS.indexOf(childKind) + 1;
        if (adjacent) expect(build).not.toThrow();
        else expect(build).toThrow('adjacent levels');
      }
    }
  });

  it.each([
    { campaignId: 'other' },
    { countryId: 'other' },
    { purpose: 'training' as const },
    { id: 'squad' }
  ])('rejects parent scope conflicts and self containment: %j', (changes) => {
    const parent = formation('platoon', changes);
    expect(() =>
      createFormation(formation('squad', { parentId: parent.id }), { parent })
    ).toThrow();
  });

  it('requires matching references instead of silently dropping them', () => {
    expect(() => createFormation(formation('squad', { parentId: 'missing' }))).toThrow(
      'parent must exist'
    );
    expect(() =>
      createFormation(formation('squad', { parentId: 'wrong' }), { parent: formation('platoon') })
    ).toThrow('parent must exist');
    expect(() => createFormation(formation(), { parent: formation('platoon') })).toThrow(
      'Unexpected'
    );
    expect(() => createFormation(formation('squad', { leaderId: 'missing' }))).toThrow(
      'leader must exist'
    );
    expect(() =>
      createFormation(formation('squad', { leaderId: 'wrong' }), { leader: leader() })
    ).toThrow('leader must exist');
    expect(() => createFormation(formation(), { leader: leader() })).toThrow('Unexpected');
  });

  it('accepts a same-country available leader independent of citizenship', () => {
    expect(
      createFormation(formation('squad', { leaderId: 'leader' }), { leader: leader() }).leaderId
    ).toBe('leader');
  });

  it.each([
    leader({ campaignId: 'other' }),
    leader({ militaryService: null }),
    leader({ healthStatus: 'recovering', woundSeverity: 'major' }),
    leader({ healthStatus: 'dead' }),
    leader({ healthStatus: 'unknown' }),
    leader({ militaryService: { ...leader().militaryService!, countryId: 'other' } }),
    leader({ militaryService: { ...leader().militaryService!, separationReason: 'retired' } })
  ])('rejects an unavailable or foreign leader: %j', (person) => {
    expect(() =>
      createFormation(formation('squad', { leaderId: person.id }), { leader: person })
    ).toThrow('available and serving');
  });

  it('supports configurable target strengths and copies them immutably', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 0xffffffff }), (personnel) => {
        const targets = { personnel, children: 0 };
        const result = createFormation(formation('squad', { targets }));
        targets.personnel = 123;
        expect(result.targets.personnel).toBe(personnel);
        expect(Object.isFrozen(result)).toBe(true);
        expect(Object.isFrozen(result.targets)).toBe(true);
      })
    );
  });

  it.each([-1, 1.5, NaN, Infinity, 0x100000000])('rejects invalid target counts: %s', (target) => {
    expect(() =>
      createFormation(formation('squad', { targets: { personnel: target, children: 0 } }))
    ).toThrow();
    expect(() =>
      createFormation(formation('platoon', { targets: { personnel: null, children: target } }))
    ).toThrow();
  });

  it.each([
    { id: '' },
    { name: ' \t' },
    { countryId: '\0' },
    { campaignId: '' },
    { kind: 'brigade' },
    { purpose: 'mixed' },
    { locationCellId: 'unvalidated-cell' },
    { kind: 'team', targets: { personnel: 4, children: 1 } },
    { targets: { personnel: 9, children: null } }
  ])('rejects malformed formation fields: %j', (changes) => {
    expect(() => createFormation({ ...formation(), ...changes } as Formation)).toThrow();
  });
});
