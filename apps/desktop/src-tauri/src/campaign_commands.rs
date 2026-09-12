use military_management_persistence::{campaign::CampaignRecord, campaign_save};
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
        campaign_save::create(&path, &file_name, &campaign)
            .map(CampaignDto::from)
            .map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| format!("Campaign creation task failed: {error}"))?
}

#[cfg(test)]
mod tests {
    use super::*;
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
