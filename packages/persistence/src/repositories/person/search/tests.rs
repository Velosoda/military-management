use super::*;
use crate::person::tests::{person, setup};
fn category_filter(field: &str, value: &str) -> PersonFilter {
    PersonFilter::In {
        field: field.into(),
        values: vec![value.into()],
    }
}
fn range(field: &str, min: Option<i64>, max: Option<i64>) -> PersonFilter {
    PersonFilter::Range {
        field: field.into(),
        min,
        max,
    }
}
fn query(filters: Vec<PersonFilter>) -> PersonSearch {
    PersonSearch {
        filters,
        ..Default::default()
    }
}
#[test]
fn combines_filters_and_keeps_former_people_in_stable_pages_after_reopen() {
    let fixture = setup();
    fixture
        .database()
        .transaction(|tx| {
            for (id, status, leadership) in [
                ("c", "available", 80),
                ("a", "retired", 70),
                ("b", "available", 60),
            ] {
                let mut p = person();
                p.id = id.into();
                p.health_status = "healthy".into();
                p.military_service.as_mut().unwrap().separation_reason =
                    (status == "retired").then(|| status.into());
                p.wound_severity = None;
                p.leadership = leadership;
                tx.insert_person(&p)?;
            }
            Ok(())
        })
        .unwrap();
    let db = Database::open_read_only(fixture.path()).unwrap();
    let first = db
        .search_people(
            "campaign",
            &PersonSearch {
                limit: 2,
                ..Default::default()
            },
        )
        .unwrap();
    assert_eq!(
        first
            .people
            .iter()
            .map(|p| p.id.as_str())
            .collect::<Vec<_>>(),
        vec!["a", "b"]
    );
    assert_eq!(first.next_after_id.as_deref(), Some("b"));
    let last = db
        .search_people(
            "campaign",
            &PersonSearch {
                limit: 2,
                after_id: first.next_after_id,
                ..Default::default()
            },
        )
        .unwrap();
    assert_eq!(last.people[0].id, "c");
    assert!(last.next_after_id.is_none());
    let filters = query(vec![
        category_filter("status", "available"),
        category_filter("career_track", "officer"),
        range("leadership", Some(70), Some(100)),
    ]);
    assert_eq!(
        db.search_people("campaign", &filters).unwrap().people[0].id,
        "c"
    );
    assert!(db
        .search_people("other", &filters)
        .unwrap()
        .people
        .is_empty());
    drop(db);
    fixture.close().unwrap();
}
#[test]
fn all_stored_fields_are_filterable_with_inclusive_bounds_and_category_alternatives() {
    let fixture = setup();
    fixture
        .database()
        .transaction(|tx| tx.insert_person(&person()))
        .unwrap();
    for (field, value) in [
        ("id", "person"),
        ("country_id", "serving"),
        ("citizenship_country_id", "citizenship"),
        ("rank_id", "recruit"),
        ("career_track", "officer"),
        ("training_stage", "recruit"),
        ("status", "recovering"),
        ("wound_severity", "major"),
    ] {
        assert_eq!(
            fixture
                .database()
                .search_people("campaign", &query(vec![category_filter(field, value)]))
                .unwrap()
                .people
                .len(),
            1,
            "{field}"
        );
    }
    for (field, value) in [
        ("marksmanship", 4),
        ("fieldcraft", 3),
        ("fitness", 20),
        ("discipline", 2),
        ("technical", 0),
        ("leadership", 10),
        ("experience", 0),
        ("birth_day", 5000),
        ("joined_at", 18408960),
        ("created_at", 18408960),
        ("updated_at", 18408960),
    ] {
        assert_eq!(
            fixture
                .database()
                .search_people(
                    "campaign",
                    &query(vec![range(field, Some(value), Some(value))])
                )
                .unwrap()
                .people
                .len(),
            1,
            "{field}"
        );
        assert!(
            fixture
                .database()
                .search_people(
                    "campaign",
                    &query(vec![range(field, Some(value + 1), None)])
                )
                .unwrap()
                .people
                .is_empty(),
            "{field}"
        );
    }
    let choices = PersonFilter::In {
        field: "status".into(),
        values: vec!["available".into(), "recovering".into()],
    };
    assert_eq!(
        fixture
            .database()
            .search_people("campaign", &query(vec![choices]))
            .unwrap()
            .people
            .len(),
        1
    );
    assert!(fixture
        .database()
        .search_people("campaign", &query(vec![PersonFilter::NoActiveWound]))
        .unwrap()
        .people
        .is_empty());
    fixture.close().unwrap();
}
#[test]
fn name_search_is_literal_and_queries_are_read_only_even_for_sql_like_inputs() {
    let fixture = setup();
    let mut p = person();
    p.name = "Alex 100%_ O'Neil".into();
    p.health_status = "unknown".into();
    p.military_service.as_mut().unwrap().separation_reason = Some("retired".into());
    p.wound_severity = None;
    fixture
        .database()
        .transaction(|tx| tx.insert_person(&p))
        .unwrap();
    let before = std::fs::read(fixture.path()).unwrap();
    for needle in ["aLEX", "%_", "O'Neil"] {
        assert_eq!(
            fixture
                .database()
                .search_people(
                    "campaign",
                    &query(vec![
                        PersonFilter::NameContains(needle.into()),
                        PersonFilter::NoActiveWound
                    ])
                )
                .unwrap()
                .people
                .len(),
            1
        );
    }
    for needle in ["%missing", "' OR 1=1 --"] {
        assert!(fixture
            .database()
            .search_people(
                "campaign",
                &query(vec![PersonFilter::NameContains(needle.into())])
            )
            .unwrap()
            .people
            .is_empty());
    }
    assert_eq!(std::fs::read(fixture.path()).unwrap(), before);
    fixture.close().unwrap();
}
#[test]
fn rejects_unknown_fields_wrong_operators_invalid_ranges_and_unbounded_requests() {
    let fixture = setup();
    let bad = vec![
        category_filter("assignment", "a"),
        category_filter("name OR 1=1", "a"),
        category_filter("status", "invalid"),
        category_filter("fitness", "20"),
        range("status", Some(1), None),
        range("age", Some(-1), None),
        range("fitness", Some(101), None),
        range("fitness", Some(20), Some(10)),
        range("experience", None, None),
        PersonFilter::In {
            field: "status".into(),
            values: vec![],
        },
        PersonFilter::NameContains("\0".into()),
        PersonFilter::NameContains(" ".into()),
    ];
    for filter in bad {
        assert!(fixture
            .database()
            .search_people("campaign", &query(vec![filter]))
            .is_err());
    }
    for request in [
        PersonSearch {
            limit: 0,
            ..Default::default()
        },
        PersonSearch {
            limit: 201,
            ..Default::default()
        },
        PersonSearch {
            filters: vec![PersonFilter::NoActiveWound; 33],
            ..Default::default()
        },
        PersonSearch {
            after_id: Some("".into()),
            ..Default::default()
        },
    ] {
        assert!(fixture
            .database()
            .search_people("campaign", &request)
            .is_err());
    }
    assert!(fixture
        .database()
        .search_people("", &PersonSearch::default())
        .is_err());
    fixture.close().unwrap();
}
#[test]
fn age_filters_follow_campaign_birthdays_including_leap_day_and_transaction_state() {
    let fixture = setup();
    let mut p = person();
    p.birth_day = birthday_cutoff(1984, 2, 29);
    fixture
        .database()
        .transaction(|tx| {
            tx.insert_person(&p)?;
            for (month, day, age) in [(2, 28, 20), (3, 1, 21)] {
                tx.connection().execute(
                    "UPDATE campaign SET game_time_minutes = ?",
                    [birthday_cutoff(2005, month, day) * 1440],
                )?;
                assert_eq!(
                    tx.search_people("campaign", &query(vec![range("age", Some(age), Some(age))]))?
                        .people
                        .len(),
                    1
                );
                assert!(tx
                    .search_people("campaign", &query(vec![range("age", Some(age + 1), None)]))?
                    .people
                    .is_empty());
                assert!(tx
                    .search_people("campaign", &query(vec![range("age", None, Some(age - 1))]))?
                    .people
                    .is_empty());
            }
            Ok(())
        })
        .unwrap();
    assert!(fixture
        .database()
        .search_people("missing", &query(vec![range("age", Some(20), None)]))
        .unwrap()
        .people
        .is_empty());
    fixture.close().unwrap();
}
#[test]
fn calendar_round_trips_historical_and_extreme_days() {
    for day in [-100_000_000, -719528, -25567, -1, 0, 1, 12477, 100_000_000] {
        let (y, m, d) = civil(day);
        assert_eq!(birthday_cutoff(y, m, d), day);
    }
    assert_eq!(civil(0), (1970, 1, 1));
    assert_eq!(birthday_cutoff(1983, 2, 29), birthday_cutoff(1983, 2, 28));
    for day in (-800000..800000).step_by(97) {
        let (y, m, d) = civil(day);
        assert_eq!(birthday_cutoff(y, m, d), day);
    }
}

#[test]
fn age_filters_do_not_treat_future_birthdays_as_negative_ages() {
    let fixture = setup();
    let mut p = person();
    p.birth_day = birthday_cutoff(2010, 1, 1);
    p.military_service.as_mut().unwrap().joined_at = p.birth_day * 1440;
    p.created_at = p.military_service.as_mut().unwrap().joined_at;
    p.updated_at = p.military_service.as_mut().unwrap().joined_at;
    fixture
        .database()
        .transaction(|tx| tx.insert_person(&p))
        .unwrap();
    assert!(fixture
        .database()
        .search_people("campaign", &query(vec![range("age", None, Some(30))]))
        .unwrap()
        .people
        .is_empty());
    fixture.close().unwrap();
}

#[test]
fn searches_distinguish_absent_current_and_former_service_without_losing_health() {
    let fixture = setup();
    fixture
        .database()
        .transaction(|tx| {
            for (id, separation) in [
                ("current", None),
                ("former", Some("retired")),
                ("civilian", None),
            ] {
                let mut p = person();
                p.id = id.into();
                if id == "civilian" {
                    p.military_service = None;
                } else {
                    p.military_service.as_mut().unwrap().separation_reason =
                        separation.map(str::to_string);
                }
                tx.insert_person(&p)?;
            }
            Ok(())
        })
        .unwrap();
    for (state, id) in [
        ("none", "civilian"),
        ("current", "current"),
        ("former", "former"),
    ] {
        let result = fixture
            .database()
            .search_people(
                "campaign",
                &query(vec![
                    category_filter("service_state", state),
                    category_filter("health_status", "recovering"),
                ]),
            )
            .unwrap();
        assert_eq!(result.people.len(), 1);
        assert_eq!(result.people[0].id, id);
    }
    let former = fixture
        .database()
        .search_people(
            "campaign",
            &query(vec![category_filter("separation_reason", "retired")]),
        )
        .unwrap();
    assert_eq!(former.people[0].id, "former");
    let result = fixture
        .database()
        .search_people(
            "campaign",
            &query(vec![
                category_filter("service_state", "none"),
                category_filter("rank_id", "recruit"),
            ]),
        )
        .unwrap();
    assert!(result.people.is_empty());
    let all = fixture
        .database()
        .search_people("campaign", &query(vec![]))
        .unwrap();
    assert_eq!(all.people.len(), 3);
    fixture.close().unwrap();
}
