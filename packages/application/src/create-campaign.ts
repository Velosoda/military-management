import { createCampaign, type Campaign } from '../../domain/src/campaign/campaign';

export const DEFAULT_CAMPAIGN_NAME = 'New Campaign';
export const SIMULATION_VERSION = 'simulation-v1';

export type SavedCampaign = { fileName: string; campaign: Campaign };
export type CampaignSaveRepository = {
  schemaVersion(): Promise<number>;
  /** Reserve a new file and commit metadata atomically; never replace an existing save. */
  create(fileName: string, campaign: Campaign): Promise<SavedCampaign>;
};
export type CampaignCreationProviders = {
  id(): string;
  seed(): bigint;
  now(): Date;
};
export type CreateCampaignInput = { name?: string; seed?: string };

/** WORLD-01-T02: defaults and validation belong here, SQL and file ownership do not. */
export function createCampaignCommand(
  repository: CampaignSaveRepository,
  providers: CampaignCreationProviders
) {
  return async (input: CreateCampaignInput = {}): Promise<SavedCampaign> => {
    const name = input.name?.trim() || DEFAULT_CAMPAIGN_NAME;
    const seedInput = input.seed?.trim() ?? '';
    if (seedInput && !/^\d{1,20}$/.test(seedInput)) {
      throw new Error('Seed must be an unsigned 64-bit integer.');
    }
    const seed = seedInput ? BigInt(seedInput) : providers.seed();
    if (seed < 0n || seed > 0xffffffffffffffffn) {
      throw new Error('Seed must be an unsigned 64-bit integer.');
    }
    const id = providers.id();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      throw new Error('Campaign ID provider must return a UUID.');
    }
    const timestamp = providers.now().toISOString().replace(/[:.]/g, '-');
    const campaign = createCampaign({
      id,
      name,
      seed,
      schemaVersion: await repository.schemaVersion(),
      simulationVersion: SIMULATION_VERSION
    });
    return repository.create(`campaign-${timestamp}-${id}.sqlite`, campaign);
  };
}
