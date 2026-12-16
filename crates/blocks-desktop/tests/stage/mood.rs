use blocks_desktop::{Kit, Look, Stage};

fn scout(mood: &str) -> blocks_core::Block {
    let v = serde_json::json!({"type": "screen", "id": "s", "blocks": [
        {"type": "message", "id": "m", "role": "agent", "name": "Scout", "mood": mood, "blocks": []},
        {"type": "row", "id": "r", "title": "Flock", "figure": {"avatars": [{"name": "Wren", "mood": mood}]}}
    ]});
    serde_json::from_value(v).unwrap()
}

type Frame = (Vec<(String, f32)>, bool);

fn turns(ctx: &egui::Context, stage: &mut Stage, kit: &Kit, time: f64) -> Frame {
    let input = egui::RawInput {
        time: Some(time),
        ..Default::default()
    };
    let mut out = ctx.run_ui(input, |ui| {
        stage.show(ui, kit, 0.0);
    });
    out.textures_delta.clear();
    let mut found = vec![];
    let mut flat = vec![out.shapes.into_iter().map(|c| c.shape).collect::<Vec<_>>()];
    while let Some(v) = flat.pop() {
        for s in v {
            match s {
                egui::Shape::Vec(v) => flat.push(v),
                egui::Shape::Text(t) if ["S", "W"].contains(&t.galley.text()) => {
                    found.push((t.galley.text().to_owned(), t.angle.to_degrees()));
                }
                _ => {}
            }
        }
    }
    found.sort_by(|a, b| a.0.cmp(&b.0));
    let repaints = out.viewport_output.values().any(|v| v.repaint_delay.is_zero());
    (found, repaints)
}

fn busy(still: bool) -> (Frame, Frame) {
    let ctx = egui::Context::default();
    let kit = Kit::new(Look {
        still,
        ..Look::default()
    });
    let mut stage = Stage::default();
    stage.set(Some(&scout("busy")));
    turns(&ctx, &mut stage, &kit, 0.0);
    let peck = turns(&ctx, &mut stage, &kit, 0.16);
    let pause = turns(&ctx, &mut stage, &kit, 0.16 * 6.0);
    (peck, pause)
}

#[test]
fn a_busy_face_pecks_on_the_looks_beat_in_a_message_and_a_stack() {
    let ((peck, moving), (pause, _)) = busy(false);
    assert_eq!(peck.len(), 2, "{peck:?}");
    assert!(peck.iter().all(|(_, a)| (a - 16.0).abs() < 0.5), "pecked: {peck:?}");
    assert!(moving, "it repaints while it moves");
    assert!(
        pause.iter().all(|(_, a)| a.abs() < 0.01),
        "rests between pecks: {pause:?}"
    );
}

#[test]
fn reduce_motion_draws_every_mood_face_still_at_rest() {
    let ((peck, _), (pause, _)) = busy(true);
    assert_eq!(peck.len(), 2, "{peck:?}");
    assert!(
        peck.iter().chain(&pause).all(|(_, a)| *a == 0.0),
        "still: {peck:?} {pause:?}"
    );
}
