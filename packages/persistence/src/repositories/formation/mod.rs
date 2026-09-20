//! Formation identities and transactional hierarchy edits. Appointments remain later work.
pub mod assignment;
mod hierarchy;
mod kind;
pub mod summary;
pub mod templates;
use crate::{Database, PersistenceResult, TransactionContext};
pub use hierarchy::{FormationParentChange, ReparentFormation};
pub use kind::FormationKind;
use rusqlite::{params, Connection, OptionalExtension, Row};
pub use templates::{
    CreateFormationTree, FormationBilletRecord, FormationTemplate, FormationTree, MilitaryType,
};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FormationRecord {
    pub id: String,
    pub campaign_id: String,
    pub country_id: String,
    pub name: String,
    pub kind: FormationKind,
    pub purpose: String,
    pub parent_id: Option<String>,
    pub leader_id: Option<String>,
    /// Must remain None until persistent cells and starting locations are implemented.
    pub location_cell_id: Option<String>,
    pub target_personnel: Option<u32>,
    pub target_children: u32,
}

const COLUMNS: &str = "id, campaign_id, country_id, name, kind, purpose, parent_id, leader_id, location_cell_id, target_personnel, target_children";

fn read_row(row: &Row<'_>) -> rusqlite::Result<FormationRecord> {
    Ok(FormationRecord {
        id: row.get(0)?,
        campaign_id: row.get(1)?,
        country_id: row.get(2)?,
        name: row.get(3)?,
        kind: row.get(4)?,
        purpose: row.get(5)?,
        parent_id: row.get(6)?,
        leader_id: row.get(7)?,
        location_cell_id: row.get(8)?,
        target_personnel: row.get(9)?,
        target_children: row.get(10)?,
    })
}

fn read_one(
    connection: &Connection,
    campaign_id: &str,
    id: &str,
) -> PersistenceResult<Option<FormationRecord>> {
    Ok(connection
        .query_row(
            &format!("SELECT {COLUMNS} FROM formation WHERE campaign_id = ?1 AND id = ?2"),
            params![campaign_id, id],
            read_row,
        )
        .optional()?)
}

fn read_country(
    connection: &Connection,
    campaign_id: &str,
    country_id: &str,
) -> PersistenceResult<Vec<FormationRecord>> {
    let mut statement = connection.prepare(&format!(
        "SELECT {COLUMNS} FROM formation WHERE campaign_id = ?1 AND country_id = ?2 ORDER BY id COLLATE BINARY"
    ))?;
    let rows = statement.query_map(params![campaign_id, country_id], read_row)?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

impl Database {
    pub fn formation(
        &self,
        campaign_id: &str,
        id: &str,
    ) -> PersistenceResult<Option<FormationRecord>> {
        let connection = self
            .connection
            .try_lock()
            .map_err(|_| "Database unavailable during transaction")?;
        read_one(&connection, campaign_id, id)
    }

    pub fn formations(
        &self,
        campaign_id: &str,
        country_id: &str,
    ) -> PersistenceResult<Vec<FormationRecord>> {
        let connection = self
            .connection
            .try_lock()
            .map_err(|_| "Database unavailable during transaction")?;
        read_country(&connection, campaign_id, country_id)
    }
}

impl TransactionContext<'_> {
    pub fn formation(
        &self,
        campaign_id: &str,
        id: &str,
    ) -> PersistenceResult<Option<FormationRecord>> {
        read_one(self.connection(), campaign_id, id)
    }

    pub fn formations(
        &self,
        campaign_id: &str,
        country_id: &str,
    ) -> PersistenceResult<Vec<FormationRecord>> {
        read_country(self.connection(), campaign_id, country_id)
    }

    /// Insert parents before children in the caller's transaction. Never replaces an existing ID.
    /// Targets describe intended composition, not minimum strength or current staffing.
    pub fn insert_formation(&self, formation: &FormationRecord) -> PersistenceResult<()> {
        if formation.kind == FormationKind::Team {
            return Err("Create teams through a formation template".into());
        }
        if let Some(parent) = &formation.parent_id {
            let templated: bool = self.connection().query_row(
                "SELECT EXISTS(SELECT 1 FROM formation_template_snapshot WHERE formation_id=?1)",
                [parent],
                |row| row.get(0),
            )?;
            if templated {
                return Err("Use template creation for children of templated formations".into());
            }
        }
        self.insert_template_formation(formation)
    }
    fn insert_template_formation(&self, formation: &FormationRecord) -> PersistenceResult<()> {
        for value in [
            &formation.id,
            &formation.campaign_id,
            &formation.country_id,
            &formation.name,
        ] {
            if value.trim().is_empty() || value.contains('\0') {
                return Err("Formation identity and name must be nonblank text without NUL".into());
            }
        }
        self.connection().execute(
            &format!("INSERT INTO formation ({COLUMNS}) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)"),
            params![formation.id, formation.campaign_id, formation.country_id, formation.name,
                formation.kind, formation.purpose, formation.parent_id, formation.leader_id,
                formation.location_cell_id, formation.target_personnel, formation.target_children],
        )?;
        Ok(())
    }
}

#[cfg(test)]
mod tests;
