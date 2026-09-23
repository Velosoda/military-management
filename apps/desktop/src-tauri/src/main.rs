#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod campaign_commands;
#[cfg(debug_assertions)]
mod development_database;
mod military_commands;
mod organization_commands;
mod personnel_commands;

#[tauri::command]
async fn quit_application(app: tauri::AppHandle) {
    app.exit(0);
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            quit_application,
            campaign_commands::campaign_schema_version,
            campaign_commands::create_campaign_save,
            campaign_commands::list_campaign_saves,
            campaign_commands::load_campaign_save,
            campaign_commands::save_current_campaign,
            campaign_commands::commit_campaign_clock_tick,
            personnel_commands::search_personnel,
            military_commands::read_military,
            organization_commands::create_battalion,
            organization_commands::preview_personnel_transfer,
            organization_commands::transfer_personnel,
            military_commands::read_battalion_vacancies,
            military_commands::assign_to_battalion
        ])
        .setup(|app| {
            use tauri::Manager;
            #[cfg(debug_assertions)]
            {
                let path = development_database::database_path()?;
                app.manage(campaign_commands::CampaignSaveDirectory(
                    path.parent()
                        .ok_or_else(|| {
                            std::io::Error::other(
                                "Development database requires a parent directory",
                            )
                        })?
                        .join("saves"),
                ));
                let database =
                    military_management_persistence::Database::open(&path).map_err(|error| {
                        std::io::Error::other(format!(
                            "Cannot open development database {}: {error}",
                            path.display()
                        ))
                    })?;
                let version = database.migrate().map_err(|error| {
                    std::io::Error::other(format!(
                        "Cannot migrate development database {}: {error}",
                        path.display()
                    ))
                })?;
                eprintln!(
                    "Development SQLite ready: {} (foreign keys enabled, schema version {version})",
                    path.display()
                );
                app.manage(database);
            }
            #[cfg(not(debug_assertions))]
            app.manage(campaign_commands::CampaignSaveDirectory(
                app.path().app_local_data_dir()?.join("saves"),
            ));
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
