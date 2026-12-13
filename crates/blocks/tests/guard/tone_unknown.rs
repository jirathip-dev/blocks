use blocks::guard;
use blocks::Built;
use serde_json::json;

#[test]
fn unknown_tones_fire_across_toned_kinds_and_pass_when_declared() {
    let screen = Built::new(json!({
        "type": "screen",
        "id": "s",
        "title": "Quotes",
        "blocks": [
            { "type": "row", "id": "r1", "title": "Q-1", "badge": { "text": "Budgetary", "tone": "orange" } },
            { "type": "stat", "id": "st", "items": [{ "label": "Budgetary", "value": 4, "tone": "orange" }] },
            { "type": "chart", "id": "ch", "title": "By stage", "x": ["Jan"], "series": [{ "name": "Budgetary", "values": [3], "tone": "orange" }] },
            { "type": "media", "id": "md", "src": "/a.png", "alt": "Plan", "marks": [
                { "id": "m1", "kind": "pin", "at": [0.2, 0.2], "tone": "ink" },
                { "id": "m2", "kind": "pin", "at": [0.5, 0.5], "tone": "orange" }
            ]},
            { "type": "card", "id": "cd", "title": "Summary", "dot": "orange" },
            { "type": "table", "id": "tb", "columns": [{ "id": "status", "label": "Status", "kind": "tone" }], "rows": [
                { "id": "t1", "cells": { "status": { "text": "Budgetary", "tone": "orange" } } }
            ]}
        ]
    }));
    let found: Vec<String> = guard::lint(&screen, &[])
        .into_iter()
        .filter(|s| s.rule == "lint/tone-unknown")
        .map(|s| s.at)
        .collect();
    assert_eq!(
        found,
        vec![
            "screen#s/row#r1",
            "screen#s/stat#st",
            "screen#s/chart#ch",
            "screen#s/media#md",
            "screen#s/card#cd",
            "screen#s/table#tb",
        ]
    );
    let clean: Vec<_> = guard::lint_with(&screen, &[], None, &[], None, &["orange".to_owned()])
        .into_iter()
        .filter(|s| s.rule == "lint/tone-unknown")
        .collect();
    assert_eq!(clean, vec![]);
}

#[test]
fn ink_outside_media_marks_fires_while_data_maps_app_blocks_and_tone_columns_do_not() {
    let screen = Built::new(json!({
        "type": "screen",
        "id": "s",
        "title": "Data",
        "state": { "tone": "not-a-role" },
        "blocks": [
            { "type": "row", "id": "r1", "title": "Ink badge", "badge": { "text": "X", "tone": "ink" } },
            { "type": "table", "id": "tb", "columns": [{ "id": "tone", "label": "Tone", "kind": "text" }], "rows": [
                { "id": "t1", "cells": { "tone": "Warm amber" } }
            ]},
            { "type": "custom-widget", "id": "w1", "tone": "arbitrary", "fallback": { "title": "Widget" } }
        ]
    }));
    let found: Vec<(String, String)> = guard::lint(&screen, &["custom-widget"])
        .into_iter()
        .filter(|s| s.rule == "lint/tone-unknown")
        .map(|s| (s.at, s.detail))
        .collect();
    assert_eq!(found.len(), 1, "{found:?}");
    assert_eq!(found[0].0, "screen#s/row#r1");
    assert!(found[0].1.contains("`ink`"), "{}", found[0].1);
}
