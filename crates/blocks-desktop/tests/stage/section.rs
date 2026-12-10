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
