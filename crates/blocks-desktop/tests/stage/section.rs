use crate::support::{centre, click, frame, json, labels, pass, step, tap};
use blocks_core::Block;
use blocks_desktop::Stage;
use egui::accesskit::{Rect, Role, TreeUpdate};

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
        blocks_desktop::Event::Act(blocks_core::Action {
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
    let resize = blocks_desktop::Event::Act(blocks_core::Action {
        screen: "s".into(),
        block: Some("editor".into()),
        action: "resize".into(),
        values: [("width".to_string(), serde_json::json!(600))].into_iter().collect(),
    });
    assert_eq!(sent, [resize]);
}

fn button_matching(update: &TreeUpdate, pred: impl Fn(&str) -> bool) -> Option<Rect> {
    update
        .nodes
        .iter()
        .find(|(_, n)| n.role() == Role::Button && n.label().is_some_and(&pred))
        .and_then(|(_, n)| n.bounds())
}

#[test]
fn message_auto_groups_consecutive_done_tools_and_keeps_failed_and_single_visible() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let block: Block = serde_json::from_value(json("blocks/message-trace.json")).unwrap();
    stage.set(Some(&block));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let shown = labels(&update);
    assert!(shown.iter().any(|l| l.contains("3 tools")), "{shown:?}");
    assert!(shown.iter().any(|l| l.contains("Healthcheck")), "{shown:?}");
    assert!(shown.iter().any(|l| l.contains("Verify")), "{shown:?}");
    assert!(!shown.iter().any(|l| l.contains("src/retry.rs")), "{shown:?}");
    let header = button_matching(&update, |name| name.contains("3 tools")).expect("trace header button");
    let _ = click(&ctx, &mut stage, header);
    let (after, _) = frame(&ctx, &mut stage, vec![]);
    let after_labels = labels(&after);
    assert!(
        after_labels.iter().any(|l| l.contains("src/retry.rs")),
        "{after_labels:?}"
    );
}

#[test]
fn explicit_trace_sections_render_steps() {
    let mut stage = Stage::default();
    let open_sec: Block = serde_json::from_value(json("blocks/section-trace.json")).unwrap();
    stage.set(Some(&open_sec));
    let update = pass(&mut stage);
    let shown = labels(&update);
    assert!(shown.iter().any(|l| l.contains("Thought")), "{shown:?}");
    assert!(
        shown.iter().any(|l| l.contains("Checked the retry budget")),
        "{shown:?}"
    );
    assert!(shown.iter().any(|l| l.contains("Plan")), "{shown:?}");
    assert!(shown.iter().any(|l| l.contains("Update retry backoff")), "{shown:?}");
    assert!(shown.iter().any(|l| l.contains("Run unit tests")), "{shown:?}");
}

#[test]
fn explicit_trace_with_running_thought_and_failed_tool_summarises_both() {
    let mixed_sec: Block = serde_json::from_value(serde_json::json!({
        "type": "section",
        "id": "trace-mixed",
        "look": "trace",
        "fold": { "open": true },
        "blocks": [
            { "type": "tool", "id": "m-th", "kind": "thought", "name": "Reasoning", "state": "running", "body": "Checking logs" },
            { "type": "tool", "id": "m-fail", "name": "Test", "state": "failed" }
        ]
    }))
    .unwrap();
    let mut mixed_stage = Stage::default();
    mixed_stage.set(Some(&mixed_sec));
    let mixed_labels = labels(&pass(&mut mixed_stage));
    assert!(
        mixed_labels.iter().any(|l| l.contains("Thinking · 1 tool")),
        "{mixed_labels:?}"
    );
    assert!(
        mixed_labels.iter().any(|l| l.contains("Checking logs")),
        "{mixed_labels:?}"
    );
}

#[test]
fn overflowing_code_shows_one_wrap_toggle_at_390() {
    let long_line = "let very_long_identifier_name_that_definitely_overflows_390px_viewport_width = compute_trace_summary_and_wrap_controls(input);";
    let screen = serde_json::json!({
        "type": "screen",
        "id": "code-wrap",
        "blocks": [
            {
                "type": "prose",
                "id": "p-short",
                "parts": [{"part": "code", "lang": "sh", "text": "echo ok"}]
            },
            {
                "type": "prose",
                "id": "p-long",
                "parts": [{"part": "code", "lang": "rust", "text": format!("{long_line}\nfn ok() {{}}"), "highlight": [1]}]
            }
        ]
    });
    let mut code_stage = Stage::default();
    code_stage.set(Some(&serde_json::from_value(screen).unwrap()));
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let raw = egui::RawInput {
        screen_rect: Some(egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(390.0, 844.0))),
        ..Default::default()
    };
    let mut out = ctx.run_ui(raw, |ui| {
        let _ = code_stage.show(ui, &blocks_desktop::Kit::default(), 0.0);
    });
    out.textures_delta.clear();
    let tree = out.platform_output.accesskit_update.unwrap();
    let wraps = tree
        .nodes
        .iter()
        .filter(|(_, n)| n.role() == Role::Button && n.label() == Some("Wrap lines"))
        .count();
    assert_eq!(wraps, 1, "{:?}", labels(&tree));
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

#[test]
fn a_section_holding_sections_draws_its_header_larger_than_the_nested_one_which_matches_a_lone_section() {
    let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [
        crate::support::run::fixture("section-nested.json"),
        crate::support::run::fixture("section.json")
    ]});
    let r = crate::support::run::run(screen);
    let [outer, inner, lone] = ["Equipment · 2", "1. Generator · L100307", "Today"].map(|t| r.text(t));
    let tall = |x: Rect| x.y1 - x.y0;
    assert!(tall(outer) > tall(inner), "{outer:?} {inner:?}");
    assert!((tall(inner) - tall(lone)).abs() < 0.5, "{inner:?} {lone:?}");
}
