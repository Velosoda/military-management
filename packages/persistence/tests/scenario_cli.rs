use military_management_persistence::{campaign_files, Database};
use std::{
    io::Write,
    path::Path,
    process::{Command, Output, Stdio},
};

fn command(directory: &Path, input: &str) -> Output {
    let mut child = Command::new(env!("CARGO_BIN_EXE_mm-scenario"))
        .args(["cli-campaign", "campaign-cli.sqlite"])
        .env(
            "MILITARY_MANAGEMENT_DB_PATH",
            directory.join("development.db"),
        )
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .unwrap();
    child
        .stdin
        .take()
        .unwrap()
        .write_all(input.as_bytes())
        .unwrap();
    child.wait_with_output().unwrap()
}

#[test]
fn scenario_cli_reads_stdin_publishes_to_configured_directory_and_refuses_overwrite() {
    let directory = tempfile::Builder::new()
        .prefix("scenario-export-")
        .tempdir_in(Path::new(env!("CARGO_MANIFEST_DIR")).join("../../dev-data"))
        .unwrap();
    let invalid = command(directory.path(), "{}");
    assert!(!invalid.status.success());
    assert!(!directory.path().join("saves").exists());
    let input = serde_json::json!({
        "scenarioId": "peaceful-small-army", "version": 1,
        "seed": "18446744073709551615", "campaignId": "scenario:peaceful-small-army", "gameTimeMinutes": 18408960,
        "config": {"countries": [{"id":"blue", "name":"Blue", "controller":"player", "battalions":0, "enlisted":0, "officers":0, "recruits":0, "procurementBalanceMinor":"0"}]},
        "people": [],
        "supportedSystems": ["countries", "regions", "sectors", "personnel", "formations", "certificates", "assignment-history"],
        "unsupportedSystems": ["operational-cells", "formation-locations", "governments", "diplomacy", "equipment", "supplies", "operations", "combat", "ai-actions"]
    }).to_string();
    let result = command(directory.path(), &input);
    assert!(
        result.status.success(),
        "{}",
        String::from_utf8_lossy(&result.stderr)
    );
    assert!(String::from_utf8_lossy(&result.stdout).contains("campaign-cli.sqlite"));
    let saves = directory.path().join("saves");
    let campaign = campaign_files::load(&saves, "campaign-cli.sqlite", "simulation-v1").unwrap();
    assert_eq!(campaign.seed, u64::MAX);
    assert!(!directory.path().join("development.db").exists());
    let db = Database::open_read_only(&saves.join("campaign-cli.sqlite")).unwrap();
    assert_eq!(
        db.scenario_origin(&campaign.id).unwrap().unwrap().seed,
        u64::MAX.to_string()
    );
    let before = std::fs::read(saves.join("campaign-cli.sqlite")).unwrap();
    assert!(!command(directory.path(), &input).status.success());
    assert_eq!(
        std::fs::read(saves.join("campaign-cli.sqlite")).unwrap(),
        before
    );
}
