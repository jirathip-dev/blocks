use blocks_desktop::{Kit, Stage};
use egui::accesskit::TreeUpdate;

const HINT: &str = "Add a title before you publish";

fn staged(enabled: bool) -> (egui::Context, Stage) {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [
        {"type": "button", "id": "hint", "label": "Publish", "action": "publish", "enabled": enabled, "hint": HINT}
    ]});
    stage.set(Some(&serde_json::from_value(screen).unwrap()));
    (ctx, stage)
}

fn pass(ctx: &egui::Context, stage: &mut Stage, t: f64, events: Vec<egui::Event>) -> TreeUpdate {
    let input = egui::RawInput {
        time: Some(t),
        events,
        ..Default::default()
    };
    let mut out = ctx.run_ui(input, |ui| {
        stage.show(ui, &Kit::default(), 0.0);
    });
    out.textures_delta.clear();
    out.platform_output.accesskit_update.unwrap()
}

fn shown(u: &TreeUpdate) -> bool {
    u.nodes
        .iter()
        .any(|(_, n)| n.value() == Some(HINT) || n.label() == Some(HINT))
}

fn hovered(enabled: bool) -> (bool, bool) {
    let (ctx, mut stage) = staged(enabled);
    let u = pass(&ctx, &mut stage, 0.0, vec![]);
    let at = crate::support::node_at(&u, "Publish");
    let rest = shown(&pass(&ctx, &mut stage, 0.1, vec![]));
    pass(&ctx, &mut stage, 0.2, vec![egui::Event::PointerMoved(at)]);
    let over = (3..30).any(|i| shown(&pass(&ctx, &mut stage, f64::from(i) * 0.1, vec![])));
    (rest, over)
}

#[test]
fn a_buttons_hint_shows_on_hover_enabled_or_disabled_and_not_at_rest() {
    assert_eq!(hovered(true), (false, true));
    assert_eq!(hovered(false), (false, true));
}

#[test]
fn a_buttons_hint_shows_on_keyboard_focus_at_once() {
    let (ctx, mut stage) = staged(true);
    assert!(!shown(&pass(&ctx, &mut stage, 0.0, vec![])));
    let tab = crate::support::run::key(egui::Key::Tab, egui::Modifiers::NONE);
    pass(&ctx, &mut stage, 0.1, vec![tab]);
    assert!(shown(&pass(&ctx, &mut stage, 0.2, vec![])));
}
