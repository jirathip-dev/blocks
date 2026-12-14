use blocks::site;
use blocks::Built;
use serde_json::json;

#[test]
fn static_html_renders_standalone_filter_chips_and_action_forms() {
    let v = json!({
        "type": "filter",
        "id": "inc-filter",
        "action": "filter-incidents",
        "search": true,
        "query": "billing",
        "count": "2 of 14",
        "fields": [
            { "id": "severity", "label": "Severity", "kind": "pick", "options": [
                { "value": "P1", "label": "P1" },
                { "value": "P2", "label": "P2" }
            ]},
            { "id": "owner", "label": "Owner", "kind": "text" }
        ],
        "active": [
            { "field": "severity", "op": "is", "values": ["P1", "P2"] },
            { "field": "owner", "op": "contains", "values": ["mira"] }
        ]
    });
    let out = site::fragment(&Built::new(v), "/act");
    assert!(out.contains("data-block=\"filter\""), "{out}");
    assert!(out.contains("Severity"), "{out}");
    assert!(out.contains("P1, P2"), "{out}");
    assert!(out.contains("contains"), "{out}");
    assert!(out.contains("mira"), "{out}");
    assert!(out.contains("2 of 14"), "{out}");
    assert!(out.contains("filter-incidents"), "{out}");
    assert!(out.contains("Clear all"), "{out}");
}

#[test]
fn static_html_renders_filtered_table_with_matching_rows_and_active_chips() {
    let v = json!({
        "type": "table",
        "id": "orders",
        "title": "Orders",
        "columns": [
            { "id": "id", "label": "ID", "kind": "text" },
            { "id": "status", "label": "Status", "kind": "tone", "facet": true },
            { "id": "amount", "label": "Amount", "kind": "money", "currency": "USD", "facet": true }
        ],
        "filters": {
            "active": [
                { "field": "status", "op": "is", "values": ["open"] },
                { "field": "amount", "op": "gt", "values": ["1000"] }
            ]
        },
        "rows": [
            { "id": "r1", "cells": { "id": "ORD-1", "status": { "text": "open", "tone": "warn" }, "amount": 1500 } },
            { "id": "r2", "cells": { "id": "ORD-2", "status": { "text": "closed", "tone": "ok" }, "amount": 2000 } },
            { "id": "r3", "cells": { "id": "ORD-3", "status": { "text": "open", "tone": "warn" }, "amount": 300 } }
        ]
    });
    let out = site::fragment(&Built::new(v), "/act");
    assert!(out.contains("fb"), "{out}");
    assert!(out.contains("Status"), "{out}");
    assert!(out.contains("open"), "{out}");
    assert!(out.contains("$1,000"), "{out}");
    assert!(out.contains("ORD-1"), "{out}");
    assert!(!out.contains("ORD-2"), "{out}");
    assert!(!out.contains("ORD-3"), "{out}");
    assert!(out.contains("1 of 3 rows"), "{out}");
}
