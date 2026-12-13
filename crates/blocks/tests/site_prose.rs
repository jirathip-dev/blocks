use blocks::site::fragment;
use blocks::Built;
use serde_json::json;

#[test]
fn site_emits_data_rhythm_and_clamped_inline_custom_properties_for_prose_and_markdown() {
    let screen = Built::new(json!({
        "type": "screen",
        "id": "s",
        "blocks": [
            {
                "type": "text",
                "id": "preset",
                "rhythm": "doc",
                "parts": [{"part": "para", "spans": [{"text": "Doc text"}]}]
            },
            {
                "type": "text",
                "id": "partial",
                "rhythm": {"preset": "doc", "flow": 0.65},
                "parts": [{"part": "para", "spans": [{"text": "Tighter doc"}]}]
            },
            {
                "type": "text",
                "id": "clamped",
                "rhythm": {"size": 9.0, "leading": 0.5, "flow": 5.0},
                "markdown": "Clamped markdown"
            },
            {
                "type": "text",
                "id": "default",
                "parts": [{"part": "para", "spans": [{"text": "Container default"}]}]
            }
        ]
    }));
    let out = fragment(&screen, "");
    assert!(
        out.contains(r#"class="prose b b-text" data-block="text" data-id="preset" data-rhythm="doc""#),
        "{out}"
    );
    assert!(
        out.contains(
            r#"class="prose b b-text" data-block="text" data-id="partial" data-rhythm="doc" style="--pr-flow:0.65""#
        ),
        "{out}"
    );
    assert!(
        out.contains(r#"class="txt b b-text" data-block="text" data-id="clamped" data-md="Clamped markdown" style="--pr-size:2;--pr-leading:1.15;--pr-flow:2""#),
        "{out}"
    );
    assert!(
        out.contains(r#"class="prose b b-text" data-block="text" data-id="default" role="group" aria-label="default"><p>Container default</p>"#),
        "{out}"
    );
}
