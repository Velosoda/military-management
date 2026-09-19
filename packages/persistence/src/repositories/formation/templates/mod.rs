mod catalog;
use super::{FormationKind, FormationRecord};
use crate::{Database, PersistenceResult, TransactionContext};
pub use catalog::{
    parse_catalog as parse_formation_catalog, BilletSpecification, FormationTemplate, MilitaryType,
    BUILTIN_CATALOG,
};
use rusqlite::{params, OptionalExtension};
use std::collections::BTreeSet;

#[derive(Debug, Clone)]
pub struct CreateFormationTree {
    pub campaign_id: String,
    pub country_id: String,
    pub root_id: String,
    pub name: String,
    pub template_id: String,
    pub revision: u32,
}
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FormationBilletRecord {
    pub id: String,
    pub campaign_id: String,
    pub formation_id: String,
    pub specification: BilletSpecification,
}
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FormationTree {
    pub formations: Vec<FormationRecord>,
    pub billets: Vec<FormationBilletRecord>,
}
struct PlannedNode {
    formation: FormationRecord,
    template: FormationTemplate,
}
struct Plan {
    nodes: Vec<PlannedNode>,
    billets: Vec<FormationBilletRecord>,
    ids: BTreeSet<String>,
}
impl Plan {
    fn reserve(&mut self, id: &str) -> PersistenceResult<()> {
        if self.ids.len() >= 10000 || !self.ids.insert(id.to_owned()) {
            return Err("Creation exceeds record budget or duplicates an ID".into());
        }
        Ok(())
    }
    fn expand(
        &mut self,
        request: &CreateFormationTree,
        template: &FormationTemplate,
        catalog: &[FormationTemplate],
        id: String,
        parent_id: Option<String>,
        name: String,
    ) -> PersistenceResult<()> {
        self.reserve(&id)?;
        let personnel = template.billets.iter().try_fold(0u32, |total, b| {
            total.checked_add(b.count).ok_or("Billet count overflow")
        })?;
        let children = template.children.iter().try_fold(0u32, |total, c| {
            total.checked_add(c.count).ok_or("Child count overflow")
        })?;
        self.nodes.push(PlannedNode {
            formation: FormationRecord {
                id: id.clone(),
                campaign_id: request.campaign_id.clone(),
                country_id: request.country_id.clone(),
                name,
                kind: FormationKind::try_from(template.kind.as_str())?,
                purpose: template.purpose.clone(),
                parent_id,
                leader_id: None,
                location_cell_id: None,
                target_personnel: Some(personnel),
                target_children: children,
            },
            template: template.clone(),
        });
        let mut slot = 0;
        for specification in &template.billets {
            for _ in 0..specification.count {
                let billet_id = format!("{id}/billet/{slot}");
                slot += 1;
                self.reserve(&billet_id)?;
                let mut specification = specification.clone();
                specification.count = 1;
                self.billets.push(FormationBilletRecord {
                    id: billet_id,
                    campaign_id: request.campaign_id.clone(),
                    formation_id: id.clone(),
                    specification,
                });
            }
        }
        let mut ordinal = 0;
        for child in &template.children {
            let target = catalog
                .iter()
                .find(|t| t.id == child.template_id && t.revision == child.revision)
                .ok_or("Missing child template")?;
            for number in 1..=child.count {
                let child_id = format!("{id}/child/{ordinal}");
                ordinal += 1;
                self.expand(
                    request,
                    target,
                    catalog,
                    child_id,
                    Some(id.clone()),
                    format!("{number} {}", target.name),
                )?;
            }
        }
        Ok(())
    }
}
fn plan(request: &CreateFormationTree, json: &str) -> PersistenceResult<Plan> {
    for text in [
        &request.campaign_id,
        &request.country_id,
        &request.root_id,
        &request.name,
    ] {
        catalog::nonblank(text)?;
    }
    let catalog = parse_formation_catalog(json)?;
    let template = catalog
        .iter()
        .find(|t| t.id == request.template_id && t.revision == request.revision)
        .ok_or("Unknown template revision")?;
    if template.kind == "team" {
        return Err("Teams require a squad parent and cannot be created standalone".into());
    }
    let mut plan = Plan {
        nodes: Vec::new(),
        billets: Vec::new(),
        ids: BTreeSet::new(),
    };
    plan.expand(
        request,
        template,
        &catalog,
        request.root_id.clone(),
        None,
        request.name.clone(),
    )?;
    Ok(plan)
}
impl Database {
    /// Uses the embedded shared catalog. Root ID must be new; retries never replace a tree.
    pub fn create_formation_tree(
        &self,
        request: &CreateFormationTree,
    ) -> PersistenceResult<FormationTree> {
        self.transaction(|tx| tx.create_formation_tree(request))
    }
    pub fn formation_billets(
        &self,
        campaign: &str,
        formation: &str,
    ) -> PersistenceResult<Vec<FormationBilletRecord>> {
        let connection = self
            .connection
            .try_lock()
            .map_err(|_| "Database unavailable during transaction")?;
        read_billets(&connection, campaign, formation)
    }
    pub fn formation_template(
        &self,
        campaign: &str,
        formation: &str,
    ) -> PersistenceResult<Option<FormationTemplate>> {
        let connection = self
            .connection
            .try_lock()
            .map_err(|_| "Database unavailable during transaction")?;
        let json: Option<String> = connection.query_row("SELECT definition FROM formation_template_snapshot WHERE campaign_id=?1 AND formation_id=?2", params![campaign, formation], |row| row.get(0)).optional()?;
        json.map(|value| serde_json::from_str(&value).map_err(Into::into))
            .transpose()
    }
}
fn read_billets(
    connection: &rusqlite::Connection,
    campaign: &str,
    formation: &str,
) -> PersistenceResult<Vec<FormationBilletRecord>> {
    let mut statement = connection.prepare("SELECT id, specification FROM formation_billet WHERE campaign_id=?1 AND formation_id=?2 ORDER BY id COLLATE BINARY")?;
    let rows = statement.query_map(params![campaign, formation], |row| {
        Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
    })?;
    rows.map(|row| {
        let (id, json) = row?;
        Ok(FormationBilletRecord {
            id,
            campaign_id: campaign.into(),
            formation_id: formation.into(),
            specification: serde_json::from_str(&json)?,
        })
    })
    .collect()
}
impl TransactionContext<'_> {
    pub fn create_formation_tree(
        &self,
        request: &CreateFormationTree,
    ) -> PersistenceResult<FormationTree> {
        self.create_formation_tree_from_catalog(request, BUILTIN_CATALOG)
    }
    /// Validates custom authored content identically to the embedded catalog.
    pub fn create_formation_tree_from_catalog(
        &self,
        request: &CreateFormationTree,
        json: &str,
    ) -> PersistenceResult<FormationTree> {
        let plan = plan(request, json)?;
        // A savepoint also prevents partial trees when a caller catches an error.
        self.connection()
            .execute_batch("SAVEPOINT create_formation_tree")?;
        let result = self.persist_plan(&plan);
        match result {
            Ok(()) => {
                self.connection()
                    .execute_batch("RELEASE create_formation_tree")?;
            }
            Err(error) => {
                self.connection().execute_batch(
                    "ROLLBACK TO create_formation_tree; RELEASE create_formation_tree",
                )?;
                return Err(error);
            }
        }
        Ok(FormationTree {
            formations: plan.nodes.into_iter().map(|node| node.formation).collect(),
            billets: plan.billets,
        })
    }
    fn persist_plan(&self, plan: &Plan) -> PersistenceResult<()> {
        for node in &plan.nodes {
            let existing: Option<String> = self.connection().query_row(
                "SELECT definition FROM formation_template_snapshot WHERE json_extract(definition,'$.id')=?1 AND json_extract(definition,'$.revision')=?2 LIMIT 1",
                params![node.template.id, node.template.revision], |row| row.get(0)
            ).optional()?;
            if let Some(existing) = existing {
                let definition: FormationTemplate = serde_json::from_str(&existing)?;
                if definition != node.template {
                    return Err("Changed template content requires a new revision".into());
                }
            }

            self.insert_template_formation(&node.formation)?;
            self.connection().execute("INSERT INTO formation_template_snapshot(campaign_id,formation_id,definition,military_type) VALUES (?1,?2,?3,'infantry')", params![node.formation.campaign_id, node.formation.id, serde_json::to_string(&node.template)?])?;
        }
        for billet in &plan.billets {
            self.connection().execute("INSERT INTO formation_billet(id,campaign_id,formation_id,specification) VALUES (?1,?2,?3,?4)", params![billet.id, billet.campaign_id, billet.formation_id, serde_json::to_string(&billet.specification)?])?;
        }
        let invalid: bool = self.connection().query_row(
            "SELECT EXISTS(SELECT 1 FROM invalid_template_parent)",
            [],
            |row| row.get(0),
        )?;
        if invalid {
            return Err("Invalid template parent relationship".into());
        }
        Ok(())
    }
}
#[cfg(test)]
mod tests;
