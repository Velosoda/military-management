import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  FORMATION_CATALOG,
  instantiateFormationTemplate,
  parseFormationCatalog
} from './templates';
import { reparentFormation } from './hierarchy';
const create = (templateId = 'infantry-rifle-company') => {
  let n = 0;
  return instantiateFormationTemplate({
    campaignId: 'campaign',
    countryId: 'country',
    templateId,
    revision: 1,
    name: 'Example',
    nextId: () => `id-${n++}`
  });
};
describe('formation templates', () => {
  it('creates company composition and vacancies without personnel assignments', () => {
    const tree = create();
    expect(tree.formations).toHaveLength(31);
    expect(tree.billets).toHaveLength(85);
    expect(tree.formations.filter((f) => f.kind === 'team')).toHaveLength(18);
    expect(tree.formations.every((f) => f.leaderId === null)).toBe(true);
    expect(tree.billets.every((b) => b.specification.certificates.includes('basic_training'))).toBe(
      true
    );
    expect(Object.isFrozen(tree.formations[0].template.children)).toBe(true);
  });
  it('permits uncertified recruit vacancies without combat teams', () => {
    const tree = create('infantry-recruit-squad');
    expect(tree.formations).toHaveLength(1);
    expect(tree.billets).toHaveLength(9);
    expect(tree.billets.every((b) => b.specification.certificates.length === 0)).toBe(true);
  });
  it.each([null, {}, [], [{ unknown: true }]])('rejects malformed content %j', (value) =>
    expect(() => parseFormationCatalog(value)).toThrow()
  );
  it('rejects cycles, missing references, unknown fields and invalid requirements', () => {
    const bad = () => structuredClone(FORMATION_CATALOG) as unknown as Record<string, unknown>[];
    const unknown = bad();
    unknown[0].kind = 'brigade';
    expect(() => parseFormationCatalog(unknown)).toThrow();
    const fields = bad();
    fields[0].typo = true;
    expect(() => parseFormationCatalog(fields)).toThrow();
    const cycle = bad();
    cycle[1].children = [{ templateId: 'infantry-rifle-squad', revision: 1, count: 2 }];
    expect(() => parseFormationCatalog(cycle)).toThrow();
    const missing = bad();
    missing[1].children = [{ templateId: 'missing', revision: 1, count: 2 }];
    expect(() => parseFormationCatalog(missing)).toThrow();
  });
  it('rejects standalone teams and duplicate generated identifiers', () => {
    expect(() => create('infantry-rifle-team')).toThrow();
    expect(() =>
      instantiateFormationTemplate({
        campaignId: 'c',
        countryId: 'n',
        templateId: 'infantry-rifle-squad',
        revision: 1,
        name: 's',
        nextId: () => 'same'
      })
    ).toThrow('Duplicate');
  });
  it('keeps a tree unchanged when catalog composition changes', () => {
    const original = create('infantry-recruit-squad');
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 50 }), (count) => {
        const catalog = structuredClone(FORMATION_CATALOG).map((t) =>
          t.id === 'infantry-recruit-squad'
            ? { ...t, billets: t.billets.map((b) => ({ ...b, count })) }
            : t
        );
        let id = 0;
        const tree = instantiateFormationTemplate({
          campaignId: 'c',
          countryId: 'n',
          templateId: 'infantry-recruit-squad',
          revision: 1,
          name: 'r',
          catalog,
          nextId: () => `new-${id++}`
        });
        expect(tree.billets).toHaveLength(count);
        expect(original.billets).toHaveLength(9);
      })
    );
  });
  it('rejects detaching a team while allowing squad detachment', () => {
    const tree = create();
    const hierarchy = { campaignId: 'campaign', countryId: 'country', formations: tree.formations };
    const team = tree.formations.find((f) => f.kind === 'team')!;
    expect(() =>
      reparentFormation(hierarchy, {
        formationId: team.id,
        expectedParentId: team.parentId,
        parentId: null
      })
    ).toThrow();
    const squad = tree.formations.find((f) => f.kind === 'squad')!;
    expect(
      reparentFormation(hierarchy, {
        formationId: squad.id,
        expectedParentId: squad.parentId,
        parentId: null
      }).change.changed
    ).toBe(true);
  });
});

it('supports varied rifle-team compositions as content and rejects incompatible snapshot parents', () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 12 }), (riflemen) => {
      const catalog = structuredClone(FORMATION_CATALOG).map((t) =>
        t.id === 'infantry-rifle-team'
          ? {
              ...t,
              billets: t.billets.map((b) => (b.role === 'rifleman' ? { ...b, count: riflemen } : b))
            }
          : t
      );
      let id = 0;
      const tree = instantiateFormationTemplate({
        campaignId: 'c',
        countryId: 'n',
        templateId: 'infantry-rifle-squad',
        revision: 1,
        name: 's',
        catalog,
        nextId: () => `v-${id++}`
      });
      expect(tree.billets).toHaveLength(1 + 2 * (3 + riflemen));
    })
  );
  const tree = create();
  const squad = tree.formations.find((f) => f.kind === 'squad')!;
  const incompatible = { ...squad, template: { ...squad.template, revision: 2 } };
  expect(() =>
    reparentFormation(
      {
        campaignId: 'campaign',
        countryId: 'country',
        formations: tree.formations.map((f) => (f.id === squad.id ? incompatible : f))
      },
      { formationId: squad.id, expectedParentId: squad.parentId, parentId: null }
    )
  ).toThrow('template revision');
});

it.each([
  [
    'blank identifier',
    (c: Record<string, unknown>[]) => {
      c[0].id = ' ';
    }
  ],
  [
    'invalid revision',
    (c: Record<string, unknown>[]) => {
      c[0].revision = -1;
    }
  ],
  [
    'missing children list',
    (c: Record<string, unknown>[]) => {
      c[0].children = null;
    }
  ],
  [
    'missing billets list',
    (c: Record<string, unknown>[]) => {
      c[0].billets = null;
    }
  ],
  [
    'duplicate template',
    (c: Record<string, unknown>[]) => {
      c.push(c[0]);
    }
  ],
  [
    'duplicate child reference',
    (c: Record<string, unknown>[]) => {
      const children = c[1].children as unknown[];
      children.push(children[0]);
    }
  ],
  [
    'missing training certificate',
    (c: Record<string, unknown>[]) => {
      (c[0].billets as Record<string, unknown>[])[0].certificates = [];
    }
  ],
  [
    'duplicate equipment',
    (c: Record<string, unknown>[]) => {
      (c[0].billets as Record<string, unknown>[])[0].equipment = ['rifle', 'rifle'];
    }
  ],
  [
    'unknown equipment',
    (c: Record<string, unknown>[]) => {
      (c[0].billets as Record<string, unknown>[])[0].equipment = ['teleporter'];
    }
  ],
  [
    'invalid leader eligibility',
    (c: Record<string, unknown>[]) => {
      (c[0].billets as Record<string, unknown>[])[0].eligibility = 'enlisted';
    }
  ],
  [
    'certified-only recruit',
    (c: Record<string, unknown>[]) => {
      (c[5].billets as Record<string, unknown>[])[0].certificates = ['basic_training'];
    }
  ]
])('rejects %s before creation', (_name, change) => {
  const catalog = structuredClone(FORMATION_CATALOG) as unknown as Record<string, unknown>[];
  change(catalog);
  expect(() => parseFormationCatalog(catalog)).toThrow();
});
it('caps expansion to prevent runaway authored trees', () => {
  const catalog = structuredClone(FORMATION_CATALOG).map((t) =>
    t.id === 'infantry-recruit-squad'
      ? { ...t, billets: t.billets.map((b) => ({ ...b, count: 10000 })) }
      : t
  );
  let id = 0;
  expect(() =>
    instantiateFormationTemplate({
      campaignId: 'c',
      countryId: 'n',
      templateId: 'infantry-recruit-squad',
      revision: 1,
      name: 'r',
      catalog,
      nextId: () => `limit-${id++}`
    })
  ).toThrow('10000');
});

it('accepts alternate child templates without creating them as default children', () => {
  const team = FORMATION_CATALOG[0];
  const squad = FORMATION_CATALOG[1];
  const alternative = {
    ...team,
    id: 'infantry-alternate-team',
    billets: team.billets.map((b) => (b.role === 'rifleman' ? { ...b, count: 2 } : b))
  };
  const accepting = {
    ...squad,
    compatibleChildren: [...squad.compatibleChildren, { templateId: alternative.id, revision: 1 }]
  };
  const alternateSquad = {
    ...squad,
    id: 'infantry-alternate-squad',
    children: [{ templateId: alternative.id, revision: 1, count: 2 }],
    compatibleChildren: [{ templateId: alternative.id, revision: 1 }]
  };
  const catalog = [team, alternative, accepting, alternateSquad];
  let id = 0;
  const make = (templateId: string) =>
    instantiateFormationTemplate({
      campaignId: 'c',
      countryId: 'n',
      templateId,
      revision: 1,
      name: 'squad',
      catalog,
      nextId: () => `mix-${id++}`
    });
  const standard = make(squad.id);
  const alternate = make(alternateSquad.id);
  expect(standard.formations).toHaveLength(3);
  expect(standard.billets).toHaveLength(9);
  const moved = alternate.formations[1];
  expect(
    reparentFormation(
      {
        campaignId: 'c',
        countryId: 'n',
        formations: [...standard.formations, ...alternate.formations]
      },
      {
        formationId: moved.id,
        expectedParentId: moved.parentId,
        parentId: standard.formations[0].id
      }
    ).change.changed
  ).toBe(true);
});
