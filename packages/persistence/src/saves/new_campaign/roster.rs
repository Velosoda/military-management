use crate::{
    campaign::CampaignRecord,
    person::{MilitaryServiceRecord, PersonRecord},
    PersistenceResult,
};

pub(super) fn soldier(campaign: &CampaignRecord, index: usize) -> PersonRecord {
    let (career, rank) = match index % 5 {
        1 => ("officer", "second_lieutenant"),
        _ => ("enlisted", "private"),
    };
    let now = campaign.game_time_minutes;
    PersonRecord {
        id: format!("person-{index:03}"),
        campaign_id: campaign.id.clone(),
        citizenship_country_id: "home".into(),
        name: name(index),
        birth_day: now.div_euclid(1440) - 7305 - index as i64,
        health_status: "healthy".into(),
        wound_severity: None,
        death_at: None,
        marksmanship: 50,
        fieldcraft: 45,
        fitness: 75,
        discipline: 50,
        technical: 30,
        leadership: 40 + index as i64 % 21,
        experience: 0,
        created_at: now,
        updated_at: now,
        military_service: Some(MilitaryServiceRecord {
            country_id: "home".into(),
            rank_id: rank.into(),
            career_track: career.into(),
            training_stage: "qualified".into(),
            joined_at: now,
            separation_reason: None,
        }),
    }
}

pub(super) fn recruit(campaign: &CampaignRecord, index: usize) -> PersistenceResult<PersonRecord> {
    const NAMES: [&str; 9] = [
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
    let mut person = soldier(campaign, 0);
    person.id = format!("fixture-recruit-{index}");
    person.name = NAMES
        .get(index)
        .ok_or("Starting recruit roster does not match training template")?
        .to_string();
    person.birth_day = campaign.game_time_minutes.div_euclid(1440) - 6575 - index as i64 * 30;
    person.marksmanship = 4;
    person.fieldcraft = 3;
    person.fitness = 20;
    person.discipline = 2;
    person.technical = 0;
    person.leadership = 10 + index as i64;
    person
        .military_service
        .as_mut()
        .ok_or("Starting recruit requires military service")?
        .training_stage = "recruit".into();
    Ok(person)
}

fn name(index: usize) -> String {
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
    const FAMILY: [&str; 7] = [
        "Carter", "Bennett", "Sullivan", "Foster", "Hayes", "Brooks", "Rivera",
    ];
    format!(
        "{} {}",
        GIVEN[index % GIVEN.len()],
        FAMILY[index / GIVEN.len()]
    )
}
