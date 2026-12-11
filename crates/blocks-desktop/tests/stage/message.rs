use crate::support::json;
use blocks_desktop::{Kit, Stage};
use egui::accesskit::{Live, Node, Role, TreeUpdate};

fn at(ctx: &egui::Context, stage: &mut Stage, time: f64) -> TreeUpdate {
    let input = egui::RawInput {
        time: Some(time),
        ..Default::default()
    };
    let mut out = ctx.run_ui(input, |ui| {
        stage.show(ui, &Kit::default(), 0.0);
    });
    out.textures_delta.clear();
    out.platform_output.accesskit_update.unwrap()
}

fn status(u: &TreeUpdate) -> Node {
    u.nodes
        .iter()
        .find(|(_, n)| n.role() == Role::Status)
        .map(|(_, n)| n.clone())
        .expect("a status node")
}

#[test]
fn a_phrase_is_a_polite_status_read_with_its_speaker_once_it_has_stayed_one_second() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let mut b = json("blocks/message-activity.json");
    stage.set(Some(&serde_json::from_value(b.clone()).unwrap()));
    let first = status(&at(&ctx, &mut stage, 0.0));
    assert_eq!(first.live(), Some(Live::Polite));
    assert_eq!(first.label(), Some("Scout: Reading both files"));
    b["activity"]["phrase"] = "Writing the fix".into();
    stage.set(Some(&serde_json::from_value(b.clone()).unwrap()));
    assert_eq!(status(&at(&ctx, &mut stage, 5.0)).label(), Some(""));
    assert_eq!(status(&at(&ctx, &mut stage, 5.5)).label(), Some(""));
    assert_eq!(
        status(&at(&ctx, &mut stage, 6.0)).label(),
        Some("Scout: Writing the fix")
    );
    b["activity"] = serde_json::Value::Null;
    stage.set(Some(&serde_json::from_value(b).unwrap()));
    let gone = at(&ctx, &mut stage, 7.0);
    assert!(gone.nodes.iter().all(|(_, n)| n.role() != Role::Status));
}

fn chat(ids: &[&str]) -> blocks::Block {
    let said = |id: &str| serde_json::json!({"type": "message", "id": id, "role": "agent", "name": "Scout", "blocks": [{"type": "text", "id": format!("{id}-t"), "markdown": format!("said {id}")}]});
    serde_json::from_value(
        serde_json::json!({"type": "screen", "id": "s", "blocks": ids.iter().map(|i| said(i)).collect::<Vec<_>>()}),
    )
    .unwrap()
}

type Seen = Vec<(String, f32, u8)>;

fn seen(ctx: &egui::Context, stage: &mut Stage, kit: &Kit, time: f64) -> Seen {
    let input = egui::RawInput {
        time: Some(time),
        ..Default::default()
    };
    let mut out = ctx.run_ui(input, |ui| {
        stage.show(ui, kit, 0.0);
    });
    out.textures_delta.clear();
    let mut all = vec![];
    let mut flat = vec![out.shapes.into_iter().map(|c| c.shape).collect::<Vec<_>>()];
    while let Some(v) = flat.pop() {
        for s in v {
            match s {
                egui::Shape::Vec(v) => flat.push(v),
                egui::Shape::Text(t) if t.galley.text().starts_with("said ") => {
                    let alpha = t.galley.rows[0].visuals.mesh.vertices[0].color.a();
                    all.push((t.galley.text().to_owned(), t.pos.y, alpha));
                }
                _ => {}
            }
        }
    }
    all.sort_by(|a, b| a.0.cmp(&b.0));
    all
}

fn arrival(still: bool) -> (Seen, Seen) {
    let ctx = egui::Context::default();
    let kit = Kit::new(blocks_desktop::Look {
        still,
        ..blocks_desktop::Look::default()
    });
    let mut stage = Stage::default();
    stage.set(Some(&chat(&["m1"])));
    let first = seen(&ctx, &mut stage, &kit, 0.0);
    stage.set(Some(&chat(&["m0", "m1", "m2"])));
    let landing = seen(&ctx, &mut stage, &kit, 1.0);
    let midway = seen(&ctx, &mut stage, &kit, 1.08);
    let settled = seen(&ctx, &mut stage, &kit, 2.0);
    let full = settled[1].2;
    assert_eq!(
        first,
        [("said m1".into(), first[0].1, full)],
        "the first draw does not move"
    );
    assert_eq!(
        landing.iter().map(|s| (s.0.as_str(), s.2)).collect::<Vec<_>>(),
        [("said m0", full), ("said m1", full)],
        "a scroll-back load does not move and the new one starts unseen"
    );
    assert!(settled.iter().all(|s| s.2 == full), "{settled:?}");
    (midway, settled)
}

#[test]
fn a_message_added_after_the_first_draw_fades_and_slides_up_and_the_first_draws_and_older_ones_stay_put() {
    let (midway, settled) = arrival(false);
    let (mid, end) = (&midway[2], &settled[2]);
    assert!(mid.2 > 0 && mid.2 < end.2, "half faded in: {mid:?} {end:?}");
    assert!(mid.1 > end.1, "it rises into place: {mid:?} {end:?}");
}

#[test]
fn a_still_look_fades_the_new_message_in_with_no_slide() {
    let (midway, settled) = arrival(true);
    let (mid, end) = (&midway[2], &settled[2]);
    assert!(mid.2 > 0 && mid.2 < end.2, "half faded in: {mid:?} {end:?}");
    assert_eq!(mid.1, end.1, "no slide");
}
