use std::{error::Error, path::PathBuf};

pub fn database_path() -> Result<PathBuf, Box<dyn Error>> {
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../..");
    military_management_persistence::development::database_path(&root)
        .map_err(|error| std::io::Error::other(error.to_string()).into())
}
