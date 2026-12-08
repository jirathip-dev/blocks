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
