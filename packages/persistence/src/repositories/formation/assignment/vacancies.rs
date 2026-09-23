use super::{current, policy::EligibilityRejection, validate_assignment_eligibility, AssignPerson};
use crate::{
    formation::{read_country, templates::BilletSpecification, FormationKind, FormationRecord},
    person,
    training::CertificateQualifications,
    PersistenceResult, TransactionContext,
};
use rusqlite::{params, Connection, OptionalExtension};
use serde::Serialize;
use std::collections::{BTreeMap, BTreeSet};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BattalionVacancy {
    pub id: String,
    pub name: String,
    pub vacancies: u32,
    #[serde(skip)]
    pub(crate) billet_id: String,
    #[serde(skip)]
    pub(crate) team_name: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BattalionAssignment {
    pub battalion_name: String,
    pub team_name: String,
}

pub(crate) fn read(
    connection: &Connection,
    campaign: &str,
    country: &str,
    person_id: &str,
) -> PersistenceResult<Vec<BattalionVacancy>> {
    read_for_transfer(
        connection,
        campaign,
        country,
        person_id,
        false,
        &BTreeSet::new(),
    )
}

pub(crate) fn read_for_transfer(
    connection: &Connection,
    campaign: &str,
    country: &str,
    person_id: &str,
    allow_assigned: bool,
    reserved: &BTreeSet<String>,
) -> PersistenceResult<Vec<BattalionVacancy>> {
    let person = connection
        .query_row(
            &format!(
                "SELECT {} FROM person_search WHERE campaign_id=?1 AND id=?2",
                person::COLUMNS
            ),
            params![campaign, person_id],
            person::read_row,
        )
        .optional()?
        .ok_or("Person not found in campaign")?;
    if person
        .military_service
        .as_ref()
        .map(|s| s.country_id.as_str())
        != Some(country)
    {
        return Err("Person does not serve the selected country".into());
    }
    if !allow_assigned && current(connection, campaign, person_id)?.is_some() {
        return Err("Person is already assigned; refresh Military Organization".into());
    }
    let formations: BTreeMap<_, _> = read_country(connection, campaign, country)?
        .into_iter()
        .map(|f| (f.id.clone(), f))
        .collect();
    let evidence = CertificateQualifications { connection };
    let mut query = connection.prepare("SELECT b.id,b.formation_id,b.specification FROM formation_billet b JOIN formation f ON f.id=b.formation_id AND f.campaign_id=b.campaign_id WHERE b.campaign_id=?1 AND f.country_id=?2 AND f.kind='team' AND NOT EXISTS(SELECT 1 FROM personnel_assignment a WHERE a.billet_id=b.id) ORDER BY b.id COLLATE BINARY")?;
    let billets = query.query_map(params![campaign, country], |row| {
        Ok((
            row.get::<_, String>(0)?,
            row.get::<_, String>(1)?,
            row.get::<_, String>(2)?,
        ))
    })?;
    let mut choices: BTreeMap<String, BattalionVacancy> = BTreeMap::new();
    for billet in billets {
        let (id, team_id, definition) = billet?;
        if reserved.contains(&id) {
            continue;
        }
        let team = formations.get(&team_id).ok_or("Team hierarchy changed")?;
        let specification: BilletSpecification = serde_json::from_str(&definition)?;
        match validate_assignment_eligibility(&person, team, &specification, &evidence) {
            Ok(()) => {}
            Err(error) if error.downcast_ref::<EligibilityRejection>().is_some() => continue,
            Err(error) => return Err(error),
        }
        let Some(battalion) = battalion(team, &formations)? else {
            continue;
        };
        let choice = choices
            .entry(battalion.id.clone())
            .or_insert_with(|| BattalionVacancy {
                id: battalion.id.clone(),
                name: battalion.name.clone(),
                vacancies: 0,
                billet_id: id,
                team_name: team.name.clone(),
            });
        choice.vacancies += 1;
    }
    Ok(choices.into_values().collect())
}

fn battalion<'a>(
    team: &'a FormationRecord,
    formations: &'a BTreeMap<String, FormationRecord>,
) -> PersistenceResult<Option<&'a FormationRecord>> {
    let mut node = team;
    let mut seen = BTreeSet::new();
    loop {
        if !seen.insert(&node.id) {
            return Err("Formation hierarchy contains a cycle".into());
        }
        if node.kind == FormationKind::Battalion {
            return Ok(Some(node));
        }
        let Some(parent) = &node.parent_id else {
            return Ok(None);
        };
        node = formations.get(parent).ok_or("Formation parent not found")?;
    }
}

impl TransactionContext<'_> {
    pub fn assign_to_battalion(
        &self,
        campaign: &str,
        country: &str,
        person: &str,
        battalion: &str,
    ) -> PersistenceResult<BattalionAssignment> {
        let vacancy = read(self.connection(), campaign, country, person)?
            .into_iter()
            .find(|choice| choice.id == battalion)
            .ok_or(
                "No eligible team vacancy remains in that battalion; refresh and choose again",
            )?;
        self.assign_person(
            &AssignPerson {
                campaign_id: campaign.into(),
                country_id: country.into(),
                person_id: person.into(),
                expected_billet_id: None,
                billet_id: Some(vacancy.billet_id),
                reason: format!("Assigned to a vacancy in {}", vacancy.name),
            },
            &self.certificate_qualifications(),
        )?;
        Ok(BattalionAssignment {
            battalion_name: vacancy.name,
            team_name: vacancy.team_name,
        })
    }
}
