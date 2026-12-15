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

#[test]
fn site_colours_a_known_langs_code_and_markdown_fence_and_draws_an_unknown_one_plain() {
    let screen = Built::new(json!({
        "type": "screen",
        "id": "s",
        "blocks": [
            {"type": "text", "id": "c", "parts": [
                {"part": "code", "lang": "rust", "text": "// note\nfn main() { let s = \"x\"; 42 }"},
                {"part": "code", "lang": "brainfuck", "text": "fn main() { 42 }"}
            ]},
            {"type": "text", "id": "m", "markdown": "Run:\n```toml\nok = true\n```"}
        ]
    }));
    let html = fragment(&screen, "/act");
    assert!(
        html.contains(r#"<code class="lang-rust sx"><span class="sx-c">// note</span>"#)
            && html.contains(r#"<span class="sx-k">fn</span> <span class="sx-t">main</span>"#)
            && html.contains(r#"<span class="sx-s">&#34;x&#34;</span>"#)
            && html.contains(r#"<span class="sx-n">42</span>"#),
        "{html}"
    );
    assert!(
        html.contains(r#"<code class="lang-brainfuck">fn main() { 42 }</code>"#),
        "{html}"
    );
    assert!(
        html.contains(r#"<code class="lang-toml sx">ok = <span class="sx-k">true</span></code>"#),
        "{html}"
    );
}

#[test]
fn site_numbers_a_2000_line_file_and_each_number_posts_its_line() {
    let text: Vec<String> = (1..=2000).map(|i| format!("let x{i} = {i};")).collect();
    let screen = Built::new(json!({
        "type": "screen",
        "id": "s",
        "blocks": [{"type": "text", "id": "f", "parts": [
            {"part": "code", "lang": "rust", "text": text.join("\n"), "first": 1, "line": "why", "fold": 0, "mark": 12}
        ]}]
    }));
    let html = fragment(&screen, "/act");
    assert_eq!(html.matches(r#"class="cno""#).count(), 2000);
    assert!(
        html.contains(r#"<code class="lang-rust sx clns" style="--gw:4">"#),
        "gutter width"
    );
    assert!(
        html.contains(r#"name="_action" value="why""#) && html.contains(r#"name="_block" value="f""#),
        "the form posts why on f"
    );
    assert!(
        html.contains(r#"name="line" value="1234" aria-label="Line 1234">1234</button><span class="ctx"><span class="sx-k">let</span>"#),
        "line 1234"
    );
    assert!(
        html.contains(r#"<span class="cln hl"><button class="cno" type="submit""#)
            && html.matches("cln hl").count() == 1,
        "mark 12"
    );
    let plain = fragment(
        &Built::new(json!({"type": "text", "id": "g", "parts": [{"part": "code", "text": "a\nb", "first": 9}]})),
        "/act",
    );
    assert!(
        plain.contains(r#"<span class="cno" aria-hidden="true">10</span><span class="ctx">b</span>"#),
        "{plain}"
    );
}
