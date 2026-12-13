use blocks::site;
use blocks::{samples, Block, Built};

fn page(id: &str) -> String {
    let b = samples()
        .into_iter()
        .find_map(|(_, b)| matches!(&b, Block::Screen(s) if s.id.as_deref() == Some(id)).then_some(b))
        .unwrap_or_else(|| panic!("no sample screen {id}"));
    site::fragment(&Built::new(serde_json::to_value(b).unwrap()), "/act")
}

#[test]
fn a_titleless_screen_draws_no_bar_a_named_round_corner_button_and_a_bottom_search_pill_after_the_blocks() {
    let p = page("chats");
    assert!(!p.contains("class=\"tabh\""), "{p}");
    let at = |s: &str| p.find(s).unwrap_or_else(|| panic!("{s} in {p}"));
    assert!(
        p.contains("<div class=\"scr-corner\"><button class=\"scr-rnd\" aria-label=\"Settings\""),
        "{p}"
    );
    assert!(p.contains("<svg"), "{p}");
    assert!(at("class=\"scr-corner\"") < at("data-id=\"home-chats\""), "{p}");
    assert!(at("data-id=\"home-chats\"") < at("class=\"scr-find\""), "{p}");
    assert!(p.contains("fd sr solo"), "{p}");
    assert!(p.contains("placeholder=\"Search chats\""), "{p}");
}

#[test]
fn a_start_column_draws_its_round_bar_above_its_header_and_its_footer_with_the_profile_then_the_quick_action() {
    let p = page("inspector");
    let at = |s: &str| p.find(s).unwrap_or_else(|| panic!("{s} in {p}"));
    assert!(at("class=\"sbar\"") < at(">Chats</h3>"), "{p}");
    for name in ["Search", "New chat", "Quick create"] {
        assert!(
            p.contains(&format!("class=\"scr-rnd\" aria-label=\"{name}\"")),
            "{name} in {p}"
        );
    }
    assert!(
        at("class=\"sfoot\"") < at("Ana Marlow") && at("Ana Marlow") < at("aria-label=\"Quick create\""),
        "{p}"
    );
}

#[test]
fn the_header_pill_opens_its_inspector_column_as_drawn_shut_or_open_and_as_a_sheet_without_its_own_drawer_button() {
    let open = page("inspector");
    assert!(open.contains("<aside class=\"scr-side insp\" aria-label=\"Details\" id=\"scr-inspector-end\" popover=\"\" tabindex=\"-1\">"), "{open}");
    assert!(open.contains("<button class=\"scr-pill\" type=\"button\" aria-label=\"Scout\" aria-expanded=\"true\" aria-controls=\"scr-inspector-end\" popovertarget=\"scr-inspector-end\">"), "{open}");
    assert!(!open.contains(">Details</button>"), "{open}");
    let at = |s: &str| open.find(s).unwrap_or_else(|| panic!("{s} in {open}"));
    assert!(
        at("class=\"scr-main\"") < at("class=\"scr-pill\"")
            && at("class=\"scr-pill\"") < at("<aside class=\"scr-side insp\""),
        "{open}"
    );
    let shut = page("inspector-shut");
    assert!(shut.contains("<aside class=\"scr-side insp shut\""), "{shut}");
    assert!(shut.contains("aria-expanded=\"false\""), "{shut}");
}

#[test]
fn the_call_pill_draws_its_time_as_given_and_is_named_apart_from_its_end_button() {
    let p = page("call");
    assert!(
        p.contains("aria-label=\"Call with Scout, 02:14, Call settings\""),
        "{p}"
    );
    assert!(p.contains("<span class=\"scr-time\">02:14</span>"), "{p}");
    assert!(p.contains("class=\"scr-wave\" aria-hidden=\"true\""), "{p}");
    assert!(p.contains("class=\"scr-dot\""), "{p}");
    let at = |s: &str| p.find(s).unwrap_or_else(|| panic!("{s} in {p}"));
    assert!(at("class=\"tabh\"") < at("class=\"scr-call-at\""), "{p}");
    assert!(at("class=\"scr-ctap\"") < at("class=\"scr-end\""), "{p}");
    assert!(p.contains("call-settings") && p.contains("end-call"), "{p}");
}

#[test]
fn a_route_shaped_back_path_renders_as_back_while_a_plain_label_is_kept() {
    let route = blocks::site::fragment(
        &blocks::Built::new(serde_json::json!({
            "type": "screen",
            "id": "chat",
            "title": "Chat",
            "back": "/screens/sessions",
            "blocks": []
        })),
        "/act",
    );
    assert!(route.contains("‹ Back"), "{route}");
    assert!(!route.contains("/screens/sessions"), "{route}");

    let float = blocks::site::fragment(
        &blocks::Built::new(serde_json::json!({
            "type": "screen",
            "id": "chat",
            "title": "Chat",
            "back": "/screens/sessions",
            "header": { "look": "floating" },
            "blocks": []
        })),
        "/act",
    );
    assert!(float.contains("aria-label=\"Back\""), "{float}");
    assert!(!float.contains("/screens/sessions"), "{float}");

    let named = blocks::site::fragment(
        &blocks::Built::new(serde_json::json!({
            "type": "screen",
            "id": "chat",
            "title": "Chat",
            "back": "Chats",
            "blocks": []
        })),
        "/act",
    );
    assert!(named.contains("‹ Chats"), "{named}");
}

#[test]
fn the_screen_footer_draws_its_summary_and_buttons_and_stays_in_the_main_column_on_a_split_screen() {
    let p = page("footer");
    let at = |s: &str| p.find(s).unwrap_or_else(|| panic!("{s} in {p}"));
    assert!(
        p.contains("<div class=\"scr-foot\" role=\"region\" aria-label=\"7 people · 77 h\">"),
        "{p}"
    );
    assert!(p.contains("<span class=\"scr-ft\">7 people · 77 h</span>"), "{p}");
    assert!(
        p.contains("<span class=\"scr-fu\">Sun 20 Dec · 08:00–19:00</span>"),
        "{p}"
    );
    assert!(
        p.contains("data-action=\"save-draft\"><span class=\"as-button-label\">Save draft</span>"),
        "{p}"
    );
    assert!(p.contains("<button class=\"primary\" type=\"submit\""), "{p}");
    assert!(
        p.contains("data-action=\"submit\"><span class=\"as-button-label\">Submit</span>"),
        "{p}"
    );
    assert!(at("data-id=\"timesheet\"") < at("class=\"scr-foot\""), "{p}");

    let split = Built::new(serde_json::json!({
        "type": "screen",
        "id": "split-foot",
        "title": "Review",
        "state": {"can": false},
        "blocks": [
            {"type": "section", "id": "side", "title": "Side", "side": true, "blocks": [{"type": "text", "id": "st", "markdown": "Info"}]},
            {"type": "text", "id": "main", "markdown": "Body"}
        ],
        "footer": {
            "title": "3 items",
            "primary": {"label": "Approve", "action": "approve", "enabled": {"get": "can"}}
        }
    }));
    let html = site::fragment(&split, "/act");
    let pos = |s: &str| html.find(s).unwrap_or_else(|| panic!("{s} in {html}"));
    assert!(
        pos("class=\"scr-main\"") < pos("class=\"scr-foot\"")
            && pos("class=\"scr-foot\"") < pos("<aside class=\"scr-side\""),
        "{html}"
    );
    assert!(
        html.contains("<button class=\"primary\" disabled=\"\" type=\"submit\" form=\"b-f1\" data-action=\"approve\">"),
        "{html}"
    );
}
