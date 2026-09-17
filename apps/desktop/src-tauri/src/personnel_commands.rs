use crate::campaign_commands::CampaignSaveDirectory;
use military_management_persistence::{
    person::{PersonFilter, PersonRecord, PersonSearch},
    personnel,
};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
#[derive(Debug, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase", deny_unknown_fields)]
pub enum FilterDto {
    In {
        field: String,
        values: Vec<String>,
    },
    Range {
        field: String,
        min: Option<i64>,
        max: Option<i64>,
    },
    NameContains {
        value: String,
    },
    NoActiveWound,
}
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct RequestDto {
    file_name: String,
    campaign_id: String,
    simulation_version: String,
    filters: Vec<FilterDto>,
    sort: String,
    descending: bool,
    page: u32,
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PersonDto {
    id: String,
    campaign_id: String,
    citizenship_country_id: String,
    name: String,
    birth_day: i64,
    health_status: String,
    military_service: Option<MilitaryServiceDto>,
    wound_severity: Option<String>,
    attributes: BTreeMap<String, i64>,
    experience: i64,
    created_at: i64,
    updated_at: i64,
    death_at: Option<i64>,
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MilitaryServiceDto {
    country_id: String,
    rank_id: String,
    career_track: String,
    training_stage: String,
    joined_at: i64,
    separation_reason: Option<String>,
}
impl From<PersonRecord> for PersonDto {
    fn from(p: PersonRecord) -> Self {
        Self {
            id: p.id,
            campaign_id: p.campaign_id,
            citizenship_country_id: p.citizenship_country_id,
            name: p.name,
            birth_day: p.birth_day,
            health_status: p.health_status,
            military_service: p.military_service.map(|s| MilitaryServiceDto {
                country_id: s.country_id,
                rank_id: s.rank_id,
                career_track: s.career_track,
                training_stage: s.training_stage,
                joined_at: s.joined_at,
                separation_reason: s.separation_reason,
            }),
            wound_severity: p.wound_severity,
            experience: p.experience,
            created_at: p.created_at,
            updated_at: p.updated_at,
            death_at: p.death_at,
            attributes: [
                ("marksmanship", p.marksmanship),
                ("fieldcraft", p.fieldcraft),
                ("fitness", p.fitness),
                ("discipline", p.discipline),
                ("technical", p.technical),
                ("leadership", p.leadership),
            ]
            .into_iter()
            .map(|(k, v)| (k.into(), v))
            .collect(),
        }
    }
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PageDto {
    people: Vec<PersonDto>,
    has_more: bool,
    game_time_minutes: i64,
    country_names: BTreeMap<String, String>,
}
#[tauri::command]
pub async fn search_personnel(
    directory: tauri::State<'_, CampaignSaveDirectory>,
    request: RequestDto,
) -> Result<PageDto, String> {
    let path = directory.0.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let filters = request
            .filters
            .into_iter()
            .map(|f| match f {
                FilterDto::In { field, values } => PersonFilter::In { field, values },
                FilterDto::Range { field, min, max } => PersonFilter::Range { field, min, max },
                FilterDto::NameContains { value } => PersonFilter::NameContains(value),
                FilterDto::NoActiveWound => PersonFilter::NoActiveWound,
            })
            .collect();
        let found = personnel::read(
            &path,
            &request.file_name,
            &request.campaign_id,
            &request.simulation_version,
            PersonSearch {
                filters,
                limit: 25,
                after_id: None,
            },
            &request.sort,
            request.descending,
            request.page,
        )
        .map_err(|e| e.to_string())?;
        Ok(PageDto {
            people: found.people.into_iter().map(Into::into).collect(),
            has_more: found.has_more,
            game_time_minutes: found.game_time_minutes,
            country_names: found.country_names,
        })
    })
    .await
    .map_err(|e| format!("Personnel read failed: {e}"))?
}
