use crate::support::{centre, step, tap};
use blocks_desktop::{Event, Stage};

fn modal(extra: &serde_json::Value) -> Stage {
    let mut b = serde_json::json!({"type": "modal", "id": "edit", "title": "Edit", "cancel": "cancel", "close": "close-edit", "blocks": [
        {"type": "form", "id": "f", "fields": [{"type": "text", "name": "who", "label": "Who"}]}
    ]});
    if let (Some(o), Some(x)) = (b.as_object_mut(), extra.as_object()) {
        o.extend(x.clone());
    }
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(b).unwrap()));
    stage
}

fn hit(stage: &Stage, key: &str) -> egui::Pos2 {
    let h = &stage.drawn().unwrap().hits[key];
    centre(h.tap.or(h.field).unwrap_or(h.rect))
}

fn closes(events: &[Event]) -> usize {
    events
        .iter()
        .filter(|e| matches!(e, Event::Act(a) if a.action == "close-edit" && a.block.as_deref() == Some("edit")))
        .count()
}

fn typed(ctx: &egui::Context, stage: &mut Stage) {
    let at = hit(stage, "who");
    tap(ctx, stage, at);
    step(ctx, stage, vec![egui::Event::Text("Ada".into())]);
    step(ctx, stage, vec![]);
}

#[test]
fn the_dismiss_sends_close_and_does_nothing_while_busy() {
    let ctx = egui::Context::default();
    let mut stage = modal(&serde_json::json!({}));
    step(&ctx, &mut stage, vec![]);
    let at = hit(&stage, "close-edit");
    assert_eq!(closes(&tap(&ctx, &mut stage, at)), 1);
    let mut busy = modal(&serde_json::json!({"busy": true}));
    step(&ctx, &mut busy, vec![]);
    let at = hit(&busy, "close-edit");
    assert_eq!(closes(&tap(&ctx, &mut busy, at)), 0);
}

#[test]
fn unsaved_asks_on_a_foreground_layer_before_closing_a_changed_modal() {
    let ctx = egui::Context::default();
    let mut stage = modal(&serde_json::json!({"unsaved": {"title": "Discard changes?", "ok": "discard"}}));
    step(&ctx, &mut stage, vec![]);
    typed(&ctx, &mut stage);
    let at = hit(&stage, "close-edit");
    assert_eq!(closes(&tap(&ctx, &mut stage, at)), 0, "asks first");
    step(&ctx, &mut stage, vec![]);
    let no = hit(&stage, "unsaved:cancel");
    assert_eq!(closes(&tap(&ctx, &mut stage, no)), 0);
    step(&ctx, &mut stage, vec![]);
    assert!(
        !stage.drawn().unwrap().hits.contains_key("unsaved:ok"),
        "cancel puts the ask away"
    );
    let at = hit(&stage, "close-edit");
    tap(&ctx, &mut stage, at);
    step(&ctx, &mut stage, vec![]);
    let ok = hit(&stage, "unsaved:ok");
    let layer = ctx.layer_id_at(ok).map(|l| l.order);
    assert_eq!(layer, Some(egui::Order::Foreground), "the ask is above the modal");
    let sent = tap(&ctx, &mut stage, ok);
    step(&ctx, &mut stage, vec![]);
    assert_eq!(closes(&sent), 1);
}

fn escape(ctx: &egui::Context, stage: &mut Stage) -> Vec<Event> {
    let at = |pressed| egui::Event::Key {
        key: egui::Key::Escape,
        physical_key: None,
        pressed,
        repeat: false,
        modifiers: egui::Modifiers::NONE,
    };
    step(ctx, stage, vec![at(true)]).0
}

fn outside(stage: &Stage) -> egui::Pos2 {
    let [x, y, w, h] = stage.drawn().unwrap().hits["close-edit"].rect;
    egui::pos2(
        egui::emath::Numeric::from_f64(x + w / 2.0),
        egui::emath::Numeric::from_f64(y + h + 200.0),
    )
}

#[test]
fn escape_and_a_click_outside_send_close_and_a_click_inside_does_not() {
    let ctx = egui::Context::default();
    let mut stage = modal(&serde_json::json!({}));
    step(&ctx, &mut stage, vec![]);
    assert_eq!(closes(&escape(&ctx, &mut stage)), 1, "Escape");
    let mut stage = modal(&serde_json::json!({}));
    step(&ctx, &mut stage, vec![]);
    let at = hit(&stage, "who");
    assert_eq!(closes(&tap(&ctx, &mut stage, at)), 0, "a click inside");
    let away = outside(&stage);
    assert_eq!(closes(&tap(&ctx, &mut stage, away)), 1, "a click outside");
    let mut busy = modal(&serde_json::json!({"busy": true}));
    step(&ctx, &mut busy, vec![]);
    assert_eq!(closes(&escape(&ctx, &mut busy)), 0, "Escape while busy");
    let away = outside(&busy);
    assert_eq!(closes(&tap(&ctx, &mut busy, away)), 0, "a click outside while busy");
}

#[test]
fn escape_on_a_changed_modal_with_unsaved_asks_first() {
    let ctx = egui::Context::default();
    let mut stage = modal(&serde_json::json!({"unsaved": {"title": "Discard changes?", "ok": "discard"}}));
    step(&ctx, &mut stage, vec![]);
    typed(&ctx, &mut stage);
    assert_eq!(closes(&escape(&ctx, &mut stage)), 0, "asks first");
    step(&ctx, &mut stage, vec![]);
    let ok = hit(&stage, "unsaved:ok");
    let sent = tap(&ctx, &mut stage, ok);
    step(&ctx, &mut stage, vec![]);
    assert_eq!(closes(&sent), 1);
}
