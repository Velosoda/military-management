//! WORLD-02-T01 country storage. No SQL escapes the repository boundary.
use crate::{Database, PersistenceResult, TransactionContext};
use rusqlite::{params, Connection};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CountryRecord {
    pub id: String,
    pub campaign_id: String,
    pub name: String,
    pub controller: String,
    pub government_id: Option<String>,
    pub procurement_balance_minor: i64,
}

pub(crate) fn read(
    connection: &Connection,
    campaign_id: &str,
) -> PersistenceResult<Vec<CountryRecord>> {
    let mut statement = connection.prepare(
        "SELECT id, campaign_id, name, controller, government_id, procurement_balance_minor FROM country WHERE campaign_id = ?1 ORDER BY id COLLATE BINARY",
    )?;
    let records = statement
        .query_map([campaign_id], |row| {
            Ok(CountryRecord {
                id: row.get(0)?,
                campaign_id: row.get(1)?,
                name: row.get(2)?,
                controller: row.get(3)?,
                government_id: row.get(4)?,
                procurement_balance_minor: row.get(5)?,
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;
    Ok(records)
}

impl Database {
    pub fn countries(&self, campaign_id: &str) -> PersistenceResult<Vec<CountryRecord>> {
        let connection = self.connection.try_lock().map_err(|_| {
            "Database connection unavailable; use the transaction context inside a transaction"
        })?;
        read(&connection, campaign_id)
    }
}

impl TransactionContext<'_> {
    pub fn countries(&self, campaign_id: &str) -> PersistenceResult<Vec<CountryRecord>> {
        read(self.connection(), campaign_id)
    }

    /// Insert only, within the caller's transaction; never replaces another country.
    pub fn insert_country(&self, country: &CountryRecord) -> PersistenceResult<()> {
        for value in [&country.id, &country.campaign_id, &country.name] {
            if value.trim().is_empty() || value.contains('\0') {
                return Err("Country identity, campaign and name must be nonblank text without NUL characters".into());
            }
        }
        if country.controller != "player" && country.controller != "ai" {
            return Err("Country controller must be player or ai".into());
        }
        if country.government_id.is_some() {
            return Err("Government assignment requires the government system".into());
        }
        self.connection().execute(
            "INSERT INTO country (id, campaign_id, name, controller, government_id, procurement_balance_minor) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![country.id, country.campaign_id, country.name, country.controller, country.government_id, country.procurement_balance_minor],
        )?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::campaign::CampaignRecord;

    fn campaign(db: &Database, id: &str) {
        db.transaction(|tx| {
            tx.insert_campaign(&CampaignRecord {
                id: id.into(),
                name: "Campaign".into(),
                seed: 42,
                game_time_minutes: 18408960,
                schema_version: crate::migrations::latest_version(),
                simulation_version: "simulation-v1".into(),
                status: "active".into(),
            })
        })
        .unwrap();
    }
    fn country(id: &str, balance: i64) -> CountryRecord {
        CountryRecord {
            id: id.into(),
            campaign_id: "campaign".into(),
            name: "Country".into(),
            controller: "ai".into(),
            government_id: None,
            procurement_balance_minor: balance,
        }
    }

    #[test]
    fn world_02_t01_exact_balances_reopen_in_stable_order_and_campaign_scope() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("save.sqlite");
        let db = Database::open(&path).unwrap();
        db.migrate().unwrap();
        campaign(&db, "campaign");
        let mut expected = vec![
            country("z", i64::MIN),
            country("a", i64::MAX),
            country("m", -1),
            country("b", 0),
        ];
        expected[0].controller = "player".into();
        db.transaction(|tx| {
            for item in &expected {
                tx.insert_country(item)?;
            }
            assert_eq!(tx.countries("campaign")?.len(), 4);
            Ok(())
        })
        .unwrap();
        drop(db);
        let db = Database::open_read_only(&path).unwrap();
        expected.sort_by(|a, b| a.id.cmp(&b.id));
        assert_eq!(db.countries("campaign").unwrap(), expected);
        assert!(db.countries("other-campaign").unwrap().is_empty());
    }

    #[test]
    fn world_02_t01_rejects_orphans_duplicates_second_player_and_rolls_back() {
        let dir = tempfile::tempdir().unwrap();
        let db = Database::open(&dir.path().join("save.sqlite")).unwrap();
        db.migrate().unwrap();
        assert!(db
            .transaction(|tx| tx.insert_country(&country("orphan", 0)))
            .is_err());
        campaign(&db, "campaign");
        let mut player = country("player", 10);
        player.controller = "player".into();
        db.transaction(|tx| tx.insert_country(&player)).unwrap();
        assert!(db.transaction(|tx| tx.insert_country(&player)).is_err());
        player.id = "second".into();
        assert!(db.transaction(|tx| tx.insert_country(&player)).is_err());
        let mut foreign = country("foreign", 0);
        foreign.campaign_id = "other".into();
        assert!(db.transaction(|tx| tx.insert_country(&foreign)).is_err());
        assert!(db
            .transaction::<()>(|tx| {
                tx.insert_country(&country("rolled-back", -500))?;
                Err("abort scenario construction".into())
            })
            .is_err());
        assert_eq!(db.countries("campaign").unwrap().len(), 1);
        // Identical country IDs in different save files cannot leak across their campaigns.
        let other = Database::open(&dir.path().join("other.sqlite")).unwrap();
        other.migrate().unwrap();
        campaign(&other, "other");
        foreign.id = "player".into();
        other.transaction(|tx| tx.insert_country(&foreign)).unwrap();
        assert_eq!(other.countries("other").unwrap(), vec![foreign]);
        assert!(other.countries("campaign").unwrap().is_empty());
    }

    #[test]
    fn world_02_t01_database_constraints_and_repository_validation_protect_records() {
        let dir = tempfile::tempdir().unwrap();
        let db = Database::open(&dir.path().join("save.sqlite")).unwrap();
        db.migrate().unwrap();
        campaign(&db, "campaign");
        for field in ["id", "campaign", "name", "controller", "government"] {
            let mut invalid = country("invalid", 0);
            match field {
                "id" => invalid.id = "\t".into(),
                "campaign" => invalid.campaign_id = "".into(),
                "name" => invalid.name = "bad\0name".into(),
                "controller" => invalid.controller = "neutral".into(),
                _ => invalid.government_id = Some("missing-government".into()),
            }
            assert!(db.transaction(|tx| tx.insert_country(&invalid)).is_err());
        }
        db.transaction(|tx| tx.insert_country(&country("stable", 0)))
            .unwrap();
        let connection = db.connection.lock().unwrap();
        for sql in [
            "UPDATE country SET id = 'changed'",
            "UPDATE country SET campaign_id = 'other'",
            "UPDATE country SET procurement_balance_minor = 0.5",
            "UPDATE country SET procurement_balance_minor = 9223372036854775808",
            "UPDATE country SET government_id = 'missing'",
            "UPDATE country SET controller = 'neutral'",
            "UPDATE country SET name = ''",
        ] {
            assert!(connection.execute(sql, []).is_err(), "{sql}");
        }
        drop(connection);
        assert_eq!(
            db.countries("campaign").unwrap(),
            vec![country("stable", 0)]
        );
    }
}
