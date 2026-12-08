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
