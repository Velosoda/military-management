//! WORLD-02-T02 fixed country/region/sector hierarchy.
use crate::{Database, PersistenceResult, TransactionContext};
use rusqlite::{params, Connection, OptionalExtension, TransactionBehavior};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CountryLayoutRecord {
    pub campaign_id: String,
    pub country_id: String,
    pub region_columns: u32,
    pub region_rows: u32,
    pub sector_columns: u32,
    pub sector_rows: u32,
}
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RegionRecord {
    pub id: String,
    pub campaign_id: String,
    pub country_id: String,
    pub name: String,
    pub column: u32,
    pub row: u32,
}
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SectorRecord {
    pub id: String,
    pub campaign_id: String,
    pub region_id: String,
    pub name: String,
    pub column: u32,
    pub row: u32,
}
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CountryGeographyRecord {
    pub layout: CountryLayoutRecord,
    pub regions: Vec<RegionRecord>,
    pub sectors: Vec<SectorRecord>,
}

fn validate_text(values: &[&str]) -> PersistenceResult<()> {
    if values
        .iter()
        .any(|value| value.trim().is_empty() || value.contains('\0'))
    {
        return Err("Geography identifiers and names must be nonblank text without NUL".into());
    }
    Ok(())
}
fn read(
    connection: &Connection,
    campaign_id: &str,
    country_id: &str,
) -> PersistenceResult<Option<CountryGeographyRecord>> {
    let layout = connection.query_row(
        "SELECT campaign_id, country_id, region_columns, region_rows, sector_columns, sector_rows FROM country_layout WHERE campaign_id=?1 AND country_id=?2",
        params![campaign_id, country_id], |r| Ok(CountryLayoutRecord { campaign_id: r.get(0)?, country_id: r.get(1)?, region_columns: r.get(2)?, region_rows: r.get(3)?, sector_columns: r.get(4)?, sector_rows: r.get(5)? })
    ).optional()?;
    let Some(layout) = layout else {
        return Ok(None);
    };
    let mut statement = connection.prepare("SELECT id, campaign_id, country_id, name, grid_column, grid_row FROM region WHERE campaign_id=?1 AND country_id=?2 ORDER BY grid_row, grid_column, id COLLATE BINARY")?;
    let regions = statement
        .query_map(params![campaign_id, country_id], |r| {
            Ok(RegionRecord {
                id: r.get(0)?,
                campaign_id: r.get(1)?,
                country_id: r.get(2)?,
                name: r.get(3)?,
                column: r.get(4)?,
                row: r.get(5)?,
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;
    let mut statement = connection.prepare("SELECT s.id, s.campaign_id, s.region_id, s.name, s.grid_column, s.grid_row FROM sector s JOIN region r ON r.campaign_id=s.campaign_id AND r.id=s.region_id WHERE r.campaign_id=?1 AND r.country_id=?2 ORDER BY r.grid_row, r.grid_column, r.id COLLATE BINARY, s.grid_row, s.grid_column, s.id COLLATE BINARY")?;
    let sectors = statement
        .query_map(params![campaign_id, country_id], |r| {
            Ok(SectorRecord {
                id: r.get(0)?,
                campaign_id: r.get(1)?,
                region_id: r.get(2)?,
                name: r.get(3)?,
                column: r.get(4)?,
                row: r.get(5)?,
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;
    Ok(Some(CountryGeographyRecord {
        layout,
        regions,
        sectors,
    }))
}
impl Database {
    /// All levels are read from one snapshot; use the context when already in a transaction.
    pub fn country_geography(
        &self,
        campaign_id: &str,
        country_id: &str,
    ) -> PersistenceResult<Option<CountryGeographyRecord>> {
        let mut connection = self.connection.try_lock().map_err(|_| {
            "Database connection unavailable; use the transaction context inside a transaction"
        })?;
        let tx = connection.transaction_with_behavior(TransactionBehavior::Deferred)?;
        let result = read(&tx, campaign_id, country_id)?;
        tx.commit()?;
        Ok(result)
    }
}
impl TransactionContext<'_> {
    pub fn country_geography(
        &self,
        campaign_id: &str,
        country_id: &str,
    ) -> PersistenceResult<Option<CountryGeographyRecord>> {
        read(self.connection(), campaign_id, country_id)
    }
    pub fn insert_country_layout(&self, layout: &CountryLayoutRecord) -> PersistenceResult<()> {
        validate_text(&[&layout.campaign_id, &layout.country_id])?;
        self.connection().execute("INSERT INTO country_layout (campaign_id,country_id,region_columns,region_rows,sector_columns,sector_rows) VALUES (?1,?2,?3,?4,?5,?6)", params![layout.campaign_id,layout.country_id,layout.region_columns,layout.region_rows,layout.sector_columns,layout.sector_rows])?;
        Ok(())
    }
    pub fn insert_region(&self, region: &RegionRecord) -> PersistenceResult<()> {
        validate_text(&[
            &region.id,
            &region.campaign_id,
            &region.country_id,
            &region.name,
        ])?;
        self.connection().execute("INSERT INTO region (id,campaign_id,country_id,name,grid_column,grid_row) VALUES (?1,?2,?3,?4,?5,?6)", params![region.id,region.campaign_id,region.country_id,region.name,region.column,region.row])?;
        Ok(())
    }
    pub fn insert_sector(&self, sector: &SectorRecord) -> PersistenceResult<()> {
        validate_text(&[
            &sector.id,
            &sector.campaign_id,
            &sector.region_id,
            &sector.name,
        ])?;
        self.connection().execute("INSERT INTO sector (id,campaign_id,region_id,name,grid_column,grid_row) VALUES (?1,?2,?3,?4,?5,?6)", params![sector.id,sector.campaign_id,sector.region_id,sector.name,sector.column,sector.row])?;
        Ok(())
    }
}

#[cfg(test)]
mod tests;
