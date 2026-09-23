use crate::campaign_commands::CampaignSaveDirectory;
use military_management_persistence::formation::assignment::vacancies::{
    BattalionAssignment, BattalionVacancy,
};
use military_management_persistence::military::{self, Organization};
use serde::Deserialize;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct MilitaryRequest {
    pub file_name: String,
    pub campaign_id: String,
    pub simulation_version: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct AssignmentRequest {
    file_name: String,
    campaign_id: String,
    simulation_version: String,
    person_id: String,
    battalion_id: Option<String>,
}

#[tauri::command]
pub async fn read_battalion_vacancies(
    directory: tauri::State<'_, CampaignSaveDirectory>,
    request: AssignmentRequest,
) -> Result<Vec<BattalionVacancy>, String> {
    let path = directory.0.clone();
    tauri::async_runtime::spawn_blocking(move || {
        military::assignment::choices(
            &path,
            &request.file_name,
            &request.campaign_id,
            &request.simulation_version,
            &request.person_id,
        )
        .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| format!("Vacancy read failed: {e}"))?
}

#[tauri::command]
pub async fn assign_to_battalion(
    directory: tauri::State<'_, CampaignSaveDirectory>,
    request: AssignmentRequest,
) -> Result<BattalionAssignment, String> {
    let path = directory.0.clone();
    let battalion = request.battalion_id.ok_or("Select a battalion")?;
    tauri::async_runtime::spawn_blocking(move || {
        military::assignment::assign(
            &path,
            &request.file_name,
            &request.campaign_id,
            &request.simulation_version,
            &request.person_id,
            &battalion,
        )
        .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| format!("Assignment failed: {e}"))?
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
