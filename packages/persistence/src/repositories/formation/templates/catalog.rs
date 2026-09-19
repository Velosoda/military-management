use crate::PersistenceResult;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

pub const BUILTIN_CATALOG: &str = include_str!("../../../../../domain/src/formation/catalog.json");

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MilitaryType {
    Infantry,
}
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ChildTemplate {
    pub template_id: String,
    pub revision: u32,
    pub count: u32,
}
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct CompatibleChild {
    pub template_id: String,
    pub revision: u32,
}
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct BilletSpecification {
    pub role: String,
    pub count: u32,
    pub eligibility: String,
    pub certificates: Vec<String>,
    pub equipment: Vec<String>,
}
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct FormationTemplate {
    pub id: String,
    pub revision: u32,
    pub name: String,
    pub kind: String,
    pub military_type: MilitaryType,
    pub purpose: String,
    pub children: Vec<ChildTemplate>,
    pub compatible_children: Vec<CompatibleChild>,
    pub billets: Vec<BilletSpecification>,
}

pub fn nonblank(value: &str) -> PersistenceResult<()> {
    if value.trim().is_empty() || value.contains('\0') {
        return Err("Expected nonblank text".into());
    }
    Ok(())
}
fn count(value: u32) -> PersistenceResult<()> {
    if !(1..=10000).contains(&value) {
        return Err("Catalog count/revision must be between 1 and 10000".into());
    }
    Ok(())
}
fn member(value: &str, allowed: &[&str]) -> PersistenceResult<()> {
    if !allowed.contains(&value) {
        return Err(format!("Unknown catalog value: {value}").into());
    }
    Ok(())
}
fn list(values: &[String], allowed: &[&str]) -> PersistenceResult<()> {
    let mut seen = BTreeSet::new();
    for value in values {
        member(value, allowed)?;
        if !seen.insert(value) {
            return Err("Duplicate catalog value".into());
        }
    }
    Ok(())
}
pub fn level(kind: &str) -> PersistenceResult<usize> {
    ["team", "squad", "platoon", "company", "battalion"]
        .iter()
        .position(|value| *value == kind)
        .ok_or_else(|| "Unknown formation kind".into())
}
fn validate_billet(b: &BilletSpecification, purpose: &str) -> PersistenceResult<()> {
    count(b.count)?;
    let expected = match b.role.as_str() {
        "team_leader" | "squad_leader" => "nco",
        "platoon_leader" | "company_commander" | "battalion_commander" => "officer",
        "recruit" => "recruit",
        _ => "enlisted",
    };
    if b.eligibility != expected {
        return Err("Billet eligibility does not match its role".into());
    }

    member(
        &b.role,
        &[
            "team_leader",
            "squad_leader",
            "platoon_leader",
            "company_commander",
            "battalion_commander",
            "automatic_rifleman",
            "grenadier",
            "rifleman",
            "recruit",
        ],
    )?;
    member(&b.eligibility, &["recruit", "enlisted", "nco", "officer"])?;
    list(&b.certificates, &["basic_training"])?;
    list(
        &b.equipment,
        &[
            "rifle",
            "automatic_weapon",
            "grenade_launcher",
            "helmet",
            "body_armor",
            "clothing",
        ],
    )?;
    if purpose == "operational" && !b.certificates.iter().any(|c| c == "basic_training") {
        return Err("Operational billets require Basic Training".into());
    }
    if b.role == "recruit"
        && (purpose != "training" || b.eligibility != "recruit" || !b.certificates.is_empty())
    {
        return Err("Invalid recruit requirements".into());
    }
    Ok(())
}
pub fn parse_catalog(json: &str) -> PersistenceResult<Vec<FormationTemplate>> {
    let catalog: Vec<FormationTemplate> = serde_json::from_str(json)?;
    if catalog.is_empty() {
        return Err("Expected nonempty catalog".into());
    }
    let mut index = BTreeMap::new();
    for template in &catalog {
        nonblank(&template.id)?;
        nonblank(&template.name)?;
        count(template.revision)?;
        level(&template.kind)?;
        member(&template.purpose, &["operational", "training"])?;
        if template.kind == "team" && template.purpose != "operational" {
            return Err("Training templates do not create combat teams".into());
        }
        if index
            .insert((&template.id, template.revision), template)
            .is_some()
        {
            return Err("Duplicate template revision".into());
        }
        for billet in &template.billets {
            validate_billet(billet, &template.purpose)?;
        }
    }
    for template in &catalog {
        let mut seen = BTreeSet::new();
        for child in &template.compatible_children {
            nonblank(&child.template_id)?;
            count(child.revision)?;

            let key = (&child.template_id, child.revision);
            if !seen.insert(key) {
                return Err("Duplicate child reference".into());
            }
            let target = index.get(&key).ok_or("Missing child template")?;
            if target.purpose != template.purpose
                || target.military_type != template.military_type
                || level(&template.kind)? != level(&target.kind)? + 1
            {
                return Err("Incompatible or recursive template hierarchy".into());
            }
        }
        let mut defaults = BTreeSet::new();
        for child in &template.children {
            count(child.count)?;
            let key = (&child.template_id, child.revision);
            if !seen.contains(&key) || !defaults.insert(key) {
                return Err("Default children must be unique and compatible".into());
            }
        }
    }
    Ok(catalog)
}
