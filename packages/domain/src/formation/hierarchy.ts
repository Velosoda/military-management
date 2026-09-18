import { type Formation, validateFormationStructure } from './formation';

export type FormationHierarchy = Readonly<{
  campaignId: string;
  countryId: string;
  formations: readonly Formation[];
}>;
export type ReparentFormation = Readonly<{
  formationId: string;
  expectedParentId: string | null;
  parentId: string | null;
}>;
export type FormationParentChange = Readonly<{
  formationId: string;
  previousParentId: string | null;
  parentId: string | null;
  changed: boolean;
}>;

export function validateFormationHierarchy(hierarchy: FormationHierarchy): void {
  indexHierarchy(hierarchy);
}

/** Pure organizational edit; does not move units, reassign people or write storage. */
export function reparentFormation(
  hierarchy: FormationHierarchy,
  request: ReparentFormation
): Readonly<{ hierarchy: FormationHierarchy; change: FormationParentChange }> {
  const formations = indexHierarchy(hierarchy);
  const formation = formations.get(request.formationId);
  if (!formation) throw new Error('Formation does not exist in this hierarchy');
  if (formation.parentId !== request.expectedParentId)
    throw new Error('Formation parent changed; refresh before retrying');
  const updated = { ...formation, parentId: request.parentId };
  const candidate = {
    ...hierarchy,
    formations: hierarchy.formations.map((item) => (item.id === formation.id ? updated : item))
  };
  validateFormationHierarchy(candidate);
  return Object.freeze({
    hierarchy: freezeHierarchy(candidate),
    change: Object.freeze({
      formationId: formation.id,
      previousParentId: formation.parentId,
      parentId: request.parentId,
      changed: formation.parentId !== request.parentId
    })
  });
}

function indexHierarchy(hierarchy: FormationHierarchy): Map<string, Formation> {
  for (const value of [hierarchy.campaignId, hierarchy.countryId]) {
    if (typeof value !== 'string' || !value.trim() || value.includes('\0'))
      throw new Error('Hierarchy scope must be nonblank text without NUL');
  }
  const formations = new Map<string, Formation>();
  for (const formation of hierarchy.formations) {
    if (
      formation.campaignId !== hierarchy.campaignId ||
      formation.countryId !== hierarchy.countryId
    )
      throw new Error('Formation belongs to another hierarchy scope');
    if (formations.has(formation.id)) throw new Error('Duplicate formation ID');
    formations.set(formation.id, formation);
  }
  validateAncestry(formations);
  for (const formation of formations.values()) {
    const parent = formation.parentId === null ? undefined : formations.get(formation.parentId);
    validateFormationStructure(formation, parent);
  }
  return formations;
}

function validateAncestry(formations: ReadonlyMap<string, Formation>): void {
  const verified = new Set<string>();
  for (const formation of formations.values()) {
    const path = new Set<string>();
    let current: Formation | undefined = formation;
    while (current && !verified.has(current.id)) {
      if (path.has(current.id)) throw new Error('Formation hierarchy cannot contain a cycle');
      path.add(current.id);
      current = current.parentId === null ? undefined : formations.get(current.parentId);
    }
    for (const id of path) verified.add(id);
  }
}

function freezeHierarchy(hierarchy: FormationHierarchy): FormationHierarchy {
  return Object.freeze({
    ...hierarchy,
    formations: Object.freeze(
      hierarchy.formations.map((formation) =>
        Object.freeze({
          ...formation,
          targets: Object.freeze({ ...formation.targets })
        })
      )
    )
  });
}
