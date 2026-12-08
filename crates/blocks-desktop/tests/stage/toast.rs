use crate::support::{click_at, frame, json, labels, pass};
use blocks_desktop::Stage;

#[test]
fn a_toast_draws_its_title_and_a_click_on_its_undo_sends_the_undo_action_with_its_values() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(json("blocks/toast.json")).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    assert!(
        labels(&update).iter().any(|l| l == "Archived 3 orders"),
        "{:?}",
        labels(&update)
    );
    let undo = update
        .nodes
        .iter()
        .find(|(_, n)| n.author_id() == Some("action:unarchive"))
        .and_then(|(_, n)| n.bounds())
        .expect("an undo button");
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    let sent = click_at(
        &ctx,
        &mut stage,
        egui::pos2(mid(undo.x0, undo.x1), mid(undo.y0, undo.y1)),
    );
    let ids = serde_json::from_value(serde_json::json!({"ids": ["o-4821", "o-4822", "o-4825"]})).unwrap();
    assert_eq!(sent, [("archived".to_owned(), "unarchive".to_owned(), ids)]);
}

#[test]
fn an_empty_toast_draws_its_fallback_title_else_done() {
    for (toast, want) in [
        (serde_json::json!({"type": "toast", "id": "e", "title": ""}), "Done"),
        (
            serde_json::json!({"type": "toast", "id": "e", "title": "", "fallback": {"title": "Saved"}}),
            "Saved",
        ),
    ] {
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(toast).unwrap()));
        let said = labels(&pass(&mut stage));
        assert!(said.iter().any(|l| l == want), "{want}: {said:?}");
    }
}
