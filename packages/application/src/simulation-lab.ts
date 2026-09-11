import type { InvariantReport } from '../../shared/src/index';

export type LabView = {
  scenarioId: string;
  seed: string;
  steps: number;
  summary: string;
  invariants: InvariantReport;
  reason: string;
  advanceUnavailableReason?: string;
};

/** A scenario adapter owns the state and translates requested days into simulation work. */
export type LabScenario = {
  id: string;
  name: string;
  description: string;
  seed: bigint;
  load(seed: bigint): {
    inspect(): LabView;
    reset(): LabView;
    advanceDays(days: number): LabView;
    checkInvariants(): LabView;
  };
};

export function createSimulationLab(scenarios: readonly LabScenario[]) {
  const catalog = scenarios.map((scenario) => ({ ...scenario }));
  if (new Set(catalog.map(({ id }) => id)).size !== catalog.length) {
    throw new Error('Duplicate Simulation Lab scenario ID');
  }
  let session: ReturnType<LabScenario['load']> | undefined;
  function active() {
    if (!session) throw new Error('Load a scenario first.');
    return session;
  }
  return {
    list: () =>
      catalog.map(({ id, name, description, seed }) => ({
        id,
        name,
        description,
        seed: seed.toString()
      })),
    inspect: () => session?.inspect() ?? null,
    load(id: string, seedInput: string): LabView {
      const scenario = catalog.find((entry) => entry.id === id);
      if (!scenario) throw new Error('Select an available scenario.');
      const value = seedInput.trim();
      if (value && !/^\d+$/.test(value))
        throw new Error('Seed must be an unsigned 64-bit integer.');
      const seed = value ? BigInt(value) : scenario.seed;
      if (seed < 0n || seed > 0xffffffffffffffffn)
        throw new Error('Seed must be an unsigned 64-bit integer.');
      const next = scenario.load(seed);
      const view = next.inspect();
      session = next;
      return view;
    },
    reset: () => active().reset(),
    advanceDays(days: number) {
      if (!Number.isInteger(days) || days < 1 || days > 365) {
        throw new Error('Choose a whole number of days from 1 to 365.');
      }
      const session = active();
      const unavailable = session.inspect().advanceUnavailableReason;
      if (unavailable) throw new Error(unavailable);
      return session.advanceDays(days);
    },
    checkInvariants: () => active().checkInvariants()
  };
}

export type SimulationLab = ReturnType<typeof createSimulationLab>;
