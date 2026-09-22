mod history;
mod policy;
pub(crate) use policy::EligibilityRejection;
pub mod vacancies;
use super::templates::BilletSpecification;
use crate::{person, Database, PersistenceResult, TransactionContext};
pub use history::AssignmentHistoryEntry;
pub use policy::{validate_assignment_eligibility, AssignmentQualifications, CommandCategory};
use rusqlite::{params, Connection, OptionalExtension};

#[derive(Debug, Clone)]
pub struct AssignPerson {
    pub campaign_id: String,
    pub country_id: String,
    pub person_id: String,
    /// Optimistic concurrency guard; None requires an unassigned person.
    pub expected_billet_id: Option<String>,
    /// None releases the assignment.
    pub billet_id: Option<String>,
    pub reason: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AssignmentChange {
    pub previous_billet_id: Option<String>,
    pub billet_id: Option<String>,
    pub changed: bool,
}

fn current(
    connection: &Connection,
    campaign: &str,
    person: &str,
) -> PersistenceResult<Option<String>> {
    Ok(connection
        .query_row(
            "SELECT billet_id FROM personnel_assignment WHERE campaign_id=?1 AND person_id=?2",
            params![campaign, person],
            |r| r.get(0),
        )
        .optional()?)
}

impl Database {
    pub fn person_assignment(
        &self,
        campaign: &str,
        person: &str,
    ) -> PersistenceResult<Option<String>> {
        let connection = self
            .connection
            .try_lock()
            .map_err(|_| "Database unavailable during transaction")?;
        current(&connection, campaign, person)
    }

    pub fn assign_person(
        &self,
        request: &AssignPerson,
        qualifications: &impl AssignmentQualifications,
    ) -> PersistenceResult<AssignmentChange> {
        self.transaction(|tx| tx.assign_person(request, qualifications))
    }
}

impl TransactionContext<'_> {
    pub fn assign_person(
        &self,
        request: &AssignPerson,
        qualifications: &impl AssignmentQualifications,
    ) -> PersistenceResult<AssignmentChange> {
        validate_request(request)?;
        let connection = self.connection();
        let person = connection
            .query_row(
                &format!(
                    "SELECT {} FROM person_search WHERE campaign_id=?1 AND id=?2",
                    person::COLUMNS
                ),
                params![request.campaign_id, request.person_id],
                person::read_row,
            )
            .optional()?
            .ok_or("Person not found in campaign")?;
        let service = person
            .military_service
            .as_ref()
            .ok_or("Person has no military service")?;
        if service.country_id != request.country_id {
            return Err("Person belongs to another serving country".into());
        }
        let previous = current(connection, &request.campaign_id, &request.person_id)?;
        if previous != request.expected_billet_id {
            return Err("Assignment changed; refresh before retrying".into());
        }
        if let Some(id) = &request.billet_id {
            self.validate_destination(request, &person, id, qualifications)?;
        }
        let change = AssignmentChange {
            changed: previous != request.billet_id,
            previous_billet_id: previous,
            billet_id: request.billet_id.clone(),
        };
        if !change.changed {
            return Ok(change);
        }
        connection.execute_batch("SAVEPOINT assign_person")?;
        let result = self.write_assignment(request, &change);
        if result.is_err() {
            connection.execute_batch("ROLLBACK TO assign_person")?;
        }
        connection.execute_batch("RELEASE assign_person")?;
        result?;
        Ok(change)
    }

    fn validate_destination(
        &self,
        request: &AssignPerson,
        person: &person::PersonRecord,
        id: &str,
        qualifications: &impl AssignmentQualifications,
    ) -> PersistenceResult<()> {
        let connection = self.connection();
        let (formation_id, json): (String, String) = connection.query_row("SELECT formation_id, specification FROM formation_billet WHERE campaign_id=?1 AND id=?2", params![request.campaign_id, id], |r| Ok((r.get(0)?,r.get(1)?))).optional()?.ok_or("Billet not found in campaign")?;
        let formation = self
            .formation(&request.campaign_id, &formation_id)?
            .ok_or("Formation not found")?;
        let specification: BilletSpecification = serde_json::from_str(&json)?;
        validate_assignment_eligibility(person, &formation, &specification, qualifications)?;
        let occupied: bool = connection.query_row("SELECT EXISTS(SELECT 1 FROM personnel_assignment WHERE billet_id=?1 AND person_id!=?2)", params![id, request.person_id], |r| r.get(0))?;
        if occupied {
            return Err("Billet is occupied".into());
        }
        let legacy_command: bool = connection.query_row("SELECT EXISTS(SELECT 1 FROM formation f WHERE leader_id=?1 AND NOT EXISTS(SELECT 1 FROM formation_template_snapshot s WHERE s.formation_id=f.id))", [&request.person_id], |r| r.get(0))?;
        if legacy_command {
            return Err("Release existing legacy command before assignment".into());
        }
        Ok(())
    }

    fn write_assignment(
        &self,
        request: &AssignPerson,
        change: &AssignmentChange,
    ) -> PersistenceResult<()> {
        let connection = self.connection();
        connection.execute(
            "DELETE FROM personnel_assignment WHERE person_id=?1 AND campaign_id=?2",
            params![request.person_id, request.campaign_id],
        )?;
        if let Some(id) = &request.billet_id {
            connection.execute("INSERT INTO personnel_assignment(person_id,campaign_id,billet_id) VALUES(?1,?2,?3)", params![request.person_id, request.campaign_id,id])?;
        }
        connection.execute("INSERT INTO personnel_assignment_history(campaign_id,person_id,previous_billet_id,billet_id,occurred_at,reason) SELECT ?1,?2,?3,?4,game_time_minutes,?5 FROM campaign WHERE id=?1", params![request.campaign_id, request.person_id, change.previous_billet_id, change.billet_id, request.reason])?;
        Ok(())
    }
}

fn validate_request(request: &AssignPerson) -> PersistenceResult<()> {
    for value in [
        &request.campaign_id,
        &request.country_id,
        &request.person_id,
        &request.reason,
    ]
    .into_iter()
    .chain(request.billet_id.iter())
    .chain(request.expected_billet_id.iter())
    {
        if value.trim().is_empty() || value.contains('\0') {
            return Err("Assignment references and reason must be nonblank without NUL".into());
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests;
