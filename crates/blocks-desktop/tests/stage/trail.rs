use crate::support::run::{fixture, sent, sized};
use blocks_desktop::Event;
use egui::accesskit::AriaCurrent;
use serde_json::json;

fn at(width: f32) -> egui::Rect {
    egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(width, 700.0))
}

#[test]
fn a_deep_trail_folds_its_middle_levels_into_a_menu_whose_entries_go_there() {
    let mut r = sized(fixture("nav-path.json"), Some(at(1024.0)));
    assert!(!r.has("crates"));
    assert_eq!(r.node("steps.rs").aria_current(), Some(AriaCurrent::Page));
    assert_eq!(r.press("src"), [Event::Open("#src".into())]);
    assert_eq!(r.press("steps.rs"), []);
    r.press("3 more levels");
    assert_eq!(r.press("crates"), [Event::Open("#crates".into())]);
}

#[test]
fn a_narrow_trail_is_a_back_link_to_the_parent_a_menu_of_ancestors_and_the_current_page() {
    let mut r = sized(fixture("nav-path.json"), Some(at(390.0)));
    assert!(!r.has("Workspace"));
    assert_eq!(r.press("‹ src"), [Event::Open("#src".into())]);
    r.press("5 more levels");
    assert_eq!(r.press("Workspace"), [Event::Open("#workspace".into())]);
}

fn page(values: serde_json::Value) -> Vec<(String, String, serde_json::Value)> {
    vec![("issues".into(), "page".into(), values)]
}

#[test]
fn a_page_pick_sends_page_and_per_page_and_a_size_pick_goes_back_to_page_one() {
    let mut r = sized(fixture("pagination.json"), Some(at(1024.0)));
    assert!(r.has("81–100 of 384"));
    assert_eq!(
        r.node("Page 5").aria_current(),
        Some(egui::accesskit::AriaCurrent::Page)
    );
    assert!(!r.has("Page 7"));
    assert_eq!(sent(&r.press("Page 6")), page(json!({"page": 6, "per_page": 20})));
    assert_eq!(
        sent(&r.press("Previous page")),
        page(json!({"page": 4, "per_page": 20}))
    );
    r.hit("issues menu size");
    assert_eq!(
        sent(&r.hit("issues menu size entry 50")),
        page(json!({"page": 1, "per_page": 50}))
    );
}

#[test]
fn a_named_pager_writes_its_page_to_local_state_and_prev_is_off_on_page_one() {
    let mut r = sized(fixture("pagination-start.json"), Some(at(1024.0)));
    assert!(r.has("Page 1 of 200"));
    assert!(r.node("Previous page").is_disabled());
    assert_eq!(r.press("Next page"), []);
    r.pass(vec![]);
    assert!(r.has("Page 2 of 200"));
    assert!(!r.node("Previous page").is_disabled());
}

#[test]
fn a_tap_pager_fills_the_page_into_its_tap_and_next_is_off_on_the_last_page() {
    let mut r = sized(fixture("pagination-end.json"), Some(at(1024.0)));
    assert!(r.node("Next page").is_disabled());
    assert_eq!(r.press("Page 19"), [Event::Open("#page-19".into())]);
}

#[test]
fn a_narrow_pager_reads_page_of_pages_between_prev_and_next() {
    let mut r = sized(fixture("pagination.json"), Some(at(390.0)));
    assert!(r.has("Page 5 of 20") && r.has("81–100 of 384"));
    assert!(!r.has("Page 6"));
    assert_eq!(sent(&r.press("Next page")), page(json!({"page": 6, "per_page": 20})));
}
