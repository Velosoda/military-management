use super::super::{templates::BilletSpecification, FormationRecord};
use crate::{person::PersonRecord, PersistenceResult};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CommandCategory {
    Nco,
    Officer,
}

/// Trusted application-owned evidence. TRAIN supplies certificates and PERS-03 rank policy.
/// Never construct an implementation from frontend claims. Tests may use explicit mocks.
pub trait AssignmentQualifications {
    fn has_completed_certificate(
        &self,
        person: &PersonRecord,
        certificate: &str,
    ) -> PersistenceResult<bool>;
    fn eligible_command_rank(
        &self,
        person: &PersonRecord,
        category: CommandCategory,
    ) -> PersistenceResult<bool>;
}

pub fn validate_assignment_eligibility(
    person: &PersonRecord,
    formation: &FormationRecord,
    billet: &BilletSpecification,
    qualifications: &impl AssignmentQualifications,
) -> PersistenceResult<()> {
    let service = person
        .military_service
        .as_ref()
        .ok_or("Person has no military service")?;
    if person.campaign_id != formation.campaign_id || service.country_id != formation.country_id {
        return Err("Assignment must stay within the serving country and campaign".into());
    }
    if person.health_status != "healthy" || service.separation_reason.is_some() {
        return Err("Person is unavailable for assignment".into());
    }
    match billet.eligibility.as_str() {
        "recruit" if formation.purpose == "training" => {}
        "enlisted" if service.career_track == "enlisted" => {}
        "nco" if service.career_track == "enlisted" => {
            require_command_rank(person, CommandCategory::Nco, qualifications)?;
        }
        "officer" if service.career_track == "officer" => {
            require_command_rank(person, CommandCategory::Officer, qualifications)?;
        }
        _ => return Err("Career track or formation purpose is incompatible with billet".into()),
    }
    if formation.purpose == "operational" {
        require_certificate(person, "basic_training", qualifications)?;
    }
    for certificate in &billet.certificates {
        require_certificate(person, certificate, qualifications)?;
    }
    Ok(())
}

fn require_certificate(
    person: &PersonRecord,
    certificate: &str,
    qualifications: &impl AssignmentQualifications,
) -> PersistenceResult<()> {
    if !qualifications.has_completed_certificate(person, certificate)? {
        return Err(format!("Missing completed certificate: {certificate}").into());
    }
    Ok(())
}

fn require_command_rank(
    person: &PersonRecord,
    category: CommandCategory,
    qualifications: &impl AssignmentQualifications,
) -> PersistenceResult<()> {
    if !qualifications.eligible_command_rank(person, category)? {
        return Err("Person does not meet command rank requirements".into());
    }
    Ok(())
}
