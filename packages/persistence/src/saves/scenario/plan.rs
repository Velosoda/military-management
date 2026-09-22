use crate::{person::PersonRecord, PersistenceResult};
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CountrySetup {
    pub id: String,
    pub name: String,
    pub controller: String,
    pub battalions: usize,
    pub enlisted: usize,
    pub officers: usize,
    pub recruits: usize,
    pub procurement_balance_minor: String,
}
#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Configuration {
    pub countries: Vec<CountrySetup>,
}
#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct StartingPerson {
    pub person: PersonRecord,
    pub purpose: String,
    pub certificates: Vec<String>,
}
#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ScenarioPlan {
    pub scenario_id: String,
    pub version: u32,
    pub seed: String,
    pub campaign_id: String,
    pub game_time_minutes: i64,
    pub config: Configuration,
    pub supported_systems: Vec<String>,
    pub unsupported_systems: Vec<String>,
    pub people: Vec<StartingPerson>,
}

pub(super) const SUPPORTED: &[&str] = &[
    "countries",
    "regions",
    "sectors",
    "personnel",
    "formations",
    "certificates",
    "assignment-history",
];
pub(super) const UNSUPPORTED: &[&str] = &[
    "operational-cells",
    "formation-locations",
    "governments",
    "diplomacy",
    "equipment",
    "supplies",
    "operations",
    "combat",
    "ai-actions",
];

impl ScenarioPlan {
    pub(super) fn validate(&self) -> PersistenceResult<u64> {
        if self.scenario_id != "peaceful-small-army"
            || self.version != 1
            || self.campaign_id != "scenario:peaceful-small-army"
            || self.game_time_minutes != 18_408_960
        {
            return Err("Unsupported scenario definition/version/calendar".into());
        }
        let seed: u64 = self.seed.parse()?;
        if seed.to_string() != self.seed
            || self.supported_systems != SUPPORTED
            || self.unsupported_systems != UNSUPPORTED
        {
            return Err("Noncanonical seed or unsupported scenario capabilities".into());
        }
        if !(1..=8).contains(&self.config.countries.len()) || self.people.len() > 5000 {
            return Err("Scenario exceeds country/person limits".into());
        }
        let mut countries = BTreeSet::new();
        for country in &self.config.countries {
            country.validate()?;
            if !countries.insert(&country.id) {
                return Err("Duplicate scenario country".into());
            }
            self.validate_roster(country)?;
        }
        if self
            .config
            .countries
            .iter()
            .filter(|c| c.controller == "player")
            .count()
            != 1
        {
            return Err("Exactly one player country is required".into());
        }
        let mut ids = BTreeSet::new();
        for entry in &self.people {
            let person = &entry.person;
            let service = person
                .military_service
                .as_ref()
                .ok_or("Starting person has no military service")?;
            if !ids.insert(&person.id)
                || person.campaign_id != self.campaign_id
                || !countries.contains(&service.country_id)
                || person.citizenship_country_id != service.country_id
            {
                return Err("Invalid scenario identity/country reference".into());
            }
            if person.health_status != "healthy"
                || service.separation_reason.is_some()
                || person.death_at.is_some()
                || person.wound_severity.is_some()
                || person.updated_at > self.game_time_minutes
            {
                return Err(
                    "Starting personnel must be healthy current service with valid dates".into(),
                );
            }
            match entry.purpose.as_str() {
                "training"
                    if service.career_track == "enlisted"
                        && service.training_stage == "recruit"
                        && entry.certificates.is_empty() => {}
                "operational"
                    if service.training_stage == "qualified"
                        && entry.certificates == ["basic_training"] => {}
                _ => return Err("Invalid scenario placement or certificate declaration".into()),
            }
        }
        Ok(seed)
    }

    fn validate_roster(&self, country: &CountrySetup) -> PersistenceResult<()> {
        let mut counts = [0usize; 3];
        for entry in self.people.iter().filter(|e| {
            e.person
                .military_service
                .as_ref()
                .map(|s| s.country_id.as_str())
                == Some(country.id.as_str())
        }) {
            let service = entry
                .person
                .military_service
                .as_ref()
                .ok_or("Missing service")?;
            let index = match (entry.purpose.as_str(), service.career_track.as_str()) {
                ("training", "enlisted") => 2,
                ("operational", "enlisted") => 0,
                ("operational", "officer") => 1,
                _ => return Err("Invalid scenario career/purpose".into()),
            };
            counts[index] += 1;
        }
        if counts != [country.enlisted, country.officers, country.recruits] {
            return Err("Scenario roster does not match country configuration".into());
        }
        Ok(())
    }
}

impl CountrySetup {
    fn validate(&self) -> PersistenceResult<()> {
        let id = self.id.as_bytes();
        if id.is_empty()
            || id.len() > 32
            || !id[0].is_ascii_lowercase()
            || !id
                .iter()
                .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || *b == b'-')
        {
            return Err("Invalid scenario country identifier".into());
        }
        if self.battalions > 10
            || [self.enlisted, self.officers, self.recruits]
                .into_iter()
                .any(|n| n > 2000)
        {
            return Err("Invalid scenario country counts".into());
        }
        let balance: i64 = self.procurement_balance_minor.parse()?;
        if balance.to_string() != self.procurement_balance_minor {
            return Err("Invalid scenario balance".into());
        }
        Ok(())
    }
}
