use crate::{Database, PersistenceResult};
use rusqlite::params;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AssignmentHistoryEntry {
    pub sequence: i64,
    pub previous_billet_id: Option<String>,
    pub billet_id: Option<String>,
    pub occurred_at: i64,
    pub reason: String,
}

impl Database {
    /// Stable ascending cursor; a full page can be followed using its last sequence.
    pub fn assignment_history(
        &self,
        campaign: &str,
        person: &str,
        after_sequence: i64,
        limit: u16,
    ) -> PersistenceResult<Vec<AssignmentHistoryEntry>> {
        if after_sequence < 0 || !(1..=200).contains(&limit) {
            return Err("History requires a nonnegative cursor and 1-200 rows".into());
        }
        let connection = self
            .connection
            .try_lock()
            .map_err(|_| "Database unavailable during transaction")?;
        let mut statement = connection.prepare("SELECT sequence,previous_billet_id,billet_id,occurred_at,reason FROM personnel_assignment_history WHERE campaign_id=?1 AND person_id=?2 AND sequence>?3 ORDER BY sequence LIMIT ?4")?;
        let rows = statement.query_map(params![campaign, person, after_sequence, limit], |r| {
            Ok(AssignmentHistoryEntry {
                sequence: r.get(0)?,
                previous_billet_id: r.get(1)?,
                billet_id: r.get(2)?,
                occurred_at: r.get(3)?,
                reason: r.get(4)?,
            })
        })?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }
}
