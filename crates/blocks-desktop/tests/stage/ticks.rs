use crate::support::run::{fixture, key, sized};
use blocks_desktop::Event;

fn wide() -> egui::Rect {
    egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(1024.0, 700.0))
}

#[test]
fn a_tappable_segment_is_a_button_named_by_its_reading_and_a_click_opens_its_tap() {
    let mut r = sized(fixture("steps-gates.json"), Some(wide()));
    let bar = r.node("Run #1183 · failed · clippy");
    assert_eq!(bar.role(), egui::accesskit::Role::Button);
    let current = r.node("Run #1188 · running · 2m in");
    assert_eq!(current.aria_current(), Some(egui::accesskit::AriaCurrent::Step));
    assert_eq!(
        r.press("Run #1183 · failed · clippy"),
        [Event::Open("#run-1183".into())]
    );
}

#[test]
fn a_plain_strip_is_one_group_that_reads_the_hovered_segment_and_moves_by_arrow_keys() {
    let mut r = sized(fixture("steps-uptime.json"), Some(wide()));
    let named = r.tree_nodes().into_iter().filter(|n| n.label() == Some("API uptime"));
    let at = named
        .filter_map(egui::accesskit::Node::bounds)
        .min_by(|a, b| a.height().total_cmp(&b.height()))
        .unwrap();
    let x = at.x0 + (at.x1 - at.x0) * 18.5 / 30.0;
    let pos = egui::pos2(
        egui::emath::Numeric::from_f64(x),
        egui::emath::Numeric::from_f64(at.y0 + at.height() / 2.0),
    );
    r.pass(vec![egui::Event::PointerMoved(pos)]);
    r.pass(vec![]);
    assert!(r.has("API uptime: Day 19 · Outage · 6 min down"));
    r.pass(vec![egui::Event::PointerGone]);
    r.pass(vec![key(egui::Key::Tab, egui::Modifiers::NONE)]);
    r.pass(vec![]);
    r.pass(vec![]);
    assert!(r.has("API uptime: Day 30 · Operational · 100%"));
    r.pass(vec![key(egui::Key::ArrowLeft, egui::Modifiers::NONE)]);
    r.pass(vec![]);
    assert!(r.has("API uptime: Day 29 · Operational · 100%"));
}

#[test]
fn an_empty_strip_says_its_empty_text_unless_compact() {
    let r = sized(
        serde_json::json!({"type": "steps", "style": "ticks", "id": "t", "items": [], "empty": "Nothing yet"}),
        Some(wide()),
    );
    assert!(r.has("Nothing yet"));
    let r = sized(
        serde_json::json!({"type": "steps", "style": "ticks", "id": "t", "items": [], "compact": true}),
        Some(wide()),
    );
    assert!(!r.has("No status history"));
}
