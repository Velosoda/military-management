//! Person persistence and validated search. Assignments and career events remain later work.
pub(crate) mod search;
use crate::{Database, PersistenceResult, TransactionContext};
use rusqlite::{params, OptionalExtension};
pub use search::{PersonFilter, PersonPage, PersonSearch};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PersonRecord {
    pub id: String,
    pub campaign_id: String,
    pub country_id: String,
    pub citizenship_country_id: String,
    pub name: String,
    pub rank_id: String,
    pub birth_day: i64,
    pub career_track: String,
    pub training_stage: String,
    pub status: String,
    pub wound_severity: Option<String>,
    pub marksmanship: i64,
    pub fieldcraft: i64,
    pub fitness: i64,
    pub discipline: i64,
    pub technical: i64,
    pub leadership: i64,
    pub experience: i64,
    pub joined_at: i64,
    pub created_at: i64,
    pub updated_at: i64,
    pub death_at: Option<i64>,
}
impl Database {
    pub fn person(&self, campaign_id: &str, id: &str) -> PersistenceResult<Option<PersonRecord>> {
        let connection = self
            .connection
            .try_lock()
            .map_err(|_| "Database unavailable during transaction")?;
        Ok(connection.query_row(
            "SELECT id, campaign_id, country_id, citizenship_country_id, name, rank_id, birth_day, career_track, training_stage, status, wound_severity, marksmanship, fieldcraft, fitness, discipline, technical, leadership, experience, joined_at, created_at, updated_at, death_at FROM person WHERE campaign_id = ?1 AND id = ?2",
            params![campaign_id, id], read_row
        ).optional()?)
    }
}
impl TransactionContext<'_> {
    pub fn insert_person(&self, person: &PersonRecord) -> PersistenceResult<()> {
        if person.id.trim().is_empty() || person.id.contains('\0') {
            return Err("Person text must be nonblank without NUL".into());
        }
        if person.campaign_id.trim().is_empty() || person.campaign_id.contains('\0') {
            return Err("Person text must be nonblank without NUL".into());
        }
        if person.country_id.trim().is_empty() || person.country_id.contains('\0') {
            return Err("Person text must be nonblank without NUL".into());
        }
        if person.citizenship_country_id.trim().is_empty()
            || person.citizenship_country_id.contains('\0')
        {
            return Err("Person text must be nonblank without NUL".into());
        }
        if person.name.trim().is_empty() || person.name.contains('\0') {
            return Err("Person text must be nonblank without NUL".into());
        }
        if person.rank_id.trim().is_empty() || person.rank_id.contains('\0') {
            return Err("Person text must be nonblank without NUL".into());
        }
        self.connection().execute("INSERT INTO person (id, campaign_id, country_id, citizenship_country_id, name, rank_id, birth_day, career_track, training_stage, status, wound_severity, marksmanship, fieldcraft, fitness, discipline, technical, leadership, experience, joined_at, created_at, updated_at, death_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22)",
            params![person.id, person.campaign_id, person.country_id, person.citizenship_country_id, person.name, person.rank_id, person.birth_day, person.career_track, person.training_stage, person.status, person.wound_severity, person.marksmanship, person.fieldcraft, person.fitness, person.discipline, person.technical, person.leadership, person.experience, person.joined_at, person.created_at, person.updated_at, person.death_at])?;
        Ok(())
    }
}
#[cfg(test)]
mod tests;

const COLUMNS: &str = "id, campaign_id, country_id, citizenship_country_id, name, rank_id, birth_day, career_track, training_stage, status, wound_severity, marksmanship, fieldcraft, fitness, discipline, technical, leadership, experience, joined_at, created_at, updated_at, death_at";
fn read_row(row: &rusqlite::Row<'_>) -> rusqlite::Result<PersonRecord> {
    Ok(PersonRecord {
        id: row.get(0)?,
        campaign_id: row.get(1)?,
        country_id: row.get(2)?,
        citizenship_country_id: row.get(3)?,
        name: row.get(4)?,
        rank_id: row.get(5)?,
        birth_day: row.get(6)?,
        career_track: row.get(7)?,
        training_stage: row.get(8)?,
        status: row.get(9)?,
        wound_severity: row.get(10)?,
        marksmanship: row.get(11)?,
        fieldcraft: row.get(12)?,
        fitness: row.get(13)?,
        discipline: row.get(14)?,
        technical: row.get(15)?,
        leadership: row.get(16)?,
        experience: row.get(17)?,
        joined_at: row.get(18)?,
        created_at: row.get(19)?,
        updated_at: row.get(20)?,
        death_at: row.get(21)?,
    })
}
