//! Person persistence and validated search. Assignments and career events remain later work.
pub(crate) mod search;
use crate::{Database, PersistenceResult, TransactionContext};
use rusqlite::{params, OptionalExtension};
pub use search::{PersonFilter, PersonPage, PersonSearch};

#[derive(Debug, Clone, PartialEq, Eq, serde::Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct MilitaryServiceRecord {
    pub country_id: String,
    pub rank_id: String,
    pub career_track: String,
    pub training_stage: String,
    pub joined_at: i64,
    pub separation_reason: Option<String>,
}
#[derive(Debug, Clone, PartialEq, Eq, serde::Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct PersonRecord {
    pub id: String,
    pub campaign_id: String,
    pub citizenship_country_id: String,
    pub name: String,
    pub birth_day: i64,
    pub health_status: String,
    pub wound_severity: Option<String>,
    pub marksmanship: i64,
    pub fieldcraft: i64,
    pub fitness: i64,
    pub discipline: i64,
    pub technical: i64,
    pub leadership: i64,
    pub experience: i64,
    pub created_at: i64,
    pub updated_at: i64,
    pub death_at: Option<i64>,
    pub military_service: Option<MilitaryServiceRecord>,
}
impl Database {
    pub fn person(&self, campaign_id: &str, id: &str) -> PersistenceResult<Option<PersonRecord>> {
        let connection = self
            .connection
            .try_lock()
            .map_err(|_| "Database unavailable during transaction")?;
        Ok(connection
            .query_row(
                &format!("SELECT {COLUMNS} FROM person_search WHERE campaign_id = ?1 AND id = ?2"),
                params![campaign_id, id],
                read_row,
            )
            .optional()?)
    }
}
impl TransactionContext<'_> {
    pub fn insert_person(&self, person: &PersonRecord) -> PersistenceResult<()> {
        for value in [
            &person.id,
            &person.campaign_id,
            &person.citizenship_country_id,
            &person.name,
        ] {
            if value.trim().is_empty() || value.contains('\0') {
                return Err("Person text must be nonblank without NUL".into());
            }
        }
        if let Some(service) = &person.military_service {
            for value in [&service.country_id, &service.rank_id] {
                if value.trim().is_empty() || value.contains('\0') {
                    return Err("Service references must be nonblank without NUL".into());
                }
            }
        }
        // Keep both records atomic even if the caller catches this operation's error.
        self.connection().execute_batch("SAVEPOINT insert_person")?;
        let result = (|| -> PersistenceResult<()> {
            self.connection().execute("INSERT INTO person (id, campaign_id, citizenship_country_id, name, birth_day, health_status, wound_severity, marksmanship, fieldcraft, fitness, discipline, technical, leadership, experience, created_at, updated_at, death_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17)",
                params![person.id, person.campaign_id, person.citizenship_country_id, person.name, person.birth_day, person.health_status, person.wound_severity, person.marksmanship, person.fieldcraft, person.fitness, person.discipline, person.technical, person.leadership, person.experience, person.created_at, person.updated_at, person.death_at])?;
            if let Some(service) = &person.military_service {
                self.connection().execute("INSERT INTO military_service (person_id, campaign_id, country_id, rank_id, career_track, training_stage, joined_at, separation_reason) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
                    params![person.id, person.campaign_id, service.country_id, service.rank_id, service.career_track, service.training_stage, service.joined_at, service.separation_reason])?;
            }
            Ok(())
        })();
        if result.is_err() {
            self.connection()
                .execute_batch("ROLLBACK TO insert_person")?;
        }
        self.connection().execute_batch("RELEASE insert_person")?;
        result
    }
}
#[cfg(test)]
mod tests;

pub(crate) const COLUMNS: &str = "id, campaign_id, country_id, citizenship_country_id, name, rank_id, birth_day, career_track, training_stage, status, wound_severity, marksmanship, fieldcraft, fitness, discipline, technical, leadership, experience, joined_at, created_at, updated_at, death_at, health_status, separation_reason";
pub(crate) fn read_row(row: &rusqlite::Row<'_>) -> rusqlite::Result<PersonRecord> {
    let country: Option<String> = row.get(2)?;
    let military_service = match country {
        Some(country_id) => Some(MilitaryServiceRecord {
            country_id,
            rank_id: row.get(5)?,
            career_track: row.get(7)?,
            training_stage: row.get(8)?,
            joined_at: row.get(18)?,
            separation_reason: row.get(23)?,
        }),
        None => None,
    };
    Ok(PersonRecord {
        id: row.get(0)?,
        campaign_id: row.get(1)?,
        citizenship_country_id: row.get(3)?,
        name: row.get(4)?,
        birth_day: row.get(6)?,
        health_status: row.get(22)?,
        wound_severity: row.get(10)?,
        marksmanship: row.get(11)?,
        fieldcraft: row.get(12)?,
        fitness: row.get(13)?,
        discipline: row.get(14)?,
        technical: row.get(15)?,
        leadership: row.get(16)?,
        experience: row.get(17)?,
        created_at: row.get(19)?,
        updated_at: row.get(20)?,
        death_at: row.get(21)?,
        military_service,
    })
}
