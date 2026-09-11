import {
  createSimulationLab,
  type LabView
} from '../../../../packages/application/src/simulation-lab';
import {
  createScenarioRegistry,
  type ScenarioSnapshot
} from '../../../../packages/scenarios/src/index';

type DiagnosticState = { days: number; lastDraw: number };
import { emptyWorldLab } from './empty-world-lab';

/** Dev-only control probe. This is not EmptyWorld or the authoritative game clock. */
export function createDevelopmentLab() {
  const registry = createScenarioRegistry<DiagnosticState>();
  registry.register({
    id: 'lab-controls-diagnostic',
    name: 'Lab controls diagnostic',
    description:
      'Seeded control probe. One step represents one diagnostic day; no campaign is modified.',
    seed: 42n,
    tags: ['development', 'diagnostic'],
    build: ({ rng }) => ({ days: 0, lastDraw: rng.integer(1000) }),
    step: (state, { rng }) => ({ days: state.days + 1, lastDraw: rng.integer(1000) }),
    invariants: [
      {
        id: 'diagnostic-values',
        description: 'Diagnostic day and draw are valid',
        check: (state) =>
          Number.isSafeInteger(state.days) &&
          state.days >= 0 &&
          Number.isInteger(state.lastDraw) &&
          state.lastDraw >= 0 &&
          state.lastDraw < 1000
            ? []
            : [{ message: 'Invalid diagnostic values' }]
      }
    ]
  });
  return createSimulationLab([
    ...registry.list().map((metadata) => ({
      ...metadata,
      load(seed: bigint) {
        const session = registry.build(metadata.id, seed);
        let reason = 'Loaded';
        const view = (snapshot: ScenarioSnapshot<DiagnosticState>): LabView => ({
          scenarioId: snapshot.scenarioId,
          seed: snapshot.seed.toString(),
          steps: snapshot.steps,
          summary: `Diagnostic days: ${snapshot.state.days}; seeded draw: ${snapshot.state.lastDraw}`,
          invariants: snapshot.invariants,
          reason
        });
        return {
          inspect: () => view(session.snapshot()),
          reset: () => {
            const snapshot = session.reset();
            reason = 'Reset';
            return view(snapshot);
          },
          advanceDays: (days: number) => {
            const result = session.run(days);
            reason = result.reason;
            return view(result);
          },
          checkInvariants: () => {
            const result = session.checkInvariants();
            reason = 'Invariants checked';
            return view(result);
          }
        };
      }
    })),
    emptyWorldLab
  ]);
}

// Own the diagnostic session outside React so navigation does not reset it.
export const developmentLab = createDevelopmentLab();
