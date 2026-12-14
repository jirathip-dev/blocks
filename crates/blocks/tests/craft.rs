use std::path::Path;

use blocks::guard::lint;
use blocks::site::fragment;
use blocks::theme::{css, gate, gate_series, resolve, Brand, Mode, Name, Pinned, Scheme};
use blocks::{Block, Built, EmptyState, FigureTile, SectionFrame, Tone};
use serde_json::json;

fn craft_wire_screen() -> serde_json::Value {
    json!({
        "type": "screen",
        "id": "s",
        "blocks": [
            {
                "type": "stat",
                "id": "st1",
                "label": "Health",
                "value": "99%",
                "figure": { "icon": "grid", "tile": "ok" }
            },
            {
                "type": "stat",
                "id": "st2",
                "items": [
                    { "label": "Jobs", "value": 4, "figure": { "icon": "send", "tile": false } },
                    { "label": "Alerts", "value": 1, "figure": { "icon": "gear", "tile": true, "state": "warn" } }
                ]
            },
            {
                "type": "section",
                "id": "sec1",
                "header": "Grouped",
                "frame": "inset",
                "blocks": [
                    {
                        "type": "list",
                        "id": "l2",
                        "rows": [],
                        "empty": {
                            "icon": "inbox",
                            "tone": "info",
                            "title": "All caught up",
                            "detail": "Nothing waiting.",
                            "action": { "label": "Refresh", "action": "refresh", "style": "primary" }
                        }
                    }
                ]
            }
        ]
    })
}

#[test]
fn wire_roundtrip_preserves_plain_empty_and_new_craft_fields() {
    let plain_list = json!({ "type": "list", "id": "l1", "rows": [], "empty": "Nothing here" });
    let block: Block = serde_json::from_value(plain_list.clone()).unwrap();
    assert_eq!(serde_json::to_value(&block).unwrap(), plain_list);
    assert!(matches!(
        block,
        Block::List(ref l) if matches!(l.empty, Some(EmptyState::Text(ref s)) if s == "Nothing here")
    ));

    let craft_screen = craft_wire_screen();
    let parsed: Block = serde_json::from_value(craft_screen.clone()).unwrap();
    assert_eq!(serde_json::to_value(&parsed).unwrap(), craft_screen);
    let Block::Screen(sc) = parsed else {
        panic!("expected screen");
    };
    let kids = sc.blocks.as_deref().unwrap();
    assert!(matches!(
        &kids[0],
        Block::Stat(st) if matches!(st.figure.as_ref().and_then(|f| f.tile.as_ref()), Some(FigureTile::Tone(Tone::Ok)))
    ));
    assert!(matches!(
        &kids[1],
        Block::Stat(st) if {
            let items = st.items.as_deref().unwrap();
            matches!(items[0].figure.as_ref().and_then(|f| f.tile.as_ref()), Some(FigureTile::Flag(false)))
                && matches!(items[1].figure.as_ref().and_then(|f| f.tile.as_ref()), Some(FigureTile::Flag(true)))
        }
    ));
    assert!(matches!(
        &kids[2],
        Block::Section(sec) if sec.frame == Some(SectionFrame::Inset)
    ));
}

fn valid_guard_screen() -> serde_json::Value {
    json!({
        "type": "screen",
        "id": "s",
        "title": "Check",
        "blocks": [
            {
                "type": "list",
                "id": "l",
                "rows": [],
                "empty": { "icon": "inbox", "title": "All clear", "detail": "No alerts." }
            },
            {
                "type": "table",
                "id": "t",
                "columns": [{ "id": "a", "label": "A", "kind": "text" }],
                "rows": [],
                "empty": { "title": "No rows" }
            },
            {
                "type": "section",
                "id": "inset-sec",
                "header": "Grouped",
                "frame": "inset",
                "blocks": [{ "type": "card", "id": "c1", "title": "Summary" }]
            }
        ]
    })
}

fn screen_has_rule(blocks: &serde_json::Value, rule: &str) -> bool {
    let raw = json!({ "type": "screen", "id": "s", "title": "Check", "blocks": blocks });
    lint(&Built::new(raw), &[]).iter().any(|f| f.rule == rule)
}

#[test]
fn guard_accepts_structured_empty_and_inset_card_and_rejects_violations() {
    let rules: Vec<String> = lint(&Built::new(valid_guard_screen()), &[])
        .into_iter()
        .filter(|f| f.rule == "lint/empty-state" || f.rule == "lint/nesting" || f.rule == "card/nested")
        .map(|f| f.rule)
        .collect();
    assert!(rules.is_empty(), "{rules:?}");

    assert!(
        screen_has_rule(
            &json!([{ "type": "list", "id": "l", "rows": [], "empty": { "title": "   " } }]),
            "lint/empty-state",
        ),
        "blank rich empty title must trigger lint/empty-state"
    );

    assert!(
        screen_has_rule(
            &json!([{
                "type": "section",
                "id": "plain-sec",
                "header": "Not inset",
                "blocks": [{ "type": "card", "id": "c1", "title": "Summary" }]
            }]),
            "lint/nesting",
        ),
        "direct card inside non-inset section must still trigger lint/nesting"
    );

    assert!(
        screen_has_rule(
            &json!([{
                "type": "section",
                "id": "inset-sec",
                "header": "Inset",
                "frame": "inset",
                "blocks": [{
                    "type": "card",
                    "id": "outer",
                    "title": "Outer",
                    "blocks": [{ "type": "card", "id": "inner", "title": "Inner" }]
                }]
            }]),
            "card/nested",
        ),
        "card inside card inside inset section must still trigger card/nested"
    );
}

#[test]
fn curated_presets_pass_brand_and_contrast_gates() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let looks: serde_json::Value =
        serde_json::from_slice(&std::fs::read(root.join("site/looks.json")).unwrap()).unwrap();
    for preset in ["slate", "editorial", "air", "compact", "terminal"] {
        let bytes = std::fs::read(root.join("themes").join(preset).join("theme.json")).unwrap();
        let brand = Brand::read(&bytes).unwrap_or_else(|e| panic!("{preset}: {e}"));
        let name = Name::try_from(preset.to_string()).unwrap();
        let label = brand.label.clone();
        let pinned = resolve(brand, &name, None).unwrap_or_else(|e| panic!("{preset}: {e}"));
        let expected: blocks::theme::Style = serde_json::from_value(looks[preset]["style"].clone()).unwrap();
        assert_eq!(
            pinned.style(),
            &expected,
            "{preset} theme.json style matches looks.json"
        );
        let site = json!({
            "format": 1,
            "label": label,
            "schemes": looks[preset]["schemes"],
            "style": looks[preset]["style"],
        });
        assert_eq!(
            Pinned::read(&site.to_string()).unwrap_or_else(|e| panic!("{preset}: {e}")),
            pinned,
            "{preset} theme.json is the site look"
        );
        let light_scheme = Scheme {
            label: format!("{preset} light"),
            mode: Mode::Light,
            tokens: pinned.schemes().light.tokens.clone(),
            tones: pinned.schemes().light.tones.clone(),
        };
        let dark_scheme = Scheme {
            label: format!("{preset} dark"),
            mode: Mode::Dark,
            tokens: pinned.schemes().dark.tokens.clone(),
            tones: pinned.schemes().dark.tones.clone(),
        };
        assert!(
            gate(&light_scheme, pinned.style().fills).is_empty(),
            "{preset} light gate"
        );
        assert!(
            gate(&dark_scheme, pinned.style().fills).is_empty(),
            "{preset} dark gate"
        );
        assert!(gate_series(&light_scheme).is_empty(), "{preset} light series");
        assert!(gate_series(&dark_scheme).is_empty(), "{preset} dark series");
        if preset == "compact" {
            let out = css(pinned.schemes(), pinned.style());
            assert_eq!(pinned.style().type_, blocks::theme::TypeDesign::Mono);
            assert!(
                out.contains("font-family:var(--font-code,ui-monospace,SFMono-Regular,Menlo,monospace)"),
                "{out}"
            );
        }
    }
}

fn site_craft_screen() -> serde_json::Value {
    json!({
        "type": "screen",
        "id": "s",
        "title": "Craft",
        "blocks": [
            {
                "type": "stat",
                "id": "st",
                "items": [
                    { "label": "Nodes", "value": 8, "figure": { "icon": "grid", "state": "ok" } },
                    { "label": "Bare", "value": 3, "figure": { "icon": "send", "tile": false } },
                    { "label": "AvatarStat", "value": 1, "figure": { "avatar": "MI", "icon": "grid" } }
                ]
            },
            {
                "type": "section",
                "id": "grp",
                "header": "Services",
                "frame": "inset",
                "blocks": [
                    {
                        "type": "list",
                        "id": "rows",
                        "rows": [
                            { "type": "row", "id": "r1", "title": "Gateway", "figure": { "icon": "gear", "tile": "accent" } },
                            { "type": "row", "id": "r2", "title": "Bare", "figure": { "icon": "list", "tile": false } },
                            { "type": "row", "id": "r3", "title": "Owner", "figure": { "avatar": "MI" } },
                            { "type": "row", "id": "r4", "title": "Fallback", "figure": { "icon": "unknown-icon" } }
                        ]
                    }
                ]
            },
            { "type": "list", "id": "l-plain", "rows": [], "empty": "No items" },
            {
                "type": "table",
                "id": "t-rich",
                "columns": [{ "id": "k", "label": "Key", "kind": "text" }],
                "rows": [],
                "empty": {
                    "icon": "inbox",
                    "tone": "info",
                    "title": "Nothing here",
                    "detail": "Try adding a key.",
                    "action": { "label": "Add", "action": "add", "style": "primary" }
                }
            }
        ]
    })
}

#[test]
fn site_html_renders_icon_tiles_inset_frame_and_empty_states() {
    let html = fragment(&Built::new(site_craft_screen()), "/act");
    assert!(html.contains("st as-surface has-fig"), "{html}");
    assert!(html.contains("itile it-ok st-it"), "{html}");
    assert!(html.contains("itile bare st-it"), "{html}");
    assert!(html.contains(r#"class="it-svg b-ic""#), "{html}");
    assert!(!html.contains("unknown-icon"), "{html}");
    assert!(html.contains(r#"<span class="it-gl">•</span>"#), "{html}");
    assert_eq!(
        html.matches("has-fig").count(),
        2,
        "avatar takes precedence over icon on stat: {html}"
    );
    assert!(html.contains("sec inset"), "{html}");
    assert!(html.contains("itile it-accent"), "{html}");
    assert!(html.contains("itile bare"), "{html}");
    assert!(html.contains("rfv ini"), "{html}");
    assert!(html.contains(r#"<p class="empty">No items</p>"#), "{html}");
    assert!(html.contains("empty empty-rich"), "{html}");
    assert!(html.contains("itile it-info em-it"), "{html}");
    assert!(html.contains(r#"<p class="empty-t">Nothing here</p>"#), "{html}");
    assert!(html.contains(r#"<p class="empty-d">Try adding a key.</p>"#), "{html}");
    assert!(html.contains("empty-a"), "{html}");
    assert!(!html.contains(r#"class="tbh""#), "{html}");
}
