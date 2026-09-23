use crate::{
    campaign_files, country,
    formation::assignment::vacancies::{self, BattalionAssignment, BattalionVacancy},
    Database, PersistenceResult,
};
use rusqlite::{Connection, OpenFlags};
use std::{path::Path, sync::Mutex, time::Duration};

pub(super) fn selected_country(
    connection: &Connection,
    campaign: &str,
    simulation: &str,
) -> PersistenceResult<String> {
    let saved = campaign_files::compatible(connection, simulation)?;
    if saved.id != campaign {
        return Err("Selected campaign changed; reload it".into());
    }
    country::read(connection, campaign)?
        .into_iter()
        .find(|country| country.controller == "player")
        .map(|country| country.id)
        .ok_or_else(|| "Campaign has no player country".into())
}

pub fn choices(
    directory: &Path,
    file: &str,
    campaign: &str,
    simulation: &str,
    person: &str,
) -> PersistenceResult<Vec<BattalionVacancy>> {
    let mut connection = Connection::open_with_flags(
        campaign_files::path(directory, file)?,
        OpenFlags::SQLITE_OPEN_READ_ONLY,
    )?;
    connection.busy_timeout(Duration::from_secs(5))?;
    let snapshot = connection.transaction()?;
    let country = selected_country(&snapshot, campaign, simulation)?;
    vacancies::read(&snapshot, campaign, &country, person)
}

pub fn assign(
    directory: &Path,
    file: &str,
    campaign: &str,
    simulation: &str,
    person: &str,
    battalion: &str,
) -> PersistenceResult<BattalionAssignment> {
    let connection = Connection::open_with_flags(
        campaign_files::path(directory, file)?,
        OpenFlags::SQLITE_OPEN_READ_WRITE,
    )?;
    connection.busy_timeout(Duration::from_secs(5))?;
    connection.pragma_update(None, "foreign_keys", true)?;
    let db = Database {
        connection: Mutex::new(connection),
    };
    db.transaction(|tx| {
        let country = selected_country(tx.connection(), campaign, simulation)?;
        tx.assign_to_battalion(campaign, &country, person, battalion)
    })
}

#[cfg(test)]
mod tests;
