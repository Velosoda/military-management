use crate::{campaign_files, country, formation::summary, PersistenceResult};
pub mod assignment;
use rusqlite::{params, Connection, OpenFlags};
use serde::Serialize;
use std::{path::Path, time::Duration};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Organization {
    pub country_name: Option<String>,
    pub formations: Vec<FormationRow>,
    pub people: Vec<PersonRow>,
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FormationRow {
    pub id: String,
    pub parent_id: Option<String>,
    pub name: String,
    pub kind: String,
    pub leader_id: Option<String>,
    pub assigned: u64,
    pub slots: Option<u64>,
    pub vacancies: Option<u64>,
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PersonRow {
    pub id: String,
    pub name: String,
    pub rank: String,
    pub career: String,
    pub age: i64,
    pub status: String,
    pub leadership: i64,
    pub formation_id: Option<String>,
    pub role: Option<String>,
}

/// Read current service only, scoped to the player country in the selected save.
pub fn read(
    directory: &Path,
    file: &str,
    campaign_id: &str,
    simulation: &str,
) -> PersistenceResult<Organization> {
    let path = campaign_files::path(directory, file)?;
    let mut connection = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    connection.busy_timeout(Duration::from_secs(5))?;
    let snapshot = connection.transaction()?;
    let campaign = campaign_files::compatible(&snapshot, simulation)?;
    if campaign.id != campaign_id {
        return Err("Selected campaign changed; reload it".into());
    }
    let countries = country::read(&snapshot, campaign_id)?;
    let Some(player) = countries.iter().find(|c| c.controller == "player") else {
        return Ok(Organization {
            country_name: None,
            formations: vec![],
            people: vec![],
        });
    };
    let formations = summary::summarize(&snapshot, campaign_id, &player.id)?
        .into_iter()
        .map(|s| FormationRow {
            id: s.formation.id,
            parent_id: s.formation.parent_id,
            name: s.formation.name,
            kind: s.formation.kind.as_str().into(),
            leader_id: s.formation.leader_id,
            assigned: s.total.assigned,
            slots: s.total.slots,
            vacancies: s.total.vacancies,
        })
        .collect();
    let mut query=snapshot.prepare("SELECT p.id,p.name,s.rank_id,b.formation_id,json_extract(b.specification,'$.role'),
      s.career_track, p.birth_day,
      CASE p.health_status WHEN 'healthy' THEN 'available' ELSE p.health_status END, p.leadership
      FROM person p JOIN military_service s ON s.person_id=p.id AND s.campaign_id=p.campaign_id
      LEFT JOIN personnel_assignment a ON a.person_id=p.id AND a.campaign_id=p.campaign_id
      LEFT JOIN formation_billet b ON b.id=a.billet_id AND b.campaign_id=a.campaign_id
      WHERE p.campaign_id=?1 AND s.country_id=?2 AND s.separation_reason IS NULL AND p.health_status!='dead'
      ORDER BY p.name COLLATE NOCASE,p.id")?;
    let people = query
        .query_map(params![campaign_id, player.id], |r| {
            Ok(PersonRow {
                id: r.get(0)?,
                name: r.get(1)?,
                rank: r.get(2)?,
                formation_id: r.get(3)?,
                role: r.get(4)?,
                career: r.get(5)?,
                age: crate::person::search::age_on_day(
                    r.get(6)?,
                    campaign.game_time_minutes.div_euclid(1440),
                ),
                status: r.get(7)?,
                leadership: r.get(8)?,
            })
        })?
        .collect::<rusqlite::Result<_>>()?;
    Ok(Organization {
        country_name: Some(player.name.clone()),
        formations,
        people,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{development_personnel, Database};
    #[test]
    fn organization_reads_only_current_player_service_and_never_changes_the_save() {
        let dir = tempfile::tempdir().unwrap();
        let file = "campaign-military.sqlite";
        development_personnel::create(dir.path(), file).unwrap();
        let db = Database::open(&dir.path().join(file)).unwrap();
        let campaign = db.campaign().unwrap().unwrap();
        let player = db
            .countries(&campaign.id)
            .unwrap()
            .into_iter()
            .find(|country| country.controller == "player")
            .unwrap();
        db.create_formation_tree(&crate::formation::CreateFormationTree {
            campaign_id: campaign.id.clone(),
            country_id: player.id.clone(),
            root_id: "company".into(),
            name: "Alpha Company".into(),
            template_id: "infantry-rifle-company".into(),
            revision: 1,
        })
        .unwrap();
        let before = db.search_people(&campaign.id, &Default::default()).unwrap();
        let result = read(dir.path(), file, &campaign.id, &campaign.simulation_version).unwrap();
        assert_eq!(result.country_name.as_deref(), Some(player.name.as_str()));
        let company = result
            .formations
            .iter()
            .find(|f| f.id == "company")
            .unwrap();
        assert_eq!(company.name, "Alpha Company");
        assert_eq!(company.slots, Some(85));
        assert_eq!(company.vacancies, Some(85));
        assert_eq!(company.assigned, 0);
        assert!(result
            .formations
            .iter()
            .any(|f| f.parent_id.as_deref() == Some("company")));
        assert!(!result.people.is_empty());
        let first = result
            .people
            .iter()
            .find(|person| person.id == "person-000")
            .unwrap();
        assert_eq!(first.age, 24);
        assert_eq!(first.status, "available");
        for row in result.people {
            let person = db.person(&campaign.id, &row.id).unwrap().unwrap();
            assert_ne!(person.health_status, "dead");
            assert_eq!(row.leadership, person.leadership);
            let service = person.military_service.unwrap();
            assert_eq!(row.career, service.career_track);
            assert_eq!(service.country_id, player.id);
            assert!(service.separation_reason.is_none());
            assert!(row.formation_id.is_none());
        }
        assert_eq!(
            db.search_people(&campaign.id, &Default::default()).unwrap(),
            before
        );
        assert!(read(dir.path(), file, "wrong", &campaign.simulation_version).is_err());
        assert!(read(
            dir.path(),
            "../outside.sqlite",
            &campaign.id,
            &campaign.simulation_version
        )
        .is_err());
        assert!(read(
            dir.path(),
            "missing.sqlite",
            &campaign.id,
            &campaign.simulation_version
        )
        .is_err());
        assert!(!dir.path().join("missing.sqlite").exists());
    }
}
