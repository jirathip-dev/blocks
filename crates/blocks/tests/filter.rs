use blocks::behave::{start, view};
use blocks::expr::{eval, Expr, Lit, State};
use blocks::{Block, Built, Filter, FilterClause, FilterField, FilterKind, FilterOp, Table, TableFilters};
use serde_json::{json, Value};

fn sample_table() -> Table {
    serde_json::from_value(json!({
        "type": "table",
        "id": "orders",
        "title": "Orders",
        "columns": [
            { "id": "id", "label": "ID", "kind": "text" },
            { "id": "status", "label": "Status", "kind": "tone", "facet": true },
            { "id": "region", "label": "Region", "kind": "pick", "facet": true, "options": [
                { "value": "us", "label": "United States" },
                { "value": "eu", "label": "Europe" },
                { "value": "ap", "label": "Asia-Pacific" }
            ]},
            { "id": "owner", "label": "Owner", "kind": "text", "facet": true },
            { "id": "amount", "label": "Amount", "kind": "money", "currency": "USD", "facet": true },
            { "id": "due", "label": "Due", "kind": "date", "facet": true },
            { "id": "paid", "label": "Paid", "kind": "check", "facet": true }
        ],
        "rows": [
            { "id": "r1", "cells": { "id": "ORD-1", "status": { "text": "open", "tone": "warn" }, "region": "us", "owner": "Mira Chen", "amount": 1200, "due": "2026-04-10", "paid": true } },
            { "id": "r2", "cells": { "id": "ORD-2", "status": { "text": "closed", "tone": "ok" }, "region": "eu", "owner": "Sam Lee", "amount": 500, "due": "2026-05-01", "paid": false } },
            { "id": "r3", "cells": { "id": "ORD-3", "status": { "text": "open", "tone": "warn" }, "region": "ap", "owner": "Mira Patel", "amount": 2500, "due": "2026-06-15", "paid": true } }
        ]
    }))
    .unwrap()
}

fn ids(table: &Table, active: &[FilterClause], query: &str) -> Vec<String> {
    table
        .rows
        .iter()
        .filter(|r| table.matches(r, active, query, false))
        .map(|r| r.id.clone())
        .collect()
}

#[test]
fn table_filter_fields_auto_upgrades_all_facet_column_kinds() {
    let t = sample_table();
    let fields = t.filter_fields();
    let summary: Vec<(&str, &FilterKind)> = fields.iter().map(|f| (f.id.as_str(), &f.kind)).collect();
    assert_eq!(
        summary,
        vec![
            ("status", &FilterKind::Pick),
            ("region", &FilterKind::Pick),
            ("owner", &FilterKind::Text),
            ("amount", &FilterKind::Number),
            ("due", &FilterKind::Date),
            ("paid", &FilterKind::Bool),
        ]
    );
    let amount = fields.iter().find(|f| f.id == "amount").unwrap();
    assert_eq!(amount.currency.as_deref(), Some("USD"));
    assert_eq!(amount.default_op(), FilterOp::Gt);
}

fn clause(field: &str, op: FilterOp, values: &[&str]) -> FilterClause {
    FilterClause {
        field: field.into(),
        op,
        values: values.iter().map(|s| (*s).into()).collect(),
    }
}

#[test]
fn filter_evaluator_matches_every_kind_and_operator() {
    let t = sample_table();

    assert_eq!(
        ids(&t, &[clause("status", FilterOp::Is, &["open"])], ""),
        vec!["r1", "r3"]
    );
    assert_eq!(
        ids(&t, &[clause("region", FilterOp::IsNot, &["eu"])], ""),
        vec!["r1", "r3"]
    );
    assert_eq!(
        ids(&t, &[clause("owner", FilterOp::Contains, &["mira"])], ""),
        vec!["r1", "r3"]
    );
    assert_eq!(
        ids(&t, &[clause("amount", FilterOp::Gt, &["1,000"])], ""),
        vec!["r1", "r3"]
    );
    assert_eq!(ids(&t, &[clause("amount", FilterOp::Lt, &["1000"])], ""), vec!["r2"]);
    assert_eq!(
        ids(&t, &[clause("amount", FilterOp::Between, &["500", "1200"])], ""),
        vec!["r1", "r2"]
    );
    assert_eq!(
        ids(
            &t,
            &[clause("due", FilterOp::Between, &["2026-04-01", "2026-05-15"])],
            ""
        ),
        vec!["r1", "r2"]
    );
    assert_eq!(ids(&t, &[clause("due", FilterOp::Gt, &["2026-05-01"])], ""), vec!["r3"]);
    assert_eq!(
        ids(&t, &[clause("paid", FilterOp::Is, &["true"])], ""),
        vec!["r1", "r3"]
    );
    assert_eq!(ids(&t, &[clause("paid", FilterOp::Is, &["false"])], ""), vec!["r2"]);
    assert_eq!(
        ids(
            &t,
            &[
                clause("status", FilterOp::Is, &["open"]),
                clause("amount", FilterOp::Gt, &["1500"])
            ],
            "patel"
        ),
        vec!["r3"]
    );
}

#[test]
fn upsert_legacy_facets_and_next_compatible_op_are_deterministic() {
    let c1 = FilterClause {
        field: "region".into(),
        op: FilterOp::Is,
        values: vec!["us".into()],
    };
    let c2 = FilterClause {
        field: "region".into(),
        op: FilterOp::Is,
        values: vec!["eu".into(), "us".into()],
    };
    let c3 = FilterClause {
        field: "region".into(),
        op: FilterOp::IsNot,
        values: vec!["ap".into()],
    };
    let merged = FilterClause::upsert(&[c1], c2);
    assert_eq!(merged.len(), 1);
    assert_eq!(merged[0].values, vec!["us", "eu"]);
    let both = FilterClause::upsert(&merged, c3);
    assert_eq!(both.len(), 2);

    let legacy = FilterClause::legacy_facets(&both);
    assert_eq!(legacy.get("region"), Some(&vec!["us".into(), "eu".into()]));

    let num_field = FilterField {
        id: "amount".into(),
        label: "Amount".into(),
        kind: FilterKind::Number,
        ..FilterField::default()
    };
    let gt = FilterClause {
        field: "amount".into(),
        op: FilterOp::Gt,
        values: vec!["100".into()],
    };
    let lt = gt.next_compatible_op(&num_field).unwrap();
    assert_eq!(lt.op, FilterOp::Lt);
    let is_op = lt.next_compatible_op(&num_field).unwrap();
    assert_eq!(is_op.op, FilterOp::Is);
    let between = FilterClause {
        field: "amount".into(),
        op: FilterOp::Between,
        values: vec!["100".into(), "200".into()],
    };
    let from_between = between.next_compatible_op(&num_field).unwrap();
    assert_eq!(from_between.op, FilterOp::Is);
    assert_eq!(from_between.values, vec!["100"]);
}

#[test]
fn named_filter_seeds_state_and_drives_client_expressions() {
    let screen: Value = json!({
        "type": "screen",
        "id": "ops",
        "blocks": [
            {
                "type": "filter",
                "id": "flt",
                "name": "flt",
                "search": true,
                "query": "api",
                "fields": [
                    { "id": "sev", "label": "Severity", "kind": "pick", "options": [
                        { "value": "P1", "label": "P1" },
                        { "value": "P2", "label": "P2" }
                    ]},
                    { "id": "paged", "label": "Paged", "kind": "bool" }
                ],
                "active": [
                    { "field": "sev", "op": "is", "values": ["P1"] },
                    { "field": "paged", "op": "is", "values": ["true"] }
                ]
            },
            {
                "type": "text",
                "id": "p1-item",
                "text": "API latency spike",
                "show": { "and": [
                    { "eq": [{ "get": "flt.sev" }, "P1"] },
                    { "eq": [{ "get": "flt.paged" }, true] }
                ]}
            },
            {
                "type": "text",
                "id": "p2-item",
                "text": "Queue lag",
                "show": { "eq": [{ "get": "flt.sev" }, "P2"] }
            }
        ]
    });
    let built = Built::new(screen);
    let state = start(&built);
    assert_eq!(state.get("flt"), Some(&Lit::Num(2.into())));
    assert_eq!(state.get("flt.query"), Some(&Lit::Str("api".into())));
    assert_eq!(state.get("flt.sev"), Some(&Lit::Str("P1".into())));
    assert_eq!(state.get("flt.sev.op"), Some(&Lit::Str("is".into())));
    assert_eq!(state.get("flt.paged"), Some(&Lit::Bool(true)));

    let v = view(&built, &state);
    assert!(!v.hidden.contains("p1-item"));
    assert!(v.hidden.contains("p2-item"));

    let mut cleared = State::new();
    let flt: Filter = serde_json::from_value(built.value()["blocks"][0].clone()).unwrap();
    Filter::write_state("flt", &flt.fields, &[], "", &mut cleared);
    assert_eq!(cleared.get("flt"), Some(&Lit::Null));
    assert_eq!(cleared.get("flt.sev"), Some(&Lit::Null));
    let e: Expr = serde_json::from_value(json!({ "not": { "get": "flt" } })).unwrap();
    assert_eq!(eval(&e, &cleared), Lit::Bool(true));
}

#[test]
fn facet_counts_apply_other_clauses_and_validate_rejects_bad_clauses() {
    let t = sample_table();
    let fields = t.filter_fields();
    let region = fields.iter().find(|f| f.id == "region").unwrap();
    let active = vec![FilterClause {
        field: "status".into(),
        op: FilterOp::Is,
        values: vec!["open".into()],
    }];
    let counts = t.facet_counts(region, &active, "", false);
    assert_eq!(counts.get("us"), Some(&1));
    assert_eq!(counts.get("ap"), Some(&1));
    assert_eq!(counts.get("eu"), None);

    let bad_num = FilterClause {
        field: "amount".into(),
        op: FilterOp::Between,
        values: vec!["500".into(), "100".into()],
    };
    let amount = fields.iter().find(|f| f.id == "amount").unwrap();
    assert!(bad_num.validate(amount).is_some());

    let bad_filter = json!({ "type": "filter", "fields": [] });
    let faults = Built::new(bad_filter).check(&[]);
    assert_ne!(faults, vec![]);

    let bad_table = Table {
        filters: Some(TableFilters {
            active: Some(vec![FilterClause {
                field: "missing".into(),
                op: FilterOp::Is,
                values: vec!["x".into()],
            }]),
            ..TableFilters::default()
        }),
        ..t
    };
    let table_faults = Built::new(serde_json::to_value(Block::Table(Box::new(bad_table))).unwrap()).check(&[]);
    assert_ne!(table_faults, vec![]);
}
