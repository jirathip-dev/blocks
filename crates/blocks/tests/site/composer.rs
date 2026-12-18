use blocks::{site, Built};

fn drawn(name: &str) -> String {
    let path = format!("{}/../../fixtures/blocks/{name}.json", env!("CARGO_MANIFEST_DIR"));
    let b: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    site::fragment(&Built::new(b), "/act")
}

#[test]
fn an_empty_pill_draws_more_dictate_and_call_each_posting_its_own_action() {
    let html = drawn("composer-pill");
    assert!(html.contains(r#"data-variant="pill""#), "{html}");
    assert!(
        html.contains(r#"<div class="cr cpr as-surface"><button class="cpa mnb" type="button" popovertarget="#),
        "{html}"
    );
    for (label, action) in [("Dictate", "dictate"), ("Call", "call")] {
        let want = format!(r#"aria-label="{label}""#);
        assert!(html.contains(&want), "{label}: {html}");
        assert!(html.contains(&format!(r#"data-action="{action}""#)), "{action}: {html}");
    }
    for item in ["photo", "file", "poll"] {
        assert!(html.contains(&format!(r#"data-action="{item}""#)), "{item}: {html}");
    }
    assert!(!html.contains(r#"aria-label="Send""#), "{html}");
}

#[test]
fn a_typed_pill_draws_send_in_calls_place_with_its_text_and_no_add_keeps_attach() {
    let html = drawn("composer-pill-typing");
    assert!(html.contains(">Ship the fix tonight?</textarea>"), "{html}");
    assert!(
        html.contains(
            r#"class="primary cpg" aria-label="Send" type="submit" form="b-f1" data-action="say" data-morph="send""#
        ),
        "{html}"
    );
    assert!(!html.contains(r#"aria-label="Call""#), "{html}");
    let bare = drawn("composer");
    assert!(
        bare.contains(r#"aria-label="attach""#) && !bare.contains("cpr"),
        "{bare}"
    );
}

#[test]
fn a_working_pill_draws_the_working_line_and_its_stop_above_the_chips_and_the_pill() {
    let html = drawn("composer-pill-working");
    let line = r#"<div class="pill"><span class="pt">working</span><button class="bad" type="submit""#;
    let at = |s: &str| html.find(s).unwrap_or_else(|| panic!("no {s}: {html}"));
    assert!(at(line) < at(r#"<div class="qd""#), "{html}");
    assert!(at(r#"<div class="qd""#) < at(r#"<div class="pk">"#), "{html}");
    assert!(
        at(r#"<div class="pk">"#) < at(r#"<div class="cr cpr as-surface">"#),
        "{html}"
    );
    assert!(html.contains(r#"data-action="stop""#), "{html}");
}

#[test]
fn a_caret_tints_the_field_with_its_series_colour_by_name_or_index_and_none_keeps_the_themes() {
    assert!(
        drawn("composer-pill-caret").contains(r#"placeholder="Message" form="b-f1" style="caret-color:var(--cat-1)">"#)
    );
    let mut b: serde_json::Value = serde_json::from_str(
        &std::fs::read_to_string(format!(
            "{}/../../fixtures/blocks/composer-pill-caret.json",
            env!("CARGO_MANIFEST_DIR")
        ))
        .unwrap(),
    )
    .unwrap();
    b["caret"] = 19.into();
    let html = site::fragment(&Built::new(b), "/act");
    assert!(html.contains("caret-color:var(--cat-7)"), "{html}");
    assert!(!drawn("composer-pill").contains("caret-color"));
}

#[test]
fn box_composer_posts_the_model_chip_name_and_offers_add_actions() {
    let b = serde_json::json!({"type":"composer","id":"chat","action":"say","acts":{"model":"choose"},
        "chips":[{"name":"model","cur":"Astra","all":[]}],
        "add":{"label":"Add","menu":[{"label":"File","action":"file"}]}});
    let html = site::fragment(&Built::new(b), "/act");
    for part in [
        r#"data-action="choose""#,
        r#"data-action="file""#,
        "Astra",
        "open",
        "model",
    ] {
        assert!(html.contains(part), "{html}");
    }
    assert!(!html.contains("<select") && !html.contains("type=\"file\""));
}

#[test]
fn a_dictating_pill_draws_the_words_a_waveform_stop_and_send_in_the_pills_place() {
    let html = drawn("composer-pill-dictating");
    assert!(
        !html.contains("<textarea") && !html.contains(r#"aria-label="Dictate""#),
        "{html}"
    );
    assert!(
        html.contains(r#"<div class="cpd as-surface" role="group" aria-label="Dictating">"#),
        "{html}"
    );
    assert!(
        html.contains(r#"<span class="cpd-f">Ship the fix tonight?</span> <span class="cpd-h">and tell the team the stage tests pass</span>"#),
        "{html}"
    );
    assert!(
        html.contains(r#"<span class="cpd-w" aria-hidden="true" style="--lv:0.6">"#),
        "{html}"
    );
    assert!(
        html.contains(r#"aria-label="Stop and edit""#) && html.contains(r#"data-action="dictate-stop""#),
        "{html}"
    );
    assert!(
        html.contains(r#"aria-keyshortcuts="Escape""#) && html.contains(r#"aria-keyshortcuts="Enter""#),
        "{html}"
    );
    let send = html.find(r#"data-action="dictate-send""#).unwrap();
    assert!(
        !html[..send].rsplit("<button").next().unwrap().contains("disabled"),
        "{html}"
    );
    assert!(html.contains("and tell the team the stage tests pass"), "{html}");
    let quiet = drawn("composer-pill-dictating-quiet");
    let send = quiet.find(r#"data-action="dictate-send""#).unwrap();
    assert!(
        quiet[..send].rsplit("<button").next().unwrap().contains("disabled"),
        "{quiet}"
    );
}
