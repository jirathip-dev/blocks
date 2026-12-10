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
