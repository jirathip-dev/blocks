use crate::support::run::{fixture, run, sent, sized, Run};
use egui::accesskit::Role;
use serde_json::json;

fn phone(name: &str) -> Run {
    sized(
        fixture(name),
        Some(egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(390.0, 844.0))),
    )
}

fn named(r: &Run, role: Role) -> Option<String> {
    let found = r.tree_nodes().into_iter().find(|n| n.role() == role);
    found.and_then(|n| n.label().map(String::from))
}

#[test]
fn the_action_bar_is_a_named_toolbar_whose_button_sends_its_action() {
    let mut r = run(fixture("toolbar.json"));
    assert_eq!(named(&r, Role::Toolbar).as_deref(), Some("Lanes"));
    assert!(r.has("List") && r.has("Board") && r.has("Pause all"));
    let s = sent(&r.press("Board"));
    assert_eq!(s, [("lanes-bar".into(), "view-board".into(), json!({}))]);
}

#[test]
fn the_overflow_menu_lists_its_acts_and_on_a_phone_the_low_items_too() {
    let mut wide = run(fixture("toolbar.json"));
    assert!(!wide.has("Export"));
    wide.press("More: Lanes");
    assert!(wide.has("Export") && wide.has("Settings"));
    let mut narrow = phone("toolbar.json");
    assert!(!narrow.has("Pause all"));
    narrow.press("More: Lanes");
    assert!(narrow.has("Pause all") && narrow.has("Export"));
    assert_eq!(narrow.press("Pause all"), Vec::<blocks_desktop::Event>::new());
    narrow.pass(vec![]);
    assert!(narrow.has("Pause every lane?"));
    let s = sent(&narrow.press("Pause"));
    assert_eq!(s[0].1, "pause");
}

#[test]
fn the_status_strip_draws_labels_and_values_taps_and_hides_low_items_on_a_phone() {
    let r = run(fixture("toolbar-status.json"));
    assert_eq!(named(&r, Role::Status).as_deref(), Some("Fleet status"));
    for t in ["lanes", "10/10", "staging", "failed", "synced", "4s ago"] {
        assert!(r.has(t), "{t}");
    }
    assert_eq!(r.node("failed 1").role(), Role::Link);
    let mut acted = fixture("toolbar-status.json");
    acted["start"][2]["tap"] = json!({"action": "open-failed"});
    let mut r = run(acted);
    let s = sent(&r.press("failed 1"));
    assert_eq!(s, [("status".into(), "open-failed".into(), json!({}))]);
    let narrow = phone("toolbar-status.json");
    assert!(narrow.has("10/10") && !narrow.has("synced"));
}

#[test]
fn pairs_draw_each_label_with_its_value_side_by_side_and_the_button_copies() {
    let wide = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(1440.0, 900.0));
    let mut r = sized(fixture("list-pairs.json"), Some(wide));
    for t in [
        "Branch",
        "staging",
        "SHA",
        "480b2eb",
        "Status",
        "running",
        "Checks passed",
        "14",
    ] {
        assert!(r.has(t), "{t}");
    }
    let (branch, sha, owner) = (r.text("Branch"), r.text("SHA"), r.text("Owner"));
    assert!(
        sha.x0 > branch.x1 && (sha.y0 - branch.y0).abs() < 1.0,
        "{branch:?} {sha:?}"
    );
    assert!(
        owner.y0 > branch.y1 && (owner.x0 - branch.x0).abs() < 1.0,
        "{branch:?} {owner:?}"
    );
    r.press("Copy SHA");
    assert_eq!(r.copied, ["480b2eb9c1d27f0a5e6b3c48d9f1a7e2b5c0d3e4"]);
    let narrow = phone("list-pairs.json");
    let (branch, sha) = (narrow.text("Branch"), narrow.text("SHA"));
    assert!(
        sha.y0 > branch.y1 && (sha.x0 - branch.x0).abs() < 1.0,
        "{branch:?} {sha:?}"
    );
}
