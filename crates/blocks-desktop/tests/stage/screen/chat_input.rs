use super::*;

#[test]
fn enter_posts_and_shift_enter_preserves_a_line_break() {
    for pill in [false, true] {
        let mut composer = json!({"type":"composer","id":"box","action":"send","placeholder":"Ask here"});
        if pill {
            composer["look"] = json!("pill");
        }
        let mut app = Clocked::new(json!({"type":"screen","blocks":[composer]}));
        let kit = Kit::default().desktop(Desktop::default().enter_sends());
        let mut pass = |events| {
            app.time += 0.1;
            let mut out = vec![];
            let mut frame = app.ctx.run_ui(
                egui::RawInput {
                    events,
                    screen_rect: Some(PHONE),
                    time: Some(app.time),
                    ..Default::default()
                },
                |ui| out = app.stage.show(ui, &kit, 0.0),
            );
            frame.textures_delta.clear();
            (sent(&out), frame.shapes)
        };
        pass(vec![]);
        let (_, shapes) = pass(vec![]);
        let at = find_text(&shapes, "Ask here").unwrap().center();
        pass(click(at));
        pass(vec![egui::Event::Text("one".into())]);
        assert_eq!(pass(vec![key(Key::Enter, Modifiers::SHIFT)]).0, []);
        let mut up = key(Key::Enter, Modifiers::SHIFT);
        if let egui::Event::Key { pressed, .. } = &mut up {
            *pressed = false;
        }
        pass(vec![up, egui::Event::Text("two".into())]);
        let (events, _) = pass(vec![key(Key::Enter, Modifiers::NONE)]);
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].1, "send");
        assert_eq!(events[0].2["text"], "one\ntwo");
    }
}

#[test]
fn markdown_table_uses_the_viewport() {
    let parts = blocks_core::Text::read("| Area | What it does |\n| --- | --- |\n| `main.rs` | App entry point |");
    let mut app = Clocked::new(json!({"type":"screen","blocks":[{"type":"text","parts":parts}]}));
    for _ in 0..3 {
        app.pass(0.1, vec![]);
    }
    let (_, shapes) = app.pass(0.1, vec![]);
    let a = find_text(&shapes, "Area").unwrap();
    let b = find_text(&shapes, "What it does").unwrap();
    assert!(b.left() - a.left() > 140.0, "{a:?} {b:?}");
    assert!(b.height() < 35.0, "{b:?}");
}
