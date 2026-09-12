import { describe, expect, it } from 'vitest';
import { createInvariantRegistry } from '../../shared/src/index';
import {
  createScenarioFactories,
  createScenarioRegistry,
  fixtureInvariants,
  type ScenarioFixture
} from './index';

function buildFixture(seed = 42n): ScenarioFixture {
  const factory = createScenarioFactories(seed);
  const campaign = factory.campaign();
  const country = factory.country(campaign.id);
  const region = factory.region(country);
  const sector = factory.sector(region);
  const cell = factory.cell(sector);
  const person = factory.person(campaign.id, { name: 'Alex' });
  const formation = factory.formation(cell, { personIds: [person.id] });
  return {
    campaign,
    countries: [country],
    regions: [region],
    sectors: [sector],
    cells: [cell],
    people: [person],
    formations: [formation],
    inventory: [factory.inventory(campaign.id, 'test-rifle', { quantityAvailable: 12 })],
    suppliers: [factory.supplier(campaign.id)],
    operations: [factory.operation(campaign.id, { formationIds: [formation.id] })]
  };
}

const checks = createInvariantRegistry(fixtureInvariants);

describe('ENV-06-T02 scenario factories', () => {
  it('composes valid minimal fixtures for every requested entity family', () => {
    const state = buildFixture();
    expect(checks.run(state).passed).toBe(true);
    expect(state.people[0].name).toBe('Alex');
    expect(state.inventory[0].quantityAvailable).toBe(12);
    expect(state.formations[0].cellId).toBe(state.cells[0].id);
    expect(state.operations[0].formationIds).toEqual([state.formations[0].id]);
  });

  it('replays IDs and data while allocating fresh objects and accepting zero/max seeds', () => {
    for (const seed of [0n, 42n, 0xffffffffffffffffn]) {
      const first = buildFixture(seed);
      const second = buildFixture(seed);
      expect(first).toEqual(second);
      first.formations[0].personIds.push('changed');
      first.people[0].name = 'Changed';
      expect(checks.run(second).passed).toBe(true);
      expect(second.people[0].name).toBe('Alex');
    }
    expect(buildFixture(1n).campaign.id).not.toBe(buildFixture(2n).campaign.id);
    expect(() => createScenarioFactories(-1n)).toThrow(RangeError);
    expect(() => createScenarioFactories(1n << 64n)).toThrow(RangeError);
  });

  it('provides defaults and copies overridden relationship arrays', () => {
    const f = createScenarioFactories(1n);
    const campaign = f.campaign({ id: 'custom', name: 'Custom' });
    const cell = f.cell(f.sector(f.region(f.country(campaign.id))));
    const ids = ['person'];
    const formation = f.formation(cell, { personIds: ids, name: 'Custom squad' });
    const operation = f.operation(campaign.id, { formationIds: ids });
    ids.push('later');
    expect(formation.personIds).toEqual(['person']);
    expect(operation.formationIds).toEqual(['person']);
    expect(f.formation(cell).personIds).toEqual([]);
    expect(f.operation(campaign.id).formationIds).toEqual([]);
    expect(f.inventory(campaign.id, 'rifle').quantityAvailable).toBe(0);
    expect(f.person(campaign.id).name).toBe('Test person');
    expect(f.person(campaign.id).id).not.toBe(f.person(campaign.id).id);
    expect(campaign).toMatchObject({ id: 'custom', name: 'Custom', seed: 1n });
  });

  it.each([
    [
      'cross-campaign entity',
      (s: ScenarioFixture) => {
        s.people[0].campaignId = 'other';
      }
    ],
    [
      'missing country',
      (s: ScenarioFixture) => {
        s.countries = [];
      }
    ],
    [
      'missing region',
      (s: ScenarioFixture) => {
        s.regions = [];
      }
    ],
    [
      'missing sector',
      (s: ScenarioFixture) => {
        s.sectors = [];
      }
    ],
    [
      'missing cell',
      (s: ScenarioFixture) => {
        s.cells = [];
      }
    ],
    [
      'missing person',
      (s: ScenarioFixture) => {
        s.people = [];
      }
    ],
    [
      'missing formation',
      (s: ScenarioFixture) => {
        s.formations = [];
      }
    ],
    [
      'duplicate ID',
      (s: ScenarioFixture) => {
        s.suppliers[0].id = s.people[0].id;
      }
    ],
    [
      'duplicate membership',
      (s: ScenarioFixture) => {
        s.formations[0].personIds.push(s.people[0].id);
      }
    ],
    [
      'blank identity',
      (s: ScenarioFixture) => {
        s.people[0].id = '';
      }
    ],
    [
      'blank name',
      (s: ScenarioFixture) => {
        s.people[0].name = ' ';
      }
    ],
    [
      'blank item',
      (s: ScenarioFixture) => {
        s.inventory[0].itemModelId = '';
      }
    ],
    [
      'negative stock',
      (s: ScenarioFixture) => {
        s.inventory[0].quantityAvailable = -1;
      }
    ],
    [
      'fractional stock',
      (s: ScenarioFixture) => {
        s.inventory[0].quantityAvailable = 0.5;
      }
    ],
    [
      'invalid seed',
      (s: ScenarioFixture) => {
        s.campaign = { ...s.campaign, seed: -1n };
      }
    ]
  ])('reports %s with an entity reference', (_, mutate) => {
    const state = buildFixture();
    mutate(state);
    const report = checks.run(state);
    expect(report.passed).toBe(false);
    expect(report.results[0]).toMatchObject({
      status: 'failed',
      issues: expect.arrayContaining([expect.objectContaining({ entityId: expect.any(String) })])
    });
  });

  it('works through the scenario lifecycle with fixed seed, overrides and reset', () => {
    const scenarios = createScenarioRegistry<ScenarioFixture>();
    scenarios.register({
      id: 'ENV-06-T02-factory-integration',
      name: 'Factory integration',
      description: 'Test-only composition',
      tags: ['framework'],
      seed: 42n,
      build: ({ seed }) => buildFixture(seed),
      step: (state, { rng }) => ({
        ...state,
        inventory: state.inventory.map((entry) => ({
          ...entry,
          quantityAvailable: entry.quantityAvailable + rng.integer(5)
        }))
      }),
      invariants: fixtureInvariants
    });
    const session = scenarios.build('ENV-06-T02-factory-integration', 99n);
    const initial = session.snapshot();
    const result = session.run(5);
    expect(result.invariants.passed).toBe(true);
    expect(result.state.campaign.seed).toBe(99n);
    expect(session.reset()).toEqual(initial);
    expect(session.run(5)).toEqual(result);
  });
});
