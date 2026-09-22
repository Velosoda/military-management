//! Interim starting military. Full seeded world generation belongs to GEN-01.
mod roster;
use crate::{
    campaign::CampaignRecord,
    campaign_save,
    country::CountryRecord,
    formation::{
        assignment::{vacancies, AssignPerson},
        CreateFormationTree,
    },
    training::EarnedCertificate,
    PersistenceResult, TransactionContext,
};
use std::path::Path;

pub(crate) enum StartingAssignments {
    FillVacancies,
    #[cfg(test)]
    AwaitingAssignment,
}

/// Create one new save with its starting military committed alongside campaign metadata.
pub fn create(
    directory: &Path,
    file: &str,
    campaign: &CampaignRecord,
) -> PersistenceResult<CampaignRecord> {
    campaign_save::create_initialized(directory, file, campaign, |tx| {
        populate(tx, campaign, StartingAssignments::FillVacancies)
    })
}

pub(crate) fn populate(
    tx: &TransactionContext<'_>,
    campaign: &CampaignRecord,
    assignments: StartingAssignments,
) -> PersistenceResult<()> {
    for (id, controller, name) in [
        ("home", "player", "Home country"),
        ("foreign", "ai", "Foreign country"),
    ] {
        tx.insert_country(&CountryRecord {
            id: id.into(),
            campaign_id: campaign.id.clone(),
            name: name.into(),
            controller: controller.into(),
            government_id: None,
            procurement_balance_minor: 0,
        })?;
    }
    tx.create_formation_tree(&CreateFormationTree {
        campaign_id: campaign.id.clone(),
        country_id: "home".into(),
        root_id: "fixture-battalion".into(),
        name: "1st Infantry Battalion".into(),
        template_id: "infantry-rifle-battalion".into(),
        revision: 1,
    })?;
    for index in 0..100 {
        let person = roster::soldier(campaign, index);
        tx.insert_person(&person)?;
        tx.award_certificate(&EarnedCertificate {
            id: format!("starting-basic-{index}"),
            campaign_id: campaign.id.clone(),
            person_id: person.id.clone(),
            course_id: "basic_training".into(),
            earned_at: campaign.game_time_minutes,
            provenance: "Authored completed Basic Training for the starting military".into(),
        })?;
        if matches!(assignments, StartingAssignments::FillVacancies) {
            fill_available_position(tx, campaign, &person.id)?;
        }
    }
    populate_recruits(tx, campaign)
}

fn fill_available_position(
    tx: &TransactionContext<'_>,
    campaign: &CampaignRecord,
    person: &str,
) -> PersistenceResult<()> {
    let choice = vacancies::read(tx.connection(), &campaign.id, "home", person)?
        .into_iter()
        .next();
    let Some(choice) = choice else {
        return Ok(());
    };
    tx.assign_to_battalion(&campaign.id, "home", person, &choice.id)?;
    Ok(())
}

fn populate_recruits(
    tx: &TransactionContext<'_>,
    campaign: &CampaignRecord,
) -> PersistenceResult<()> {
    let training = tx.create_formation_tree(&CreateFormationTree {
        campaign_id: campaign.id.clone(),
        country_id: "home".into(),
        root_id: "fixture-recruits".into(),
        name: "1st Recruit Squad".into(),
        template_id: "infantry-recruit-squad".into(),
        revision: 1,
    })?;
    for (index, billet) in training.billets.iter().enumerate() {
        let person = roster::recruit(campaign, index)?;
        tx.insert_person(&person)?;
        tx.assign_person(
            &AssignPerson {
                campaign_id: campaign.id.clone(),
                country_id: "home".into(),
                person_id: person.id,
                expected_billet_id: None,
                billet_id: Some(billet.id.clone()),
                reason: "Starting military recruit assignment".into(),
            },
            &tx.certificate_qualifications(),
        )?;
    }
    Ok(())
}

#[cfg(test)]
mod tests;
