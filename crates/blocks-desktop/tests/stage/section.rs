use crate::support::{centre, step, tap};
use blocks_desktop::Stage;

#[test]
fn a_folding_sections_header_sends_fold_with_its_id_and_the_other_state_and_a_shut_one_draws_no_blocks() {
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [
        {"type": "section", "id": "working", "header": "Working", "fold": {"open": true},
            "blocks": [{"type": "text", "id": "w1", "markdown": "impl 12"}]},
        {"type": "section", "id": "needs", "header": "Needs approval", "fold": {"open": false},
            "blocks": [{"type": "text", "id": "n1", "markdown": "ask 4"}]}
    ]});
    stage.set(Some(&serde_json::from_value(screen).unwrap()));
    step(&ctx, &mut stage, vec![]);
    let drawn = stage.drawn().unwrap().clone();
    let has = |id: &str| drawn.blocks.iter().any(|b| b == id);
    assert!(has("w1") && !has("n1"), "{:?}", drawn.blocks);
    let mut sent = vec![];
    for id in ["working", "needs"] {
        sent.extend(tap(&ctx, &mut stage, centre(drawn.hits[id].tap.unwrap())));
    }
    let fold = |block: &str, open: bool| {
        blocks_desktop::Event::Act(blocks::Action {
            screen: "s".into(),
            block: Some(block.into()),
            action: "fold".into(),
            values: [("open".to_string(), serde_json::Value::Bool(open))]
                .into_iter()
                .collect(),
        })
    };
    assert_eq!(sent, [fold("working", false), fold("needs", true)]);
}

#[test]
fn columns_sit_side_by_side_a_shut_one_a_strip_and_a_drag_on_the_handle_sends_its_stretch_with_the_width() {
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [
        {"type": "section", "id": "panes", "columns": true, "blocks": [
            {"type": "section", "id": "form", "header": "Form", "fold": {"open": false}, "column": {"width": 300},
                "blocks": [{"type": "text", "id": "f1", "markdown": "name"}]},
            {"type": "section", "id": "doc", "header": "Document", "column": {"min": 320},
                "blocks": [{"type": "text", "id": "d1", "markdown": "page"}]},
            {"type": "section", "id": "editor", "header": "Editor", "column": {"width": 500, "min": 280, "max": 900},
                "stretch": {"action": "resize", "name": "width"},
                "blocks": [{"type": "text", "id": "e1", "markdown": "source"}]}
        ]}
    ]});
    stage.set(Some(&serde_json::from_value(screen).unwrap()));
    step(&ctx, &mut stage, vec![]);
    let drawn = stage.drawn().unwrap().clone();
    let [form, doc, editor] = ["form", "doc", "editor"].map(|id| drawn.hits[id].rect);
    assert!(form[0] < doc[0] && doc[0] < editor[0], "{form:?} {doc:?} {editor:?}");
    assert_eq!([form[1], doc[1]], [editor[1], editor[1]]);
    assert!(
        form[2] <= 36.0 && (editor[2] - 500.0).abs() < 1.0,
        "{form:?} {editor:?}"
    );
    assert!(!drawn.blocks.iter().any(|b| b == "f1"), "{:?}", drawn.blocks);
    let at = egui::pos2(
        egui::emath::Numeric::from_f64(editor[0] + 2.0),
        egui::emath::Numeric::from_f64(editor[1] + 4.0),
    );
    let press = |pos, pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    let to = at - egui::vec2(100.0, 0.0);
    let mut sent = step(&ctx, &mut stage, vec![egui::Event::PointerMoved(at), press(at, true)]).0;
    for x in [20.0, 60.0, 100.0] {
        sent.extend(
            step(
                &ctx,
                &mut stage,
                vec![egui::Event::PointerMoved(at - egui::vec2(x, 0.0))],
            )
            .0,
        );
    }
    sent.extend(step(&ctx, &mut stage, vec![press(to, false)]).0);
    let resize = blocks_desktop::Event::Act(blocks::Action {
        screen: "s".into(),
        block: Some("editor".into()),
        action: "resize".into(),
        values: [("width".to_string(), serde_json::json!(600))].into_iter().collect(),
    });
    assert_eq!(sent, [resize]);
}

fn craft_screen() -> serde_json::Value {
    serde_json::json!({
        "type": "screen", "id": "craft",
        "blocks": [
            {
                "type": "stat", "id": "kpis",
                "items": [
                    { "label": "Healthy", "value": 12, "tone": "ok", "figure": { "icon": "grid", "state": "ok" } },
                    { "label": "Bare", "value": 3, "figure": { "icon": "send", "tile": false } }
                ]
            },
            {
                "type": "section", "id": "grp", "header": "Core services", "frame": "inset",
                "blocks": [
                    { "type": "card", "id": "c1", "title": "Primary region" },
                    {
                        "type": "list", "id": "svcs",
                        "rows": [
                            { "type": "row", "id": "r1", "title": "API gateway", "figure": { "icon": "gear", "tile": "accent" } },
                            { "type": "row", "id": "r2", "title": "Owner", "figure": { "avatar": "MI" } }
                        ]
                    }
                ]
            },
            { "type": "list", "id": "plain-empty", "rows": [], "empty": "No archived items." },
            {
                "type": "list", "id": "rich-empty", "rows": [],
                "empty": {
                    "icon": "inbox", "tone": "info",
                    "title": "All caught up", "detail": "Alerts will appear here.",
                    "action": { "label": "Create alert", "action": "new-alert", "style": "primary" }
                }
            },
            {
                "type": "table", "id": "rich-table",
                "columns": [{ "id": "k", "label": "Key", "kind": "text" }], "rows": [],
                "empty": {
                    "icon": "folder", "tone": "ok", "title": "No findings",
                    "action": { "label": "Rescan", "action": "rescan" }
                }
            }
        ]
    })
}

#[test]
fn inset_frame_icon_tiles_and_structured_empty_states_render_and_fire_cta() {
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(craft_screen()).unwrap()));
    let update = crate::support::pass(&mut stage);
    let words = crate::support::labels(&update);
    for text in [
        "Healthy",
        "Core services",
        "Primary region",
        "API gateway",
        "No archived items.",
        "All caught up",
        "Alerts will appear here.",
        "No findings",
    ] {
        assert!(words.iter().any(|w| w == text), "missing {text:?} in {words:?}");
    }
    step(&ctx, &mut stage, vec![]);
    let drawn = stage.drawn().unwrap().clone();
    let grp = drawn.hits["grp"].rect;
    let c1 = drawn.hits["c1"].rect;
    assert!(
        c1[0] > grp[0] && c1[0] + c1[2] < grp[0] + grp[2],
        "inset card {c1:?} should sit inside inset section {grp:?}"
    );
    let sent_list = tap(&ctx, &mut stage, centre(drawn.hits["new-alert"].tap.unwrap()));
    assert!(
        matches!(&sent_list[..], [blocks_desktop::Event::Act(a)] if a.action == "new-alert" && a.block.as_deref() == Some("rich-empty")),
        "{sent_list:?}"
    );
    let sent_table = tap(&ctx, &mut stage, centre(drawn.hits["rescan"].tap.unwrap()));
    assert!(
        matches!(&sent_table[..], [blocks_desktop::Event::Act(a)] if a.action == "rescan" && a.block.as_deref() == Some("rich-table")),
        "{sent_table:?}"
    );
}
