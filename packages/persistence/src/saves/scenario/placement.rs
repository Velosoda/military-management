use crate::{
    formation::{
        assignment::{validate_assignment_eligibility, AssignPerson, EligibilityRejection},
        templates::{FormationBilletRecord, FormationTree},
        FormationRecord,
    },
    person::PersonRecord,
    PersistenceResult, TransactionContext,
};
use std::collections::BTreeMap;

/// New trees only: consume available positions in stable ID order, using normal eligibility.
pub(super) struct Vacancies {
    formations: BTreeMap<String, FormationRecord>,
    billets: BTreeMap<String, FormationBilletRecord>,
}
impl Vacancies {
    pub(super) fn new(trees: Vec<FormationTree>) -> Self {
        let mut result = Self {
            formations: BTreeMap::new(),
            billets: BTreeMap::new(),
        };
        for tree in trees {
            result
                .formations
                .extend(tree.formations.into_iter().map(|f| (f.id.clone(), f)));
            result
                .billets
                .extend(tree.billets.into_iter().map(|b| (b.id.clone(), b)));
        }
        result
    }

    pub(super) fn place(
        &mut self,
        tx: &TransactionContext<'_>,
        person: &PersonRecord,
        purpose: &str,
    ) -> PersistenceResult<()> {
        let evidence = tx.certificate_qualifications();
        let mut selected = None;
        for (id, billet) in &self.billets {
            let formation = self
                .formations
                .get(&billet.formation_id)
                .ok_or("Missing formation for scenario billet")?;
            if formation.purpose != purpose {
                continue;
            }
            match validate_assignment_eligibility(
                person,
                formation,
                &billet.specification,
                &evidence,
            ) {
                Ok(()) => {
                    selected = Some(id.clone());
                    break;
                }
                Err(error) if error.downcast_ref::<EligibilityRejection>().is_some() => continue,
                Err(error) => return Err(error),
            }
        }
        let Some(billet) = selected else {
            return Ok(());
        };
        let country = &person
            .military_service
            .as_ref()
            .ok_or("Starting person has no service")?
            .country_id;
        tx.assign_person(
            &AssignPerson {
                campaign_id: person.campaign_id.clone(),
                country_id: country.clone(),
                person_id: person.id.clone(),
                expected_billet_id: None,
                billet_id: Some(billet.clone()),
                reason: "Initial placement by PeacefulSmallArmy scenario".into(),
            },
            &evidence,
        )?;
        self.billets.remove(&billet);
        Ok(())
    }
}
