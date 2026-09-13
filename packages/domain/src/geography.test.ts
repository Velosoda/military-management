import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { createCountryLayout, createRegion, createSector, validateGeography } from './geography';
const layout = createCountryLayout({ campaignId: 'c', countryId: 'country' });
const region = createRegion(
  { id: 'r', campaignId: 'c', countryId: 'country', name: 'Region', column: 0, row: 0 },
  layout
);
const sector = createSector(
  { id: 's', campaignId: 'c', regionId: 'r', name: 'Sector', column: 0, row: 0 },
  region,
  layout
);

describe('WORLD-02-T02 fixed geography', () => {
  it('builds the agreed default grid and allows different dimensions', () => {
    const regions = [];
    const sectors = [];
    for (let row = 0; row < layout.regionRows; row++)
      for (let column = 0; column < layout.regionColumns; column++) {
        const r = createRegion({ ...region, id: `r-${row}-${column}`, row, column }, layout);
        regions.push(r);
        for (let sy = 0; sy < layout.sectorRows; sy++)
          for (let sx = 0; sx < layout.sectorColumns; sx++)
            sectors.push(
              createSector(
                { ...sector, id: `${r.id}-s-${sy}-${sx}`, regionId: r.id, column: sx, row: sy },
                r,
                layout
              )
            );
      }
    expect(regions).toHaveLength(4);
    expect(sectors).toHaveLength(36);
    validateGeography(layout, regions, sectors);
    expect(
      Object.isFrozen(layout) && Object.isFrozen(regions[0]) && Object.isFrozen(sectors[0])
    ).toBe(true);
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }),
        fc.integer({ min: 1, max: 100 }),
        (columns, rows) => {
          const custom = createCountryLayout({
            ...layout,
            regionColumns: columns,
            regionRows: rows,
            sectorColumns: columns,
            sectorRows: rows
          });
          const r = createRegion({ ...region, column: columns - 1, row: rows - 1 }, custom);
          const s = createSector({ ...sector, column: columns - 1, row: rows - 1 }, r, custom);
          validateGeography(custom, [r], [s]);
          expect(() => createRegion({ ...r, column: columns }, custom)).toThrow('position');
          expect(() => createSector({ ...s, row: rows }, r, custom)).toThrow('position');
        }
      )
    );
  });
  it('rejects invalid dimensions, positions and labels', () => {
    for (const value of [0, -1, 1.5, NaN, Infinity, 0x100000000, undefined])
      expect(() => createCountryLayout({ ...layout, regionRows: value })).toThrow('dimensions');
    for (const value of [-1, 0.5, NaN, Infinity]) {
      expect(() => createRegion({ ...region, column: value }, layout)).toThrow('position');
      expect(() => createSector({ ...sector, row: value }, region, layout)).toThrow('position');
    }
    for (const value of ['', '  ', '\t', 'bad\0text', null as never]) {
      expect(() => createCountryLayout({ ...layout, countryId: value })).toThrow('nonblank');
      expect(() => createRegion({ ...region, name: value }, layout)).toThrow('nonblank');
      expect(() => createSector({ ...sector, id: value }, region, layout)).toThrow('nonblank');
    }
  });
  it('rejects orphan and cross-campaign parents, duplicate identities and occupied positions', () => {
    expect(() => createRegion({ ...region, campaignId: 'other' }, layout)).toThrow('parent');
    expect(() => createRegion({ ...region, countryId: 'other' }, layout)).toThrow('parent');
    expect(() => createSector({ ...sector, campaignId: 'other' }, region, layout)).toThrow(
      'parent'
    );
    expect(() => createSector({ ...sector, regionId: 'other' }, region, layout)).toThrow('parent');
    expect(() => validateGeography(layout, [], [sector])).toThrow('no parent');
    expect(() => validateGeography(layout, [region, { ...region, column: 1 }], [])).toThrow(
      'Duplicate region'
    );
    expect(() => validateGeography(layout, [region, { ...region, id: 'other' }], [])).toThrow(
      'Duplicate region'
    );
    expect(() => validateGeography(layout, [region], [sector, { ...sector, column: 1 }])).toThrow(
      'Duplicate sector'
    );
    expect(() => validateGeography(layout, [region], [sector, { ...sector, id: 'other' }])).toThrow(
      'Duplicate sector'
    );
    validateGeography(layout, [], []);
  });
});
