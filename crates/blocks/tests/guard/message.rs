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
