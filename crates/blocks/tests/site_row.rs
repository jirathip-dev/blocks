use blocks::site;
use blocks::Built;
use serde_json::Value;

#[test]
fn a_row_with_rounds_writes_its_fold_open_when_the_last_round_needs_you_and_folded_otherwise() {
    let row = |last: &str| {
        Built::new(
            serde_json::json!({"type": "row", "id": "i", "title": "#23", "subtitle": "review", "tap": {"open": "x"}, "rounds": [
                {"id": "a", "name": "impl", "state": "done", "tap": {"action": "see", "values": {"n": 1}}, "since": "2026-11-19T12:00:00Z"},
                {"id": "b", "name": "rev", "state": last, "summary": "busy", "tap": {"open": "never"},
                 "lane": {"name": "rev-1", "host": "mini", "lines": ["a", "b"]}, "links": [{"label": "go", "tap": {"action": "go"}}]}
            ]}),
        )
    };
    let open = site::fragment(&row("needs"), "/act");
    assert!(open.starts_with("<div class=\"rr open b b-row\" data-block=\"row\" data-id=\"i\" role=\"group\" aria-label=\"#23\"><div class=\"row tap\" data-id=\"i\" tabindex=\"0\" role=\"button\" aria-expanded=\"true\"><span class=\"rm\"><span class=\"rt b-row__title as-title-label\">#23</span></span><span class=\"rc\">›</span></div><ol class=\"rds\">"), "{open}");
    assert!(open.contains("<li class=\"rd done\"><i class=\"rdm\" aria-label=\"done\"></i><div class=\"rdx\"><div class=\"rdl tap\" tabindex=\"0\" role=\"button\" data-action=\"see\"><span class=\"rdn\">impl</span><span class=\"rdu\"></span><span class=\"rdt\"><span data-tick=\"{&#34;since&#34;:&#34;2026-11-19T12:00:00Z&#34;}\"></span></span><span class=\"rc\">›</span></div></div></li>"), "{open}");
    assert!(open.contains("<li class=\"rd needs now\"><i class=\"rdm\" aria-label=\"needs\"></i><div class=\"rdx\"><div class=\"rdl\"><span class=\"rdn\">rev</span><span class=\"rdu\">busy</span></div><div class=\"rdb\"><div class=\"rdh\">rev-1 · mini</div><div class=\"rdo\"><div>a</div><div>b</div></div><div class=\"rdk\"><button type=\"submit\" form=\"b-f1\" data-action=\"go\"><span class=\"as-button-label\">go</span></button></div></div></div></li></ol></div>"), "{open}");
    let live = site::fragment(&row("working"), "/act");
    assert!(live.starts_with("<div class=\"rr b b-row\" data-block=\"row\" data-id=\"i\" role=\"group\" aria-label=\"#23\"><div class=\"row tap\" data-id=\"i\" tabindex=\"0\" role=\"button\" aria-expanded=\"false\"><span class=\"rm\"><span class=\"rt b-row__title as-title-label\">#23</span><span class=\"rs b-row__subtitle \">review</span></span><span class=\"rc\">›</span></div></div>"), "{live}");
}

#[test]
fn a_rows_figure_avatar_draws_an_image_for_urls_and_paths_and_initials_otherwise() {
    let html = |av: &str| {
        site::fragment(
            &Built::new(serde_json::json!({
                "type": "row", "id": "r", "title": "Nori", "figure": {"avatar": av}
            })),
            "/act",
        )
    };
    for url in [
        "https://example.com/nori.png",
        "media/sample.svg",
        "data:image/png;base64,iVBORw0KGgo=",
    ] {
        let got = html(url);
        let want = format!("<img class=\"rfv b-row__figure\" src=\"{url}\" alt=\"\" aria-hidden=\"true\">");
        assert!(got.contains(&want), "{url}: {got}");
        assert!(!got.contains("undefined"), "{url}: {got}");
    }
    for (input, want) in [("JK", "JK"), ("ana", "AN"), ("  by  ", "BY")] {
        let got = html(input);
        let span = format!("<span class=\"rfv ini b-row__figure\" aria-hidden=\"true\">{want}</span>");
        assert!(got.contains(&span), "{input}: {got}");
        assert!(!got.contains("<img"), "{input}: {got}");
    }
    for bad in ["javascript:alert(1)", "mailto:ops@example.org", "data:text/html,hi"] {
        let got = html(bad);
        assert!(!got.contains("<img"), "{bad}: {got}");
    }
}

mod section {
    use blocks::site;
    use blocks::{Built, Fault, Screen};

    fn fixture(name: &str) -> blocks::Block {
        blocks::fixtures().into_iter().find(|(k, _)| k == name).unwrap().1
    }

    #[test]
    fn a_folding_sections_header_posts_fold_with_its_id_and_the_other_state_and_a_shut_one_writes_its_header_alone() {
        let screen = Screen::new()
            .id("s")
            .blocks(vec![fixture("section-fold-open"), fixture("section-fold-shut")]);
        let h = site::fragment(&Built::of(&screen), "/act");
        for (id, open, asks) in [("fold-open", "true", "false"), ("fold-shut", "false", "true")] {
            let at = h.find(&format!("data-id=\"{id}\"")).unwrap();
            let button = &h[at..][h[at..].find("<button").unwrap()..];
            let button = &button[..button.find('>').unwrap()];
            assert!(button.contains(&format!("aria-expanded=\"{open}\"")), "{button}");
            assert!(button.contains("data-action=\"fold\""), "{button}");
            let form = button.split("form=\"").nth(1).unwrap().split('"').next().unwrap();
            let posted = &h[h.find(&format!("<form id=\"{form}\"")).unwrap()..];
            let posted = &posted[..posted.find("</form>").unwrap()];
            for want in [
                format!("name=\"_block\" value=\"{id}\""),
                "name=\"_action\" value=\"fold\"".into(),
                format!("name=\"open\" value=\"{asks}\""),
            ] {
                assert!(posted.contains(&want), "{want} in {posted}");
            }
        }
        assert!(h.contains("fold-open-note") && !h.contains("fold-shut-note"), "{h}");
    }

    #[test]
    fn a_section_without_fold_writes_its_header_as_text_as_before() {
        let h = site::fragment(
            &Built::of(&Screen::new().id("s").blocks(vec![fixture("section")])),
            "/act",
        );
        assert!(h.contains("<h3 class=\"sh as-header-label \">Today</h3>"), "{h}");
        assert!(!h.contains("<button"), "{h}");
    }

    #[test]
    fn check_refuses_a_folding_section_without_an_id_or_a_header() {
        let faults = |v: serde_json::Value| Built::new(v).check(&[]);
        let note = serde_json::json!([{"type": "text", "id": "n", "markdown": "x"}]);
        assert_eq!(
            faults(serde_json::json!({"type": "section", "header": "Working", "fold": {"open": true}, "blocks": note})),
            vec![Fault::Unnamed { kind: "section".into() }]
        );
        assert_eq!(
            faults(serde_json::json!({"type": "section", "id": "w", "fold": {"open": true}, "blocks": note})),
            vec![Fault::Shape {
                kind: "section".into(),
                why: "fold is set on a section with no header to tap".into()
            }]
        );
        assert_eq!(faults(serde_json::json!({"type": "section", "blocks": note})), vec![]);
    }
}

fn cards() -> Vec<Value> {
    let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../fixtures/screens/card-divider.json");
    let screen: Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    screen["blocks"].as_array().unwrap().clone()
}

fn rules(card: Value) -> usize {
    site::fragment(&Built::new(card), "/act")
        .matches("<hr class=\"b-card__divider\">")
        .count()
}

#[test]
fn a_card_with_divider_writes_one_line_between_its_header_and_its_blocks() {
    let lined = cards()[0].clone();
    let h = site::fragment(&Built::new(lined), "/act");
    let rule = h.find("<hr class=\"b-card__divider\">").expect(&h);
    assert!(h.find("b-card__subtitle").unwrap() < rule, "{h}");
    assert!(rule < h.find("data-id=\"lined-to\"").unwrap(), "{h}");
    assert_eq!(h.matches("b-card__divider").count(), 1, "{h}");
}

#[test]
fn a_card_without_divider_or_without_blocks_or_without_a_header_writes_no_line() {
    let [_, plain, bare] = <[Value; 3]>::try_from(cards()).unwrap();
    assert_eq!(rules(plain.clone()), 0);
    assert_eq!(rules(bare), 0);
    let mut headless = plain;
    headless["divider"] = Value::Bool(true);
    for k in ["title", "subtitle", "badge"] {
        headless.as_object_mut().unwrap().remove(k);
    }
    assert_eq!(rules(headless), 0);
}

fn job_card(buttons_at: Option<&str>) -> Value {
    let mut c = serde_json::json!({
        "type": "card",
        "id": "job",
        "title": "Current job",
        "subtitle": "Site A",
        "divider": true,
        "buttons": [
            {"type": "button", "id": "change", "label": "Change", "action": "job.change"}
        ],
        "blocks": [
            {"type": "row", "id": "job-site", "title": "Site", "value": "North Yard"}
        ]
    });
    if let Some(at) = buttons_at {
        c["buttons_at"] = Value::String(at.into());
    }
    c
}

#[test]
fn a_card_with_buttons_at_header_writes_its_actions_in_the_header_before_blocks_and_footer_by_default() {
    let head = site::fragment(&Built::new(job_card(Some("header"))), "/act");
    let ch = head.find("class=\"ch\"").expect(&head);
    let actions = head.find("bar b-card__actions").expect(&head);
    let sub = head.find("b-card__subtitle").expect(&head);
    let rule = head.find("<hr class=\"b-card__divider\">").expect(&head);
    let row = head.find("data-id=\"job-site\"").expect(&head);
    assert!(ch < actions && actions < sub && sub < rule && rule < row, "{head}");
    assert_eq!(head.matches("b-card__actions").count(), 1, "{head}");

    for at in [None, Some("footer"), Some("unknown")] {
        let foot = site::fragment(&Built::new(job_card(at)), "/act");
        let row = foot.find("data-id=\"job-site\"").expect(&foot);
        let actions = foot.find("bar b-card__actions").expect(&foot);
        assert!(row < actions, "buttons_at={at:?}: {foot}");
        assert_eq!(foot.matches("b-card__actions").count(), 1, "{foot}");
    }

    let headless_header = serde_json::json!({
        "type": "card",
        "id": "crew",
        "divider": true,
        "buttons_at": "header",
        "buttons": [
            {"type": "button", "id": "pick", "label": "Pick people", "action": "crew.pick"}
        ],
        "blocks": [
            {"type": "row", "id": "m1", "title": "Ann"}
        ]
    });
    let h = site::fragment(&Built::new(headless_header), "/act");
    let ch = h.find("class=\"ch\"").expect(&h);
    let actions = h.find("bar b-card__actions").expect(&h);
    let rule = h.find("<hr class=\"b-card__divider\">").expect(&h);
    let row = h.find("data-id=\"m1\"").expect(&h);
    assert!(ch < actions && actions < rule && rule < row, "{h}");
}

#[test]
fn a_card_with_buttons_at_header_orders_its_tree_children_before_blocks() {
    let child_ids = |buttons_at: Option<&str>| {
        let s = serde_json::json!({"type": "screen", "id": "s", "blocks": [job_card(buttons_at)]});
        let t = blocks::tree::expect(&Built::new(s), blocks::Block::KINDS, &std::collections::BTreeMap::new());
        t.children[0]
            .children
            .iter()
            .filter_map(|n| n.id.clone())
            .collect::<Vec<_>>()
    };
    assert_eq!(child_ids(Some("header")), vec!["change", "job-site"]);
    assert_eq!(child_ids(Some("footer")), vec!["job-site", "change"]);
    assert_eq!(child_ids(None), vec!["job-site", "change"]);
}

fn bars() -> Value {
    let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../fixtures/screens/row-bar.json");
    serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap()
}

fn case(id: &str) -> String {
    let screen = bars();
    let row = screen["blocks"][0]["blocks"]
        .as_array()
        .unwrap()
        .iter()
        .find(|r| r["id"] == id)
        .unwrap()
        .clone();
    site::fragment(&Built::new(row), "/act")
}

#[test]
fn a_row_bar_writes_a_clamped_progressbar_after_the_title_and_subtitle_inside_the_text_column_and_no_text() {
    let h = case("warn");
    let bar = "<span class=\"rpg warn\" role=\"progressbar\" aria-valuemin=\"0\" aria-valuemax=\"100\" aria-valuenow=\"28\" aria-label=\"Late progress\" aria-valuetext=\"28%, 2 of 7 merged\" style=\"--v:28\"><b></b></span></span>";
    let at = h.find(bar).expect(&h);
    assert!(h.find("b-row__subtitle").unwrap() < at, "{h}");
    assert!(at < h.find("rv b-row__value").unwrap(), "{h}");
    assert!(
        !h.contains("28%</") && !h.contains(">2 of 7 merged<"),
        "the bar draws no text: {h}"
    );
    assert!(case("over").contains("<span class=\"rpg working\" role=\"progressbar\" aria-valuemin=\"0\" aria-valuemax=\"100\" aria-valuenow=\"100\" aria-label=\"Over progress\" style=\"--v:100\"><b></b></span>"));
    assert!(case("idle").contains("<span class=\"rpg idle zero\" role=\"progressbar\""));
    assert!(case("bare").contains("<span class=\"rpg\" role=\"progressbar\""));
}

#[test]
fn a_row_without_bar_writes_no_progressbar() {
    let h = case("none");
    assert!(!h.contains("rpg") && !h.contains("progressbar"), "{h}");
}

#[test]
fn a_rows_tick_writes_a_named_checkbox_before_its_title_live_with_its_action_and_read_only_when_disabled_or_actionless()
{
    let row = |tick: Value| {
        site::fragment(
            &Built::new(
                serde_json::json!({"type": "row", "id": "doc", "title": "Technical", "tick": tick, "button": {"label": "Attach", "action": "attach"}}),
            ),
            "/act",
        )
    };
    let live = row(serde_json::json!({"checked": true, "action": "tick-doc"}));
    let lead = "<label class=\"rtk b-row__tick\"><input type=\"checkbox\" aria-label=\"Technical\" checked=\"\" data-action=\"tick-doc\"></label><span class=\"rm\"><span class=\"rt b-row__title";
    assert!(live.contains(lead), "{live}");
    assert!(live.contains("data-action=\"attach\""), "{live}");
    for tick in [
        serde_json::json!({"action": "tick-doc", "disabled": true}),
        serde_json::json!({}),
    ] {
        let off = row(tick);
        assert!(
            off.contains("<label class=\"rtk b-row__tick\"><input type=\"checkbox\" aria-label=\"Technical\" disabled=\"\"></label>"),
            "{off}"
        );
    }
}

#[test]
fn a_paired_row_writes_its_rail_and_two_independent_cell_rows_with_their_own_taps_badges_and_buttons() {
    let screen = Built::new(serde_json::json!({
        "type": "screen",
        "id": "history",
        "blocks": [{
            "type": "list",
            "id": "days",
            "rows": [{
                "type": "row",
                "id": "d-12",
                "title": "12 Thu",
                "rail": {"label": "12", "sub": "Thu"},
                "cells": [
                    {
                        "type": "row",
                        "id": "d-12-req",
                        "title": "Request",
                        "badge": {"text": "approved", "tone": "ok"},
                        "tap": {"action": "open-req"}
                    },
                    {
                        "type": "row",
                        "id": "d-12-rep",
                        "title": "Report",
                        "badge": {"text": "filed", "tone": "info"},
                        "button": {"label": "Review", "action": "review-rep"},
                        "tap": {"action": "open-rep"}
                    }
                ]
            }]
        }]
    }));
    assert_eq!(screen.check(&[]), vec![]);
    let h = site::fragment(&screen, "/act");
    assert!(h.contains("class=\"row paired as-surface b b-row\" data-block=\"row\" data-id=\"d-12\" role=\"group\" aria-label=\"12 Thu\""), "{h}");
    assert!(
        h.contains(
            "<span class=\"rrl b-row__rail\"><span class=\"rrn\">12</span><span class=\"rrs\">Thu</span></span>"
        ),
        "{h}"
    );
    assert!(h.contains("<div class=\"rcs b-row__cells\">"), "{h}");
    assert!(
        h.contains("data-id=\"d-12-req\" tabindex=\"0\" data-action=\"open-req\" role=\"button\""),
        "{h}"
    );
    assert!(
        h.contains("data-id=\"d-12-rep\" tabindex=\"0\" data-action=\"open-rep\" role=\"button\""),
        "{h}"
    );
    assert!(h.contains("data-action=\"review-rep\""), "{h}");
    assert!(h.contains("name=\"_block\" value=\"d-12-rep\""), "{h}");
    assert!(!h.contains("data-id=\"d-12-req\" class=\"row tap as-surface"), "{h}");
}

#[test]
fn apply_and_diff_update_a_cell_inside_a_paired_row() {
    let make = |req: &str, rep: &str| -> blocks::Block {
        serde_json::from_value(serde_json::json!({
            "type": "screen",
            "id": "s",
            "blocks": [{
                "type": "list",
                "id": "days",
                "rows": [{
                    "type": "row",
                    "id": "d-12",
                    "rail": {"label": "12", "sub": "Thu"},
                    "cells": [
                        {"type": "row", "id": "d-12-req", "title": "Request", "subtitle": req},
                        {"type": "row", "id": "d-12-rep", "title": "Report", "subtitle": rep}
                    ]
                }]
            }]
        }))
        .unwrap()
    };
    let mut screen = make("Pending", "Done");
    let next = make("Approved", "Reviewed");
    let ops = blocks::diff(&screen, &next);
    assert!(
        matches!(&ops[..], [blocks::Op::Merge { id, .. }] if id == "d-12"),
        "{ops:?}"
    );
    blocks::apply(&mut screen, &ops).unwrap();
    assert_eq!(screen, next);
    let json = serde_json::to_value(&screen).unwrap();
    assert_eq!(json["blocks"][0]["rows"][0]["cells"][0]["subtitle"], "Approved");
    assert_eq!(json["blocks"][0]["rows"][0]["cells"][1]["subtitle"], "Reviewed");
}

#[test]
fn a_rows_figure_swatch_draws_a_chip_named_by_its_token_and_value_or_its_hex() {
    let html = |sw: Value| {
        site::fragment(
            &Built::new(serde_json::json!({"type": "row", "id": "r", "title": "bg", "figure": {"swatch": sw}})),
            "/act",
        )
    };
    let token = html(serde_json::json!({"colour": "--bg", "value": "#161618"}));
    assert!(token.contains("<span class=\"rsw b-row__figure\" role=\"img\" aria-label=\"--bg, #161618\" title=\"--bg, #161618\" style=\"--sw:var(--bg)\"></span>"), "{token}");
    let hex = html(serde_json::json!({"colour": "#C0FFEE"}));
    assert!(hex.contains("<span class=\"rsw b-row__figure\" role=\"img\" aria-label=\"#C0FFEE\" title=\"#C0FFEE\" style=\"--sw:#c0ffee\"></span>"), "{hex}");
    let bad = html(serde_json::json!({"colour": "red;background:url(x)"}));
    assert!(!bad.contains("rsw"), "{bad}");
}

#[test]
fn a_swatch_that_is_neither_a_token_nor_a_hex_is_a_shape_fault() {
    let faults = |sw: Value| {
        let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [{"type": "row", "id": "r", "title": "t", "figure": {"swatch": sw}}]});
        serde_json::to_value(Built::new(screen).check(&[])).unwrap()
    };
    assert_eq!(
        faults(serde_json::json!({"colour": "--edge", "value": "#3a3a3a"})),
        serde_json::json!([])
    );
    assert_eq!(faults(serde_json::json!({"colour": "#3a3a3a"})), serde_json::json!([]));
    let why = "swatch `colour` \"red\" is neither a `--token` nor a `#hex`";
    assert_eq!(
        faults(serde_json::json!({"colour": "red"})),
        serde_json::json!([{"fault": "shape", "kind": "row", "why": why}])
    );
    let why = "swatch `value` must be the `#hex` of a token `colour`";
    assert_eq!(
        faults(serde_json::json!({"colour": "#3a3a3a", "value": "#3a3a3a"})),
        serde_json::json!([{"fault": "shape", "kind": "row", "why": why}])
    );
}
