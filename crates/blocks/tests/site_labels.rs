use blocks::site;
use blocks::Built;

#[test]
fn blocks_own_buttons_wear_the_button_label_finish() {
    let lines = serde_json::from_str::<serde_json::Value>(
        &std::fs::read_to_string(
            std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/blocks/lines.json"),
        )
        .unwrap(),
    )
    .unwrap();
    let h = site::fragment(
        &Built::new(
            serde_json::json!({"type": "screen", "id": "s", "back": "orders", "blocks": [
                {"type": "form", "id": "f", "action": "save", "submit": {"label": "save arrival", "action": "save"}, "beside": {"label": "draft", "action": "draft"}, "fields": [{"type": "upload", "name": "p", "label": "Photos", "style": "photo"}]},
                lines,
                {"type": "modal", "id": "m", "title": "Edit", "cancel": "cancel", "done": {"label": "save", "action": "save-item"}, "blocks": []},
                {"type": "toast", "id": "t", "title": "Archived", "undo": {"action": "unarchive"}}
            ]}),
        ),
        "/act",
    );
    for label in [
        "‹ orders",
        "save arrival",
        "draft",
        "add line",
        "cancel",
        "save",
        "undo",
    ] {
        assert!(
            h.contains(&format!("<span class=\"as-button-label\">{label}</span>")),
            "{label}: {h}"
        );
    }
    assert!(h.contains("<input class=\"sf as-button-label\""), "{h}");
}
