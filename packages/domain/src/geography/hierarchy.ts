/** WORLD-02-T02 fixed geography. Coordinates do not establish movement edges. */
export const DEFAULT_GEOGRAPHY_DIMENSIONS = Object.freeze({
  regionColumns: 2,
  regionRows: 2,
  sectorColumns: 3,
  sectorRows: 3
});
const MAX_DIMENSION = 0xffffffff;
export type CountryLayout = Readonly<{
  campaignId: string;
  countryId: string;
  regionColumns: number;
  regionRows: number;
  sectorColumns: number;
  sectorRows: number;
}>;
export type Region = Readonly<{
  id: string;
  campaignId: string;
  countryId: string;
  name: string;
  column: number;
  row: number;
}>;
export type Sector = Readonly<{
  id: string;
  campaignId: string;
  regionId: string;
  name: string;
  column: number;
  row: number;
}>;

function text(value: string) {
  if (typeof value !== 'string' || !value.trim() || value.includes('\0'))
    throw new Error('Geography identifiers and names must be nonblank text without NUL');
}
function position(column: number, row: number, columns: number, rows: number) {
  if (
    !Number.isInteger(column) ||
    !Number.isInteger(row) ||
    column < 0 ||
    row < 0 ||
    column >= columns ||
    row >= rows
  )
    throw new Error('Geography position is outside its parent layout');
}
export function createCountryLayout(
  input: Pick<CountryLayout, 'campaignId' | 'countryId'> &
    Partial<Omit<CountryLayout, 'campaignId' | 'countryId'>>
): CountryLayout {
  text(input.campaignId);
  text(input.countryId);
  const layout = { ...DEFAULT_GEOGRAPHY_DIMENSIONS, ...input };
  for (const dimension of [
    layout.regionColumns,
    layout.regionRows,
    layout.sectorColumns,
    layout.sectorRows
  ]) {
    if (!Number.isInteger(dimension) || dimension < 1 || dimension > MAX_DIMENSION)
      throw new Error('Geography dimensions must be positive uint32 integers');
  }
  return Object.freeze(layout);
}
export function createRegion(input: Region, layout: CountryLayout): Region {
  createCountryLayout(layout);
  for (const value of [input.id, input.campaignId, input.countryId, input.name]) text(value);
  if (input.campaignId !== layout.campaignId || input.countryId !== layout.countryId)
    throw new Error('Region parent must belong to the same campaign and country');
  position(input.column, input.row, layout.regionColumns, layout.regionRows);
  return Object.freeze({ ...input });
}
export function createSector(input: Sector, region: Region, layout: CountryLayout): Sector {
  createRegion(region, layout);
  for (const value of [input.id, input.campaignId, input.regionId, input.name]) text(value);
  if (input.campaignId !== region.campaignId || input.regionId !== region.id)
    throw new Error('Sector parent must belong to the same campaign and region');
  position(input.column, input.row, layout.sectorColumns, layout.sectorRows);
  return Object.freeze({ ...input });
}
export function validateGeography(
  layout: CountryLayout,
  regions: readonly Region[],
  sectors: readonly Sector[]
): void {
  createCountryLayout(layout);
  const parents = new Map<string, Region>();
  const positions = new Set<string>();
  for (const region of regions) {
    createRegion(region, layout);
    const key = JSON.stringify([region.column, region.row]);
    if (parents.has(region.id) || positions.has(key))
      throw new Error('Duplicate region identity or position');
    parents.set(region.id, region);
    positions.add(key);
  }
  const ids = new Set<string>();
  positions.clear();
  for (const sector of sectors) {
    const region = parents.get(sector.regionId);
    if (!region) throw new Error('Sector has no parent region');
    createSector(sector, region, layout);
    const key = JSON.stringify([sector.regionId, sector.column, sector.row]);
    if (ids.has(sector.id) || positions.has(key))
      throw new Error('Duplicate sector identity or position');
    ids.add(sector.id);
    positions.add(key);
  }
}
