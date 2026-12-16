use blocks::site::fragment;
use blocks::{Block, Built, Choice, Screen, SCHEMA_VERSION};
use serde_json::json;
use std::path::Path;

fn load_screen(rel: &str) -> Screen {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let raw = std::fs::read_to_string(root.join("fixtures/screens").join(rel)).unwrap();
    serde_json::from_str(&raw).unwrap()
}

#[test]
fn additive_v3_contract_and_screen_follows_rules() {
    assert_eq!(SCHEMA_VERSION, 3);

    let plain: Screen = serde_json::from_value(json!({"id": "p", "blocks": []})).unwrap();
    assert_eq!(plain.follow, None);
    assert!(!plain.follows());

    let explicit: Screen = serde_json::from_value(json!({"id": "e", "follow": true, "blocks": []})).unwrap();
    assert_eq!(explicit.follow, Some(true));
    assert!(explicit.follows());

    let opted_out: Screen =
        serde_json::from_value(json!({"id": "o", "focus": true, "follow": false, "blocks": []})).unwrap();
    assert!(!opted_out.follows());

    let focused: Screen = serde_json::from_value(json!({"id": "f", "focus": true, "blocks": []})).unwrap();
    assert!(focused.follows());

    let floating: Screen =
        serde_json::from_value(json!({"id": "fl", "header": {"look": "floating"}, "blocks": []})).unwrap();
    assert!(floating.follows());

    let streaming: Screen = serde_json::from_value(json!({
        "id": "st",
        "blocks": [{"type": "text", "id": "t", "parts": [{"part": "para", "spans": [{"text": "hello"}]}], "streaming": true}]
    }))
    .unwrap();
    assert!(streaming.follows());

    let side_only: Screen = serde_json::from_value(json!({
        "id": "sd",
        "blocks": [{
            "type": "section",
            "id": "s",
            "side": true,
            "blocks": [{"type": "text", "id": "t", "parts": [{"part": "para", "spans": [{"text": "hello"}]}], "streaming": true}]
        }]
    }))
    .unwrap();
    assert!(!side_only.follows());

    let choice_default: Choice = serde_json::from_value(json!({
        "id": "c1",
        "name": "k",
        "options": [{"value": "a", "label": "A"}]
    }))
    .unwrap();
    assert_eq!(choice_default.across, None);

    let choice_across: Choice = serde_json::from_value(json!({
        "id": "c2",
        "name": "k",
        "across": true,
        "options": [{"value": "a", "label": "A"}]
    }))
    .unwrap();
    assert_eq!(choice_across.across, Some(true));
}

#[test]
fn static_site_renders_scroll_strips_table_frame_and_streaming_jump_anchor() {
    let strips = load_screen("sample-dashboard/scroll-strips.json");
    let strips_html = fragment(&Built::of(&strips), "/act");
    assert!(strips_html.contains("class=\"list across "), "missing list across");
    assert!(strips_html.contains("class=\"chips across "), "missing chips across");
    assert!(strips_html.contains("class=\"tb-frame\""), "missing tb-frame");
    assert!(strips_html.contains("class=\"tb-fade s\""), "missing tb-fade s");
    assert!(strips_html.contains("class=\"tb-fade e\""), "missing tb-fade e");
    assert!(strips_html.contains("class=\"tb-fade t\""), "missing tb-fade t");
    assert!(strips_html.contains("class=\"tb-fade b\""), "missing tb-fade b");
    assert!(!strips_html.contains("scr-jump-static"), "unexpected jump anchor");

    let stream = load_screen("sample-chat/stream-follow.json");
    assert!(stream.follows());
    let stream_html = fragment(&Built::of(&stream), "/act");
    assert!(stream_html.contains("scr float follow"), "{stream_html}");
    assert!(stream_html.contains("class=\"msgs\""), "{stream_html}");
    assert!(stream_html.contains("id=\"scr-stream-follow-latest\""), "{stream_html}");
    assert!(
        stream_html.contains("class=\"scr-jump-at scr-jump-static\""),
        "{stream_html}"
    );
    assert!(
        stream_html.contains("href=\"#scr-stream-follow-latest\""),
        "{stream_html}"
    );
    assert!(stream_html.contains("Jump to latest"), "{stream_html}");

    let mut opted_out = stream;
    opted_out.follow = Some(false);
    assert!(!opted_out.follows());
    let out_html = fragment(&Built::of(&opted_out), "/act");
    assert!(!out_html.contains("scr-jump-static"), "{out_html}");
    assert!(!out_html.contains("scr-stream-follow-latest"), "{out_html}");

    let wrapped: Block = Block::Screen(Box::new(opted_out));
    assert_eq!(serde_json::to_value(&wrapped).unwrap()["follow"], false);
}

#[test]
fn a_window_or_phone_holding_a_chat_does_not_make_its_screen_follow() {
    for frame in ["window", "phone"] {
        let device: Screen = serde_json::from_value(json!({
            "id": "dv",
            "blocks": [{
                "type": "section",
                "id": "cols",
                "columns": true,
                "blocks": [{
                    "type": "section",
                    "id": "d",
                    "header": "cooee",
                    "frame": frame,
                    "blocks": [{"type": "message", "id": "m", "role": "agent", "name": "Pip", "blocks": [{"type": "text", "id": "mt", "markdown": "hi"}]}]
                }]
            }]
        }))
        .unwrap();
        assert!(!device.follows(), "{frame}");
        let html = fragment(&Built::of(&device), "/act");
        assert!(!html.contains("scr-jump-static"), "{frame}: {html}");
        assert!(!html.contains("class=\"scr follow"), "{frame}: {html}");
    }
}
