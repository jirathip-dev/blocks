use crate::support::run::{fixture, key, run, sent, Run};
use egui::accesskit::Role;
use egui::{Event, Key, Modifiers};
use serde_json::json;

fn by_role(r: &Run, role: Role) -> Option<&egui::accesskit::Node> {
    r.tree_nodes().into_iter().find(|n| n.role() == role)
}

fn focused() -> Run {
    let mut r = run(fixture("tokens.json"));
    let field = by_role(&r, Role::EditableComboBox).unwrap().bounds().unwrap();
    r.click(field);
    r
}

#[test]
fn the_field_is_a_named_combobox_over_a_listbox_of_the_rows_the_query_matches() {
    let r = run(fixture("tokens.json"));
    let field = by_role(&r, Role::EditableComboBox).unwrap();
    assert_eq!((field.label(), field.is_expanded()), (Some("To:"), Some(true)));
    assert_eq!(by_role(&r, Role::ListBox).and_then(|n| n.label()), Some("To:"));
    for row in ["Kit", "Kira", "Kiko"] {
        assert!(r.has(row), "{row}");
    }
    assert!(r.has("Remove Mira") && r.has("Remove Scout"));
}

#[test]
fn a_tapped_row_sends_the_bars_action_with_the_tokens_and_the_pick_and_joins_the_pills() {
    let mut r = run(fixture("tokens.json"));
    let s = sent(&r.hit("kira"));
    assert_eq!(
        s,
        [(
            "to".into(),
            "to".into(),
            json!({"tokens": ["mira", "scout", "kira"], "picked": "kira"})
        )]
    );
    r.pass(vec![]);
    assert!(r.has("Remove Kira"));
}

#[test]
fn remove_sends_the_tokens_left_and_announces_it() {
    let mut r = run(fixture("tokens.json"));
    let s = sent(&r.press("Remove Mira"));
    assert_eq!(s[0].2, json!({"tokens": ["scout"], "removed": "mira"}));
    r.pass(vec![]);
    assert!(!r.has("Remove Mira"));
    assert_eq!(by_role(&r, Role::Status).and_then(|n| n.label()), Some("Removed Mira"));
}

#[test]
fn command_digits_and_arrows_with_enter_pick_and_backspace_on_an_empty_field_removes_the_last() {
    let mut r = focused();
    let s = sent(&r.pass(vec![key(Key::Num2, Modifiers::COMMAND)]));
    assert_eq!(s[0].2, json!({"tokens": ["mira", "scout", "kira"], "picked": "kira"}));
    r.pass(vec![Event::Text("k".into())]);
    r.pass(vec![key(Key::ArrowDown, Modifiers::NONE)]);
    let s = sent(&r.pass(vec![key(Key::Enter, Modifiers::NONE)]));
    assert_eq!(s[0].2["picked"], "kiko", "the second row left once kira is picked");
    r.pass(vec![]);
    let s = sent(&r.pass(vec![key(Key::Backspace, Modifiers::NONE)]));
    assert_eq!(s[0].2, json!({"tokens": ["mira", "scout", "kira"], "removed": "kiko"}));
}

#[test]
fn escape_closes_the_list_and_keeps_the_tokens() {
    let mut r = focused();
    r.pass(vec![key(Key::Escape, Modifiers::NONE)]);
    r.pass(vec![]);
    assert!(by_role(&r, Role::ListBox).is_none());
    assert!(!r.has("Kit"));
    assert!(r.has("Remove Mira") && r.has("Remove Scout"));
}

#[test]
fn no_match_shows_the_empty_line() {
    let mut v = fixture("tokens.json");
    v["query"] = "zz".into();
    v["empty"] = "Nobody by that name".into();
    let r = run(v);
    assert!(r.has("Nobody by that name"));
    assert!(!r.has("Kit"));
}

#[test]
fn typing_sends_filter_with_the_query_once_it_rests() {
    let mut v = fixture("tokens.json");
    v["filter"] = "search".into();
    let mut r = run(v);
    let field = by_role(&r, Role::EditableComboBox).unwrap().bounds().unwrap();
    r.click(field);
    assert!(sent(&r.pass(vec![Event::Text("r".into())])).is_empty(), "not at once");
    let later: Vec<_> = (0..20).flat_map(|_| sent(&r.pass(vec![]))).collect();
    assert_eq!(later, [("to".into(), "search".into(), json!({"query": "kir"}))]);
}
