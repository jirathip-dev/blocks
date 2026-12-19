use blocks::{Built, Fault};
use serde_json::{json, Value};

fn faults(block: &Value) -> Vec<Fault> {
    Built::new(json!({"type": "screen", "id": "s", "title": "S", "blocks": [block]})).check(&[])
}

fn shape(kind: &str, why: &str) -> Vec<Fault> {
    vec![Fault::Shape {
        kind: kind.into(),
        why: why.into(),
    }]
}

#[test]
fn a_muted_item_takes_its_own_tap_and_refuses_a_pick_or_a_second_tap() {
    let sign_in = json!({"tap": {"action": "sign-in"}});
    let nav = |link: Value| json!({"type": "nav", "id": "n", "label": "Agents", "groups": [{"links": [link]}]});
    assert_eq!(
        faults(&nav(json!({"label": "Codex", "href": "#codex", "muted": sign_in}))),
        vec![]
    );
    assert_eq!(
        faults(&nav(
            json!({"label": "Codex", "href": "#codex", "current": true, "muted": sign_in})
        )),
        shape("nav", "a `muted` link that is `current` or has `children`")
    );
    let chips = |selected: &str, extra: Value| {
        let mut codex = json!({"value": "codex", "label": "Codex", "muted": sign_in});
        codex
            .as_object_mut()
            .unwrap()
            .extend(extra.as_object().unwrap().clone());
        json!({"type": "choice", "id": "c", "name": "agent", "layout": "chips", "action": "pick", "selected": selected,
            "options": [{"value": "claude", "label": "Claude"}, codex]})
    };
    assert_eq!(faults(&chips("claude", json!({}))), vec![]);
    let off = shape(
        "choice",
        "a `muted` option with a `tap` or `acts`, or picked or recommended",
    );
    assert_eq!(faults(&chips("codex", json!({}))), off);
    assert_eq!(faults(&chips("claude", json!({"tap": {"action": "pick-codex"}}))), off);
    let row = |extra: Value| {
        let mut r = json!({"type": "row", "id": "r", "title": "Codex", "muted": sign_in});
        r.as_object_mut().unwrap().extend(extra.as_object().unwrap().clone());
        r
    };
    assert_eq!(faults(&row(json!({}))), vec![]);
    assert_eq!(
        faults(&row(json!({"tap": {"action": "open"}}))),
        shape("row", "a `muted` row with `tap`, `current`, `tick` or `cells`")
    );
}
