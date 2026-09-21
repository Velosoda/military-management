//! Explicit development fixture. Creates a new save only; not recruitment gameplay.
use crate::{
    campaign::CampaignRecord,
    campaign_save,
    country::CountryRecord,
    person::{MilitaryServiceRecord, PersonRecord},
    Database, PersistenceResult,
};
use std::path::Path;
pub fn create(directory: &Path, file: &str) -> PersistenceResult<()> {
    create_named(directory, file, "Personnel development fixture")
}

pub(super) fn create_named(directory: &Path, file: &str, name: &str) -> PersistenceResult<()> {
    campaign_save::create(
        directory,
        file,
        &CampaignRecord {
            id: "personnel-fixture".into(),
            name: name.into(),
            seed: 42,
            game_time_minutes: 18408960,
            schema_version: campaign_save::schema_version(),
            simulation_version: "simulation-v1".into(),
            status: "active".into(),
        },
    )?;
    let db = Database::open(&directory.join(file))?;
    db.transaction(|tx| {
        for (id, controller, name) in [
            ("home", "player", "Home country"),
            ("foreign", "ai", "Foreign country"),
        ] {
            tx.insert_country(&CountryRecord {
                id: id.into(),
                campaign_id: "personnel-fixture".into(),
                name: name.into(),
                controller: controller.into(),
                government_id: None,
                procurement_balance_minor: 0,
            })?;
        }
        for i in 0..61 {
            let foreign = i == 60;
            let status = match i % 6 {
                0 => "available",
                1 => "wounded",
                2 => "recovering",
                3 => "retired",
                4 => "discharged",
                _ => "killed",
            };
            tx.insert_person(&PersonRecord {
                id: format!("person-{i:03}"),
                campaign_id: "personnel-fixture".into(),
                citizenship_country_id: "home".into(),
                name: fixture_name(i as usize),
                birth_day: 4000 + i,
                health_status: match status {
                    "available" => "healthy",
                    "killed" => "dead",
                    "retired" | "discharged" => "unknown",
                    other => other,
                }
                .into(),
                military_service: Some(MilitaryServiceRecord {
                    country_id: if foreign { "foreign" } else { "home" }.into(),
                    rank_id: "private".into(),
                    career_track: if i % 2 == 0 { "enlisted" } else { "officer" }.into(),
                    training_stage: "qualified".into(),
                    joined_at: 18400000,
                    separation_reason: matches!(status, "retired" | "discharged")
                        .then(|| status.into()),
                }),
                wound_severity: if status == "wounded" || status == "recovering" {
                    Some("major".into())
                } else {
                    None
                },
                marksmanship: i % 101,
                fieldcraft: i % 101,
                fitness: i % 101,
                discipline: i % 101,
                technical: i % 101,
                leadership: i % 101,
                experience: i * 10,
                created_at: 18400000,
                updated_at: 18408960,
                death_at: (status == "killed" && i != 11).then_some(18407520),
            })?;
        }
        Ok(())
    })
}

fn fixture_name(index: usize) -> String {
    const GIVEN: [&str; 16] = [
        "James",
        "Olivia",
        "Noah",
        "Amelia",
        "Ethan",
        "Sophia",
        "Daniel",
        "Charlotte",
        "Benjamin",
        "Isabella",
        "Samuel",
        "Maya",
        "Gabriel",
        "Grace",
        "Nathan",
        "Elena",
    ];
    const FAMILY: [&str; 4] = ["Carter", "Bennett", "Sullivan", "Foster"];
    format!(
        "{} {}",
        GIVEN[index % GIVEN.len()],
        FAMILY[index / GIVEN.len()]
    )
}
