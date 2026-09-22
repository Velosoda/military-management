use military_management_persistence::{
    development,
    scenario::{self, ScenarioPlan},
    PersistenceResult,
};
use std::{io::Read, path::Path};

fn run() -> PersistenceResult<()> {
    let args: Vec<_> = std::env::args().skip(1).collect();
    let [campaign_id, file_name] = args.as_slice() else {
        return Err(
            "Usage: mm-scenario <campaign-id> <new-save-filename>; JSON plan on stdin".into(),
        );
    };
    let mut input = String::new();
    std::io::stdin()
        .take(16 * 1024 * 1024 + 1)
        .read_to_string(&mut input)?;
    if input.len() > 16 * 1024 * 1024 {
        return Err("Scenario plan exceeds 16 MiB".into());
    }
    let plan: ScenarioPlan = serde_json::from_str(&input)?;
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let database = development::database_path(&root)?;
    let directory = database
        .parent()
        .ok_or("Missing development data directory")?
        .join("saves");
    let saved = scenario::create(&directory, file_name, campaign_id, &plan)?;
    println!(
        "Created {} ({}), scenario {} v{}, seed {}\nSave: {}\nUnsupported systems: {}",
        saved.name,
        saved.id,
        plan.scenario_id,
        plan.version,
        plan.seed,
        directory.join(file_name).display(),
        plan.unsupported_systems.join(", ")
    );
    Ok(())
}
fn main() {
    if let Err(error) = run() {
        eprintln!("Scenario generation failed: {error}");
        std::process::exit(1);
    }
}
