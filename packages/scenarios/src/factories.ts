/** ENV-06-T02 fixture placeholders, not persistent domain entities. */
export type FixtureEntity = { id: string; campaignId: string; name: string };
export type CampaignFixture = { id: string; name: string; seed: bigint };
export type CountryFixture = FixtureEntity;
export type RegionFixture = FixtureEntity & { countryId: string };
export type SectorFixture = FixtureEntity & { regionId: string };
export type CellFixture = FixtureEntity & { sectorId: string };
export type PersonFixture = FixtureEntity;
export type FormationFixture = FixtureEntity & { cellId: string; personIds: string[] };
export type InventoryFixture = FixtureEntity & { itemModelId: string; quantityAvailable: number };
export type SupplierFixture = FixtureEntity;
export type OperationFixture = FixtureEntity & { formationIds: string[] };

export type ScenarioFixture = {
  campaign: CampaignFixture;
  countries: CountryFixture[];
  regions: RegionFixture[];
  sectors: SectorFixture[];
  cells: CellFixture[];
  people: PersonFixture[];
  formations: FormationFixture[];
  inventory: InventoryFixture[];
  suppliers: SupplierFixture[];
  operations: OperationFixture[];
};

/** A fresh factory scope replays the same IDs for the same seed and call order. */
export function createScenarioFactories(seed: bigint) {
  if (seed < 0n || seed > 0xffffffffffffffffn) throw new RangeError('Fixture seed must be uint64');
  let sequence = 0;
  const id = (kind: string) => `fixture:${seed}:${kind}:${++sequence}`;
  const entity = (kind: string, campaignId: string): FixtureEntity => ({
    id: id(kind),
    campaignId,
    name: `Test ${kind}`
  });
  return {
    campaign(overrides: Partial<Omit<CampaignFixture, 'seed'>> = {}): CampaignFixture {
      return { id: id('campaign'), name: 'Test campaign', ...overrides, seed };
    },
    country(campaignId: string, overrides: Partial<CountryFixture> = {}): CountryFixture {
      return { ...entity('country', campaignId), ...overrides };
    },
    region(country: CountryFixture, overrides: Partial<RegionFixture> = {}): RegionFixture {
      return { ...entity('region', country.campaignId), countryId: country.id, ...overrides };
    },
    sector(region: RegionFixture, overrides: Partial<SectorFixture> = {}): SectorFixture {
      return { ...entity('sector', region.campaignId), regionId: region.id, ...overrides };
    },
    cell(sector: SectorFixture, overrides: Partial<CellFixture> = {}): CellFixture {
      return { ...entity('cell', sector.campaignId), sectorId: sector.id, ...overrides };
    },
    person(campaignId: string, overrides: Partial<PersonFixture> = {}): PersonFixture {
      return { ...entity('person', campaignId), ...overrides };
    },
    formation(cell: CellFixture, overrides: Partial<FormationFixture> = {}): FormationFixture {
      return {
        ...entity('formation', cell.campaignId),
        cellId: cell.id,
        ...overrides,
        personIds: [...(overrides.personIds ?? [])]
      };
    },
    inventory(
      campaignId: string,
      itemModelId: string,
      overrides: Partial<InventoryFixture> = {}
    ): InventoryFixture {
      return {
        ...entity('inventory', campaignId),
        itemModelId,
        quantityAvailable: 0,
        ...overrides
      };
    },
    supplier(campaignId: string, overrides: Partial<SupplierFixture> = {}): SupplierFixture {
      return { ...entity('supplier', campaignId), ...overrides };
    },
    operation(campaignId: string, overrides: Partial<OperationFixture> = {}): OperationFixture {
      return {
        ...entity('operation', campaignId),
        ...overrides,
        formationIds: [...(overrides.formationIds ?? [])]
      };
    }
  };
}
