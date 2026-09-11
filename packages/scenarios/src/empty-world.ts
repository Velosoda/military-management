import { createScenarioFactories, type ScenarioFixture } from './factories';
import { fixtureInvariants } from './fixture-invariants';
import type { ScenarioDefinition } from './scenario';

export const emptyWorld: ScenarioDefinition<ScenarioFixture> = {
  id: 'empty-world',
  name: 'EmptyWorld',
  description:
    'Minimal campaign fixture with no geography, personnel, formations, inventory, suppliers or operations.',
  seed: 42n,
  tags: ['baseline', 'regression'],
  build: ({ seed }) => ({
    campaign: createScenarioFactories(seed).campaign({ name: 'EmptyWorld' }),
    countries: [],
    regions: [],
    sectors: [],
    cells: [],
    people: [],
    formations: [],
    inventory: [],
    suppliers: [],
    operations: []
  }),
  step: () => {
    throw new Error(
      'EmptyWorld advancement requires the campaign clock, which is not implemented yet.'
    );
  },
  invariants: fixtureInvariants
};
