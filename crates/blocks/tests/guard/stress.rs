use blocks::guard::explore;
use blocks::guard::stress::{self, Mutation, HIGH_ROW_COUNT, TARGETS, THAI_BAHT, THAI_BE_DATE, THAI_INVOICE, THAI_ORG};
use blocks::Built;
use serde_json::json;

fn order_rows() -> serde_json::Value {
    json!({
        "type": "list",
        "id": "orders",
        "empty": "No orders yet",
        "rows": [
            { "type": "row", "id": "r1", "title": "Order #1", "subtitle": "Pending", "badge": { "text": "open" } },
            { "type": "row", "id": "r2", "title": "Order #2", "subtitle": "Shipped", "badge": { "text": "paid" } }
        ]
    })
}

fn ledger_table() -> serde_json::Value {
    json!({
        "type": "table",
        "id": "ledger",
        "columns": [
            { "id": "org", "label": "Company", "kind": "text" },
            { "id": "amount", "label": "Amount", "kind": "money" },
            { "id": "due", "label": "Due", "kind": "date" }
        ],
        "rows": [
            { "id": "t1", "cells": { "org": "Siam Bakery", "amount": 100, "due": "2026-01-01" } },
            { "id": "t2", "cells": { "org": "Chao Phraya Foods", "amount": 200, "due": "2026-01-02" } }
        ]
    })
}

fn rich_screen() -> Built {
    Built::new(json!({
        "type": "screen",
        "id": "billing",
        "title": "Billing",
        "blocks": [
            { "type": "stat", "id": "total", "label": "Revenue", "value": "$120" },
            {
                "type": "chips",
                "id": "filter",
                "name": "status",
                "options": [
                    { "value": "open", "label": "Open" },
                    { "value": "paid", "label": "Paid" }
                ]
            },
            order_rows(),
            ledger_table(),
            { "type": "button", "id": "pay", "label": "Pay now", "action": "pay" }
        ]
    }))
}

#[test]
fn explore_pool_contains_unbroken_thai_baht_and_buddhist_era_date() {
    let pool = explore::pool();
    assert!(pool.iter().any(|s| s == THAI_ORG), "{pool:?}");
    assert!(pool.iter().any(|s| s == THAI_INVOICE), "{pool:?}");
    assert!(pool.iter().any(|s| s == THAI_BAHT), "{pool:?}");
    assert!(pool.iter().any(|s| s == THAI_BE_DATE), "{pool:?}");
}

fn assert_thai_variant(thai: &Built) {
    assert_eq!(thai.check(&[]), vec![]);
    let tv = thai.value();
    assert_eq!(
        (&tv["id"], &tv["locale"]["lang"], &tv["locale"]["era"], &tv["title"]),
        (&json!("billing"), &json!("th"), &json!("be"), &json!(THAI_ORG))
    );
    assert_eq!(
        (&tv["blocks"][0]["label"], &tv["blocks"][0]["value"]),
        (&json!(THAI_ORG), &json!(THAI_BAHT))
    );
    assert_eq!(
        (
            &tv["blocks"][1]["options"][0]["value"],
            &tv["blocks"][1]["options"][0]["label"]
        ),
        (&json!("open"), &json!(THAI_ORG))
    );
    assert_eq!(
        (
            &tv["blocks"][2]["rows"][0]["title"],
            &tv["blocks"][2]["rows"][0]["subtitle"]
        ),
        (&json!(THAI_ORG), &json!(THAI_BE_DATE))
    );
    assert_eq!(
        (
            &tv["blocks"][3]["rows"][0]["cells"]["amount"],
            &tv["blocks"][3]["columns"][1]["currency"],
            &tv["blocks"][3]["columns"][2]["era"]
        ),
        (&json!(stress::THAI_BAHT_AMOUNT), &json!("THB"), &json!("be"))
    );
    assert_eq!(
        (&tv["blocks"][4]["action"], &tv["blocks"][4]["label"]),
        (&json!("pay"), &json!(THAI_INVOICE))
    );
}

fn assert_scale_row_counts(screen: &Built, expected: usize) {
    assert_eq!(screen.check(&[]), vec![]);
    assert_eq!(screen.value()["blocks"][2]["rows"].as_array().unwrap().len(), expected);
    assert_eq!(screen.value()["blocks"][3]["rows"].as_array().unwrap().len(), expected);
}

#[test]
fn stress_variants_are_deterministic_and_do_not_mutate_source_or_ids() {
    let src = rich_screen();
    let before = src.value().clone();
    let first = stress::variants(&src);
    let second = stress::variants(&src);
    assert_eq!(first, second);
    assert_eq!(src.value(), &before);

    let mutations: Vec<Mutation> = first.iter().map(|v| v.mutation).collect();
    assert_eq!(
        mutations,
        vec![Mutation::Thai, Mutation::Scale0, Mutation::Scale1, Mutation::Scale500]
    );

    assert_thai_variant(&first[0].screen);
    assert_scale_row_counts(&first[1].screen, 0);
    assert_scale_row_counts(&first[2].screen, 1);
    assert_scale_row_counts(&first[3].screen, HIGH_ROW_COUNT);
}

#[test]
fn stress_scale_0_only_runs_when_screen_has_lists_or_tables_and_catches_missing_empty_state() {
    let static_screen = Built::new(json!({
        "type": "screen",
        "id": "card-only",
        "title": "Hello",
        "blocks": [{ "type": "text", "id": "t", "markdown": "Plain text" }]
    }));
    let only_thai = stress::variants(&static_screen);
    assert_eq!(only_thai.len(), 1);
    assert_eq!(only_thai[0].mutation, Mutation::Thai);

    let missing_empty = Built::new(json!({
        "type": "screen",
        "id": "s",
        "title": "Orders",
        "blocks": [{
            "type": "list",
            "id": "orders",
            "rows": [{ "type": "row", "id": "r1", "title": "One" }]
        }]
    }));
    let scale0 = stress::synthesize(&missing_empty, Mutation::Scale0);
    let seen = stress::empty_state_findings(&scale0, &[]);
    assert_eq!(seen.len(), 1);
    assert_eq!(seen[0].rule, "lint/empty-state");
    assert_eq!(seen[0].at, "screen#s/list#orders");

    let with_empty = stress::synthesize(&rich_screen(), Mutation::Scale0);
    assert_eq!(stress::empty_state_findings(&with_empty, &[]), vec![]);

    let names: Vec<String> = TARGETS.iter().map(|t| t.variant_name(Mutation::Thai)).collect();
    assert_eq!(
        names,
        vec!["thai-390-light", "thai-390-dark", "thai-1440-light", "thai-1440-dark"]
    );
}
