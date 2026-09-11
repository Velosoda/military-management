import {
  createInvariantRegistry,
  createRng,
  type Invariant,
  type InvariantReport,
  type SeededRng
} from '../../shared/src/index';

export type ScenarioMetadata = {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly tags: readonly string[];
  readonly seed: bigint;
};

export type ScenarioContext = {
  readonly seed: bigint;
  readonly rng: SeededRng;
};

export type ScenarioDefinition<State> = ScenarioMetadata & {
  /** Build fresh owned state each time, including any fixture data. */
  readonly build: (context: ScenarioContext) => State;
  /** One scenario-defined step; the framework does not prescribe game time. */
  readonly step: (state: Readonly<State>, context: ScenarioContext) => State;
  readonly invariants: readonly Invariant<State>[];
  readonly stopWhen?: (state: Readonly<State>, steps: number) => boolean;
};

export type ScenarioSnapshot<State> = {
  readonly scenarioId: string;
  readonly seed: bigint;
  readonly steps: number;
  readonly state: Readonly<State>;
  readonly invariants: InvariantReport;
};

export type ScenarioRunResult<State> = ScenarioSnapshot<State> & {
  readonly reason: 'step-limit' | 'condition-met' | 'invariant-failed';
};

/** Explicit registries keep test fixtures independent; no global registration. */
export function createScenarioRegistry<State>() {
  const definitions = new Map<string, ScenarioDefinition<State>>();

  function get(id: string) {
    const definition = definitions.get(id);
    if (!definition) throw new Error(`Unknown scenario: ${id}`);
    return definition;
  }

  return {
    register(definition: ScenarioDefinition<State>): void {
      if (!definition.id.trim() || !definition.name.trim() || !definition.description.trim()) {
        throw new Error('Scenario ID, name and description must not be blank');
      }
      if (definition.tags.some((tag) => !tag.trim()))
        throw new Error('Scenario tags must not be blank');
      if (definitions.has(definition.id))
        throw new Error(`Duplicate scenario ID: ${definition.id}`);
      createRng(definition.seed);
      createInvariantRegistry(definition.invariants);
      definitions.set(definition.id, {
        ...definition,
        tags: [...definition.tags],
        invariants: definition.invariants.map((invariant) => ({ ...invariant }))
      });
    },
    list(): ScenarioMetadata[] {
      return [...definitions.values()].map(({ id, name, description, tags, seed }) => ({
        id,
        name,
        description,
        tags: [...tags],
        seed
      }));
    },
    build(id: string, seed = get(id).seed) {
      const definition = get(id);
      const checks = createInvariantRegistry(definition.invariants);
      let context: ScenarioContext;
      let current: ScenarioSnapshot<State>;
      let faulted = false;

      function reset(): ScenarioSnapshot<State> {
        faulted = true;
        context = { seed, rng: createRng(seed, ['scenario', id]) };
        const state = definition.build(context);
        current = { scenarioId: id, seed, steps: 0, state, invariants: checks.run(state) };
        faulted = false;
        return current;
      }

      reset();
      return {
        reset,
        snapshot: (): ScenarioSnapshot<State> => current,
        checkInvariants: (): ScenarioSnapshot<State> => {
          current = { ...current, invariants: checks.run(current.state) };
          return current;
        },
        run(maxSteps: number): ScenarioRunResult<State> {
          if (!Number.isSafeInteger(maxSteps) || maxSteps < 0) {
            throw new RangeError('Scenario step limit must be a non-negative safe integer');
          }
          if (faulted) throw new Error('Scenario callback failed; reset before running again');
          try {
            for (let advanced = 0; ; advanced += 1) {
              if (!current.invariants.passed) return { ...current, reason: 'invariant-failed' };
              if (definition.stopWhen?.(current.state, current.steps)) {
                return { ...current, reason: 'condition-met' };
              }
              if (advanced === maxSteps) return { ...current, reason: 'step-limit' };
              const state = definition.step(current.state, context);
              current = {
                scenarioId: id,
                seed,
                steps: current.steps + 1,
                state,
                invariants: checks.run(state)
              };
            }
          } catch (error) {
            faulted = true;
            throw error;
          }
        }
      };
    }
  };
}
