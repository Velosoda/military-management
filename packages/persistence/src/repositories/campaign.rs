//! Campaign storage DTO and repository. Gameplay rules remain in the domain package.
use crate::{Database, PersistenceResult, TransactionContext};
use rusqlite::{params, Connection, OptionalExtension};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CampaignRecord {
    pub id: String,
    pub name: String,
    pub seed: u64,
    pub game_time_minutes: i64,
    pub schema_version: u32,
    pub simulation_version: String,
    pub status: String,
}

pub(crate) fn read(connection: &Connection) -> PersistenceResult<Option<CampaignRecord>> {
    let row = connection.query_row(
        "SELECT id, name, root_seed, game_time_minutes, schema_version, simulation_version, status FROM campaign WHERE slot = 1",
        [],
        |row| Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?, row.get::<_, String>(2)?,
            row.get::<_, i64>(3)?, row.get::<_, u32>(4)?, row.get::<_, String>(5)?, row.get::<_, String>(6)?)),
    ).optional()?;
    row.map(
        |(id, name, seed, game_time_minutes, schema_version, simulation_version, status)| {
            let parsed_seed: u64 = seed.parse()?;
            if parsed_seed.to_string() != seed {
                return Err("Campaign seed is not canonical unsigned decimal text".into());
            }
            Ok(CampaignRecord {
                id,
                name,
                seed: parsed_seed,
                game_time_minutes,
                schema_version,
                simulation_version,
                status,
            })
        },
    )
    .transpose()
}

impl Database {
    /// Read metadata only; no automatic creation, migrations or version compatibility policy.
    pub fn campaign(&self) -> PersistenceResult<Option<CampaignRecord>> {
        let connection = self.connection.try_lock().map_err(|_| {
            "Database connection unavailable; use the transaction context inside a transaction"
        })?;
        read(&connection)
    }
}

impl TransactionContext<'_> {
    pub fn campaign(&self) -> PersistenceResult<Option<CampaignRecord>> {
        read(self.connection())
    }

    /// Requires the caller's transaction. Never replaces an existing campaign.
    pub fn insert_campaign(&self, campaign: &CampaignRecord) -> PersistenceResult<()> {
        for (field, value) in [
            ("id", &campaign.id),
            ("name", &campaign.name),
            ("simulation version", &campaign.simulation_version),
        ] {
            if value.trim().is_empty() || value.contains('\0') {
                return Err(format!(
                    "Campaign {field} must be nonblank text without NUL characters"
                )
                .into());
            }
        }
        if self.campaign()?.is_some() {
            return Err("Save file already contains a campaign".into());
        }
        if campaign.schema_version != crate::migrations::schema_version(self.connection())? {
            return Err("Campaign schema version must match the save database".into());
        }
        self.connection().execute(
            "INSERT INTO campaign (slot, id, name, root_seed, game_time_minutes, schema_version, simulation_version, status) VALUES (1, ?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![campaign.id, campaign.name, campaign.seed.to_string(), campaign.game_time_minutes,
                campaign.schema_version, campaign.simulation_version, campaign.status],
        )?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_support::TestDatabase;

    fn record(seed: u64, minutes: i64) -> CampaignRecord {
        CampaignRecord {
            id: "campaign-1".into(),
            name: "Campaign α".into(),
            seed,
            game_time_minutes: minutes,
            schema_version: crate::migrations::latest_version(),
            simulation_version: "simulation-v1".into(),
            status: "active".into(),
        }
    }

    #[test]
    fn world_01_t01_full_metadata_survives_close_and_reopen() {
        for (seed, minutes) in [
            (0, -1062416160),
            (u64::MAX, 18408960),
            (42, 144000000000),
            (7, -144000000000),
        ] {
            let dir = tempfile::tempdir().unwrap();
            let path = dir.path().join("campaign.db");
            let expected = record(seed, minutes);
            {
                let db = Database::open(&path).unwrap();
                db.migrate().unwrap();
                assert_eq!(db.campaign().unwrap(), None);
                db.transaction(|tx| {
                    tx.insert_campaign(&expected)?;
                    assert_eq!(tx.campaign()?, Some(expected.clone()));
                    Ok(())
                })
                .unwrap();
            }
            let before = std::fs::read(&path).unwrap();
            let db = Database::open_read_only(&path).unwrap();
            assert_eq!(db.campaign().unwrap(), Some(expected));
            assert_eq!(std::fs::read(&path).unwrap(), before);
        }
    }

    #[test]
    fn world_01_t01_second_campaign_is_rejected_and_save_files_are_independent() {
        let first = TestDatabase::new().unwrap();
        let second = TestDatabase::new().unwrap();
        let original = record(42, 0);
        let mut other = record(99, -1);
        other.id = "campaign-2".into();
        first
            .database()
            .transaction(|tx| tx.insert_campaign(&original))
            .unwrap();
        let error = first
            .database()
            .transaction(|tx| tx.insert_campaign(&other))
            .unwrap_err();
        assert!(error.to_string().contains("already contains"));
        second
            .database()
            .transaction(|tx| tx.insert_campaign(&other))
            .unwrap();
        assert_eq!(first.database().campaign().unwrap(), Some(original));
        assert_eq!(second.database().campaign().unwrap(), Some(other));
        first.close().unwrap();
        second.close().unwrap();
    }

    #[test]
    fn world_01_t01_failed_transaction_leaves_no_campaign_and_allows_retry() {
        let fixture = TestDatabase::new().unwrap();
        let expected = record(42, 0);
        assert!(fixture
            .database()
            .transaction::<()>(|tx| {
                tx.insert_campaign(&expected)?;
                Err("forced later operation failure".into())
            })
            .is_err());
        assert_eq!(fixture.database().campaign().unwrap(), None);
        fixture
            .database()
            .transaction(|tx| tx.insert_campaign(&expected))
            .unwrap();
        assert_eq!(fixture.database().campaign().unwrap(), Some(expected));
        fixture.close().unwrap();
    }

    #[test]
    fn world_01_t01_invalid_metadata_is_rejected_without_a_partial_row() {
        let fixture = TestDatabase::new().unwrap();
        let baseline = record(42, 0);
        let mut invalid = Vec::new();
        let mut value = baseline.clone();
        value.id = " ".into();
        invalid.push(value);
        let mut value = baseline.clone();
        value.name = "\0".into();
        invalid.push(value);
        let mut value = baseline.clone();
        value.simulation_version = " ".into();
        invalid.push(value);
        let mut value = baseline.clone();
        value.status = "completed".into();
        invalid.push(value);
        let mut value = baseline.clone();
        value.game_time_minutes = 144000000001;
        invalid.push(value);
        let mut value = baseline.clone();
        value.schema_version = 0;
        invalid.push(value);
        let mut value = baseline;
        value.schema_version += 1;
        invalid.push(value);
        for campaign in invalid {
            assert!(fixture
                .database()
                .transaction(|tx| tx.insert_campaign(&campaign))
                .is_err());
            assert_eq!(fixture.database().campaign().unwrap(), None);
        }
        fixture.close().unwrap();
    }

    #[test]
    fn world_01_t01_sql_constraints_protect_identity_seed_and_singleton() {
        let fixture = TestDatabase::new().unwrap();
        let db = fixture.database();
        let original = record(u64::MAX, 0);
        db.transaction(|tx| tx.insert_campaign(&original)).unwrap();
        let connection = db.connection.lock().unwrap();
        assert!(connection.execute("INSERT INTO campaign SELECT 2, 'other', name, root_seed, game_time_minutes, schema_version, simulation_version, status FROM campaign", []).is_err());
        assert!(connection
            .execute("UPDATE campaign SET id='changed'", [])
            .is_err());
        assert!(connection
            .execute("UPDATE campaign SET root_seed='1'", [])
            .is_err());
        assert!(connection
            .execute("UPDATE campaign SET game_time_minutes=0.5", [])
            .is_err());
        drop(connection);
        assert_eq!(db.campaign().unwrap(), Some(original));
        fixture.close().unwrap();
    }

    #[test]
    fn world_01_t01_sql_rejects_noncanonical_or_out_of_range_seeds() {
        let fixture = TestDatabase::new().unwrap();
        let connection = fixture.database().connection.lock().unwrap();
        for seed in [
            "",
            "-1",
            "01",
            "1.5",
            "1e3",
            "18446744073709551616",
            "abc",
            "1\0",
        ] {
            assert!(
                connection
                    .execute(
                        "INSERT INTO campaign VALUES (1, 'id', 'name', ?1, 0, 2, 'v1', 'active')",
                        [seed]
                    )
                    .is_err(),
                "accepted seed {seed}"
            );
        }
        drop(connection);
        fixture.close().unwrap();
    }
}
