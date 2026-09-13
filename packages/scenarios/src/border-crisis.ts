import {
  createCellMetadata,
  createCountry,
  createCountryLayout,
  createGeographyConnections,
  createRegion,
  createSector,
  validateGeography,
  type CellMetadata,
  type Country,
  type CountryLayout,
  type GeographyConnection,
  type Region,
  type Sector
} from '../../domain/src/index';
import type { Invariant } from '../../shared/src/index';
import { createScenarioFactories, type CellFixture, type ScenarioFixture } from './factories';
import { fixtureInvariants } from './fixture-invariants';
import type { ScenarioDefinition } from './scenario';

/** Fixture coordinates share one map frame; this is not a persisted OperationalCell. */
export type BorderCell = CellFixture & CellMetadata & { column: number; row: number };
export type BorderCrisisState = Omit<
  ScenarioFixture,
  'countries' | 'regions' | 'sectors' | 'cells'
> & {
  countries: Country[];
  layouts: CountryLayout[];
  regions: Region[];
  sectors: Sector[];
  cells: BorderCell[];
  connections: GeographyConnection[];
};

/** Derive the query from current fixture data so edited fixtures cannot retain a stale graph. */
export function borderCrisisGraph(state: Readonly<BorderCrisisState>) {
  return createGeographyConnections({
    campaignId: state.campaign.id,
    level: 'cell',
    nodes: state.cells.map((cell) => ({ ...cell, level: 'cell' as const })),
    connections: state.connections
  });
}

export const borderCrisisInvariants: readonly Invariant<BorderCrisisState>[] = [
  ...fixtureInvariants,
  {
    id: 'border-geography-integrity',
    description: 'Two-country domain geography, cell metadata and explicit edges are valid',
    check(state) {
      if (
        state.countries.length !== 2 ||
        state.countries.filter((country) => country.controller === 'player').length !== 1 ||
        state.layouts.length !== 2
      )
        return [{ message: 'Expected two countries, one player and one layout per country' }];
      for (const country of state.countries) {
        createCountry(country);
        const layouts = state.layouts.filter((layout) => layout.countryId === country.id);
        if (layouts.length !== 1 || layouts[0].campaignId !== state.campaign.id)
          return [{ message: 'Country requires exactly one campaign-scoped layout' }];
        const regions = state.regions.filter((region) => region.countryId === country.id);
        validateGeography(
          layouts[0],
          regions,
          state.sectors.filter((sector) => regions.some((region) => region.id === sector.regionId))
        );
      }
      for (const cell of state.cells)
        createCellMetadata({ terrain: cell.terrain, infrastructure: cell.infrastructure });
      borderCrisisGraph(state);
      return [];
    }
  }
];

export const borderCrisis: ScenarioDefinition<BorderCrisisState> = {
  id: 'border-crisis',
  name: 'BorderCrisis',
  description: 'Authored two-country geography for later movement, contact and control tests.',
  seed: 42n,
  tags: ['geography', 'border', 'regression'],
  build({ seed }) {
    const factory = createScenarioFactories(seed);
    const campaign = factory.campaign({ name: 'BorderCrisis' });
    const countries = ['West', 'East'].map((name, index) =>
      createCountry({
        ...factory.country(campaign.id, { name }),
        controller: index === 0 ? 'player' : 'ai',
        governmentId: null,
        procurementBalanceMinor: 0n
      })
    );
    const layouts = countries.map((country) =>
      createCountryLayout({
        campaignId: campaign.id,
        countryId: country.id,
        regionColumns: 1,
        regionRows: 1,
        sectorColumns: 1,
        sectorRows: 1
      })
    );
    const regions = countries.map((country, index) =>
      createRegion(
        {
          ...factory.region(country),
          name: `${country.name} Border`,
          column: 0,
          row: 0
        },
        layouts[index]
      )
    );
    const sectors = regions.map((region, index) =>
      createSector(
        {
          ...factory.sector(region),
          column: 0,
          row: 0
        },
        region,
        layouts[index]
      )
    );
    const cells: BorderCell[] = [];
    for (let row = 0; row < 2; row += 1) {
      for (let column = 0; column < 6; column += 1) {
        const sector = sectors[column < 3 ? 0 : 1];
        const infrastructure =
          row === 0 && (column === 0 || column === 5)
            ? 'base'
            : row === 1 && column === 4
              ? 'airfield'
              : null;
        cells.push({
          ...factory.cell(sector, { name: `Cell ${column},${row}` }),
          column,
          row,
          ...createCellMetadata({
            terrain: column === 1 || column === 2 ? 'forest' : 'open-terrain',
            infrastructure
          })
        });
      }
    }
    const connections: GeographyConnection[] = [];
    for (const cell of cells) {
      for (const other of cells) {
        if (
          (other.column === cell.column + 1 && other.row === cell.row) ||
          (other.row === cell.row + 1 && other.column === cell.column)
        )
          connections.push({ from: cell.id, to: other.id });
      }
    }
    return {
      campaign,
      countries,
      layouts,
      regions,
      sectors,
      cells,
      connections,
      people: [],
      formations: [],
      inventory: [],
      suppliers: [],
      operations: []
    };
  },
  step() {
    throw new Error(
      'BorderCrisis is geography only; movement, contact and control are not implemented.'
    );
  },
  invariants: borderCrisisInvariants
};
