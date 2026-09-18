use super::FormationRecord;
use crate::{Database, PersistenceResult, TransactionContext};
use rusqlite::params;

#[cfg(test)]
mod tests;

#[derive(Debug, Clone)]
pub struct ReparentFormation {
    pub campaign_id: String,
    pub country_id: String,
    pub formation_id: String,
    pub expected_parent_id: Option<String>,
    /// None detaches without deleting the formation or its descendants.
    pub parent_id: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FormationParentChange {
    pub formation_id: String,
    pub previous_parent_id: Option<String>,
    pub parent_id: Option<String>,
    pub changed: bool,
}

impl Database {
    /// Organizational edit only. Readers see either the old or new parent link.
    pub fn reparent_formation(
        &self,
        request: &ReparentFormation,
    ) -> PersistenceResult<FormationParentChange> {
        self.transaction(|tx| tx.reparent_formation(request))
    }
}

impl TransactionContext<'_> {
    /// Participate in a caller-owned transaction without creating a nested transaction.
    /// Propagate errors to roll back the surrounding unit of work.
    pub fn reparent_formation(
        &self,
        request: &ReparentFormation,
    ) -> PersistenceResult<FormationParentChange> {
        let formation = self.scoped_formation(request, &request.formation_id)?;
        if formation.parent_id != request.expected_parent_id {
            return Err("Formation parent changed; refresh before retrying".into());
        }
        let change = FormationParentChange {
            formation_id: formation.id,
            previous_parent_id: formation.parent_id,
            parent_id: request.parent_id.clone(),
            changed: request.expected_parent_id != request.parent_id,
        };
        if !change.changed {
            return Ok(change);
        }
        self.validate_new_ancestor(request)?;
        // Existing SQL constraints enforce adjacent kind, purpose and ownership atomically.
        let affected = self.connection().execute(
            "UPDATE formation SET parent_id = ?1 WHERE campaign_id = ?2 AND country_id = ?3 AND id = ?4 AND parent_id IS ?5",
            params![request.parent_id, request.campaign_id, request.country_id, request.formation_id, request.expected_parent_id],
        )?;
        if affected != 1 {
            return Err("Formation parent changed; refresh before retrying".into());
        }
        Ok(change)
    }

    fn scoped_formation(
        &self,
        request: &ReparentFormation,
        id: &str,
    ) -> PersistenceResult<FormationRecord> {
        self.formation(&request.campaign_id, id)?
            .filter(|formation| formation.country_id == request.country_id)
            .ok_or_else(|| "Formation does not exist in this hierarchy".into())
    }

    fn validate_new_ancestor(&self, request: &ReparentFormation) -> PersistenceResult<()> {
        let Some(parent_id) = &request.parent_id else {
            return Ok(());
        };
        self.scoped_formation(request, parent_id)?;
        // UNION, rather than UNION ALL, also terminates on a corrupt cyclic input.
        let cycle: bool = self.connection().query_row(
            "WITH RECURSIVE ancestors(id, parent_id) AS (
                SELECT id, parent_id FROM formation WHERE campaign_id = ?1 AND id = ?2
                UNION
                SELECT f.id, f.parent_id FROM formation f JOIN ancestors a ON f.id = a.parent_id WHERE f.campaign_id = ?1
            ) SELECT EXISTS (SELECT 1 FROM ancestors WHERE id = ?3)",
            params![request.campaign_id, parent_id, request.formation_id], |row| row.get(0),
        )?;
        if cycle {
            return Err("Formation hierarchy cannot contain a cycle".into());
        }
        Ok(())
    }
}
