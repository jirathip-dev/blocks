use crate::support::labels;
use blocks_desktop::{Kit, Stage};

#[test]
fn a_typed_secret_stays_out_of_the_accessible_text_and_the_state_while_a_typed_text_lands_in_state() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let form = serde_json::json!({"type": "form", "id": "f", "fields": [
        {"type": "text", "name": "who", "label": "Who"},
        {"type": "secret", "name": "key", "label": "Key"}
    ]});
    stage.set(Some(&serde_json::from_value(form).unwrap()));
    let mut run = |events: Vec<egui::Event>| {
        let input = egui::RawInput {
            events,
            ..Default::default()
        };
        let mut out = ctx.run_ui(input, |ui| {
            stage.show(ui, &Kit::default(), 0.0);
        });
        out.textures_delta.clear();
        let update = out.platform_output.accesskit_update.unwrap();
        (stage.drawn().unwrap().hits.clone(), stage.state().clone(), update)
    };
    let (hits, ..) = run(vec![]);
    let mut seen = vec![];
    for (name, text) in [("who", "Ada"), ("key", "hunter2-secret")] {
        let [x, y, w, h] = hits[name].field.unwrap();
        let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(a + b / 2.0);
        let pos = egui::pos2(mid(x, w), mid(y, h));
        let press = |pressed| egui::Event::PointerButton {
            pos,
            button: egui::PointerButton::Primary,
            pressed,
            modifiers: egui::Modifiers::NONE,
        };
        run(vec![egui::Event::PointerMoved(pos), press(true)]);
        run(vec![press(false)]);
        run(vec![egui::Event::Text(text.into())]);
        seen.push(run(vec![]));
    }
    let (_, last, update) = seen.pop().unwrap();
    assert_eq!(last["who"], blocks::expr::Lit::Str("Ada".into()));
    assert!(!format!("{last:?}").contains("hunter2"), "{last:?}");
    let values = labels(&update);
    assert!(values.iter().any(|v| v == "Ada"), "{values:?}");
    assert!(values.iter().any(|v| v.starts_with('•')), "{values:?}");
    assert!(!format!("{update:?}").contains("hunter2"));
}

#[test]
fn set_merges_new_field_defaults_without_clobbering_existing_edits() {
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    let first = serde_json::json!({"type": "form", "id": "f", "fields": [
        {"type": "text", "name": "who", "label": "Who", "value": "init"}
    ]});
    stage.set(Some(&serde_json::from_value(first).unwrap()));
    let mut run = |events: Vec<egui::Event>| {
        let input = egui::RawInput {
            events,
            ..Default::default()
        };
        let mut out = ctx.run_ui(input, |ui| {
            stage.show(ui, &Kit::default(), 0.0);
        });
        out.textures_delta.clear();
        stage.drawn().unwrap().hits.clone()
    };
    let hits = run(vec![]);
    let [x, y, w, h] = hits["who"].field.unwrap();
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(a + b / 2.0);
    let pos = egui::pos2(mid(x, w), mid(y, h));
    let press = |pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    drop(run(vec![egui::Event::PointerMoved(pos), press(true)]));
    drop(run(vec![press(false)]));
    drop(run(vec![egui::Event::Text("!".into())]));
    drop(run(vec![]));
    let edited = stage.state()["who"].clone();
    assert_ne!(edited, blocks::expr::Lit::Str("init".into()));
    let second = serde_json::json!({"type": "form", "id": "f", "fields": [
        {"type": "text", "name": "who", "label": "Who", "value": "init"},
        {"type": "toggle", "name": "enabled", "label": "Enabled", "value": true}
    ]});
    stage.set(Some(&serde_json::from_value(second).unwrap()));
    assert_eq!(stage.state()["who"], edited);
    assert_eq!(stage.state()["enabled"], blocks::expr::Lit::Bool(true));
}
