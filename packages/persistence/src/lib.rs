//! Native persistence boundary. SQL and connections stay inside this crate.
mod database;
pub mod development;
mod repositories;
mod saves;

pub(crate) use database::migrations;
#[cfg(test)]
pub(crate) use database::test_support;
pub use database::{Database, TransactionContext};
pub use development::personnel as development_personnel;
pub use repositories::{campaign, country, formation, geography, person, training};
pub use saves::{campaign_files, campaign_save, military, new_campaign, personnel, scenario};

pub type PersistenceResult<T> = Result<T, Box<dyn std::error::Error + Send + Sync>>;
