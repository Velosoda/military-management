import type { Invariant, InvariantIssue } from '../../shared/src/index';
import { createCampaign } from '../../domain/src/index';
import type { FixtureEntity, ScenarioFixture } from './factories';

/** Checks only the placeholder relationships; feature tickets add gameplay rules. */
export const fixtureInvariants: readonly Invariant<ScenarioFixture>[] = [
  {
    id: 'ENV-06-T02-fixture-integrity',
    description: 'Fixture identities, campaign scope, references and quantities are valid',
    check(state) {
      const issues: InvariantIssue[] = [];
      const report = (entityId: string, message: string) => issues.push({ entityId, message });
      const groups = [
        state.countries,
        state.regions,
        state.sectors,
        state.cells,
        state.people,
        state.formations,
        state.inventory,
        state.suppliers,
        state.operations
      ];
      const ids = new Set<string>();
      for (const entity of [state.campaign, ...groups.flat()]) {
        if (!entity.id.trim() || !entity.name.trim())
          report(entity.id, 'Identity and name must not be blank');
        if (ids.has(entity.id)) report(entity.id, 'Duplicate fixture ID');
        ids.add(entity.id);
      }
      try {
        createCampaign(state.campaign);
      } catch (error) {
        report(
          state.campaign.id,
          error instanceof Error ? error.message : 'Invalid campaign metadata'
        );
      }
      for (const entity of groups.flat()) {
        if (entity.campaignId !== state.campaign.id)
          report(entity.id, 'Entity belongs to another campaign');
      }
      const references = (
        entity: FixtureEntity,
        refs: readonly string[],
        targets: readonly FixtureEntity[]
      ) => {
        const seen = new Set<string>();
        for (const ref of refs) {
          if (seen.has(ref)) report(entity.id, `Duplicate reference: ${ref}`);
          seen.add(ref);
          if (
            !targets.some((target) => target.id === ref && target.campaignId === entity.campaignId)
          )
            report(entity.id, `Missing or cross-campaign reference: ${ref}`);
        }
      };
      state.regions.forEach((region) => references(region, [region.countryId], state.countries));
      state.sectors.forEach((sector) => references(sector, [sector.regionId], state.regions));
      state.cells.forEach((cell) => references(cell, [cell.sectorId], state.sectors));
      state.formations.forEach((formation) => {
        references(formation, [formation.cellId], state.cells);
        references(formation, formation.personIds, state.people);
      });
      state.operations.forEach((operation) =>
        references(operation, operation.formationIds, state.formations)
      );
      state.inventory.forEach((entry) => {
        if (!entry.itemModelId.trim()) report(entry.id, 'Item model reference must not be blank');
        if (!Number.isSafeInteger(entry.quantityAvailable) || entry.quantityAvailable < 0)
          report(entry.id, 'Inventory quantity must be a non-negative safe integer');
      });
      return issues;
    }
  }
];
