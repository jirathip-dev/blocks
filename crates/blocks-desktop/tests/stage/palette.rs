use blocks_desktop::{Event, Kit, Palette};
use egui::accesskit::TreeUpdate;
use egui::{Key, Modifiers};

use crate::support::run::key;

fn pass(ctx: &egui::Context, p: &mut Palette, events: Vec<egui::Event>) -> (Vec<Event>, TreeUpdate) {
    let input = egui::RawInput {
        events,
        ..Default::default()
    };
    let mut sent = vec![];
    let mut out = ctx.run_ui(input, |ui| sent = p.show(ui, &Kit::default(), 0.0));
    out.textures_delta.clear();
    (sent, out.platform_output.accesskit_update.unwrap())
}

fn shows(u: &TreeUpdate, name: &str) -> bool {
    u.nodes
        .iter()
        .any(|(_, n)| n.label() == Some(name) || n.value() == Some(name))
}

fn acts(sent: &[Event]) -> Vec<(String, serde_json::Value)> {
    let acts = sent.iter().filter_map(|e| match e {
        Event::Act(a) => Some((a.action.clone(), serde_json::to_value(&a.values).unwrap())),
        _ => None,
    });
    acts.collect()
}

fn palette() -> (egui::Context, Palette) {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut p = Palette::default();
    let screen = serde_json::json!({"type": "screen", "id": "cmd", "blocks": [
        {"type": "form", "id": "find", "action": "search", "fields": [{"type": "search", "name": "q", "label": "Search"}]},
        {"type": "list", "id": "found", "rows": [
            {"type": "row", "id": "c1", "title": "Checkout v2", "tap": {"action": "issue", "values": {"n": 40}}},
            {"type": "row", "id": "c2", "title": "Run check", "tap": {"action": "rerun"}}
        ]}
    ]});
    p.set(Some(&serde_json::from_value(screen).unwrap()));
    (ctx, p)
}

#[test]
fn the_command_key_opens_the_palette_and_esc_or_the_key_again_closes_it() {
    let (ctx, mut p) = palette();
    let (_, u) = pass(&ctx, &mut p, vec![]);
    assert!(!p.is_open() && !shows(&u, "Checkout v2"), "closed until the key");
    pass(&ctx, &mut p, vec![key(Key::K, Modifiers::COMMAND)]);
    assert!(p.is_open());
    let (_, u) = pass(&ctx, &mut p, vec![]);
    assert!(shows(&u, "Checkout v2") && shows(&u, "Run check"));
    pass(&ctx, &mut p, vec![key(Key::Escape, Modifiers::NONE)]);
    let (_, u) = pass(&ctx, &mut p, vec![]);
    assert!(!p.is_open() && !shows(&u, "Checkout v2"), "Esc closes it");
    pass(&ctx, &mut p, vec![key(Key::K, Modifiers::COMMAND)]);
    assert!(p.is_open());
    pass(&ctx, &mut p, vec![key(Key::K, Modifiers::COMMAND)]);
    assert!(!p.is_open(), "the key again closes it");
    pass(&ctx, &mut p, vec![key(Key::K, Modifiers::NONE)]);
    assert!(!p.is_open(), "K alone is typing, not the key");
    pass(&ctx, &mut p, vec![key(Key::K, Modifiers::COMMAND)]);
    pass(&ctx, &mut p, vec![]);
    let corner = egui::pos2(2.0, 2.0);
    let press = |pressed| egui::Event::PointerButton {
        pos: corner,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: Modifiers::NONE,
    };
    pass(&ctx, &mut p, vec![egui::Event::PointerMoved(corner), press(true)]);
    pass(&ctx, &mut p, vec![press(false)]);
    assert!(!p.is_open(), "a click outside closes it");
}

#[test]
fn typing_asks_the_app_for_the_next_screen_and_keeps_it_open_then_arrows_and_enter_run_a_row_and_close_it() {
    let (ctx, mut p) = palette();
    pass(&ctx, &mut p, vec![key(Key::K, Modifiers::COMMAND)]);
    pass(&ctx, &mut p, vec![]);
    pass(&ctx, &mut p, vec![]);
    let (sent, _) = pass(&ctx, &mut p, vec![egui::Event::Text("run".into())]);
    assert_eq!(
        acts(&sent),
        [("search".to_owned(), serde_json::json!({"q": "run"}))],
        "the field is focused when it opens"
    );
    assert!(p.is_open(), "typing keeps it open");
    pass(&ctx, &mut p, vec![key(Key::ArrowDown, Modifiers::NONE)]);
    pass(&ctx, &mut p, vec![]);
    let (sent, _) = pass(&ctx, &mut p, vec![key(Key::Enter, Modifiers::NONE)]);
    assert_eq!(
        acts(&sent),
        [("issue".to_owned(), serde_json::json!({"n": 40}))],
        "↓ reaches the first row and Enter runs it"
    );
    assert!(!p.is_open(), "a run row closes it");
}
