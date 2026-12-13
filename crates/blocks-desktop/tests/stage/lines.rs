use egui::{Event, Key, Modifiers};
use serde_json::{json, Value};

use crate::support::run::{fixture, key, run, sent};

type Sent = Vec<(String, String, Value)>;

fn row(id: &str, account: &str, memo: &str, debit: &str, credit: &str) -> Value {
    json!({"id": id, "values": {"account": account, "memo": memo, "debit": debit, "credit": credit}})
}

fn balanced() -> Value {
    let mut v = fixture("lines.json");
    v.as_object_mut().unwrap().remove("errors");
    v["items"][1]["values"] = json!({"account": "6200 Utilities", "memo": "power and water", "debit": "268.50"});
    v
}

#[test]
fn a_typed_amount_sends_the_check_with_every_line_on_enter() {
    let mut r = run(fixture("lines.json"));
    assert_eq!(sent(&r.press("Debit, line 2")), Sent::new());
    r.pass(vec![key(Key::A, Modifiers::COMMAND), Event::Text("268.50".into())]);
    let events = r.pass(vec![key(Key::Enter, Modifiers::NONE)]);
    let lines = json!({"lines": [
        row("l1", "6100 Rent", "office rent", "2400", ""),
        row("l2", "", "power and water", "268.50", ""),
        row("l3", "2100 Payables", "landlord", "", "2668.50"),
    ]});
    assert_eq!(sent(&events), [("journal".into(), "check-journal".into(), lines)]);
}

#[test]
fn removing_a_line_sends_the_check_without_it() {
    let mut r = run(fixture("lines.json"));
    let lines = json!({"lines": [
        row("l1", "6100 Rent", "office rent", "2400", ""),
        row("l2", "", "power and water", "318.40", ""),
    ]});
    assert_eq!(
        sent(&r.press("remove line 3")),
        [("journal".into(), "check-journal".into(), lines)]
    );
    assert_eq!(sent(&r.press("remove line 2")), Sent::new());
}

#[test]
fn posting_sends_every_line_once_balanced_and_nothing_while_out_of_balance() {
    let mut r = run(fixture("lines.json"));
    assert_eq!(sent(&r.press("post entry")), Sent::new());
    let mut r = run(balanced());
    let lines = json!({"lines": [
        row("l1", "6100 Rent", "office rent", "2400", ""),
        row("l2", "6200 Utilities", "power and water", "268.50", ""),
        row("l3", "2100 Payables", "landlord", "", "2668.50"),
    ]});
    assert_eq!(
        sent(&r.press("post entry")),
        [("journal".into(), "post-journal".into(), lines)]
    );
}

fn quote() -> Value {
    let mut v = fixture("lines-quotation.json");
    v["action"] = json!("check-quote");
    v
}

#[test]
fn a_row_menu_sends_its_action_with_the_row_id() {
    let mut r = run(quote());
    r.press("More, line 1");
    assert_eq!(
        sent(&r.press("Split line")),
        [("quotation".into(), "split".into(), json!({"row": "q1"}))]
    );
}

#[test]
fn removing_a_row_removes_its_child_and_sends_a_note_as_its_text_only() {
    let mut r = run(quote());
    let rows = json!({"items": [
        {"id": "q2", "kind": "note", "values": {"note": "Delivery within two weeks of the order."}},
    ]});
    assert_eq!(
        sent(&r.press("remove line 1")),
        [("quotation".into(), "check-quote".into(), rows)]
    );
    assert!(!r.has("Item, line 2"));
}

#[test]
fn the_chevron_folds_the_detail_fields_under_its_row() {
    let mut r = run(quote());
    assert!(r.has("Specification, line 1"));
    assert!(!r.has("Specification, line 2"));
    r.press("details, line 1");
    r.pass(vec![]);
    assert!(!r.has("Specification, line 1"));
    r.press("details, line 1");
    r.pass(vec![]);
    assert!(r.has("Specification, line 1"));
}

#[test]
fn a_warn_mark_and_a_note_row_never_hold_the_post() {
    let mut v = balanced();
    v["errors"] = json!([{"row": "l2", "name": "account", "tone": "warn"}]);
    v["items"]
        .as_array_mut()
        .unwrap()
        .push(json!({"id": "n", "kind": "note", "values": {"note": "paid", "debit": "5"}}));
    let mut r = run(v);
    let lines = json!({"lines": [
        row("l1", "6100 Rent", "office rent", "2400", ""),
        row("l2", "6200 Utilities", "power and water", "268.50", ""),
        row("l3", "2100 Payables", "landlord", "", "2668.50"),
        {"id": "n", "kind": "note", "values": {"note": "paid"}},
    ]});
    assert_eq!(
        sent(&r.press("post entry")),
        [("journal".into(), "post-journal".into(), lines)]
    );
}
