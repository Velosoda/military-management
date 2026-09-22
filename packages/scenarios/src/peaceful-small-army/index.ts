import { createPerson } from '../../../domain/src/index';
import { createRng } from '../../../shared/src/index';
import type { ScenarioDefinition } from '../scenario';
import {
  DEFAULT_ARMY_CONFIGURATION,
  parseArmyConfiguration,
  type ArmyConfiguration
} from './config';
import { scenarioPerson, SCENARIO_CAMPAIGN_ID, SCENARIO_START } from './people';

export { DEFAULT_ARMY_CONFIGURATION, parseArmyConfiguration } from './config';
export type { ArmyConfiguration } from './config';
export const SUPPORTED_SYSTEMS = [
  'countries',
  'regions',
  'sectors',
  'personnel',
  'formations',
  'certificates',
  'assignment-history'
] as const;
export const UNSUPPORTED_SYSTEMS = [
  'operational-cells',
  'formation-locations',
  'governments',
  'diplomacy',
  'equipment',
  'supplies',
  'operations',
  'combat',
  'ai-actions'
] as const;

export function buildPeacefulArmy(
  seed: bigint,
  configuration: ArmyConfiguration = DEFAULT_ARMY_CONFIGURATION
) {
  createRng(seed); // Validate even a configuration with no people.
  const config = parseArmyConfiguration(configuration);
  let nameIndex = 0;
  const people = config.countries.flatMap((country) => {
    const groups = [
      ['enlisted', country.enlisted],
      ['officer', country.officers],
      ['recruit', country.recruits]
    ] as const;
    return groups.flatMap(([kind, count]) =>
      Array.from({ length: count }, (_, index) => {
        const person = scenarioPerson(seed, country, kind, index, nameIndex++);
        return {
          person,
          purpose: kind === 'recruit' ? 'training' : 'operational',
          certificates: kind === 'recruit' ? [] : ['basic_training']
        };
      })
    );
  });
  return {
    scenarioId: 'peaceful-small-army',
    version: 1,
    seed: seed.toString(),
    campaignId: SCENARIO_CAMPAIGN_ID,
    gameTimeMinutes: SCENARIO_START,
    config,
    supportedSystems: [...SUPPORTED_SYSTEMS],
    unsupportedSystems: [...UNSUPPORTED_SYSTEMS],
    people
  };
}
export type PeacefulArmy = ReturnType<typeof buildPeacefulArmy>;

export function peacefulSmallArmy(
  configuration = DEFAULT_ARMY_CONFIGURATION
): ScenarioDefinition<PeacefulArmy> {
  const config = parseArmyConfiguration(configuration);
  return {
    id: 'peaceful-small-army',
    name: 'PeacefulSmallArmy',
    description: 'Configurable two-country starting armies using ordinary campaign state.',
    tags: ['personnel', 'formations', 'save-generation'],
    seed: 42n,
    build: ({ seed }) => buildPeacefulArmy(seed, config),
    step: () => {
      throw new Error(
        'Export and load this scenario to advance through the normal campaign engine'
      );
    },
    invariants: [
      {
        id: 'starting-army-records',
        description: 'Supported person records and country references are valid',
        check(state) {
          parseArmyConfiguration(state.config);
          const ids = new Set<string>();
          for (const { person } of state.people) {
            createPerson(person);
            if (
              ids.has(person.id) ||
              person.campaignId !== state.campaignId ||
              !state.config.countries.some((c) => c.id === person.militaryService?.countryId)
            )
              return [{ message: 'Invalid person identity or country reference' }];
            ids.add(person.id);
          }
          return [];
        }
      }
    ]
  };
}

/** Flatten the domain attributes for the native repository record transport. */
export function exportArmyPlan(state: PeacefulArmy) {
  return {
    ...state,
    people: state.people.map(({ person, ...rest }) => {
      const { attributes, ...record } = person;
      return { ...rest, person: { ...record, ...attributes } };
    })
  };
}
