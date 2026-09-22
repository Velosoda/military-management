use military_management_persistence::{
    campaign::CampaignRecord, campaign_files, campaign_save, new_campaign,
};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;

pub struct CampaignSaveDirectory(pub PathBuf);

#[derive(Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CampaignDto {
    id: String,
    name: String,
    seed: String,
    game_time_minutes: i64,
    schema_version: u32,
    simulation_version: String,
    status: String,
}

impl TryFrom<CampaignDto> for CampaignRecord {
    type Error = String;
    fn try_from(value: CampaignDto) -> Result<Self, Self::Error> {
        let seed: u64 = value
            .seed
            .parse()
            .map_err(|_| "Seed must be an unsigned 64-bit integer")?;
        if seed.to_string() != value.seed {
            return Err("Seed must use canonical unsigned decimal text".into());
        }
        Ok(Self {
            id: value.id,
            name: value.name,
            seed,
            game_time_minutes: value.game_time_minutes,
            schema_version: value.schema_version,
            simulation_version: value.simulation_version,
            status: value.status,
        })
    }
}

impl From<CampaignRecord> for CampaignDto {
    fn from(value: CampaignRecord) -> Self {
        Self {
            id: value.id,
            name: value.name,
            seed: value.seed.to_string(),
            game_time_minutes: value.game_time_minutes,
            schema_version: value.schema_version,
            simulation_version: value.simulation_version,
            status: value.status,
        }
    }
}

#[tauri::command]
pub fn campaign_schema_version() -> u32 {
    campaign_save::schema_version()
}

#[tauri::command]
pub async fn create_campaign_save(
    directory: tauri::State<'_, CampaignSaveDirectory>,
    file_name: String,
    campaign: CampaignDto,
) -> Result<CampaignDto, String> {
    let campaign = CampaignRecord::try_from(campaign)?;
    let path = directory.0.clone();
    tauri::async_runtime::spawn_blocking(move || {
        new_campaign::create(&path, &file_name, &campaign)
            .map(CampaignDto::from)
            .map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| format!("Campaign creation task failed: {error}"))?
}

#[derive(Serialize)]
#[serde(
    tag = "status",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum SaveEntryDto {
    Available {
        file_name: String,
        campaign: CampaignDto,
    },
    Unavailable {
        file_name: String,
        error: String,
    },
}

impl From<campaign_files::SaveEntry> for SaveEntryDto {
    fn from(entry: campaign_files::SaveEntry) -> Self {
        match entry.result {
            Ok(campaign) => Self::Available {
                file_name: entry.file_name,
                campaign: campaign.into(),
            },
            Err(error) => Self::Unavailable {
                file_name: entry.file_name,
                error,
            },
        }
    }
}

#[tauri::command]
pub async fn list_campaign_saves(
    directory: tauri::State<'_, CampaignSaveDirectory>,
    simulation_version: String,
) -> Result<Vec<SaveEntryDto>, String> {
    let path = directory.0.clone();
    tauri::async_runtime::spawn_blocking(move || {
        campaign_files::list(&path, &simulation_version)
            .map(|entries| entries.into_iter().map(SaveEntryDto::from).collect())
            .map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| error.to_string())?
}

#[tauri::command]
pub async fn load_campaign_save(
    directory: tauri::State<'_, CampaignSaveDirectory>,
    file_name: String,
    simulation_version: String,
) -> Result<CampaignDto, String> {
    let path = directory.0.clone();
    tauri::async_runtime::spawn_blocking(move || {
        campaign_files::load(&path, &file_name, &simulation_version)
            .map(CampaignDto::from)
            .map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| error.to_string())?
}

#[tauri::command]
pub async fn save_current_campaign(
    directory: tauri::State<'_, CampaignSaveDirectory>,
    file_name: String,
    campaign_id: String,
    simulation_version: String,
) -> Result<CampaignDto, String> {
    let path = directory.0.clone();
    tauri::async_runtime::spawn_blocking(move || {
        campaign_files::save(&path, &file_name, &campaign_id, &simulation_version)
            .map(CampaignDto::from)
            .map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| error.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn world_01_t03_listing_json_distinguishes_metadata_from_per_file_errors() {
        let available = SaveEntryDto::from(campaign_files::SaveEntry {
            file_name: "campaign-one.sqlite".into(),
            result: Ok(CampaignRecord::try_from(dto("18446744073709551615")).unwrap()),
        });
        let json = serde_json::to_value(available).unwrap();
        assert_eq!(json["status"], "available");
        assert_eq!(json["fileName"], "campaign-one.sqlite");
        assert_eq!(json["campaign"]["seed"], "18446744073709551615");
        assert!(json.get("error").is_none());
        let unavailable = SaveEntryDto::from(campaign_files::SaveEntry {
            file_name: "campaign-bad.sqlite".into(),
            result: Err("Unsupported save".into()),
        });
        assert_eq!(
            serde_json::to_value(unavailable).unwrap(),
            serde_json::json!({
                "status": "unavailable", "fileName": "campaign-bad.sqlite", "error": "Unsupported save"
            })
        );
    }
    fn dto(seed: &str) -> CampaignDto {
        CampaignDto {
            id: "id".into(),
            name: "New Campaign".into(),
            seed: seed.into(),
            game_time_minutes: 18_408_960,
            schema_version: campaign_schema_version(),
            simulation_version: "simulation-v1".into(),
            status: "active".into(),
        }
    }
    #[test]
    fn world_01_t02_transport_preserves_seed_precision() {
        for seed in ["0", "18446744073709551615"] {
            let record = CampaignRecord::try_from(dto(seed)).unwrap();
            assert_eq!(CampaignDto::from(record).seed, seed);
        }
        for seed in ["-1", "01", "+1", " 1", "18446744073709551616", "1.5"] {
            assert!(CampaignRecord::try_from(dto(seed)).is_err());
        }
    }

    #[test]
    fn world_01_t02_json_contract_uses_camel_case_and_rejects_lossy_numbers() {
        let json = serde_json::to_value(dto("18446744073709551615")).unwrap();
        assert_eq!(
            json,
            serde_json::json!({
                "id": "id", "name": "New Campaign", "seed": "18446744073709551615",
                "gameTimeMinutes": 18_408_960, "schemaVersion": campaign_schema_version(),
                "simulationVersion": "simulation-v1", "status": "active"
            })
        );
        let round_trip: CampaignDto = serde_json::from_value(json.clone()).unwrap();
        assert_eq!(CampaignRecord::try_from(round_trip).unwrap().seed, u64::MAX);
        for (field, invalid) in [
            ("seed", serde_json::json!(42)),
            ("gameTimeMinutes", serde_json::json!(0.5)),
            ("schemaVersion", serde_json::json!(-1)),
            ("unknownField", serde_json::json!(true)),
        ] {
            let mut value = json.clone();
            value[field] = invalid;
            assert!(serde_json::from_value::<CampaignDto>(value).is_err());
        }
    }
}

#[tauri::command]
pub async fn commit_campaign_clock_tick(
    directory: tauri::State<'_, CampaignSaveDirectory>,
    file_name: String,
    campaign_id: String,
    simulation_version: String,
    expected_time: i64,
    next_time: i64,
) -> Result<CampaignDto, String> {
    let directory = directory.0.clone();
    tauri::async_runtime::spawn_blocking(move || {
        campaign_files::commit_clock_tick(
            &directory,
            &file_name,
            &campaign_id,
            &simulation_version,
            expected_time,
            next_time,
        )
        .map(CampaignDto::from)
        .map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| error.to_string())?
}
