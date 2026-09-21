use super::{read_row, PersonRecord, COLUMNS};
use crate::{Database, PersistenceResult, TransactionContext};
use rusqlite::{params_from_iter, types::Value, Connection, OptionalExtension};

/// Fields are checked against a fixed allowlist; values are always SQL parameters.
#[derive(Debug, Clone)]
pub enum PersonFilter {
    In {
        field: String,
        values: Vec<String>,
    },
    Range {
        field: String,
        min: Option<i64>,
        max: Option<i64>,
    },
    NameContains(String),
    NoActiveWound,
    /// Direct assignment only; descendants are queried by formation aggregation later.
    AssignedTo {
        formation_id: String,
    },
    Unassigned,
}
#[derive(Debug, Clone)]
pub struct PersonSearch {
    pub filters: Vec<PersonFilter>,
    pub after_id: Option<String>,
    pub limit: u16,
}
impl Default for PersonSearch {
    fn default() -> Self {
        Self {
            filters: vec![],
            after_id: None,
            limit: 50,
        }
    }
}
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PersonPage {
    pub people: Vec<PersonRecord>,
    /// Present only when another matching row existed in this read snapshot.
    pub next_after_id: Option<String>,
}
impl Database {
    pub fn search_people(
        &self,
        campaign_id: &str,
        query: &PersonSearch,
    ) -> PersistenceResult<PersonPage> {
        let connection = self
            .connection
            .try_lock()
            .map_err(|_| "Database unavailable during transaction")?;
        let snapshot = connection.unchecked_transaction()?;
        search_ordered(&snapshot, campaign_id, query, None)
    }
}
impl TransactionContext<'_> {
    pub fn search_people(
        &self,
        campaign_id: &str,
        query: &PersonSearch,
    ) -> PersistenceResult<PersonPage> {
        search_ordered(self.connection(), campaign_id, query, None)
    }
}
fn text(value: &str) -> PersistenceResult<()> {
    if value.trim().is_empty() || value.contains('\0') || value.len() > 1024 {
        return Err("Search text must be nonblank, at most 1024 bytes, and contain no NUL".into());
    }
    Ok(())
}
fn category(field: &str, value: &str) -> bool {
    match field {
        "id" | "country_id" | "citizenship_country_id" | "rank_id" => true,
        "career_track" => ["enlisted", "officer"].contains(&value),
        "training_stage" => ["recruit", "qualified"].contains(&value),
        "status" => [
            "available",
            "wounded",
            "recovering",
            "retired",
            "discharged",
            "killed",
            "unknown",
        ]
        .contains(&value),
        "health_status" => ["healthy", "wounded", "recovering", "dead", "unknown"].contains(&value),
        "service_state" => ["none", "current", "former"].contains(&value),
        "separation_reason" => ["retired", "discharged"].contains(&value),
        "wound_severity" => ["minor", "major", "severe"].contains(&value),
        _ => false,
    }
}
fn bounds(field: &str) -> Option<(i64, i64)> {
    match field {
        "marksmanship" | "fieldcraft" | "fitness" | "discipline" | "technical" | "leadership" => {
            Some((0, 100))
        }
        "experience" => Some((0, 9_007_199_254_740_991)),
        "birth_day" => Some((-100_000_000, 100_000_000)),
        "joined_at" | "created_at" | "updated_at" => Some((-144_000_000_000, 144_000_000_000)),
        "age" => Some((0, 600_000)),
        _ => None,
    }
}
pub(crate) fn search_ordered(
    connection: &Connection,
    campaign_id: &str,
    query: &PersonSearch,
    order: Option<(&str, bool, u32)>,
) -> PersistenceResult<PersonPage> {
    text(campaign_id)?;
    if query.limit == 0 || query.limit > 200 || query.filters.len() > 32 {
        return Err("Search accepts 1-200 rows and at most 32 filters".into());
    }
    let mut sql = format!("SELECT {COLUMNS} FROM person_search WHERE campaign_id = ?");
    let mut values = vec![Value::Text(campaign_id.into())];
    for filter in &query.filters {
        match filter {
            PersonFilter::AssignedTo { formation_id } => {
                text(formation_id)?;
                sql.push_str(" AND EXISTS(SELECT 1 FROM personnel_assignment a JOIN formation_billet b ON b.id=a.billet_id WHERE a.person_id=person_search.id AND a.campaign_id=person_search.campaign_id AND b.formation_id=?)");
                values.push(Value::Text(formation_id.clone()));
            }
            PersonFilter::Unassigned => sql.push_str(" AND NOT EXISTS(SELECT 1 FROM personnel_assignment a WHERE a.person_id=person_search.id AND a.campaign_id=person_search.campaign_id)"),
            PersonFilter::In {
                field,
                values: choices,
            } => {
                if choices.is_empty() || choices.len() > 32 {
                    return Err("Category filters require 1-32 choices".into());
                }
                for choice in choices {
                    text(choice)?;
                    if !category(field, choice) {
                        return Err("Unsupported categorical field or value".into());
                    }
                }
                sql.push_str(&format!(
                    " AND {field} IN ({})",
                    vec!["?"; choices.len()].join(",")
                ));
                values.extend(choices.iter().cloned().map(Value::Text));
            }
            PersonFilter::NameContains(name) => {
                text(name)?;
                // instr treats %, _, quotes and backslashes literally. SQLite lower is ASCII-only.
                sql.push_str(" AND instr(lower(name), lower(?)) > 0");
                values.push(Value::Text(name.clone()));
            }
            PersonFilter::NoActiveWound => sql.push_str(" AND wound_severity IS NULL"),
            PersonFilter::Range { field, min, max } => {
                let (low, high) = bounds(field).ok_or("Unsupported numeric/date field")?;
                if min.is_none() && max.is_none() {
                    return Err("Range requires a bound".into());
                }
                if min.iter().chain(max.iter()).any(|v| *v < low || *v > high)
                    || matches!((min, max), (Some(a), Some(b)) if a > b)
                {
                    return Err("Invalid search range".into());
                }
                if field == "age" {
                    let now: Option<i64> = connection
                        .query_row(
                            "SELECT game_time_minutes FROM campaign WHERE id = ?",
                            [campaign_id],
                            |r| r.get(0),
                        )
                        .optional()?;
                    if let Some(now) = now {
                        let (year, month, day) = civil(now.div_euclid(1440));
                        sql.push_str(" AND birth_day <= ?");
                        values.push(Value::Integer(now.div_euclid(1440)));
                        if let Some(min) = min {
                            sql.push_str(" AND birth_day <= ?");
                            values.push(Value::Integer(birthday_cutoff(year - min, month, day)));
                        }
                        if let Some(max) = max {
                            sql.push_str(" AND birth_day > ?");
                            values.push(Value::Integer(birthday_cutoff(
                                year - max - 1,
                                month,
                                day,
                            )));
                        }
                    } else {
                        sql.push_str(" AND 0");
                    }
                } else {
                    for (bound, operator) in [(min, ">="), (max, "<=")] {
                        if let Some(bound) = bound {
                            sql.push_str(&format!(" AND {field} {operator} ?"));
                            values.push(Value::Integer(*bound));
                        }
                    }
                }
            }
        }
    }
    if let Some(after) = &query.after_id {
        text(after)?;
        sql.push_str(" AND id COLLATE BINARY > ?");
        values.push(Value::Text(after.clone()));
    }
    if let Some((field, descending, offset)) = order {
        if offset > 1_000_000 || query.after_id.is_some() {
            return Err("Invalid sorted pagination".into());
        }
        let column = match field {
            "id" | "name" | "rank_id" | "status" | "career_track" | "training_stage" => field,
            "age" => "birth_day",
            other if bounds(other).is_some() => other,
            _ => return Err("Unsupported sort field".into()),
        };
        let desc = descending ^ (field == "age");
        sql.push_str(&format!(
            " ORDER BY {column} {} , id COLLATE BINARY ASC LIMIT ? OFFSET {offset}",
            if desc { "DESC" } else { "ASC" }
        ));
    } else {
        sql.push_str(" ORDER BY id COLLATE BINARY LIMIT ?");
    }
    values.push(Value::Integer(i64::from(query.limit) + 1));
    let mut statement = connection.prepare(&sql)?;
    let mut people = statement
        .query_map(params_from_iter(values), read_row)?
        .collect::<Result<Vec<_>, _>>()?;
    let next_after_id = if people.len() > usize::from(query.limit) {
        people.pop();
        people.last().map(|p| p.id.clone())
    } else {
        None
    };
    Ok(PersonPage {
        people,
        next_after_id,
    })
}

pub(crate) fn age_on_day(birth_day: i64, current_day: i64) -> i64 {
    let (birth_year, birth_month, birth_date) = civil(birth_day);
    let (year, month, date) = civil(current_day);
    year - birth_year - i64::from((month, date) < (birth_month, birth_date))
}

// Proleptic Gregorian calendar arithmetic over the same day range as Person.
// March-based 400-year eras avoid host clocks, time zones and SQLite's limited strftime range.
fn civil(days: i64) -> (i64, i64, i64) {
    let z = days + 719468;
    let era = z.div_euclid(146097);
    let day_of_era = z - era * 146097;
    let year_of_era =
        (day_of_era - day_of_era / 1460 + day_of_era / 36524 - day_of_era / 146096) / 365;
    let year = year_of_era + era * 400;
    let day_of_year = day_of_era - (365 * year_of_era + year_of_era / 4 - year_of_era / 100);
    let mp = (5 * day_of_year + 2) / 153;
    let day = day_of_year - (153 * mp + 2) / 5 + 1;
    let month = mp + if mp < 10 { 3 } else { -9 };
    (year + i64::from(month <= 2), month, day)
}
fn birthday_cutoff(mut year: i64, month: i64, mut day: i64) -> i64 {
    let leap = year % 4 == 0 && (year % 100 != 0 || year % 400 == 0);
    if month == 2 && day == 29 && !leap {
        day = 28;
    }
    year -= i64::from(month <= 2);
    let era = year.div_euclid(400);
    let yoe = year - era * 400;
    let mp = month + if month > 2 { -3 } else { 9 };
    era * 146097 + yoe * 365 + yoe / 4 - yoe / 100 + (153 * mp + 2) / 5 + day - 1 - 719468
}
#[cfg(test)]
mod tests;
