use blocks::guard;
use blocks::Built;

#[test]
fn a_message_widens_label_long_label_empty_and_empty_state() {
    let msg = |name: &str, blocks: serde_json::Value, files: serde_json::Value| {
        let m = serde_json::json!({"type": "message", "id": "m", "role": "agent", "name": name, "blocks": blocks, "files": files});
        let s = serde_json::json!({"type": "screen", "id": "s", "title": "Thread", "blocks": [m]});
        guard::lint(&Built::new(s), &[])
            .into_iter()
            .map(|x| (x.rule, x.detail))
            .collect::<Vec<_>>()
    };
    let tool = serde_json::json!([{"type": "tool", "id": "t", "name": "", "state": "done"}]);
    let file = serde_json::json!([{"name": " ", "tap": {"url": "/f"}}]);
    let long = "a name that runs past thirty characters";
    assert_eq!(
        msg(long, serde_json::json!([]), file.clone()),
        [
            ("lint/label-empty".into(), "a blank attachment name".into()),
            ("lint/label-long".into(), "39 characters".into()),
        ]
    );
    assert_eq!(
        msg("Scout", tool, serde_json::json!([])),
        [("lint/label-empty".into(), "a blank name".into())]
    );
    assert_eq!(
        msg("Scout", serde_json::json!([]), serde_json::json!([])),
        [("lint/empty-state".into(), "an empty message".into())]
    );
    assert_eq!(
        msg(
            "Scout",
            serde_json::json!([]),
            serde_json::json!([{"name": "a.pdf", "tap": {"url": "/f"}}])
        ),
        []
    );
}

#[test]
fn a_divider_is_its_label_and_may_run_to_80_characters() {
    let lint = |m: serde_json::Value| {
        let s = serde_json::json!({"type": "screen", "id": "s", "title": "Thread", "blocks": [m]});
        guard::lint(&Built::new(s), &[])
            .into_iter()
            .map(|x| (x.rule, x.detail))
            .collect::<Vec<_>>()
    };
    let divider = |name: &str| serde_json::json!({"type": "message", "id": "d", "role": "system", "name": name});
    assert_eq!(lint(divider("Fresh start · earlier summarized")), []);
    assert_eq!(
        lint(divider(&"a".repeat(81))),
        [("lint/label-long".into(), "81 characters".into())]
    );
    let working = serde_json::json!({"type": "message", "id": "w", "role": "agent", "name": "Mira",
        "activity": {"phrase": "Mira and Scout are working…", "since": "2026-01-01T09:00:00Z", "shimmer": true}});
    assert_eq!(lint(working), []);
}
