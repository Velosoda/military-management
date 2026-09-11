import type { LabScenario, LabView } from '../../../../packages/application/src/simulation-lab';
import {
  createScenarioRegistry,
  emptyWorld,
  type ScenarioFixture,
  type ScenarioSnapshot
} from '../../../../packages/scenarios/src/index';

export const emptyWorldLab: LabScenario = {
  id: emptyWorld.id,
  name: emptyWorld.name,
  description: emptyWorld.description,
  seed: emptyWorld.seed,
  load(seed) {
    const registry = createScenarioRegistry<ScenarioFixture>();
    registry.register(emptyWorld);
    const session = registry.build(emptyWorld.id, seed);
    const unavailable = 'Time advancement is unavailable until the campaign clock is implemented.';
    let reason = 'Loaded';
    const view = (snapshot: ScenarioSnapshot<ScenarioFixture>): LabView => ({
      scenarioId: snapshot.scenarioId,
      seed: snapshot.seed.toString(),
      steps: snapshot.steps,
      summary: `Campaign: ${snapshot.state.campaign.name}; countries: ${snapshot.state.countries.length}; regions: ${snapshot.state.regions.length}; sectors: ${snapshot.state.sectors.length}; cells: ${snapshot.state.cells.length}; people: ${snapshot.state.people.length}; formations: ${snapshot.state.formations.length}; inventory: ${snapshot.state.inventory.length}; suppliers: ${snapshot.state.suppliers.length}; operations: ${snapshot.state.operations.length}`,
      invariants: snapshot.invariants,
      reason,
      advanceUnavailableReason: unavailable
    });
    return {
      inspect: () => view(session.snapshot()),
      reset: () => {
        const snapshot = session.reset();
        reason = 'Reset';
        return view(snapshot);
      },
      checkInvariants: () => {
        const snapshot = session.checkInvariants();
        reason = 'Invariants checked';
        return view(snapshot);
      },
      advanceDays: () => {
        throw new Error(unavailable);
      }
    };
  }
};
