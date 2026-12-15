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

fn badge(text: &str, tone: blocks::Tone) -> blocks::Label {
    blocks::Label {
        text: text.into(),
        tone: Some(tone),
        ..blocks::Label::default()
    }
}

fn popover_badge(text: &str, title: &str, item: blocks::Label) -> blocks::Label {
    blocks::Label {
        popover: Some(blocks::Popover {
            title: Some(title.into()),
            items: vec![item],
        }),
        ..badge(text, blocks::Tone::Info)
    }
}

#[test]
fn a_fields_optional_badge_draws_beside_its_label() {
    let toggle = blocks::ToggleField::new("pour")
        .label("Pour slab B")
        .look(blocks::ToggleLook::Check)
        .doc("May 12 – May 14")
        .badge(badge("2 days late", blocks::Tone::Bad));
    let round: blocks::ToggleField = serde_json::from_value(serde_json::to_value(&toggle).unwrap()).unwrap();
    assert_eq!(round, toggle);
    let block = blocks::Block::Config(Box::new(
        blocks::Form::new(vec![
            toggle.into(),
            blocks::TextField::new("site")
                .label("Site")
                .badge(badge("Required", blocks::Tone::Warn))
                .into(),
            blocks::TickField::new("ada")
                .label("Ada")
                .badge(badge("New", blocks::Tone::Ok))
                .into(),
        ])
        .id("plan")
        .action("save"),
    ));
    let html = site::fragment(&Built::new(serde_json::to_value(&block).unwrap()), "/act");
    assert!(
        html.contains(r#"<label class="fd tg"><span class="fl"><span class="fk">Pour slab B</span> <span class="tag b-field__badge bad"><i class="tgg" aria-hidden="true">×</i>2 days late</span><span class="fn">May 12 – May 14</span></span><input name="pour""#),
        "{html}"
    );
    assert!(
        html.contains(r#"<span class="fk">Site</span> <span class="tag b-field__badge warn"><i class="tgg" aria-hidden="true">!</i>Required</span>"#),
        "{html}"
    );
    assert!(
        html.contains(r#"<span class="fk">Ada</span> <span class="tag b-field__badge ok"><i class="tgg" aria-hidden="true">✓</i>New</span>"#),
        "{html}"
    );
}

#[test]
fn a_popover_badge_on_a_toggle_uses_a_div_with_an_aria_label() {
    let docs = popover_badge("Docs 1/2", "Docs", badge("Quote", blocks::Tone::Ok));
    let config = blocks::Block::Config(Box::new(
        blocks::Form::new(vec![blocks::ToggleField::new("peek")
            .label("Check docs")
            .look(blocks::ToggleLook::Check)
            .badge(docs)
            .into()])
        .id("plan")
        .action("save"),
    ));
    let html = site::fragment(&Built::new(serde_json::to_value(&config).unwrap()), "/act");
    assert!(
        html.contains(r#"<div class="fd tg"><span class="fl"><span class="fk">Check docs</span> <button class="tag b-field__badge info pvo""#)
            && html.contains(r#"<input name="peek" form="b-f1" aria-label="Check docs" type="checkbox">"#),
        "{html}"
    );
}

#[test]
fn a_popover_badge_on_date_range_and_slider_keeps_aria_labels() {
    let pop = popover_badge(
        "Info",
        "Note",
        blocks::Label {
            text: "Detail".into(),
            ..blocks::Label::default()
        },
    );
    let form = blocks::Block::Form(Box::new(
        blocks::Form::new(vec![
            blocks::DateField::new("span")
                .label("Window")
                .range(true)
                .value("2026-05-12/2026-05-14")
                .badge(pop.clone())
                .into(),
            blocks::SliderField::new("level", 0, 100)
                .label("Level")
                .badge(pop)
                .into(),
        ])
        .id("range-and-slider")
        .action("save"),
    ));
    let more = site::fragment(&Built::new(serde_json::to_value(&form).unwrap()), "/act");
    assert!(
        more.contains(r#"<input name="span" form="b-f1" aria-label="Window" type="date" value="2026-05-12"><span>–</span><input name="span" form="b-f1" type="date" value="2026-05-14" aria-label="to">"#),
        "{more}"
    );
    assert!(
        more.contains(r#"<input name="level" form="b-f1" type="range" min="0" max="100" step="1" value="0" aria-label="Level" aria-valuetext="0">"#),
        "{more}"
    );
}

#[test]
fn a_text_field_with_code_draws_one_box_a_digit_with_one_time_code_autofill() {
    let form = blocks::Block::Form(Box::new(
        blocks::Form::new(vec![blocks::TextField::new("code")
            .label("Pairing code")
            .value(blocks::FieldValue::Text("048291".into()))
            .code(6_u8)
            .into()])
        .id("pair")
        .submit(blocks::Submit {
            label: "Pair".into(),
            action: "pair".into(),
            ..blocks::Submit::default()
        }),
    ));
    let html = site::fragment(&Built::new(serde_json::to_value(&form).unwrap()), "/act");
    assert!(
        html.contains(r#"<span class="otp" data-code="6"><span class="otb" aria-hidden="true"><span class="otc">0</span><span class="otc">4</span><span class="otc">8</span><span class="otc">2</span><span class="otc">9</span><span class="otc">1</span></span><input name="code" form="b-f1" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" value="048291"></span>"#),
        "{html}"
    );
}

#[test]
fn a_picker_enables_search_at_eight_options_unless_opted_out_or_segmented() {
    let opts = |n: usize| (1..=n).map(|i| format!("opt-{i}")).collect::<Vec<_>>();
    assert!(!blocks::PickerField::new("p").options(opts(7)).searched());
    assert!(blocks::PickerField::new("p").options(opts(8)).searched());
    assert!(!blocks::PickerField::new("p").options(opts(8)).search(false).searched());
    assert!(blocks::PickerField::new("p")
        .options(opts(8))
        .search(false)
        .multi(true)
        .searched());
    assert!(blocks::PickerField::new("p")
        .options(opts(8))
        .search(false)
        .create(true)
        .searched());
    assert!(blocks::PickerField::new("p")
        .options(opts(8))
        .search(false)
        .query("find")
        .searched());
    assert!(!blocks::PickerField::new("p")
        .options(opts(4))
        .look(blocks::PickerLook::Segmented)
        .searched());
    assert!(blocks::PickerField::new("p")
        .options(opts(8))
        .look(blocks::PickerLook::Segmented)
        .searched());
    let form = |field: serde_json::Value| {
        site::fragment(
            &Built::new(serde_json::json!({"type": "form", "id": "f", "action": "go", "fields": [field]})),
            "/act",
        )
    };
    let auto = form(serde_json::json!({"type": "picker", "name": "country", "options": opts(8), "value": "opt-2"}));
    assert!(
        auto.contains(r#"<input name="country" form="b-f1" type="text" list="b-l2" value="opt-2""#)
            && auto.contains(r#"<datalist id="b-l2"><option value="opt-2"></option><option value="opt-1"></option>"#)
            && !auto.contains("<select"),
        "{auto}"
    );
    let off = form(serde_json::json!({"type": "picker", "name": "country", "options": opts(8), "search": false}));
    assert!(off.contains("<select") && !off.contains("<datalist"), "{off}");
    let short = form(serde_json::json!({"type": "picker", "name": "country", "options": opts(7)}));
    assert!(short.contains("<select") && !short.contains("<datalist"), "{short}");
    let seg = form(serde_json::json!({"type": "picker", "name": "mode", "as": "segmented", "options": opts(4)}));
    assert!(
        seg.contains(r#"role="radiogroup""#) && !seg.contains("<datalist"),
        "{seg}"
    );
}

#[test]
fn settled_prose_code_auto_folds_over_thirty_lines_and_respects_streaming_and_fold_overrides() {
    assert_eq!(blocks::Part::code_fold(None, 30, false), None);
    assert_eq!(blocks::Part::code_fold(None, 31, false), Some(20));
    assert_eq!(blocks::Part::code_fold(None, 35, true), None);
    assert_eq!(blocks::Part::code_fold(Some(0), 35, false), None);
    assert_eq!(blocks::Part::code_fold(Some(5), 10, false), Some(5));
    assert_eq!(blocks::Part::code_fold(Some(5), 5, false), None);
    assert_eq!(blocks::Part::code_fold(Some(3), 10, true), Some(3));
    let body = (1..=35).map(|i| format!("line-{i}")).collect::<Vec<_>>().join("\n");
    let prose = |streaming: bool, fold: Option<u32>| {
        let mut code = serde_json::json!({"part": "code", "lang": "rs", "text": body});
        if let Some(f) = fold {
            code["fold"] = f.into();
        }
        let mut b = serde_json::json!({"type": "prose", "id": "p", "parts": [code]});
        if streaming {
            b["streaming"] = true.into();
        }
        site::fragment(&Built::new(b), "/act")
    };
    let auto = prose(false, None);
    assert!(
        auto.contains(r#"<summary class="pfold">Show all 35 lines</summary>"#)
            && auto.contains(r#"line-<span class="sx-n">20</span></code></pre><details>"#)
            && auto.contains(r#"<pre><code class="lang-rs sx">line-<span class="sx-n">21</span>"#),
        "{auto}"
    );
    let live = prose(true, None);
    assert!(!live.contains("Show all") && !live.contains("<details>"), "{live}");
    let zero = prose(false, Some(0));
    assert!(!zero.contains("Show all") && !zero.contains("<details>"), "{zero}");
    let five = prose(false, Some(5));
    assert!(
        five.contains(r#"<summary class="pfold">Show all 35 lines</summary>"#)
            && five.contains(r#"line-<span class="sx-n">5</span></code></pre><details>"#),
        "{five}"
    );
}
