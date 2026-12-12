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
