//! Loadable fixture using the same automatic placement as New Campaign.
use crate::{
    campaign::CampaignRecord,
    campaign_save,
    new_campaign::{self, StartingAssignments},
    PersistenceResult,
};
use std::path::Path;

pub fn create(directory: &Path, file: &str) -> PersistenceResult<()> {
    create_with_assignments(directory, file, StartingAssignments::FillVacancies)
}

#[cfg(test)]
pub(crate) fn create_unassigned(directory: &Path, file: &str) -> PersistenceResult<()> {
    create_with_assignments(directory, file, StartingAssignments::AwaitingAssignment)
}

fn create_with_assignments(
    directory: &Path,
    file: &str,
    assignments: StartingAssignments,
) -> PersistenceResult<()> {
    let campaign = CampaignRecord {
        id: "personnel-fixture".into(),
        name: "Military organization fixture".into(),
        seed: 42,
        game_time_minutes: 18408960,
        schema_version: campaign_save::schema_version(),
        simulation_version: "simulation-v1".into(),
        status: "active".into(),
    };
    campaign_save::create_initialized(directory, file, &campaign, |tx| {
        new_campaign::populate(tx, &campaign, assignments)
    })?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::Database;
    #[test]
    fn loadable_organization_places_enlisted_soldiers_and_leaves_officers_unassigned() {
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
        assert_eq!(data.people.len(), 109);
        assert_eq!(
            data.people
                .iter()
                .filter(|p| p.formation_id.is_none())
                .count(),
            20
        );
        let db = Database::open(&directory.path().join(file)).unwrap();
        let mut officers = 0;
        for index in 0..100 {
            let id = format!("person-{index:03}");
            let person = db.person("personnel-fixture", &id).unwrap().unwrap();
            assert_eq!(person.health_status, "healthy");
            let service = person.military_service.unwrap();
            assert!(service.separation_reason.is_none());
            assert_eq!(
                db.earned_certificates("personnel-fixture", &id)
                    .unwrap()
                    .len(),
                1
            );
            if service.career_track == "officer" {
                officers += 1;
                assert_eq!(service.rank_id, "second_lieutenant");
                assert!(crate::military::assignment::choices(
                    directory.path(),
                    file,
                    "personnel-fixture",
                    "simulation-v1",
                    &id
                )
                .unwrap()
                .is_empty());
            }
        }
        assert_eq!(officers, 20);
        assert_eq!(
            db.earned_certificates("personnel-fixture", "person-000")
                .unwrap()[0]
                .course_id,
            "basic_training"
        );
        assert!(db
            .earned_certificates("personnel-fixture", "fixture-recruit-0")
            .unwrap()
            .is_empty());
        let battalion = data
            .formations
            .iter()
            .find(|f| f.id == "fixture-battalion")
            .unwrap();
        assert_eq!(battalion.assigned, 80);
        assert!(data
            .people
            .iter()
            .filter(|p| p.career == "enlisted")
            .all(|p| p.formation_id.is_some()));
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
