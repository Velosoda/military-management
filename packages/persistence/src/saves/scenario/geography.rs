use crate::{
    geography::{CountryLayoutRecord, RegionRecord, SectorRecord},
    PersistenceResult, TransactionContext,
};

pub(super) fn populate(
    tx: &TransactionContext<'_>,
    campaign: &str,
    country: &str,
) -> PersistenceResult<()> {
    tx.insert_country_layout(&CountryLayoutRecord {
        campaign_id: campaign.into(),
        country_id: country.into(),
        region_columns: 2,
        region_rows: 2,
        sector_columns: 3,
        sector_rows: 3,
    })?;
    for row in 0..2 {
        for column in 0..2 {
            let region_id = format!("{country}:region:{row}:{column}");
            tx.insert_region(&RegionRecord {
                id: region_id.clone(),
                campaign_id: campaign.into(),
                country_id: country.into(),
                name: format!("Region {}", row * 2 + column + 1),
                column,
                row,
            })?;
            for sector_row in 0..3 {
                for sector_column in 0..3 {
                    tx.insert_sector(&SectorRecord {
                        id: format!("{region_id}:sector:{sector_row}:{sector_column}"),
                        campaign_id: campaign.into(),
                        region_id: region_id.clone(),
                        name: format!("Sector {}", sector_row * 3 + sector_column + 1),
                        column: sector_column,
                        row: sector_row,
                    })?;
                }
            }
        }
    }
    Ok(())
}
