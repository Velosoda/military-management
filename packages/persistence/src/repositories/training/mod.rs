//! Earned qualifications. Programs, enrollment and progress are separate future work.
use crate::{
    formation::assignment::{AssignmentQualifications, CommandCategory},
    person::PersonRecord,
    Database, PersistenceResult, TransactionContext,
};
use rusqlite::{params, Connection};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct EarnedCertificate {
    pub id: String,
    pub campaign_id: String,
    pub person_id: String,
    pub course_id: String,
    pub earned_at: i64,
    pub provenance: String,
}

pub struct CertificateQualifications<'a> {
    pub(crate) connection: &'a Connection,
}

impl AssignmentQualifications for CertificateQualifications<'_> {
    fn has_completed_certificate(
        &self,
        person: &PersonRecord,
        course: &str,
    ) -> PersistenceResult<bool> {
        Ok(self.connection.query_row(
            "SELECT EXISTS(SELECT 1 FROM training_certificate t JOIN campaign c ON c.id=t.campaign_id WHERE t.campaign_id=?1 AND t.person_id=?2 AND t.course_id=?3 AND t.earned_at<=c.game_time_minutes)",
            params![person.campaign_id, person.id, course], |row| row.get(0),
        )?)
    }

    fn eligible_command_rank(
        &self,
        _: &PersonRecord,
        _: CommandCategory,
    ) -> PersistenceResult<bool> {
        // A certificate cannot confer command eligibility. PERS-03 owns rank policy.
        Ok(false)
    }
}

impl TransactionContext<'_> {
    /// Trusted training/scenario operation. No UI accepts caller-claimed awards.
    pub fn award_certificate(&self, certificate: &EarnedCertificate) -> PersistenceResult<()> {
        for value in [
            &certificate.id,
            &certificate.campaign_id,
            &certificate.person_id,
            &certificate.course_id,
            &certificate.provenance,
        ] {
            if value.trim().is_empty() || value.contains('\0') {
                return Err(
                    "Certificate references and provenance must be nonblank text without NUL"
                        .into(),
                );
            }
        }
        self.connection().execute(
            "INSERT INTO training_certificate(id,campaign_id,person_id,course_id,earned_at,provenance) VALUES(?1,?2,?3,?4,?5,?6)",
            params![certificate.id, certificate.campaign_id, certificate.person_id, certificate.course_id, certificate.earned_at, certificate.provenance],
        )?;
        Ok(())
    }

    pub fn certificate_qualifications(&self) -> CertificateQualifications<'_> {
        CertificateQualifications {
            connection: self.connection(),
        }
    }

    pub fn earned_certificates(
        &self,
        campaign: &str,
        person: &str,
    ) -> PersistenceResult<Vec<EarnedCertificate>> {
        read(self.connection(), campaign, person)
    }
}

impl Database {
    pub fn earned_certificates(
        &self,
        campaign: &str,
        person: &str,
    ) -> PersistenceResult<Vec<EarnedCertificate>> {
        let connection = self
            .connection
            .try_lock()
            .map_err(|_| "Database unavailable; use the transaction context")?;
        read(&connection, campaign, person)
    }
}

fn read(
    connection: &Connection,
    campaign: &str,
    person: &str,
) -> PersistenceResult<Vec<EarnedCertificate>> {
    let mut statement = connection.prepare("SELECT id,campaign_id,person_id,course_id,earned_at,provenance FROM training_certificate WHERE campaign_id=?1 AND person_id=?2 ORDER BY earned_at,id COLLATE BINARY")?;
    let rows = statement
        .query_map(params![campaign, person], |row| {
            Ok(EarnedCertificate {
                id: row.get(0)?,
                campaign_id: row.get(1)?,
                person_id: row.get(2)?,
                course_id: row.get(3)?,
                earned_at: row.get(4)?,
                provenance: row.get(5)?,
            })
        })?
        .collect::<rusqlite::Result<_>>()?;
    Ok(rows)
}

#[cfg(test)]
mod tests;
