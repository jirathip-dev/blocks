use crate::support::run::{fixture, run, sent, sized};
use serde_json::{json, Value};

#[test]
fn standalone_filter_cycles_op_removes_chip_and_clears_all_emitting_action() {
    let mut f = fixture("filter.json");
    f["query"] = json!("timeout");
    let mut r = run(f);
    assert!(r.has("Severity"));
    assert!(r.has("P1, P2"));
    assert!(r.has("Clear all"));

    let events = r.press("Change Severity operator");
    let got = sent(&events);
    assert_eq!(got.len(), 1);
    assert_eq!(got[0].0, "incidents-filter");
    assert_eq!(got[0].1, "filter-incidents");
    assert_eq!(got[0].2["query"], json!("timeout"));
    assert_eq!(got[0].2["filters"][0]["op"], json!("is_not"));

    let events = r.press("Remove Service filter");
    let got = sent(&events);
    assert_eq!(got.len(), 1);
    assert_eq!(got[0].2["filters"].as_array().unwrap().len(), 2);

    let events = r.press("Clear all");
    let got = sent(&events);
    assert_eq!(got.len(), 1);
    assert_eq!(got[0].2, json!({ "query": "", "filters": [] }));
}

#[test]
fn named_filter_updates_screen_state_and_drives_sibling_show_expr() {
    let screen = json!({
        "type": "screen",
        "id": "ops",
        "blocks": [
            {
                "type": "filter",
                "id": "flt",
                "name": "flt",
                "fields": [
                    { "id": "sev", "label": "Severity", "kind": "pick", "options": [
                        { "value": "P1", "label": "P1" },
                        { "value": "P2", "label": "P2" }
                    ]}
                ],
                "active": [
                    { "field": "sev", "op": "is", "values": ["P1"] }
                ]
            },
            {
                "type": "text",
                "id": "only-filtered",
                "text": "Filtered active",
                "show": { "lt": [0, { "get": "flt" }] }
            }
        ]
    });
    let mut r = run(screen);
    assert!(r.has("Search"));
    assert!(r.has("Filtered active"));
    let events = r.press("Clear all");
    assert_eq!(sent(&events), Vec::<(String, String, Value)>::new());
    r.pass(vec![]);
    assert!(!r.has("Filtered active"));
}

#[test]
fn server_driven_table_filter_bar_emits_structured_action_without_dropping_rows() {
    let wide = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(1440.0, 900.0));
    let mut t = fixture("table-facet-bar.json");
    t["filters"] = json!({
        "action": "query-orders",
        "query": "inv",
        "active": [{ "field": "status", "op": "is", "values": ["open"] }]
    });
    let mut r = sized(t, Some(wide));
    assert!(r.has("Status"));
    let events = r.press("Change Status operator");
    let got = sent(&events);
    assert_eq!(got.len(), 1);
    assert_eq!(got[0].1, "query-orders");
    assert_eq!(got[0].2["query"], json!("inv"));
    assert_eq!(got[0].2["filters"][0]["op"], json!("is_not"));

    let events = r.press("Clear all");
    let got = sent(&events);
    assert_eq!(got.len(), 1);
    assert_eq!(got[0].1, "query-orders");
    assert_eq!(got[0].2, json!({ "query": "", "filters": [] }));
}

#[test]
fn table_facet_bar_adds_cycles_and_clears_chips_locally() {
    let wide = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(1440.0, 900.0));
    let mut r = sized(fixture("table-budget.json"), Some(wide));
    r.press("+ Add filter");
    r.press("Filter by Department");
    r.press("Engineering (2)");
    r.press("Apply");
    assert!(r.has("2 of 6 rows"));
    r.press("Change Department operator");
    assert!(r.has("4 of 6 rows"));
    r.press("Clear all");
    assert!(r.has("6 rows"));
}
