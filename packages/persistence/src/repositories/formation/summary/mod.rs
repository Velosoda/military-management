use super::{read_country, FormationRecord};
use crate::{Database, PersistenceResult, TransactionContext};
use rusqlite::{params, Connection};
use std::collections::{BTreeMap, BTreeSet};

#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct StaffingCounts {
    pub assigned: u64,
    /// None means at least one formation has no authoritative billet definition.
    pub slots: Option<u64>,
    pub vacancies: Option<u64>,
    pub command_slots: Option<u64>,
    pub vacant_command_slots: Option<u64>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum StaffingStatus {
    Unknown,
    NoPositions,
    Empty,
    Understaffed,
    Full,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum InventorySummary {
    Unavailable,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FormationSummary {
    /// Identity, leader, purpose and nullable own location; never inferred from children.
    pub formation: FormationRecord,
    pub child_count: u64,
    pub descendant_count: u64,
    pub direct: StaffingCounts,
    pub total: StaffingCounts,
    pub staffing_status: StaffingStatus,
    pub inventory: InventorySummary,
}

impl Database {
    /// All summaries in one country from a consistent read snapshot, ordered by ID.
    pub fn formation_summaries(
        &self,
        campaign: &str,
        country: &str,
    ) -> PersistenceResult<Vec<FormationSummary>> {
        let connection = self
            .connection
            .try_lock()
            .map_err(|_| "Database unavailable during transaction")?;
        let snapshot = connection.unchecked_transaction()?;
        summarize(&snapshot, campaign, country)
    }
}

impl TransactionContext<'_> {
    /// Includes the caller's uncommitted assignment/hierarchy changes without writing.
    pub fn formation_summaries(
        &self,
        campaign: &str,
        country: &str,
    ) -> PersistenceResult<Vec<FormationSummary>> {
        summarize(self.connection(), campaign, country)
    }
}

pub(crate) fn summarize(
    connection: &Connection,
    campaign: &str,
    country: &str,
) -> PersistenceResult<Vec<FormationSummary>> {
    let formations = read_country(connection, campaign, country)?;
    let direct = direct_counts(connection, campaign, country)?;
    let mut summaries = BTreeMap::new();
    for formation in formations {
        let counts = direct
            .get(&formation.id)
            .cloned()
            .ok_or("Missing formation staffing row")?;
        summaries.insert(
            formation.id.clone(),
            FormationSummary {
                formation,
                child_count: 0,
                descendant_count: 0,
                direct: counts.clone(),
                total: counts,
                staffing_status: StaffingStatus::Unknown,
                inventory: InventorySummary::Unavailable,
            },
        );
    }
    // Add each formation's direct contribution once to each ancestor. Never sum an
    // already aggregated child again, and do not rely on ID/name/echelon ordering.
    let contributions: Vec<_> = summaries
        .values()
        .map(|s| {
            (
                s.formation.id.clone(),
                s.formation.parent_id.clone(),
                s.direct.clone(),
            )
        })
        .collect();
    for (id, parent, counts) in contributions {
        add_to_ancestors(&mut summaries, &id, parent, &counts)?;
    }
    for summary in summaries.values_mut() {
        summary.staffing_status = staffing_status(&summary.total);
    }
    Ok(summaries.into_values().collect())
}

fn add_to_ancestors(
    summaries: &mut BTreeMap<String, FormationSummary>,
    id: &str,
    mut parent: Option<String>,
    counts: &StaffingCounts,
) -> PersistenceResult<()> {
    let mut seen = BTreeSet::from([id.to_owned()]);
    let mut immediate = true;
    while let Some(parent_id) = parent {
        if !seen.insert(parent_id.clone()) {
            return Err("Formation hierarchy contains a cycle".into());
        }
        let ancestor = summaries
            .get_mut(&parent_id)
            .ok_or("Formation parent outside summary scope")?;
        ancestor.descendant_count += 1;
        ancestor.child_count += u64::from(immediate);
        merge_counts(&mut ancestor.total, counts)?;
        parent = ancestor.formation.parent_id.clone();
        immediate = false;
    }
    Ok(())
}

fn merge_counts(target: &mut StaffingCounts, source: &StaffingCounts) -> PersistenceResult<()> {
    target.assigned = target
        .assigned
        .checked_add(source.assigned)
        .ok_or("Personnel count overflow")?;
    target.slots = add_known(target.slots, source.slots)?;
    target.vacancies = add_known(target.vacancies, source.vacancies)?;
    target.command_slots = add_known(target.command_slots, source.command_slots)?;
    target.vacant_command_slots =
        add_known(target.vacant_command_slots, source.vacant_command_slots)?;
    Ok(())
}

fn add_known(left: Option<u64>, right: Option<u64>) -> PersistenceResult<Option<u64>> {
    match (left, right) {
        (Some(left), Some(right)) => Ok(Some(
            left.checked_add(right).ok_or("Staffing count overflow")?,
        )),
        _ => Ok(None),
    }
}

fn staffing_status(counts: &StaffingCounts) -> StaffingStatus {
    match (counts.slots, counts.assigned) {
        (None, _) => StaffingStatus::Unknown,
        (Some(0), _) => StaffingStatus::NoPositions,
        (Some(_), 0) => StaffingStatus::Empty,
        (Some(slots), assigned) if slots == assigned => StaffingStatus::Full,
        _ => StaffingStatus::Understaffed,
    }
}

fn direct_counts(
    connection: &Connection,
    campaign: &str,
    country: &str,
) -> PersistenceResult<BTreeMap<String, StaffingCounts>> {
    let mut statement = connection.prepare(
        "SELECT f.id, s.formation_id IS NOT NULL, count(b.id), count(a.person_id),
         coalesce(sum(CASE WHEN json_extract(b.specification,'$.role') IN
           ('team_leader','squad_leader','platoon_leader','company_commander','battalion_commander') THEN 1 ELSE 0 END),0),
         coalesce(sum(CASE WHEN a.person_id IS NULL AND json_extract(b.specification,'$.role') IN
           ('team_leader','squad_leader','platoon_leader','company_commander','battalion_commander') THEN 1 ELSE 0 END),0)
         FROM formation f
         LEFT JOIN formation_template_snapshot s ON s.formation_id=f.id AND s.campaign_id=f.campaign_id
         LEFT JOIN formation_billet b ON b.formation_id=f.id AND b.campaign_id=f.campaign_id
         LEFT JOIN personnel_assignment a ON a.billet_id=b.id AND a.campaign_id=b.campaign_id
         WHERE f.campaign_id=?1 AND f.country_id=?2 GROUP BY f.id"
    )?;
    let rows = statement.query_map(params![campaign, country], |r| {
        let known: bool = r.get(1)?;
        let slots: u64 = read_count(r, 2)?;
        let assigned: u64 = read_count(r, 3)?;
        let commands: u64 = read_count(r, 4)?;
        let vacant_commands: u64 = read_count(r, 5)?;
        Ok((
            r.get(0)?,
            StaffingCounts {
                assigned,
                slots: known.then_some(slots),
                vacancies: known.then_some(slots - assigned),
                command_slots: known.then_some(commands),
                vacant_command_slots: known.then_some(vacant_commands),
            },
        ))
    })?;
    Ok(rows.collect::<rusqlite::Result<_>>()?)
}

fn read_count(row: &rusqlite::Row<'_>, index: usize) -> rusqlite::Result<u64> {
    let value: i64 = row.get(index)?;
    u64::try_from(value).map_err(|_| rusqlite::Error::IntegralValueOutOfRange(index, value))
}

#[cfg(test)]
mod tests;
