use blocks::{site, Built};

#[test]
fn a_text_field_with_lines_is_a_box_of_its_rows_that_keeps_its_breaks_and_counts_to_its_max() {
    let form = |field: serde_json::Value| {
        site::fragment(
            &Built::new(serde_json::json!({"type": "form", "id": "f", "action": "go", "fields": [field]})),
            "/act",
        )
    };
    let html =
        form(serde_json::json!({"type": "text", "name": "notes", "lines": 3, "max": 40, "value": "\nValve 3\nleaks"}));
    assert!(html.contains(r#"<span class="ml"><textarea name="notes""#), "{html}");
    assert!(
        html.contains(r#"rows="3""#) && html.contains(r#"maxlength="40""#),
        "{html}"
    );
    assert!(
        html.contains("\n\nValve 3\nleaks</textarea><span class=\"mc\">14/40</span></span>"),
        "{html}"
    );
    let one = form(serde_json::json!({"type": "text", "name": "q", "value": "a"}));
    assert!(!one.contains("textarea") && one.contains(r#"<input name="q""#), "{one}");
}
