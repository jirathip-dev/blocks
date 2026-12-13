use blocks::{behave, guard, Built, Fault};
use serde_json::{json, Value};

fn screen(footer: &Value, state: &Value) -> Built {
    Built::new(json!({
        "type": "screen",
        "id": "s",
        "title": "Timesheet",
        "state": state,
        "blocks": [{"type": "form", "id": "f", "fields": [{"type": "text", "name": "site", "label": "Site"}]}],
        "footer": footer
    }))
}

fn act(label: &str, action: &str) -> Value {
    json!({"label": label, "action": action})
}

fn check_footer(footer: &Value) -> Vec<Fault> {
    screen(footer, &json!({})).check(&[])
}

fn shape(why: &str) -> Vec<Fault> {
    vec![Fault::Shape {
        kind: "screen".into(),
        why: why.into(),
    }]
}

#[test]
fn screen_footer_requires_one_to_three_buttons() {
    assert_eq!(
        check_footer(&json!({"title": "7 people"})),
        shape("a footer with no buttons")
    );
    assert_eq!(
        check_footer(&json!({"title": "7 people", "actions": []})),
        shape("a footer with no buttons")
    );
    assert_eq!(
        check_footer(&json!({"title": "7 people", "primary": act("Submit", "submit")})),
        vec![]
    );
    assert_eq!(
        check_footer(&json!({
            "title": "7 people · 77 h",
            "subtitle": "Sun 20 Dec · 08:00–19:00",
            "actions": [act("Reset", "reset"), act("Save draft", "save")],
            "primary": act("Submit", "submit")
        })),
        vec![]
    );
    assert_eq!(
        check_footer(&json!({
            "title": "7 people",
            "actions": [act("A", "a"), act("B", "b"), act("C", "c")],
            "primary": act("D", "d")
        })),
        shape("a footer with more than three buttons")
    );
    assert_eq!(
        check_footer(&json!({
            "title": "7 people",
            "actions": [act("A", "a"), act("B", "b"), act("C", "c"), act("D", "d")]
        })),
        shape("a footer with more than three buttons")
    );
}

#[test]
fn screen_footer_checks_duplicate_acts_and_bad_links() {
    let dup = check_footer(&json!({
        "title": "7 people",
        "actions": [act("Save", "go")],
        "primary": act("Submit", "go")
    }));
    assert!(
        dup.iter()
            .any(|f| matches!(f, Fault::ActTwice { action, .. } if action == "go")),
        "{dup:?}"
    );
    let bad_link = check_footer(&json!({
        "title": "7 people",
        "primary": {"label": "Open", "tap": {"url": "javascript:alert(1)"}}
    }));
    assert!(bad_link.iter().any(|f| matches!(f, Fault::Link { .. })), "{bad_link:?}");
}

#[test]
fn behave_and_guard_see_screen_footer_actions_and_primary() {
    let valid = screen(
        &json!({
            "title": "7 people · 77 h",
            "subtitle": "Sun 20 Dec · 08:00–19:00",
            "actions": [{"label": "Save draft", "action": "save-draft", "enabled": {"get": "dirty"}}],
            "primary": {"label": "Submit", "action": "submit", "enabled": {"get": "ready"}}
        }),
        &json!({"dirty": false, "ready": true}),
    );
    assert_eq!(valid.check(&[]), vec![]);
    let view = behave::view(&valid, &behave::start(&valid));
    assert!(view.acts.contains("save-draft"), "{:?}", view.acts);
    assert!(!view.acts.contains("submit"), "{:?}", view.acts);

    let off = screen(
        &json!({
            "title": "7 people · 77 h",
            "primary": {"label": "Submit", "action": "submit", "enabled": {"get": "ready"}}
        }),
        &json!({"ready": false}),
    );
    assert!(behave::view(&off, &behave::start(&off)).acts.contains("submit"));

    let dead = screen(
        &json!({
            "title": "7 people",
            "actions": [{"label": "Noop"}],
            "primary": {"label": "Delete", "action": "del", "tone": "bad"}
        }),
        &json!({}),
    );
    let rules: Vec<_> = guard::lint(&dead, &[]).into_iter().map(|s| s.rule).collect();
    assert!(rules.iter().any(|r| r == "lint/dead-control"), "{rules:?}");
    assert!(rules.iter().any(|r| r == "lint/destructive-unconfirmed"), "{rules:?}");
}
