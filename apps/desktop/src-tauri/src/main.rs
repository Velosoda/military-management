#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(debug_assertions)]
mod development_database;

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            #[cfg(debug_assertions)]
            {
                use tauri::Manager;
                let path = development_database::database_path()?;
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
            let _ = app;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
