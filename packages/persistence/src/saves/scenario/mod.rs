//! Publish authored scenarios through ordinary repositories in one new-save transaction.
mod geography;
mod placement;
mod plan;
use crate::{
    campaign::CampaignRecord,
    campaign_save,
    country::CountryRecord,
    formation::{templates::FormationTree, CreateFormationTree},
    training::EarnedCertificate,
    Database, PersistenceResult, TransactionContext,
};
pub use plan::{Configuration, CountrySetup, ScenarioPlan, StartingPerson};
use rusqlite::{params, OptionalExtension};
use std::path::Path;

pub fn create(
    directory: &Path,
    file: &str,
    campaign_id: &str,
    plan: &ScenarioPlan,
) -> PersistenceResult<CampaignRecord> {
    let seed = plan.validate()?;
    let campaign = CampaignRecord {
        id: campaign_id.into(),
        name: "PeacefulSmallArmy".into(),
        seed,
        game_time_minutes: plan.game_time_minutes,
        schema_version: campaign_save::schema_version(),
        simulation_version: "simulation-v1".into(),
        status: "active".into(),
    };
    campaign_save::create_initialized(directory, file, &campaign, |tx| {
        for country in &plan.config.countries {
            populate_country(tx, &campaign, plan, country)?;
        }
        let capabilities = serde_json::json!({"supported": plan.supported_systems, "unsupported": plan.unsupported_systems});
        tx.connection().execute("INSERT INTO scenario_origin (campaign_id,scenario_id,definition_version,seed,configuration,capabilities) VALUES (?1,?2,?3,?4,?5,?6)",
            params![campaign.id, plan.scenario_id, plan.version, plan.seed, serde_json::to_string(&plan.config)?, capabilities.to_string()])?;
        Ok(())
    })
}

fn populate_country(
    tx: &TransactionContext<'_>,
    campaign: &CampaignRecord,
    plan: &ScenarioPlan,
    country: &CountrySetup,
) -> PersistenceResult<()> {
    tx.insert_country(&CountryRecord {
        id: country.id.clone(),
        campaign_id: campaign.id.clone(),
        name: country.name.clone(),
        controller: country.controller.clone(),
        government_id: None,
        procurement_balance_minor: country.procurement_balance_minor.parse()?,
    })?;
    geography::populate(tx, &campaign.id, &country.id)?;
    let mut trees = create_trees(
        tx,
        campaign,
        country,
        country.battalions,
        "battalion",
        "infantry-rifle-battalion",
    )?;
    trees.extend(create_trees(
        tx,
        campaign,
        country,
        country.recruits.div_ceil(9),
        "recruit-squad",
        "infantry-recruit-squad",
    )?);
    let mut vacancies = placement::Vacancies::new(trees);
    let mut people: Vec<_> = plan
        .people
        .iter()
        .filter(|e| {
            e.person
                .military_service
                .as_ref()
                .map(|s| s.country_id.as_str())
                == Some(country.id.as_str())
        })
        .collect();
    people.sort_by(|a, b| a.person.id.cmp(&b.person.id));
    for entry in people {
        let mut person = entry.person.clone();
        person.campaign_id = campaign.id.clone();
        tx.insert_person(&person)?;
        for course in &entry.certificates {
            tx.award_certificate(&EarnedCertificate {
                id: format!("{}:certificate:{course}", person.id),
                campaign_id: campaign.id.clone(),
                person_id: person.id.clone(),
                course_id: course.clone(),
                earned_at: campaign.game_time_minutes,
                provenance: format!(
                    "Authored {} version {} graduate",
                    plan.scenario_id, plan.version
                ),
            })?;
        }
        vacancies.place(tx, &person, &entry.purpose)?;
    }
    Ok(())
}

fn create_trees(
    tx: &TransactionContext<'_>,
    campaign: &CampaignRecord,
    country: &CountrySetup,
    count: usize,
    kind: &str,
    template: &str,
) -> PersistenceResult<Vec<FormationTree>> {
    (1..=count)
        .map(|index| {
            tx.create_formation_tree(&CreateFormationTree {
                campaign_id: campaign.id.clone(),
                country_id: country.id.clone(),
                root_id: format!("{}:{kind}:{index:03}", country.id),
                name: format!("{} Infantry {kind} {index}", country.name),
                template_id: template.into(),
                revision: 1,
            })
        })
        .collect()
}

#[derive(Debug, PartialEq, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScenarioOrigin {
    pub scenario_id: String,
    pub version: u32,
    pub seed: String,
    pub configuration: serde_json::Value,
    pub capabilities: serde_json::Value,
}
impl Database {
    pub fn scenario_origin(&self, campaign: &str) -> PersistenceResult<Option<ScenarioOrigin>> {
        let connection = self
            .connection
            .try_lock()
            .map_err(|_| "Database unavailable during transaction")?;
        let row = connection.query_row("SELECT scenario_id,definition_version,seed,configuration,capabilities FROM scenario_origin WHERE campaign_id=?1", [campaign], |r| {
            Ok((r.get::<_, String>(0)?, r.get::<_, u32>(1)?, r.get::<_, String>(2)?, r.get::<_, String>(3)?, r.get::<_, String>(4)?))
        }).optional()?;
        let Some((scenario_id, version, seed, configuration, capabilities)) = row else {
            return Ok(None);
        };
        Ok(Some(ScenarioOrigin {
            scenario_id,
            version,
            seed,
            configuration: serde_json::from_str(&configuration)?,
            capabilities: serde_json::from_str(&capabilities)?,
        }))
    }
}

#[cfg(test)]
mod tests;
