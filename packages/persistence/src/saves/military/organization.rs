//! Interim organization commands: no location/deployment simulation is inferred here.
use super::assignment::selected_country;
use crate::{
    campaign_files,
    formation::{
        assignment::{vacancies, AssignPerson, AssignmentQualifications},
        CreateFormationTree,
    },
    person, Database, PersistenceResult, TransactionContext,
};
use rusqlite::{params, Connection, OpenFlags, OptionalExtension};
use serde::{Deserialize, Serialize};
use std::{collections::BTreeSet, path::Path, sync::Mutex, time::Duration};

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Selection {
    pub person_id: String,
    pub expected_billet_id: Option<String>,
}
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TransferOutcome {
    pub person_id: String,
    pub name: String,
    pub expected_billet_id: Option<String>,
    pub destination_billet_id: Option<String>,
    pub reason: Option<String>,
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CreatedBattalion {
    pub id: String,
    pub name: String,
}

fn open(directory: &Path, file: &str, write: bool) -> PersistenceResult<Database> {
    let flags = if write {
        OpenFlags::SQLITE_OPEN_READ_WRITE
    } else {
        OpenFlags::SQLITE_OPEN_READ_ONLY
    };
    let connection = Connection::open_with_flags(campaign_files::path(directory, file)?, flags)?;
    connection.busy_timeout(Duration::from_secs(5))?;
    connection.pragma_update(None, "foreign_keys", true)?;
    Ok(Database {
        connection: Mutex::new(connection),
    })
}

/// This policy intentionally fails closed once any player formation has real placement.
fn interim_policy(connection: &Connection, campaign: &str, country: &str) -> PersistenceResult<()> {
    let located: bool = connection.query_row("SELECT EXISTS(SELECT 1 FROM formation WHERE campaign_id=?1 AND country_id=?2 AND location_cell_id IS NOT NULL)",params![campaign,country],|r|r.get(0))?;
    if located {
        return Err(
            "Organization changes require deployment/location integration for this campaign".into(),
        );
    }
    Ok(())
}

pub fn create(
    directory: &Path,
    file: &str,
    campaign: &str,
    simulation: &str,
) -> PersistenceResult<CreatedBattalion> {
    open(directory,file,true)?.transaction(|tx| {
        let country = selected_country(tx.connection(),campaign,simulation)?;
        interim_policy(tx.connection(),campaign,&country)?;
        let id: String = tx.connection().query_row("SELECT 'formation-' || lower(hex(randomblob(16)))",[],|r|r.get(0))?;
        let mut number: i64 = tx.connection().query_row("SELECT COUNT(*)+1 FROM formation WHERE campaign_id=?1 AND country_id=?2 AND kind='battalion'",params![campaign,country],|r|r.get(0))?;
        let name = loop {
            let name = format!("Infantry Battalion {number}");
            let exists: bool = tx.connection().query_row("SELECT EXISTS(SELECT 1 FROM formation WHERE campaign_id=?1 AND country_id=?2 AND name=?3)",params![campaign,country,name],|r|r.get(0))?;
            if !exists { break name; }
            number += 1;
        };
        tx.create_formation_tree(&CreateFormationTree { campaign_id:campaign.into(),country_id:country,root_id:id.clone(),name:name.clone(),template_id:"infantry-rifle-battalion".into(),revision:1 })?;
        Ok(CreatedBattalion{id,name})
    })
}

pub fn preview(
    directory: &Path,
    file: &str,
    campaign: &str,
    simulation: &str,
    battalion: &str,
    people: &[String],
) -> PersistenceResult<Vec<TransferOutcome>> {
    open(directory, file, false)?
        .transaction(|tx| plan(tx, campaign, simulation, battalion, people, None))
}
pub fn transfer(
    directory: &Path,
    file: &str,
    campaign: &str,
    simulation: &str,
    battalion: &str,
    selections: &[Selection],
) -> PersistenceResult<Vec<TransferOutcome>> {
    open(directory, file, true)?.transaction(|tx| {
        let people: Vec<_> = selections.iter().map(|s| s.person_id.clone()).collect();
        let outcomes = plan(
            tx,
            campaign,
            simulation,
            battalion,
            &people,
            Some(selections),
        )?;
        let country = selected_country(tx.connection(), campaign, simulation)?;
        let destination = tx
            .formation(campaign, battalion)?
            .ok_or("Battalion not found")?;
        for row in &outcomes {
            let Some(billet) = &row.destination_billet_id else {
                continue;
            };
            tx.assign_person(
                &AssignPerson {
                    campaign_id: campaign.into(),
                    country_id: country.clone(),
                    person_id: row.person_id.clone(),
                    expected_billet_id: row.expected_billet_id.clone(),
                    billet_id: Some(billet.clone()),
                    reason: format!("Player transfer to {}", destination.name),
                },
                &tx.certificate_qualifications(),
            )?;
        }
        Ok(outcomes)
    })
}

fn plan(
    tx: &TransactionContext<'_>,
    campaign: &str,
    simulation: &str,
    battalion: &str,
    people: &[String],
    expected: Option<&[Selection]>,
) -> PersistenceResult<Vec<TransferOutcome>> {
    if people.is_empty() || people.len() > 2000 {
        return Err("Select between 1 and 2000 personnel".into());
    }
    let ids: BTreeSet<_> = people.iter().collect();
    if ids.len() != people.len() {
        return Err("Duplicate person selection".into());
    }
    let connection = tx.connection();
    let country = selected_country(connection, campaign, simulation)?;
    interim_policy(connection, campaign, &country)?;
    let valid: bool = connection.query_row("SELECT EXISTS(SELECT 1 FROM formation WHERE campaign_id=?1 AND country_id=?2 AND id=?3 AND kind='battalion' AND purpose='operational')",params![campaign,country,battalion],|r|r.get(0))?;
    if !valid {
        return Err("Choose an operational battalion in your country".into());
    }
    let mut reserved = BTreeSet::new();
    let mut outcomes = Vec::new();
    for id in ids {
        let person = connection
            .query_row(
                &format!(
                    "SELECT {} FROM person_search WHERE campaign_id=?1 AND id=?2",
                    person::COLUMNS
                ),
                params![campaign, id],
                person::read_row,
            )
            .optional()?
            .ok_or("Person not found")?;
        let service = person
            .military_service
            .as_ref()
            .ok_or("Person has no military service")?;
        if service.country_id != country {
            return Err("Person belongs to another country".into());
        }
        let current: Option<String> = connection
            .query_row(
                "SELECT billet_id FROM personnel_assignment WHERE campaign_id=?1 AND person_id=?2",
                params![campaign, id],
                |r| r.get(0),
            )
            .optional()?;
        let stale = expected
            .and_then(|rows| rows.iter().find(|s| &s.person_id == id))
            .is_some_and(|s| s.expected_billet_id != current);
        let same: bool = connection.query_row("WITH RECURSIVE tree(id) AS (SELECT id FROM formation WHERE id=?1 AND campaign_id=?2 UNION ALL SELECT f.id FROM formation f JOIN tree t ON f.parent_id=t.id WHERE f.campaign_id=?2) SELECT EXISTS(SELECT 1 FROM formation_billet b JOIN tree t ON b.formation_id=t.id WHERE b.id=?3)",params![battalion,campaign,current],|r|r.get(0))?;
        let mut row = TransferOutcome {
            person_id: id.clone(),
            name: person.name.clone(),
            expected_billet_id: current,
            destination_billet_id: None,
            reason: None,
        };
        row.reason = rejection(
            stale,
            &service.career_track,
            service.separation_reason.is_some(),
            &person.health_status,
            same,
        );
        if row.reason.is_none()
            && !tx
                .certificate_qualifications()
                .has_completed_certificate(&person, "basic_training")?
        {
            row.reason = Some("Completed Basic Training certificate required".into());
        }
        if row.reason.is_none() {
            let vacancy =
                vacancies::read_for_transfer(connection, campaign, &country, id, true, &reserved)?
                    .into_iter()
                    .find(|v| v.id == battalion);
            match vacancy {
                Some(v) => {
                    reserved.insert(v.billet_id.clone());
                    row.destination_billet_id = Some(v.billet_id);
                }
                None => {
                    row.reason = Some("No compatible vacancy (capacity or qualifications)".into())
                }
            }
        }
        outcomes.push(row);
    }
    Ok(outcomes)
}
fn rejection(
    stale: bool,
    career: &str,
    separated: bool,
    health: &str,
    same: bool,
) -> Option<String> {
    if stale {
        return Some("Assignment changed since preview".into());
    }
    if career != "enlisted" {
        return Some("Only enlisted personnel can be transferred here".into());
    }
    if separated || health != "healthy" {
        return Some("Person is unavailable".into());
    }
    if same {
        return Some("Already in this battalion".into());
    }
    None
}

#[cfg(test)]
mod tests;
