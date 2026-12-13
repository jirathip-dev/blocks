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

#[test]
fn prose_and_markdown_text_code_blocks_write_language_and_copy_button() {
    let prose = site::fragment(
        &Built::new(serde_json::json!({
            "type": "prose",
            "id": "p",
            "parts": [
                {"part": "code", "lang": "rust", "text": "fn a() {}"},
                {"part": "code", "lang": "sh", "text": "1\n2\n3\n4", "fold": 2}
            ]
        })),
        "/act",
    );
    let text = site::fragment(
        &Built::new(serde_json::json!({
            "type": "text",
            "id": "t",
            "markdown": "Run:\n```sh\njust gen\n```"
        })),
        "/act",
    );
    for (name, html, lang) in [
        ("prose", &prose, "rust"),
        ("prose-fold", &prose, "sh"),
        ("text", &text, "sh"),
    ] {
        let want = format!(
            "<div class=\"pcode-h\"><span class=\"pcode-l\">{lang}</span><button class=\"cpy\" type=\"button\"><span class=\"as-button-label\">Copy</span></button></div>"
        );
        assert!(html.contains(&want), "{name}: missing {want} in {html}");
    }
    assert!(prose.contains("<div class=\"pcode pfolded\">"), "{prose}");
    assert!(
        text.contains("<pre><code class=\"lang-sh\">just gen</code></pre>"),
        "{text}"
    );
}
