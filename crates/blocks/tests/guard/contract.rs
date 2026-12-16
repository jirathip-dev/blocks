use blocks::guard::contract::{self, ContractWaivers};
use serde_json::{json, Value};

fn before_actions_and_filters() -> (Value, Value) {
    let actions = json!({
        "type": "section",
        "id": "top-actions",
        "title": "Actions",
        "blocks": [
            { "type": "button", "id": "b-new", "label": "New order", "action": "order_new" },
            { "type": "button", "id": "b-export", "label": "Export CSV", "action": "order_export" },
            { "type": "button", "id": "b-sync", "label": "Sync ERP", "action": "order_sync" },
            {
                "type": "button",
                "id": "b-purge",
                "label": "Purge drafts",
                "action": "order_purge",
                "tone": "danger",
                "confirm": { "title": "Purge all drafts?", "ok": "Purge" }
            }
        ]
    });
    let filters = json!({
        "type": "form",
        "id": "filters",
        "action": "orders_filter",
        "submit": "Apply",
        "fields": [
            { "type": "text", "name": "q", "label": "Search", "required": true },
            {
                "type": "picker",
                "name": "status",
                "label": "Status",
                "options": [
                    { "value": "open", "label": "Open" },
                    { "value": "paid", "label": "Paid" }
                ]
            },
            {
                "type": "picker",
                "name": "channel",
                "label": "Channel",
                "options": [
                    { "value": "web", "label": "Web" },
                    { "value": "pos", "label": "POS" }
                ]
            }
        ]
    });
    (actions, filters)
}

fn dense_before_screen() -> Value {
    let (actions, filters) = before_actions_and_filters();
    json!({
        "type": "screen",
        "id": "orders",
        "title": "Orders",
        "blocks": [
            actions,
            {
                "type": "stat",
                "id": "kpi-rev",
                "label": "Gross revenue",
                "value": "$48,200"
            },
            filters,
            {
                "type": "table",
                "id": "orders-table",
                "columns": [
                    { "key": "code", "label": "Order #" },
                    { "key": "customer", "label": "Customer" },
                    { "key": "total", "label": "Total" }
                ],
                "rows": [
                    {
                        "id": "r-1",
                        "cells": { "code": "ORD-1", "customer": "Acme", "total": "$120" }
                    }
                ],
                "summary": { "label": "Grand Total", "value": "$48,200" }
            },
            {
                "type": "row",
                "id": "meta-region",
                "title": "Region",
                "value": "APAC",
                "action": { "label": "Docs", "href": "/docs/orders" }
            }
        ]
    })
}

fn refactored_toolbar_and_facets() -> (Value, Value) {
    let toolbar = json!({
        "type": "toolbar",
        "id": "orders-bar",
        "primary": [
            {
                "type": "button",
                "id": "b-new",
                "label": "New order",
                "action": "order_new",
                "menu": [
                    { "label": "Sync ERP", "action": "order_sync" }
                ]
            }
        ],
        "overflow": [
            { "label": "Export CSV", "action": "order_export" },
            { "label": "Docs", "href": "/docs/orders" },
            {
                "label": "Purge drafts",
                "action": "order_purge",
                "destructive": true,
                "confirm": { "title": "Purge all drafts?", "ok": "Purge" }
            }
        ]
    });
    let facets = json!({
        "type": "filter-bar",
        "id": "orders-facets",
        "action": "orders_filter",
        "submit": "Apply",
        "facets": [
            { "type": "text", "name": "q", "label": "Search", "required": true },
            { "type": "picker", "name": "status", "label": "Status", "options": ["open", "paid"] },
            { "type": "picker", "name": "channel", "label": "Channel", "options": ["web", "pos"] }
        ]
    });
    (toolbar, facets)
}

fn refactored_tabs() -> Value {
    json!({
        "type": "tabs",
        "id": "orders-tabs",
        "tabs": [
            {
                "id": "tab-list",
                "label": "All orders",
                "blocks": [
                    {
                        "type": "table",
                        "id": "orders-table",
                        "columns": [
                            { "key": "code", "label": "Order #" },
                            { "key": "customer", "label": "Customer" },
                            { "key": "total", "label": "Total" }
                        ],
                        "rows": [],
                        "totals": [{ "label": "Grand Total", "value": "$48,200" }]
                    }
                ]
            },
            {
                "id": "tab-metrics",
                "label": "Metrics",
                "blocks": [
                    {
                        "type": "section",
                        "id": "sec-fold",
                        "title": "Summary",
                        "fold": true,
                        "blocks": [
                            {
                                "type": "description-list",
                                "id": "dl-meta",
                                "items": [{ "key": "region", "label": "Region", "value": "APAC" }]
                            },
                            {
                                "type": "hover-card",
                                "id": "hc-rev",
                                "trigger": "Revenue breakdown",
                                "blocks": [
                                    { "type": "stat", "id": "kpi-rev", "label": "Gross revenue", "value": "$48,200" }
                                ]
                            }
                        ]
                    }
                ]
            }
        ]
    })
}

fn refactored_progressive_disclosure_screen() -> Value {
    let (toolbar, facets) = refactored_toolbar_and_facets();
    json!({
        "type": "screen",
        "id": "orders",
        "title": "Orders",
        "blocks": [toolbar, facets, refactored_tabs()]
    })
}

#[test]
fn extraction_is_deterministic_and_sorted() {
    let screen = blocks::Built::new(dense_before_screen());
    let inv1 = contract::extract("orders.json", &screen);
    let inv2 = contract::extract("orders.json", &screen);
    assert_eq!(inv1, inv2);
    assert_eq!(
        serde_json::to_string(&inv1).unwrap(),
        serde_json::to_string(&inv2).unwrap()
    );
    assert!(inv1
        .actions
        .iter()
        .any(|a| a.id.as_deref() == Some("order_purge") && a.confirm && a.destructive));
    assert!(inv1.fields.iter().any(|f| f.name == "q" && f.required));
    assert!(inv1
        .fields
        .iter()
        .any(|f| f.name == "status" && f.options == vec!["Open", "Paid"]));
    assert!(inv1.data.iter().any(|d| d.key.as_deref() == Some("customer")));
    assert!(inv1.data.iter().any(|d| d.label == "Gross revenue"));
    assert!(inv1.data.iter().any(|d| d.label == "Grand Total"));
}

#[test]
fn progressive_disclosure_relocation_passes_with_relocated_summary() {
    let before = contract::extract("before.json", &blocks::Built::new(dense_before_screen()));
    let after = contract::extract(
        "after.json",
        &blocks::Built::new(refactored_progressive_disclosure_screen()),
    );
    let report = contract::check(&before, &after, &ContractWaivers::default(), "after.json");
    assert!(report.pass, "unexpected findings: {:?}", report.findings);
    assert!(
        report
            .relocated
            .iter()
            .any(|r| r.item.contains("order_export") && r.to == "toolbar.menu"),
        "relocated: {:?}",
        report.relocated
    );
    assert!(
        report
            .relocated
            .iter()
            .any(|r| r.item.contains("order_sync") && r.to == "button.menu"),
        "relocated: {:?}",
        report.relocated
    );
    assert!(
        report
            .relocated
            .iter()
            .any(|r| r.item.contains("status") && r.to == "filter-bar"),
        "relocated: {:?}",
        report.relocated
    );
    assert!(
        report
            .relocated
            .iter()
            .any(|r| r.item.contains("Region") && r.to == "description-list"),
        "relocated: {:?}",
        report.relocated
    );
    assert!(
        report
            .relocated
            .iter()
            .any(|r| r.item.contains("Gross revenue") && r.to == "hover-card"),
        "relocated: {:?}",
        report.relocated
    );
    assert!(after.views.iter().any(|v| v.label == "All orders"));
    assert!(after.views.iter().any(|v| v.label == "Summary"));
}

#[test]
fn relocation_into_modal_or_sheet_passes() {
    let before = contract::extract("before.json", &blocks::Built::new(dense_before_screen()));
    let main = blocks::Built::new(json!({
        "type": "screen",
        "id": "orders",
        "blocks": [
            { "type": "button", "id": "b-new", "label": "New order", "action": "order_new" },
            { "type": "button", "id": "b-sync", "label": "Sync ERP", "action": "order_sync" },
            { "type": "stat", "id": "kpi-rev", "label": "Gross revenue", "value": "$48,200" },
            {
                "type": "table",
                "id": "orders-table",
                "columns": [
                    { "key": "code", "label": "Order #" },
                    { "key": "customer", "label": "Customer" },
                    { "key": "total", "label": "Total" }
                ],
                "rows": [],
                "summary": { "label": "Grand Total", "value": "$48,200" }
            }
        ]
    }));
    let sheet = blocks::Built::new(json!({
        "type": "sheet",
        "id": "orders-advanced",
        "title": "Advanced",
        "blocks": [
            { "type": "button", "id": "b-export", "label": "Export CSV", "action": "order_export" },
            { "type": "button", "id": "b-docs", "label": "Docs", "href": "/docs/orders" },
            {
                "type": "button",
                "id": "b-purge",
                "label": "Purge drafts",
                "action": "order_purge",
                "tone": "danger",
                "confirm": { "title": "Purge?", "ok": "Purge" }
            },
            {
                "type": "form",
                "id": "filters",
                "action": "orders_filter",
                "submit": "Apply",
                "fields": [
                    { "type": "text", "name": "q", "label": "Search", "required": true },
                    { "type": "picker", "name": "status", "label": "Status", "options": ["open", "paid"] },
                    { "type": "picker", "name": "channel", "label": "Channel", "options": ["web", "pos"] }
                ]
            },
            { "type": "row", "id": "r-reg", "title": "Region", "value": "APAC" }
        ]
    }));
    let after = contract::extract_many(&[("main.json", &main), ("sheet.json", &sheet)]);
    let report = contract::check(&before, &after, &ContractWaivers::default(), "screens");
    assert!(report.pass, "unexpected findings: {:?}", report.findings);
    assert!(after.views.iter().any(|v| v.label == "Advanced"));
}

#[test]
fn detects_all_four_hard_contract_errors() {
    let before = contract::extract("before.json", &blocks::Built::new(dense_before_screen()));
    let broken = blocks::Built::new(json!({
        "type": "screen",
        "id": "orders",
        "blocks": [
            { "type": "button", "id": "b-new", "label": "New order", "action": "order_new" },
            { "type": "button", "id": "b-sync", "label": "Sync ERP", "action": "order_sync" },
            {
                "type": "button",
                "id": "b-purge",
                "label": "Purge drafts",
                "action": "order_purge",
                "tone": "danger"
            },
            {
                "type": "form",
                "id": "filters",
                "action": "orders_filter",
                "submit": "Apply",
                "fields": [
                    { "type": "text", "name": "q", "label": "Search", "required": true },
                    { "type": "picker", "name": "status", "label": "Status", "options": ["open", "paid"] }
                ]
            },
            {
                "type": "table",
                "id": "orders-table",
                "columns": [
                    { "key": "code", "label": "Order #" },
                    { "key": "total", "label": "Total" }
                ],
                "rows": []
            }
        ]
    }));
    let after = contract::extract("broken.json", &broken);
    let report = contract::check(&before, &after, &ContractWaivers::default(), "broken.json");
    assert!(!report.pass);
    let rules: Vec<&str> = report.findings.iter().map(|f| f.rule.as_str()).collect();
    assert!(rules.contains(&"contract/missing-action"), "{rules:?}");
    assert!(rules.contains(&"contract/missing-field"), "{rules:?}");
    assert!(rules.contains(&"contract/missing-data"), "{rules:?}");
    assert!(rules.contains(&"contract/lost-confirm"), "{rules:?}");
    assert!(
        report
            .findings
            .iter()
            .all(|f| f.doc.as_deref() == Some("skill/blocks/rules/refactor-contract.md")),
        "{:?}",
        report.findings
    );
}

#[test]
fn waivers_require_non_empty_reason_and_apply_when_valid() {
    let empty_reason: Result<ContractWaivers, _> = serde_json::from_value(json!({
        "waivers": [{ "rule": "contract/missing-action", "target": "order_export", "reason": "   " }]
    }));
    assert!(empty_reason.is_err());

    let missing_reason: Result<ContractWaivers, _> = serde_json::from_value(json!({
        "waivers": [{ "rule": "contract/missing-action", "target": "order_export" }]
    }));
    assert!(missing_reason.is_err());

    let valid: ContractWaivers = serde_json::from_value(json!({
        "waivers": [
            {
                "rule": "contract/missing-action",
                "target": "order_export",
                "reason": "CSV export moved to Reports screen per owner decision"
            }
        ]
    }))
    .unwrap();

    let before = contract::extract(
        "before.json",
        &blocks::Built::new(json!({
            "type": "screen",
            "id": "s",
            "blocks": [
                { "type": "button", "id": "b1", "label": "Save", "action": "save" },
                { "type": "button", "id": "b2", "label": "Export CSV", "action": "order_export" }
            ]
        })),
    );
    let after = contract::extract(
        "after.json",
        &blocks::Built::new(json!({
            "type": "screen",
            "id": "s",
            "blocks": [
                { "type": "button", "id": "b1", "label": "Save", "action": "save" }
            ]
        })),
    );
    let report = contract::check(&before, &after, &valid, "after.json");
    assert!(report.pass, "{:?}", report.findings);
    assert_eq!(report.waived.len(), 1);
    assert_eq!(report.waived[0].target, "order_export");
}

#[test]
fn inline_contract_waiver_attribute_is_flagged() {
    let screen = blocks::Built::new(json!({
        "type": "screen",
        "id": "s",
        "contractWaiver": "skip missing action",
        "blocks": []
    }));
    let seen = contract::inline_waivers(&screen, "screen.json");
    assert_eq!(seen.len(), 1);
    assert_eq!(seen[0].rule, "guard/no-inline-waiver");
}

fn shared_label_before_screen() -> Value {
    json!({
        "type": "screen",
        "id": "s",
        "blocks": [
            { "type": "button", "id": "b1", "label": "Delete", "action": "delete_order", "tone": "danger", "confirm": { "title": "Delete order?" } },
            { "type": "button", "id": "b2", "label": "Delete", "action": "delete_line", "tone": "danger", "confirm": { "title": "Delete line?" } },
            {
                "type": "form",
                "id": "f",
                "fields": [
                    { "type": "text", "name": "billing_city", "label": "City" },
                    { "type": "text", "name": "shipping_city", "label": "City" }
                ]
            },
            {
                "type": "table",
                "id": "t",
                "columns": [
                    { "key": "subtotal", "label": "Amount" },
                    { "key": "tax", "label": "Amount" }
                ],
                "rows": []
            }
        ]
    })
}

#[test]
fn shared_label_distinct_ids_detect_drop_and_lost_confirm() {
    let before = contract::extract("before.json", &blocks::Built::new(shared_label_before_screen()));
    let dropped = contract::extract(
        "dropped.json",
        &blocks::Built::new(json!({
            "type": "screen",
            "id": "s",
            "blocks": [
                { "type": "button", "id": "b1", "label": "Delete", "action": "delete_order", "tone": "danger", "confirm": { "title": "Delete order?" } },
                { "type": "form", "id": "f", "fields": [{ "type": "text", "name": "billing_city", "label": "City" }] },
                { "type": "table", "id": "t", "columns": [{ "key": "subtotal", "label": "Amount" }], "rows": [] }
            ]
        })),
    );
    let rep_drop = contract::check(&before, &dropped, &ContractWaivers::default(), "dropped.json");
    assert!(!rep_drop.pass);
    let drop_rules: Vec<&str> = rep_drop.findings.iter().map(|f| f.rule.as_str()).collect();
    assert!(drop_rules.contains(&"contract/missing-action"), "{drop_rules:?}");
    assert!(drop_rules.contains(&"contract/missing-field"), "{drop_rules:?}");
    assert!(drop_rules.contains(&"contract/missing-data"), "{drop_rules:?}");

    let mut lost_json = shared_label_before_screen();
    lost_json["blocks"][1]["confirm"] = json!(false);
    let lost_confirm = contract::extract("lost.json", &blocks::Built::new(lost_json));
    let rep_confirm = contract::check(&before, &lost_confirm, &ContractWaivers::default(), "lost.json");
    assert!(!rep_confirm.pass);
    assert_eq!(rep_confirm.findings.len(), 1, "{:?}", rep_confirm.findings);
    assert_eq!(rep_confirm.findings[0].rule, "contract/lost-confirm");
    assert!(
        rep_confirm.findings[0].message.contains("delete_line"),
        "{:?}",
        rep_confirm.findings[0]
    );
}

#[test]
fn extracts_popover_label_text() {
    let screen = blocks::Built::new(json!({
        "type": "screen",
        "id": "quote",
        "blocks": [
            {
                "type": "card",
                "id": "docs",
                "title": "Siam Steel",
                "badges": [
                    {
                        "text": "Docs 2/4",
                        "popover": {
                            "title": "Docs",
                            "items": [
                                { "text": "Quotation", "tone": "ok" },
                                { "text": "Tax invoice", "tone": "mute" }
                            ]
                        }
                    }
                ]
            }
        ]
    }));
    let inv = contract::extract("quote.json", &screen);
    assert!(
        inv.data
            .iter()
            .any(|d| d.label == "Quotation" && d.container == "hover-card"),
        "{inv:?}"
    );
    assert!(
        inv.data
            .iter()
            .any(|d| d.label == "Tax invoice" && d.container == "hover-card"),
        "{inv:?}"
    );
}

#[test]
fn extracts_lines_schema() {
    let screen = blocks::Built::new(json!({
        "type": "screen",
        "id": "quote",
        "blocks": [
            {
                "type": "lines",
                "id": "journal",
                "name": "lines",
                "columns": [
                    { "type": "picker", "name": "account", "label": "Account", "options": ["Rent"] },
                    { "type": "text", "name": "debit", "label": "Debit" }
                ],
                "detail": [{ "type": "text", "name": "spec", "label": "Specification" }],
                "items": [
                    {
                        "id": "l1",
                        "values": { "account": "Rent", "debit": "100" },
                        "menu": [{ "label": "Split line", "action": "split", "confirm": false }]
                    }
                ],
                "sum": ["debit"],
                "submit": { "label": "Post entry", "action": "post_journal" }
            }
        ]
    }));
    let inv = contract::extract("quote.json", &screen);
    assert!(inv.fields.iter().any(|f| f.name == "account"), "{inv:?}");
    assert!(inv.fields.iter().any(|f| f.name == "debit"), "{inv:?}");
    assert!(
        inv.fields
            .iter()
            .any(|f| f.name == "spec" && f.container == "lines.detail"),
        "{inv:?}"
    );
    assert!(
        inv.actions.iter().any(|a| a.id.as_deref() == Some("post_journal")),
        "{inv:?}"
    );
    assert!(
        inv.actions
            .iter()
            .any(|a| a.id.as_deref() == Some("split") && !a.confirm),
        "{inv:?}"
    );
    assert!(
        inv.data
            .iter()
            .any(|d| d.key.as_deref() == Some("debit") && d.container == "lines.total"),
        "{inv:?}"
    );
    assert!(!inv.data.iter().any(|d| d.key.as_deref() == Some("l1")), "{inv:?}");
}

fn labels(inv: &contract::Inventory, container: &str) -> Vec<String> {
    inv.actions
        .iter()
        .filter(|a| a.container == container)
        .map(|a| a.label.clone())
        .collect()
}

#[test]
fn toolbar_items_keep_a_live_pages_buttons() {
    let before: contract::Inventory = serde_json::from_value(json!({
        "actions": [
            { "label": "‹ Week", "container": "screen" },
            { "label": "Week ›", "container": "screen" },
            { "label": "Today", "container": "screen" },
            { "label": "Jump to a date", "container": "screen" },
            { "label": "Day", "container": "screen" },
            { "label": "Print", "container": "screen" }
        ]
    }))
    .unwrap();
    let after = contract::extract(
        "planner.json",
        &blocks::Built::new(json!({
            "type": "screen",
            "id": "planner",
            "blocks": [{
                "type": "toolbar",
                "id": "nav",
                "label": "Week",
                "start": [
                    { "label": "‹ Week", "tap": { "action": "week_back" } },
                    { "label": "Week ›", "tap": { "action": "week_next" } }
                ],
                "center": [{ "label": "View", "group": [
                    { "label": "Day", "tap": { "action": "view_day" } },
                    { "label": "Week", "pressed": true, "tap": { "action": "view_week" } }
                ] }],
                "end": [
                    { "label": "Today", "tap": { "action": "today" } },
                    { "label": "Jump to a date", "tap": { "action": "jump" } },
                    { "label": "More", "menu": [{ "label": "Print", "action": "print" }] }
                ]
            }]
        })),
    );
    let report = contract::check(&before, &after, &ContractWaivers::default(), "planner.json");
    assert!(report.pass, "{:?}", report.findings);
    assert!(labels(&after, "toolbar").contains(&"‹ Week".to_owned()), "{after:?}");
    assert!(
        labels(&after, "toolbar.menu").contains(&"Print".to_owned()),
        "{after:?}"
    );
}

#[test]
fn timeline_tracks_fold_and_zoom_are_read() {
    let inv = contract::extract(
        "plan.json",
        &blocks::Built::new(json!({
            "type": "screen",
            "id": "plan",
            "blocks": [{
                "type": "timeline",
                "id": "tl",
                "from": "2026-12-01",
                "to": "2026-12-31",
                "tracks": [{
                    "id": "crew",
                    "title": "Crew A",
                    "bars": [],
                    "actions": [
                        { "label": "Assign", "action": "assign" },
                        { "label": "More", "menu": [{ "label": "Archive", "action": "archive" }] }
                    ],
                    "children": [{
                        "id": "ann",
                        "title": "Ann",
                        "bars": [],
                        "tap": { "action": "open_ann" }
                    }]
                }]
            }]
        })),
    );
    let acts = labels(&inv, "timeline");
    for want in ["Assign", "Crew A", "Ann", "zoom out", "fit to width", "zoom in"] {
        assert!(acts.contains(&want.to_owned()), "{want}: {acts:?}");
    }
    assert!(labels(&inv, "timeline.menu").contains(&"Archive".to_owned()), "{inv:?}");
    assert!(
        inv.fields
            .iter()
            .any(|f| f.name == "zoom" && f.container == "timeline" && f.options.len() == 3),
        "{inv:?}"
    );
}

#[test]
fn table_built_ins_follow_hide_and_export_says_what_the_page_says() {
    let table = |hide: Value, export: Value| {
        contract::extract(
            "t.json",
            &blocks::Built::new(json!({
                "type": "screen",
                "id": "s",
                "blocks": [{
                    "type": "table",
                    "id": "t",
                    "columns": [
                        { "id": "a", "label": "Name" },
                        { "id": "b", "label": "Amount", "kind": "number", "total": "sum" },
                        { "id": "c", "label": "Note", "sort": false }
                    ],
                    "rows": [{ "id": "r1", "cells": { "a": "x", "b": 1, "c": "y" } }],
                    "hide": hide,
                    "export": export,
                    "more": { "action": "next_page", "cursor": "2" }
                }]
            })),
        )
    };
    let inv = table(json!([]), json!(["xlsx"]));
    let acts = labels(&inv, "table");
    for want in ["columns", "density", "Show more"] {
        assert!(acts.contains(&want.to_owned()), "{want}: {acts:?}");
    }
    assert_eq!(labels(&inv, "table.total"), vec!["Total".to_owned()]);
    assert_eq!(labels(&inv, "table.export"), vec!["export excel".to_owned()]);
    let sort = inv.fields.iter().find(|f| f.name == "sort").expect("sort field");
    assert_eq!(sort.options, vec!["Amount".to_owned(), "Name".to_owned()]);
    assert!(inv.fields.iter().any(|f| f.name == "filter"), "{inv:?}");
    let hidden = table(json!(["columns", "density"]), json!(["csv", "xlsx"]));
    let acts = labels(&hidden, "table");
    assert!(
        !acts.contains(&"columns".to_owned()) && !acts.contains(&"density".to_owned()),
        "{acts:?}"
    );
    assert_eq!(
        labels(&hidden, "table.export"),
        vec!["CSV".to_owned(), "Excel".to_owned()]
    );
}

#[test]
fn modal_close_and_cancel_are_actions() {
    let modal = |variant: &str, ok: Value| {
        contract::extract(
            "m.json",
            &blocks::Built::new(json!({
                "type": "modal",
                "id": "m",
                "title": "Edit",
                "variant": variant,
                "ok": ok,
                "cancel": "Keep editing",
                "blocks": []
            })),
        )
    };
    let dialog = labels(&modal("dialog", json!("Save")), "modal");
    assert!(
        dialog.contains(&"close".to_owned()) && dialog.contains(&"Keep editing".to_owned()),
        "{dialog:?}"
    );
    let read_only = labels(&modal("dialog", Value::Null), "modal");
    assert_eq!(read_only, vec!["close".to_owned()]);
    let alert = labels(&modal("alert", json!("Delete")), "modal");
    assert!(
        !alert.contains(&"close".to_owned()) && alert.contains(&"Keep editing".to_owned()),
        "{alert:?}"
    );
}
