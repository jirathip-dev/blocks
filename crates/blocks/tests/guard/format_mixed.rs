use crate::repo::{read, root};
use blocks::guard;
use blocks::Built;

#[test]
fn format_mixed_names_both_blocks_for_money_and_for_dates() {
    let mixed = |screen: &Built| -> Vec<(String, String)> {
        guard::lint(screen, &[])
            .into_iter()
            .filter(|s| s.rule == "lint/format-mixed")
            .map(|s| (s.at, s.detail))
            .collect()
    };
    let money = read(&root().join("fixtures/guard/bad/lint/format-mixed.json"));
    assert_eq!(
        mixed(&money),
        [(
            "screen#s/text#note".to_string(),
            "money: `$1,200` in screen#s/stat#revenue, `USD 950` in screen#s/text#note".to_string()
        )]
    );
    assert_eq!(
        mixed(&read(&root().join("fixtures/guard/fixed/lint/format-mixed.json"))),
        []
    );
    let dates = |paid: &str| {
        Built::new(serde_json::json!({
            "type": "screen", "id": "s", "title": "Invoice",
            "blocks": [
                {"type": "text", "id": "due", "markdown": "Due 5 Jan 2026."},
                {"type": "text", "id": "paid", "markdown": paid}
            ]
        }))
    };
    assert_eq!(
        mixed(&dates("Paid on 2026-01-03.")),
        [(
            "screen#s/text#paid".to_string(),
            "dates: `5 Jan 2026` in screen#s/text#due, `2026-01-03` in screen#s/text#paid".to_string()
        )]
    );
    assert_eq!(mixed(&dates("Paid on 03/01/2026.")).len(), 1);
    assert_eq!(mixed(&dates("Paid on 3 Jan 2026.")), []);
}

#[test]
fn format_mixed_reads_a_zero_padded_code_as_a_code_not_a_number() {
    let screen = Built::new(serde_json::json!({
        "type": "screen", "id": "s", "title": "Invoice",
        "blocks": [
            {"type": "text", "id": "head", "markdown": "Hollin Resort Co., Ltd. · Branch 00001 · pays in 30 days"},
            {"type": "text", "id": "total", "markdown": "Total 24,000.00"}
        ]
    }));
    let fired: Vec<String> = guard::lint(&screen, &[])
        .into_iter()
        .filter(|s| s.rule == "lint/format-mixed")
        .map(|s| s.detail)
        .collect();
    assert_eq!(fired, Vec::<String>::new());
}

#[test]
fn format_mixed_skips_a_taps_copy_text_and_an_actions_values() {
    let screen = Built::new(serde_json::json!({
        "type": "screen", "id": "s", "title": "Loads",
        "blocks": [
            {"type": "stat", "id": "peak", "label": "Peak", "value": "2,906.9"},
            {"type": "list", "id": "rooms", "rows": [
                {"type": "row", "id": "hall", "title": "Hall", "value": "9,918,755 BTU/h",
                 "tap": {"copy": "9918755"}},
                {"type": "row", "id": "lab", "title": "Lab", "value": "1,204,000 BTU/h",
                 "tap": {"action": "pick", "values": {"load": "1204000"}}}
            ]}
        ]
    }));
    let fired: Vec<String> = guard::lint(&screen, &[])
        .into_iter()
        .filter(|s| s.rule == "lint/format-mixed")
        .map(|s| s.detail)
        .collect();
    assert_eq!(fired, Vec::<String>::new());
}

#[test]
fn format_mixed_skips_action_payloads_but_still_flags_mixed_drawn_text() {
    let clean = Built::new(serde_json::json!({
        "type": "screen", "id": "s", "title": "Loads",
        "actions": [{"label": "Export", "action": "export", "values": {"total": "9918755"}}],
        "blocks": [
            {"type": "stat", "id": "peak", "label": "Peak", "value": "2,906.9"},
            {"type": "button", "id": "go", "label": "Save", "action": "save",
             "values": {"amount": "1204000"},
             "tap": {"open": "/loads/9918755", "set": [{"key": "raw", "to": "9918755"}]}},
            {"type": "choice", "id": "unit", "action": "pick", "question": "Size",
             "options": [{"value": "9918755", "label": "9,918,755 BTU/h"}]},
            {"type": "island", "id": "map", "name": "x-map",
             "fallback": {"title": "Map"}, "size": {"width": 390, "height": 200},
             "props": {"raw": "9918755"}}
        ]
    }));
    let fired = |screen: &Built| -> Vec<String> {
        guard::lint(screen, &[])
            .into_iter()
            .filter(|s| s.rule == "lint/format-mixed")
            .map(|s| s.detail)
            .collect()
    };
    assert_eq!(fired(&clean), Vec::<String>::new());
    let mixed = Built::new(serde_json::json!({
        "type": "screen", "id": "s", "title": "Loads",
        "blocks": [
            {"type": "stat", "id": "peak", "label": "Peak", "value": "2,906.9"},
            {"type": "list", "id": "rooms", "rows": [
                {"type": "row", "id": "hall", "title": "Hall", "value": "9918755 BTU/h",
                 "tap": {"copy": "9918755"}}
            ]}
        ]
    }));
    assert_eq!(fired(&mixed).len(), 1);
}
