use blocks::{site, tree, Built, Fault, SCHEMA_VERSION};
use serde_json::json;

fn shape_faults(value: serde_json::Value) -> Vec<String> {
    Built::new(value)
        .check(&[])
        .into_iter()
        .filter_map(|f| match f {
            Fault::Shape { kind, why } => Some(format!("{kind}: {why}")),
            _ => None,
        })
        .collect()
}

#[test]
fn schema_remains_additive_v3() {
    assert_eq!(SCHEMA_VERSION, 3);
}

#[test]
fn kbd_and_affix_validation_accepts_valid_and_rejects_invalid_shapes() {
    let valid = json!({
        "type": "screen",
        "id": "s",
        "blocks": [
            {
                "type": "button",
                "id": "b1",
                "label": "Merge",
                "action": "merge",
                "style": "primary",
                "icon": "send",
                "kbd": ["mod", "Enter"],
                "menu": [
                    {"label": "Squash", "action": "squash", "kbd": ["mod", "⇧", "Enter"]}
                ]
            },
            {
                "type": "form",
                "id": "f1",
                "fields": [
                    {"type": "text", "name": "url", "prefix": "https://", "suffix": ".blocks.dev"},
                    {"type": "text", "name": "rate", "currency": "USD", "suffix": "/mo"},
                    {"type": "search", "name": "q", "prefix": {"icon": "search"}, "suffix": {"kbd": ["mod", "K"]}},
                    {"type": "secret", "name": "tok", "prefix": {"icon": "gear"}, "suffix": "API"}
                ]
            },
            {
                "type": "text",
                "id": "p1",
                "parts": [{"part": "para", "spans": [{"text": "Press "}, {"text": "", "kbd": ["mod", "K"]}]}]
            }
        ]
    });
    assert_eq!(shape_faults(valid), Vec::<String>::new());

    for bad_btn in [
        json!({"type": "button", "id": "b1", "label": "Empty", "action": "a", "kbd": []}),
        json!({"type": "button", "id": "b2", "label": "Long", "action": "a", "kbd": ["a", "b", "c", "d", "e"]}),
        json!({"type": "button", "id": "b4", "label": "Blank", "action": "a", "kbd": [" "]}),
    ] {
        assert_ne!(shape_faults(bad_btn), Vec::<String>::new());
    }

    for bad_field in [
        json!({"type": "text", "name": "a", "prefix": "   "}),
        json!({"type": "text", "name": "b", "prefix": {"text": "x", "icon": "inbox"}}),
        json!({"type": "text", "name": "c", "prefix": {"icon": "  "}}),
        json!({"type": "text", "name": "z", "prefix": {}}),
        json!({"type": "text", "name": "d", "currency": "USD", "prefix": "$"}),
        json!({"type": "text", "name": "e", "lines": 3, "suffix": "chars"}),
        json!({"type": "text", "name": "g", "code": 6, "prefix": "#"}),
    ] {
        let form = json!({"type": "form", "id": "f", "fields": [bad_field]});
        assert_ne!(shape_faults(form), Vec::<String>::new());
    }
}

#[test]
fn split_button_gets_group_role_while_plain_and_menu_only_stay_button() {
    let split = Built::new(json!({
        "type": "button",
        "id": "split",
        "label": "Merge",
        "action": "merge",
        "menu": [{"label": "Squash", "action": "squash"}]
    }));
    let menu_only = Built::new(json!({
        "type": "button",
        "id": "exp",
        "label": "Export",
        "menu": [{"label": "CSV", "action": "csv"}]
    }));
    let plain = Built::new(json!({
        "type": "button",
        "id": "save",
        "label": "Save",
        "action": "save"
    }));
    let empty = std::collections::BTreeMap::new();
    assert_eq!(tree::expect(&split, &[], &empty).role, "group");
    assert_eq!(tree::expect(&menu_only, &[], &empty).role, "button");
    assert_eq!(tree::expect(&plain, &[], &empty).role, "button");
}

fn craft_screen() -> serde_json::Value {
    json!({
        "type": "screen",
        "id": "s",
        "blocks": [
            {
                "type": "button",
                "id": "split",
                "label": "Merge",
                "action": "merge",
                "style": "primary",
                "kbd": ["mod", "Enter"],
                "menu": [{"label": "Squash", "action": "squash", "kbd": ["mod", "⇧", "Enter"]}]
            },
            {
                "type": "card",
                "id": "c",
                "title": "Window",
                "buttons_joined": true,
                "blocks": [
                    {"type": "text", "id": "p", "parts": [{"part": "para", "spans": [{"text": "Press "}, {"text": "", "kbd": ["mod", "K"]}]}]},
                    {"type": "button", "id": "g1", "label": "Split", "action": "a", "group": "view", "pressed": true},
                    {"type": "button", "id": "g2", "label": "Code", "action": "b", "group": "view"}
                ],
                "buttons": [
                    {"type": "button", "id": "d1", "label": "Day", "action": "day", "pressed": true},
                    {"type": "button", "id": "d2", "label": "Week", "action": "week"}
                ]
            },
            {
                "type": "row",
                "id": "r",
                "title": "Range",
                "buttons_joined": true,
                "buttons": [
                    {"label": "Day", "action": "r1", "pressed": true},
                    {"label": "Month", "action": "r2", "kbd": ["M"]}
                ]
            },
            {
                "type": "form",
                "id": "f",
                "fields": [
                    {"type": "text", "name": "dom", "prefix": "https://", "suffix": ".blocks.dev"},
                    {"type": "text", "name": "rate", "currency": "USD", "suffix": "/mo"},
                    {"type": "search", "name": "q1", "prefix": {"icon": "search"}, "suffix": {"kbd": ["mod", "K"]}},
                    {"type": "search", "name": "q2", "value": "abc", "suffix": {"kbd": ["mod", "K"]}},
                    {"type": "secret", "name": "tok", "prefix": {"icon": "gear"}, "suffix": "API", "set": true, "reveal": true, "value": "sk_1"}
                ]
            }
        ]
    })
}

#[test]
fn site_html_renders_kbd_affixes_and_connected_button_groups() {
    let screen = Built::new(craft_screen());
    let html = site::fragment(&screen, "/act");
    assert!(html.contains("role=\"group\""), "{html}");
    assert!(html.contains("aria-keyshortcuts=\"Meta+Enter\""), "{html}");
    assert!(
        html.contains("<kbd class=\"b-kbd\">⌘</kbd><kbd class=\"b-kbd\">Enter</kbd>"),
        "{html}"
    );
    assert!(html.contains("aria-label=\"Command K\""), "{html}");
    assert!(html.contains("class=\"b-btng\""), "{html}");
    assert!(html.contains("class=\"bar b-card__actions b-btng\""), "{html}");
    assert!(html.contains("class=\"rbs b-row__buttons b-btng\""), "{html}");
    assert!(html.contains("aria-pressed=\"true\""), "{html}");
    assert!(html.contains("class=\"fda fda-pre\""), "{html}");
    assert!(html.contains("class=\"fda fda-suf\""), "{html}");
    assert!(html.contains("class=\"fed cur\""), "{html}");
    assert!(
        html.contains("aria-haspopup=\"menu\" data-menu=\"menu\" aria-label=\"More Merge\" aria-expanded=\"false\""),
        "{html}"
    );
    assert!(
        html.contains("class=\"fda fda-suf\" aria-hidden=\"true\" hidden"),
        "{html}"
    );
}
