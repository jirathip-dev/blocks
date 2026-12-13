use blocks::site;
use blocks::Built;
use serde_json::json;

#[test]
fn an_act_with_a_haptic_posts_the_same_form_as_without_it() {
    let hero = |act: serde_json::Value| {
        site::fragment(
            &Built::new(json!({"type": "hero", "id": "h", "title": "Blocks", "actions": [act]})),
            "/act",
        )
    };
    let plain = hero(json!({"label": "Start", "action": "start", "values": {"n": 1}}));
    assert!(plain.contains("name=\"_action\" value=\"start\""), "{plain}");
    for kind in ["light", "success", "warning", "heavy"] {
        let tapped = hero(json!({"label": "Start", "action": "start", "values": {"n": 1}, "haptic": kind}));
        assert_eq!(tapped, plain, "{kind}");
    }
}

#[test]
fn a_haptic_reads_and_writes_on_an_act_and_an_answers_toast() {
    let answer: blocks::Answer =
        serde_json::from_value(json!({"toast": {"type": "toast", "title": "Failed", "haptic": "heavy"}})).unwrap();
    assert_eq!(
        answer.toast.as_ref().and_then(|t| t.haptic.clone()),
        Some(blocks::Haptic::Heavy)
    );
    assert_eq!(serde_json::to_value(&answer).unwrap()["toast"]["haptic"], "heavy");
    let act: blocks::Act = serde_json::from_value(json!({"label": "Send", "haptic": "light"})).unwrap();
    assert_eq!(act.haptic, Some(blocks::Haptic::Light));
}
