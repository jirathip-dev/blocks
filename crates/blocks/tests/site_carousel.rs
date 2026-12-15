use blocks::{site, Built};
use serde_json::{json, Value};

fn fixture(name: &str) -> Value {
    let path = format!("{}/../../fixtures/{name}.json", env!("CARGO_MANIFEST_DIR"));
    serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap()
}

fn html(v: Value) -> String {
    site::fragment(&Built::new(v), "/act")
}

#[test]
fn a_static_carousel_is_a_named_region_with_a_focusable_track_one_item_per_slide_and_dots_at_the_first() {
    let h = html(fixture("blocks/carousel"));
    assert!(h.contains("<section class=\"car b b-carousel\""), "{h}");
    assert!(h.contains("aria-roledescription=\"carousel\""), "{h}");
    assert!(h.contains("data-width=\"medium\" data-peek=\"\""), "{h}");
    assert!(h.contains("role=\"region\" aria-label=\"Regional deployments\""), "{h}");
    assert!(
        h.contains("<div class=\"car-h\"><span class=\"car-l\">Regional deployments</span></div>"),
        "{h}"
    );
    assert!(
        h.contains("<div class=\"car-track\" tabindex=\"0\" data-fade-x=\"end\">"),
        "{h}"
    );
    assert_eq!(h.matches("<div class=\"car-item\">").count(), 4, "{h}");
    assert!(h.contains("data-id=\"eu-west\""), "{h}");
    assert!(h.contains("data-id=\"carousel-note\""), "{h}");
    assert!(!h.contains("car-b"), "no prev/next buttons in static html: {h}");
    assert!(h.contains(
        "<div class=\"car-ind\" aria-hidden=\"true\"><i class=\"on\"></i><i></i><i></i><i></i></div><span class=\"b-sr\" aria-live=\"polite\">Item 1 of 4</span>"
    ), "{h}");
}

#[test]
fn a_static_carousel_past_eight_slides_draws_a_counter_and_one_slide_draws_none() {
    let mut v = fixture("blocks/carousel");
    let slide = v["blocks"][3].clone();
    v["blocks"] = Value::Array((0..9).map(|_| slide.clone()).collect());
    v["item_width"] = json!("wide");
    let h = html(v.clone());
    assert!(h.contains("<div class=\"car-ind ct\">1 / 9</div>"), "{h}");
    assert!(!h.contains("<i class=\"on\">"), "{h}");
    assert!(h.contains("data-width=\"wide\""), "{h}");
    v["blocks"] = json!([slide]);
    let h = html(v);
    assert!(!h.contains("car-ind"), "{h}");
    assert!(h.contains("data-fade-x=\"none\""), "{h}");
}

#[test]
fn a_static_carousel_with_no_blocks_draws_its_empty_text() {
    let mut v = fixture("stress/carousel-empty");
    let h = html(v.clone());
    assert!(h.contains("<p class=\"empty\">No items</p>"), "{h}");
    assert!(!h.contains("car-track"), "{h}");
    v["empty"] = json!("No regions yet");
    assert!(html(v).contains("<p class=\"empty\">No regions yet</p>"));
}

#[test]
fn a_cite_span_draws_a_pill_linking_to_its_source_row() {
    let h = html(fixture("blocks/message-cited"));
    assert!(h.contains(
        "top-only margins<a class=\"pcite\" href=\"#cited-sources-1\" role=\"doc-noteref\" aria-label=\"Source 1\">1</a> and the caret"
    ), "{h}");
    assert!(h.contains(
        "index badge<a class=\"pcite\" href=\"#cited-sources-3\" role=\"doc-noteref\" aria-label=\"Source 3\">3</a></li>"
    ), "{h}");
    assert!(!h.contains("[1]"), "the fallback text is not drawn: {h}");
}

#[test]
fn a_cite_span_without_sources_draws_an_unlinked_pill() {
    let mut v = fixture("blocks/message-cited");
    v["blocks"][0].as_object_mut().unwrap().remove("sources");
    let h = html(v);
    assert!(
        h.contains("<span class=\"pcite\" role=\"doc-noteref\" aria-label=\"Source 2\">2</span>"),
        "{h}"
    );
    assert!(!h.contains("href=\"#cited-sources"), "{h}");
}

#[test]
fn a_sources_list_draws_numbered_anchored_entries_with_title_link_subtitle_and_body() {
    let mut list = fixture("blocks/message-cited")["blocks"][1]["blocks"][0].clone();
    list["rows"][2]["tap"] = json!({"action": "open_source"});
    list["rows"][1].as_object_mut().unwrap().remove("tap");
    let h = html(list.clone());
    assert!(h.contains("<div class=\"srcw b b-list\""), "{h}");
    assert!(h.contains("<ol class=\"srcl\"><li class=\"srci\" id=\"cited-sources-1\"><span class=\"srcn\" aria-hidden=\"true\">1</span><div class=\"srcm\">"), "{h}");
    assert!(h.contains(
        "<a class=\"srct tap\" href=\"https://blocks.dev/docs/prose\" target=\"_blank\" rel=\"noopener\">Prose rhythm<span class=\"srcx\" aria-hidden=\"true\">↗</span></a>"
    ), "{h}");
    assert!(h.contains("<span class=\"srcs\">prose.rs:42–68</span><span class=\"srcb\">Three knobs set size, leading and flow.</span>"), "{h}");
    assert!(h.contains("<li class=\"srci\" id=\"cited-sources-2\"><span class=\"srcn\" aria-hidden=\"true\">2</span><div class=\"srcm\"><span class=\"srct\">Line-box-neutral caret</span>"), "{h}");
    assert!(
        h.contains("Trace source steps<span class=\"srcx\" aria-hidden=\"true\">›</span></button>"),
        "{h}"
    );
    list.as_object_mut().unwrap().remove("id");
    let h = html(list);
    assert!(h.contains("<li class=\"srci\"><span class=\"srcn\""), "{h}");
}
