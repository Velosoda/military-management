//! Loadable UI fixture using real catalog creation and recruit assignment rules.
use crate::{
    formation::{
        assignment::{AssignPerson, AssignmentQualifications, CommandCategory},
        CreateFormationTree,
    },
    person::PersonRecord,
    Database, PersistenceResult,
};
use std::path::Path;

// No certificates or command eligibility are invented for this fixture.
struct UnavailableQualifications;
impl AssignmentQualifications for UnavailableQualifications {
    fn has_completed_certificate(&self, _: &PersonRecord, _: &str) -> PersistenceResult<bool> {
        Ok(false)
    }
    fn eligible_command_rank(
        &self,
        _: &PersonRecord,
        _: CommandCategory,
    ) -> PersistenceResult<bool> {
        Ok(false)
    }
}

pub fn create(directory: &Path, file: &str) -> PersistenceResult<()> {
    super::personnel::create_named(directory, file, "Military organization fixture")?;
    populate(&directory.join(file))
}

fn populate(path: &Path) -> PersistenceResult<()> {
    let db = Database::open(path)?;
    let campaign = db.campaign()?.ok_or("Fixture campaign missing")?;
    let recruit = db
        .person(&campaign.id, "person-000")?
        .ok_or("Fixture person missing")?;
    db.transaction(|tx| {
        tx.create_formation_tree(&CreateFormationTree {
            campaign_id: campaign.id.clone(),
            country_id: "home".into(),
            root_id: "fixture-battalion".into(),
            name: "1st Infantry Battalion".into(),
            template_id: "infantry-rifle-battalion".into(),
            revision: 1,
        })?;
        let training = tx.create_formation_tree(&CreateFormationTree {
            campaign_id: campaign.id.clone(),
            country_id: "home".into(),
            root_id: "fixture-recruits".into(),
            name: "1st Recruit Squad".into(),
            template_id: "infantry-recruit-squad".into(),
            revision: 1,
        })?;
        let names = [
            "Jordan Hayes",
            "Taylor Brooks",
            "Casey Rivera",
            "Morgan Chen",
            "Jamie Patel",
            "Riley Davis",
            "Avery Williams",
            "Cameron Reed",
            "Drew Nguyen",
        ];
        for (index, billet) in training.billets.iter().enumerate() {
            let mut person = recruit.clone();
            person.id = format!("fixture-recruit-{index}");
            person.name = names[index].into();
            person.birth_day = 6700 + index as i64 * 30;
            person.marksmanship = 4;
            person.fieldcraft = 3;
            person.fitness = 20;
            person.discipline = 2;
            person.technical = 0;
            person.leadership = 10 + index as i64;
            let service = person
                .military_service
                .as_mut()
                .ok_or("Fixture service missing")?;
            service.rank_id = "private".into();
            service.training_stage = "recruit".into();
            tx.insert_person(&person)?;
            tx.assign_person(
                &AssignPerson {
                    campaign_id: campaign.id.clone(),
                    country_id: "home".into(),
                    person_id: person.id,
                    expected_billet_id: None,
                    billet_id: Some(billet.id.clone()),
                    reason: "Development fixture recruit assignment".into(),
                },
                &UnavailableQualifications,
            )?;
        }
        Ok(())
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn loadable_organization_has_real_hierarchy_and_assigned_recruits_without_certificates() {
        let directory = tempfile::tempdir().unwrap();
        let file = "campaign-military-fixture.sqlite";
        create(directory.path(), file).unwrap();
        let data =
            crate::military::read(directory.path(), file, "personnel-fixture", "simulation-v1")
                .unwrap();
        let names: std::collections::BTreeSet<_> =
            data.people.iter().map(|person| &person.name).collect();
        assert_eq!(names.len(), data.people.len());
        assert!(
            names
                .iter()
                .all(|name| !name.contains("Alex Morgan")
                    && !name.chars().any(|c| c.is_ascii_digit()))
        );
        for kind in ["battalion", "company", "platoon", "squad", "team"] {
            assert!(data.formations.iter().any(|f| f.kind == kind));
        }
        let recruits = data
            .formations
            .iter()
            .find(|f| f.id == "fixture-recruits")
            .unwrap();
        assert_eq!(
            (recruits.assigned, recruits.slots, recruits.vacancies),
            (9, Some(9), Some(0))
        );
        assert_eq!(
            data.people
                .iter()
                .filter(|p| p.formation_id.as_deref() == Some("fixture-recruits"))
                .count(),
            9
        );
        assert!(data.people.iter().any(|p| p.formation_id.is_none()));
        let battalion = data
            .formations
            .iter()
            .find(|f| f.id == "fixture-battalion")
            .unwrap();
        assert_eq!(battalion.assigned, 0);
        assert!(create(directory.path(), file).is_err());
        assert_eq!(
            crate::military::read(directory.path(), file, "personnel-fixture", "simulation-v1")
                .unwrap()
                .people
                .len(),
            data.people.len()
        );
    }
}
