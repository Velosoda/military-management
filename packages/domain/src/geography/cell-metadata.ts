/** Stable configuration IDs. Cell metadata does not define simulation modifiers. */
export const CELL_TERRAINS = Object.freeze(['forest', 'open-terrain', 'urban-area'] as const);
export const CELL_INFRASTRUCTURE = Object.freeze([
  'road',
  'bridge',
  'factory',
  'airfield',
  'port',
  'base'
] as const);
export type CellTerrain = (typeof CELL_TERRAINS)[number];
export type CellInfrastructure = (typeof CELL_INFRASTRUCTURE)[number];
export type CellMetadata = Readonly<{
  terrain: CellTerrain;
  infrastructure: CellInfrastructure | null;
}>;
export type CellMetadataInput = {
  terrain: CellTerrain;
  infrastructure?: CellInfrastructure | null;
};

/** One terrain plus at most one infrastructure; neither creates a sub-target. */
export function createCellMetadata(input: CellMetadataInput): CellMetadata {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Cell metadata must be an object');
  }
  if (Reflect.ownKeys(input).some((key) => key !== 'terrain' && key !== 'infrastructure')) {
    throw new Error(
      'Cell metadata accepts only terrain and infrastructure; sub-targets are not supported'
    );
  }
  if (
    !Object.prototype.hasOwnProperty.call(input, 'terrain') ||
    !CELL_TERRAINS.includes(input.terrain)
  ) {
    throw new Error('Cell terrain must be forest, open-terrain or urban-area');
  }
  const infrastructure = input.infrastructure === undefined ? null : input.infrastructure;
  if (infrastructure !== null && !CELL_INFRASTRUCTURE.includes(infrastructure)) {
    throw new Error(
      'Cell infrastructure must be null or one road, bridge, factory, airfield, port or base'
    );
  }
  return Object.freeze({ terrain: input.terrain, infrastructure });
}
