use crate::campaign_commands::CampaignSaveDirectory;
use military_management_persistence::military::{self, Organization};
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct MilitaryRequest {
    file_name: String,
    campaign_id: String,
    simulation_version: String,
}
#[tauri::command]
pub async fn read_military(
    directory: tauri::State<'_, CampaignSaveDirectory>,
    request: MilitaryRequest,
) -> Result<Organization, String> {
    let path = directory.0.clone();
    tauri::async_runtime::spawn_blocking(move || {
        military::read(
            &path,
            &request.file_name,
            &request.campaign_id,
            &request.simulation_version,
        )
        .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| format!("Military read failed: {e}"))?
}
