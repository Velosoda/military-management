//! Player-country roster reads from an existing compatible save. No mutation or migration.
use crate::{
    campaign_files, country,
    person::{search::search_ordered, PersonFilter, PersonRecord, PersonSearch},
    PersistenceResult,
};
use rusqlite::{Connection, OpenFlags};
use std::{collections::BTreeMap, path::Path, time::Duration};

pub struct PersonnelPage {
    pub people: Vec<PersonRecord>,
    pub has_more: bool,
    pub game_time_minutes: i64,
    pub country_names: BTreeMap<String, String>,
}
pub fn read(
    directory: &Path,
    file: &str,
    campaign_id: &str,
    simulation: &str,
    mut query: PersonSearch,
    sort: &str,
    descending: bool,
    page: u32,
) -> PersistenceResult<PersonnelPage> {
    if query.limit != 25 || page > 40_000 || query.after_id.is_some() {
        return Err("Invalid roster page".into());
    }
    let path = campaign_files::path(directory, file)?;
    let mut connection = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
    connection.busy_timeout(Duration::from_secs(5))?;
    let snapshot = connection.transaction()?;
    let campaign = campaign_files::compatible(&snapshot, simulation)?;
    if campaign.id != campaign_id {
        return Err("Selected campaign changed; reload it".into());
    }
    let countries = country::read(&snapshot, campaign_id)?;
    let player = countries.iter().find(|c| c.controller == "player");
    // Always enforce ownership, even if a caller supplies another country's filter.
    // No player country means no roster, but still validate all incoming filters/sort.
    query.filters.push(PersonFilter::In {
        field: "country_id".into(),
        values: vec![player
            .map(|c| c.id.clone())
            .unwrap_or_else(|| "__no_player_country__".into())],
    });
    let found = search_ordered(
        &snapshot,
        campaign_id,
        &query,
        Some((sort, descending, page * 25)),
    )?;
    let visible = player.is_some();
    Ok(PersonnelPage {
        people: if visible { found.people } else { vec![] },
        has_more: visible && found.next_after_id.is_some(),
        game_time_minutes: campaign.game_time_minutes,
        country_names: countries.into_iter().map(|c| (c.id, c.name)).collect(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{development_personnel, Database};
    fn query() -> PersonSearch {
        PersonSearch {
            limit: 25,
            ..Default::default()
        }
    }
    #[test]
    fn roster_scopes_sorts_pages_and_detail_queries_without_modifying_save() {
        let directory = tempfile::tempdir().unwrap();
        let file = "campaign-personnel.sqlite";
        development_personnel::create(directory.path(), file).unwrap();
        let db = Database::open(&directory.path().join(file)).unwrap();
        let mut civilian = db
            .person("personnel-fixture", "person-000")
            .unwrap()
            .unwrap();
        civilian.id = "civilian".into();
        civilian.military_service = None;
        db.transaction(|tx| tx.insert_person(&civilian)).unwrap();
        drop(db);
        let before = std::fs::read(directory.path().join(file)).unwrap();
        let read_page = |q, sort, desc, page| {
            read(
                directory.path(),
                file,
                "personnel-fixture",
                "simulation-v1",
                q,
                sort,
                desc,
                page,
            )
            .unwrap()
        };
        let first = read_page(query(), "leadership", true, 0);
        assert_eq!(first.people.len(), 25);
        assert!(first.has_more);
        assert_eq!(first.people[0].leadership, 59);
        let second = read_page(query(), "leadership", true, 1);
        assert_eq!(second.people[0].leadership, 34);
        let third = read_page(query(), "leadership", true, 2);
        assert_eq!(third.people.len(), 10);
        assert!(!third.has_more);
        assert_eq!(
            read_page(query(), "age", false, 0).people[0].id,
            "person-059"
        );
        let mut q = query();
        q.filters.push(PersonFilter::In {
            field: "id".into(),
            values: vec!["person-059".into()],
        });
        let killed = read_page(q, "name", false, 0);
        assert_eq!(killed.people[0].health_status, "dead");
        assert_eq!(killed.people[0].death_at, Some(18407520));
        let mut q = query();
        q.filters.push(PersonFilter::In {
            field: "id".into(),
            values: vec!["person-060".into()],
        });
        assert!(read_page(q, "name", false, 0).people.is_empty());
        let mut q = query();
        q.filters.push(PersonFilter::In {
            field: "country_id".into(),
            values: vec!["foreign".into()],
        });
        assert!(read_page(q, "name", false, 0).people.is_empty());
        let mut q = query();
        q.filters.push(PersonFilter::In {
            field: "id".into(),
            values: vec!["civilian".into()],
        });
        assert!(read_page(q, "name", false, 0).people.is_empty());
        assert_eq!(std::fs::read(directory.path().join(file)).unwrap(), before);
        assert!(development_personnel::create(directory.path(), file).is_err());
    }
    #[test]
    fn roster_rejects_bad_saves_and_queries_and_handles_missing_player_country() {
        let directory = tempfile::tempdir().unwrap();
        let file = "campaign-personnel.sqlite";
        development_personnel::create(directory.path(), file).unwrap();
        for (f, id, version, sort, page) in [
            (
                "../campaign-personnel.sqlite",
                "personnel-fixture",
                "simulation-v1",
                "name",
                0,
            ),
            (file, "wrong", "simulation-v1", "name", 0),
            (file, "personnel-fixture", "wrong", "name", 0),
            (
                file,
                "personnel-fixture",
                "simulation-v1",
                "name; DROP TABLE person",
                0,
            ),
            (file, "personnel-fixture", "simulation-v1", "name", 40001),
        ] {
            assert!(read(directory.path(), f, id, version, query(), sort, false, page).is_err());
        }
        let db = Database::open(&directory.path().join(file)).unwrap();
        db.transaction(|tx| {
            tx.connection()
                .execute("UPDATE country SET controller = 'ai'", [])?;
            Ok(())
        })
        .unwrap();
        assert!(read(
            directory.path(),
            file,
            "personnel-fixture",
            "simulation-v1",
            query(),
            "name",
            false,
            0
        )
        .unwrap()
        .people
        .is_empty());
    }
}
