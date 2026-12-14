use blocks::{
    auto_group_summary, format_duration_ms, highlight_set, is_settled_tool_block, message_runs, site,
    trace_summary_blocks, Block, Built, Section, ToolState,
};
use serde_json::json;

fn block_of(v: serde_json::Value) -> Block {
    serde_json::from_value(v).unwrap()
}

fn tool_block(id: &str, name: &str, state: &str) -> Block {
    block_of(json!({"type": "tool", "id": id, "name": name, "state": state}))
}

#[test]
fn auto_groups_only_two_or_more_consecutive_settled_standard_tools() {
    let blocks = vec![
        tool_block("t1", "Read", "done"),
        tool_block("t2", "Edit", "done"),
        tool_block("t3", "Test", "done"),
        tool_block("f1", "Lint", "failed"),
        tool_block("solo", "Check", "done"),
        block_of(
            json!({"type": "tool", "id": "th", "name": "Thinking", "state": "done", "kind": "thought", "duration_ms": 2500}),
        ),
        block_of(
            json!({"type": "tool", "id": "th2", "name": "Thinking", "state": "done", "kind": "thought", "duration_ms": 2500}),
        ),
        tool_block("r1", "Run", "running"),
        tool_block("r2", "Done", "done"),
    ];
    let runs = message_runs(&blocks, is_settled_tool_block);
    assert_eq!(
        runs,
        vec![
            (0, 3, true),
            (3, 4, false),
            (4, 5, false),
            (5, 6, false),
            (6, 7, false),
            (7, 8, false),
            (8, 9, false),
        ]
    );
    let (lead, meta) = auto_group_summary(&["Read", "Edit", "Test"], 3);
    assert_eq!(format!("{lead}{meta}"), "Read, Edit, Test · 3 tools");
}

#[test]
fn explicit_trace_section_allows_fold_without_header_and_summarizes_rich_steps() {
    let trace_sec: Section = serde_json::from_value(json!({
        "id": "tr",
        "look": "trace",
        "fold": {"open": false},
        "blocks": [
            {"type": "tool", "id": "th", "name": "Thinking", "state": "done", "kind": "thought", "body": "checking invariants", "duration_ms": 4200},
            {"type": "tool", "id": "t1", "name": "Read", "state": "done"},
            {"type": "tool", "id": "t2", "name": "Edit", "state": "done"},
            {"type": "tool", "id": "s1", "name": "RFC", "state": "done", "kind": "source", "summary": "spec.example"},
            {"type": "tool", "id": "p1", "name": "Plan", "state": "running", "kind": "plan", "since": "2026-12-13T00:00:00Z", "items": [
                {"label": "One", "state": "done"},
                {"label": "Two", "state": "running"}
            ]}
        ]
    }))
    .unwrap();
    let ok = Built::new(serde_json::to_value(Block::Section(Box::new(trace_sec.clone()))).unwrap());
    assert!(ok.check(&[]).is_empty(), "{:?}", ok.check(&[]));

    let mut plain_bad = trace_sec.clone();
    plain_bad.look = None;
    let bad = Built::new(serde_json::to_value(Block::Section(Box::new(plain_bad))).unwrap());
    assert_ne!(bad.check(&[]), vec![]);

    let summary = trace_summary_blocks(&trace_sec.blocks, None, |_| Some(3000));
    assert_eq!(summary.state, ToolState::Running);
    assert_eq!(summary.full, "Thought 4s · 2 tools · 1 source · Plan 1/2");
    assert_eq!(format_duration_ms(450), "450ms");
    assert_eq!(format_duration_ms(4200), "4s");
    assert_eq!(format_duration_ms(72_000), "1m 12s");
    assert_eq!(
        highlight_set(Some(&[0, 2, 2, 5])).into_iter().collect::<Vec<_>>(),
        vec![2, 5]
    );
}

#[test]
fn site_html_emits_zero_js_trace_details_wrap_checkbox_and_continuous_line_highlights() {
    let msg: serde_json::Value =
        serde_json::from_str(include_str!("../../../fixtures/blocks/message-trace.json")).unwrap();
    let msg_html = site::fragment(&Built::new(msg), "/act");
    assert!(
        msg_html.contains(r#"<div class="tr-rail"><details><summary class="tr-head""#),
        "{msg_html}"
    );
    assert!(msg_html.contains("3 tools"), "{msg_html}");
    assert!(msg_html.contains(r#"class="wrp-chk b-sr""#), "{msg_html}");
    assert!(msg_html.contains(r#"class="cln hl""#), "{msg_html}");

    let sec: serde_json::Value =
        serde_json::from_str(include_str!("../../../fixtures/blocks/section-trace.json")).unwrap();
    let sec_html = site::fragment(&Built::new(sec), "/act");
    assert!(sec_html.contains(r#"<details open="">"#), "{sec_html}");
    assert!(
        sec_html.contains(r#"class="tr-src-idx" aria-hidden="true">1<"#),
        "{sec_html}"
    );
    assert!(sec_html.contains(r#"class="tr-plan-item""#), "{sec_html}");

    let live: serde_json::Value =
        serde_json::from_str(include_str!("../../../fixtures/blocks/section-trace-live.json")).unwrap();
    let live_html = site::fragment(&Built::new(live), "/act");
    assert!(
        live_html.contains("<details>") && !live_html.contains("<details open"),
        "{live_html}"
    );

    let folded = json!({
        "type": "prose",
        "id": "p",
        "parts": [{
            "part": "code",
            "lang": "rs",
            "text": "a\nb\nc\nd\ne",
            "fold": 2,
            "highlight": [2, 4]
        }]
    });
    let folded_html = site::fragment(&Built::new(folded), "/act");
    assert!(!folded_html.contains("wrp-chk"), "{folded_html}");
    assert!(
        folded_html.contains(r#"<span class="cln hl">b</span>"#),
        "{folded_html}"
    );
    assert!(
        folded_html.contains(r#"<span class="cln hl">d</span>"#),
        "{folded_html}"
    );
}
