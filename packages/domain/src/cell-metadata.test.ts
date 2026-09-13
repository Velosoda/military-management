import { describe, expect, it } from 'vitest';
import {
  CELL_INFRASTRUCTURE,
  CELL_TERRAINS,
  createCellMetadata,
  type CellMetadataInput
} from './cell-metadata';

describe('Operational cell metadata', () => {
  it('represents each terrain with zero or one infrastructure feature', () => {
    expect(CELL_TERRAINS).toEqual(['forest', 'open-terrain', 'urban-area']);
    expect(CELL_INFRASTRUCTURE).toEqual(['road', 'bridge', 'factory', 'airfield', 'port', 'base']);
    for (const terrain of CELL_TERRAINS) {
      for (const infrastructure of [null, ...CELL_INFRASTRUCTURE]) {
        const input = { terrain, infrastructure };
        const cell = createCellMetadata(input);
        expect(cell).toEqual(input);
        expect(Object.keys(cell)).toEqual(['terrain', 'infrastructure']);
        expect(Object.isFrozen(cell)).toBe(true);
        expect(Object.isFrozen(input)).toBe(false);
        expect(createCellMetadata(cell)).toEqual(cell);
      }
    }
    expect(Object.isFrozen(CELL_TERRAINS)).toBe(true);
    expect(Object.isFrozen(CELL_INFRASTRUCTURE)).toBe(true);
  });
  it('normalizes absent infrastructure while preserving an explicit feature', () => {
    expect(createCellMetadata({ terrain: 'forest' })).toEqual({
      terrain: 'forest',
      infrastructure: null
    });
    expect(createCellMetadata({ terrain: 'forest', infrastructure: undefined })).toEqual({
      terrain: 'forest',
      infrastructure: null
    });
    expect(createCellMetadata({ terrain: 'open-terrain', infrastructure: 'port' })).toEqual({
      terrain: 'open-terrain',
      infrastructure: 'port'
    });
  });
  it('rejects missing or unknown terrain and malformed input', () => {
    for (const input of [null, undefined, [], 'forest', 5, false]) {
      expect(() => createCellMetadata(input as never)).toThrow('object');
    }
    for (const terrain of [undefined, null, '', 'FOREST', 'water', 1, [], ['forest'], {}]) {
      expect(() => createCellMetadata({ terrain } as CellMetadataInput)).toThrow('terrain');
    }
    expect(() => createCellMetadata({} as CellMetadataInput)).toThrow('terrain');
  });
  it('rejects multiple infrastructure features, sub-targets and legacy classifications', () => {
    for (const infrastructure of [
      '',
      'PORT',
      'unknown',
      0,
      false,
      [],
      ['port'],
      ['port', 'road'],
      { type: 'port' }
    ]) {
      expect(() =>
        createCellMetadata({ terrain: 'forest', infrastructure } as CellMetadataInput)
      ).toThrow('infrastructure');
    }
    for (const extra of [
      { subTargets: [] },
      { classification: 'TERRAIN' },
      { featureType: 'forest' },
      { infrastructures: ['road'] },
      { movementCost: 2 }
    ]) {
      expect(() => createCellMetadata({ terrain: 'forest', ...extra })).toThrow('accepts only');
    }
  });
});
