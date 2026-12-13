use blocks::theme::{css, Pinned, ProseMetrics, ProsePartKind, ProseRole, ProseTheme, ProseTriple, Style};
use blocks::{Built, ProseKnobs, ProsePreset, ProseRhythm};
use serde_json::json;

fn near(a: f64, b: f64, eps: f64, label: &str) {
    assert!((a - b).abs() <= eps, "{label}: got {a:.4}, want {b:.4} (eps {eps})");
}

fn check_block(block: &serde_json::Value) -> Vec<blocks::Fault> {
    Built::new(json!({ "type": "screen", "id": "s", "blocks": [block] })).check(&[])
}

fn assert_metrics_case(
    ctx: ProseRole,
    explicit: Option<ProseRole>,
    knobs: (Option<f64>, Option<f64>, Option<f64>),
    base: f64,
    want: [f64; 9],
) {
    let [s, l, f, k, h1, h2, h3, h4, indent] = want;
    let m = ProseMetrics::resolve(base, ctx, explicit, knobs, None, (4.0, 8.0));
    near(m.body_size, s, 0.01, "body_size");
    near(m.line_height, l, 0.01, "line_height");
    near(m.flow_unit, f, 0.01, "flow_unit");
    near(m.heading_k, k, 0.001, "heading_k");
    near(m.heading_size(1), h1, 0.02, "h1");
    near(m.heading_size(2), h2, 0.02, "h2");
    near(m.heading_size(3), h3, 0.02, "h3");
    near(m.heading_size(4), h4, 0.02, "h4");
    near(m.heading_size(6), h4, 0.02, "h6 clamps to h4");
    near(m.indent, indent, 0.02, "indent");
    assert_eq!(m.measure.is_some(), explicit.unwrap_or(ctx) == ProseRole::Doc);
}

#[test]
fn prose_metrics_match_canonical_table_at_wide_and_phone_bases() {
    assert_metrics_case(
        ProseRole::Compact,
        None,
        (None, None, None),
        14.0,
        [13.3, 18.62, 9.31, 0.725, 19.86, 17.35, 15.42, 14.07, 17.62],
    );
    assert_metrics_case(
        ProseRole::Body,
        None,
        (None, None, None),
        14.0,
        [14.0, 21.70, 16.275, 0.8625, 22.21, 19.07, 16.66, 14.97, 19.78],
    );
    assert_metrics_case(
        ProseRole::Doc,
        None,
        (None, None, None),
        14.0,
        [15.75, 25.9875, 25.9875, 1.0, 26.46, 22.365, 19.215, 17.01, 23.625],
    );
    assert_metrics_case(
        ProseRole::Body,
        Some(ProseRole::Doc),
        (None, None, Some(0.65)),
        14.0,
        [15.75, 25.9875, 16.8919, 0.8075, 24.40, 21.09, 18.55, 16.77, 21.6956],
    );
    assert_metrics_case(
        ProseRole::Compact,
        None,
        (None, None, None),
        16.0,
        [15.2, 21.28, 10.64, 0.725, 22.69, 19.83, 17.62, 16.08, 20.14],
    );
    assert_metrics_case(
        ProseRole::Body,
        None,
        (None, None, None),
        16.0,
        [16.0, 24.80, 18.60, 0.8625, 25.38, 21.80, 19.04, 17.10, 22.60],
    );
    assert_metrics_case(
        ProseRole::Doc,
        None,
        (None, None, None),
        16.0,
        [18.0, 29.70, 29.70, 1.0, 30.24, 25.56, 21.96, 19.44, 27.00],
    );
}

#[test]
fn prose_gap_before_matches_part_pair_multipliers() {
    let doc = ProseMetrics::resolve(14.0, ProseRole::Doc, None, (None, None, None), None, (4.0, 8.0));
    let pairs = [
        (None, ProsePartKind::Para, 0.0, "first part"),
        (Some(ProsePartKind::Para), ProsePartKind::Para, 0.65, "p+p"),
        (Some(ProsePartKind::Para), ProsePartKind::Heading(1), 1.35, "p+h1"),
        (Some(ProsePartKind::Para), ProsePartKind::Heading(2), 1.15, "p+h2"),
        (Some(ProsePartKind::Para), ProsePartKind::Heading(3), 0.90, "p+h3"),
        (Some(ProsePartKind::Heading(2)), ProsePartKind::Para, 0.38, "h2+p"),
        (Some(ProsePartKind::Para), ProsePartKind::Code, 0.85, "p+code"),
        (Some(ProsePartKind::Code), ProsePartKind::Para, 0.85, "code+p"),
        (Some(ProsePartKind::Para), ProsePartKind::Rule, 1.00, "p+hr"),
        (Some(ProsePartKind::Rule), ProsePartKind::Para, 1.00, "hr+p"),
        (Some(ProsePartKind::List), ProsePartKind::NestedList, 0.22, "ul+nested"),
        (Some(ProsePartKind::NestedList), ProsePartKind::List, 0.22, "nested+ul"),
    ];
    for (prev, next, mult, label) in pairs {
        near(doc.gap_before(prev, next), mult * doc.flow_unit, 1e-6, label);
    }
}

#[test]
fn prose_rhythm_wire_validates_bounds_and_rejects_plain_text() {
    let doc_faults = check_block(&json!({
        "type": "text",
        "rhythm": "doc",
        "parts": [{"part": "para", "spans": [{"text": "hello"}]}]
    }));
    assert!(
        doc_faults.is_empty(),
        "expected no faults for doc preset: {doc_faults:?}"
    );

    let compact_faults = check_block(&json!({
        "type": "text",
        "rhythm": {"preset": "compact", "size": 0.75, "leading": 2.2, "flow": 0.25},
        "markdown": "hi"
    }));
    assert!(
        compact_faults.is_empty(),
        "expected no faults for bounded compact knobs: {compact_faults:?}"
    );

    let max_faults = check_block(&json!({
        "type": "text",
        "rhythm": {"size": 2.0, "leading": 1.15, "flow": 2.0},
        "markdown": "hi"
    }));
    assert!(
        max_faults.is_empty(),
        "expected no faults for max knobs: {max_faults:?}"
    );

    let plain_faults = check_block(&json!({
        "type": "text",
        "text": "single line",
        "rhythm": "body"
    }));
    assert!(!plain_faults.is_empty(), "expected fault for plain text with rhythm");

    for bad in [
        json!({"size": 0.74}),
        json!({"size": 2.01}),
        json!({"leading": 1.14}),
        json!({"leading": 2.21}),
        json!({"flow": 0.24}),
        json!({"flow": 2.01}),
    ] {
        let faults = check_block(&json!({
            "type": "text",
            "rhythm": bad,
            "markdown": "hi"
        }));
        assert!(!faults.is_empty(), "expected fault for {bad}");
    }
}

#[test]
fn prose_rhythm_clamps_invalid_knobs_and_serializes_typed_values() {
    let clamped = ProseMetrics::resolve(
        14.0,
        ProseRole::Body,
        None,
        (Some(99.0), Some(0.1), Some(f64::NAN)),
        None,
        (4.0, 8.0),
    );
    near(clamped.size, 2.0, 1e-9, "clamped size");
    near(clamped.leading, 1.15, 1e-9, "clamped leading");
    near(clamped.flow, ProseTriple::BODY.raw().2, 1e-9, "clamped flow");

    let typed_preset: ProseRhythm = ProsePreset::Doc.into();
    let typed_knobs: ProseRhythm = ProseKnobs {
        preset: Some(ProsePreset::Compact),
        size: None,
        leading: None,
        flow: None,
    }
    .into();
    assert_eq!(serde_json::to_value(typed_preset).unwrap(), json!("doc"));
    assert_eq!(serde_json::to_value(typed_knobs).unwrap(), json!({"preset": "compact"}));
}

#[test]
fn style_prose_deserializes_validates_and_emits_css_only_when_present() {
    let base: Style = serde_json::from_str(
        r#"{"format": 2, "type": "default", "radius": 1, "surface": "glass", "fills": "tint", "marks": "symbols", "sections": "title", "labels": {}}"#,
    )
    .unwrap();
    assert!(base.prose.is_none());
    let base_css = css(blocks::theme::default(), &base);
    assert!(
        !base_css.contains("--pr-compact-size"),
        "default style emits no --pr overrides"
    );

    let custom: Style = serde_json::from_str(
        r#"{"format": 2, "type": "default", "radius": 1, "surface": "glass", "fills": "tint", "marks": "symbols", "sections": "title", "labels": {}, "prose": {"compact": {"size": 0.9, "leading": 1.35, "flow": 0.45}, "doc": {"size": 1.2, "leading": 1.7, "flow": 1.1}}}"#,
    )
    .unwrap();
    let prose = custom.prose.expect("prose theme parsed");
    let (cs, cl, cf) = prose.triple(ProseRole::Compact).raw();
    near(cs, 0.9, 1e-9, "compact size");
    near(cl, 1.35, 1e-9, "compact leading");
    near(cf, 0.45, 1e-9, "compact flow");
    assert_eq!(prose.triple(ProseRole::Body), ProseTriple::BODY);
    let (ds, dl, df) = prose.triple(ProseRole::Doc).raw();
    near(ds, 1.2, 1e-9, "doc size");
    near(dl, 1.7, 1e-9, "doc leading");
    near(df, 1.1, 1e-9, "doc flow");
    let out = css(blocks::theme::default(), &custom);
    assert!(out.contains("--pr-compact-size:0.9"), "{out}");
    assert!(out.contains("--pr-compact-leading:1.35"), "{out}");
    assert!(out.contains("--pr-compact-flow:0.45"), "{out}");
    assert!(out.contains("--pr-doc-size:1.2"), "{out}");
    assert!(!out.contains("--pr-body-size"), "{out}");

    let pinned_json = json!({
        "format": 1,
        "label": "Custom",
        "schemes": blocks::theme::default(),
        "style": custom,
    });
    let pinned = Pinned::read(&pinned_json.to_string()).unwrap();
    let pinned_css = pinned.css();
    assert!(pinned_css.contains("--pr-compact-size: 0.9;"), "{pinned_css}");
    assert!(pinned_css.contains("--pr-compact-leading: 1.35;"), "{pinned_css}");
    assert!(pinned_css.contains("--pr-compact-flow: 0.45;"), "{pinned_css}");
    assert!(pinned_css.contains("--pr-doc-size: 1.2;"), "{pinned_css}");
    assert!(!pinned_css.contains("--pr-body-size"), "{pinned_css}");

    let bad: Result<ProseTheme, _> = serde_json::from_str(r#"{"doc": {"size": 3.0, "leading": 1.6, "flow": 1.0}}"#);
    assert!(bad.is_err());
}
