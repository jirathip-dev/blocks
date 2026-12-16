use blocks::guard;
use blocks::Built;

use crate::repo::root;

fn on_a_screen(fixture: &str) -> Vec<(String, String, String)> {
    let path = root().join("fixtures/blocks").join(fixture);
    let section: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let s = serde_json::json!({"type": "screen", "id": "s", "title": "Board", "blocks": [section]});
    guard::lint(&Built::new(s), &[])
        .into_iter()
        .map(|x| (x.rule, x.at, x.detail))
        .collect()
}

#[test]
fn a_board_s_lanes_and_cards_on_a_screen_pass_nesting_and_empty_state() {
    assert_eq!(on_a_screen("section-board.json"), []);
}

#[test]
fn a_columns_section_s_panes_on_a_screen_pass_nesting() {
    assert_eq!(on_a_screen("section-columns.json"), []);
}

#[test]
fn a_card_in_a_plain_section_s_section_still_fails_nesting() {
    let card = serde_json::json!({"type": "card", "id": "c", "title": "Card"});
    let inner = serde_json::json!({"type": "section", "id": "in", "header": "In", "blocks": [card]});
    let outer = serde_json::json!({"type": "section", "id": "out", "header": "Out", "blocks": [inner]});
    let s = serde_json::json!({"type": "screen", "id": "s", "title": "Board", "blocks": [outer]});
    let seen: Vec<(String, String)> = guard::lint(&Built::new(s), &[])
        .into_iter()
        .map(|x| (x.rule, x.detail))
        .collect();
    assert_eq!(
        seen,
        [
            ("lint/nesting".into(), "section inside section".into()),
            ("lint/nesting".into(), "card inside section".into()),
        ]
    );
}

fn nesting_and_depth(blocks: &serde_json::Value) -> Vec<(String, String)> {
    let s = serde_json::json!({"type": "screen", "id": "s", "title": "Site", "blocks": blocks});
    guard::lint(&Built::new(s), &[])
        .into_iter()
        .filter(|x| x.rule == "lint/nesting" || x.rule == "lint/depth")
        .map(|x| (x.rule, x.detail))
        .collect()
}

#[test]
fn a_window_or_phone_section_s_blocks_start_nesting_and_depth_again_as_a_screen_of_their_own() {
    let card = serde_json::json!({"type": "card", "id": "c", "title": "Card"});
    let app = serde_json::json!({"type": "section", "id": "in", "header": "In", "frame": "inset", "blocks": [card]});
    let mut held = serde_json::json!({"type": "text", "id": "t", "markdown": "deep"});
    for n in 0..6 {
        held = serde_json::json!({"type": "section", "id": format!("d{n}"), "frame": "window", "header": "App", "blocks": [held]});
    }
    let device = serde_json::json!({"type": "section", "id": "d", "frame": "phone", "header": "App", "blocks": [app]});
    let outer =
        serde_json::json!({"type": "section", "id": "out", "header": "Out", "columns": true, "blocks": [device]});
    assert_eq!(nesting_and_depth(&serde_json::json!([outer, held])), []);
    let bare = serde_json::json!({"type": "section", "id": "out", "header": "Out", "blocks": [{"type": "section", "id": "in", "header": "In", "blocks": [{"type": "text", "id": "t2", "markdown": "x"}]}]});
    assert_eq!(
        nesting_and_depth(&serde_json::json!([bare])),
        [("lint/nesting".into(), "section inside section".into())]
    );
}
