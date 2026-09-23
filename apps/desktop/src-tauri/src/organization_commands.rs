use crate::{campaign_commands::CampaignSaveDirectory, military_commands::MilitaryRequest};
use military_management_persistence::military::organization::{
    self, CreatedBattalion, Selection, TransferOutcome,
};
use serde::Deserialize;
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct TransferRequest {
    pub file_name: String,
    pub campaign_id: String,
    pub simulation_version: String,
    pub battalion_id: String,
    pub person_ids: Vec<String>,
    pub selections: Vec<Selection>,
}
#[tauri::command]
pub async fn create_battalion(
    directory: tauri::State<'_, CampaignSaveDirectory>,
    request: MilitaryRequest,
) -> Result<CreatedBattalion, String> {
    let path = directory.0.clone();
    tauri::async_runtime::spawn_blocking(move || {
        organization::create(
            &path,
            &request.file_name,
            &request.campaign_id,
            &request.simulation_version,
        )
        .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}
#[tauri::command]
pub async fn preview_personnel_transfer(
    directory: tauri::State<'_, CampaignSaveDirectory>,
    request: TransferRequest,
) -> Result<Vec<TransferOutcome>, String> {
    let path = directory.0.clone();
    tauri::async_runtime::spawn_blocking(move || {
        organization::preview(
            &path,
            &request.file_name,
            &request.campaign_id,
            &request.simulation_version,
            &request.battalion_id,
            &request.person_ids,
        )
        .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}
#[tauri::command]
pub async fn transfer_personnel(
    directory: tauri::State<'_, CampaignSaveDirectory>,
    request: TransferRequest,
) -> Result<Vec<TransferOutcome>, String> {
    let path = directory.0.clone();
    tauri::async_runtime::spawn_blocking(move || {
        organization::transfer(
            &path,
            &request.file_name,
            &request.campaign_id,
            &request.simulation_version,
            &request.battalion_id,
            &request.selections,
        )
        .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}
