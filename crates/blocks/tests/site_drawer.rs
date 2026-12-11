use blocks::site;
use blocks::{Block, Built, Fault, Section, SectionEdge, SectionSide};
use serde_json::{json, Value};

fn screen(blocks: &Value) -> Value {
    json!({"type": "screen", "id": "s", "title": "Costing", "blocks": blocks})
}

fn side(id: &str, side: &Value, more: &Value) -> Value {
    let mut s = json!({"type": "section", "id": id, "header": id, "side": side, "blocks": [{"type": "text", "id": format!("{id}-t"), "markdown": "x"}]});
    s.as_object_mut().unwrap().extend(more.as_object().unwrap().clone());
    s
}

fn main_block() -> Value {
    json!({"type": "text", "id": "main", "markdown": "main"})
}

#[test]
fn side_reads_true_start_and_end_and_writes_each_back_as_it_came() {
    for (v, want) in [
        (json!(true), SectionSide::Flag(true)),
        (json!("start"), SectionSide::Edge(SectionEdge::Start)),
        (json!("end"), SectionSide::Edge(SectionEdge::End)),
    ] {
        let b: Block = serde_json::from_value(side("a", &v, &json!({}))).unwrap();
        let Block::Section(s) = &b else { panic!("{b:?}") };
        assert_eq!(s.side, Some(want));
        assert_eq!(serde_json::to_value(&b).unwrap()["side"], v);
    }
    let built = Section::new(vec![]).side(SectionEdge::Start);
    assert_eq!(serde_json::to_value(built).unwrap()["side"], "start");
}

#[test]
fn a_start_side_draws_before_the_main_column_and_an_end_side_after_it() {
    let page = site::fragment(
        &Built::new(screen(&json!([
            side("list", &json!("start"), &json!({})),
            main_block(),
            side("info", &json!(true), &json!({}))
        ]))),
        "/act",
    );
    let at = |s: &str| page.find(s).unwrap_or_else(|| panic!("{s} in {page}"));
    assert!(
        at("<aside class=\"scr-side start\"") < at("class=\"scr-main\""),
        "{page}"
    );
    assert!(at("class=\"scr-main\"") < at("<aside class=\"scr-side\""), "{page}");
    assert!(!page.contains("popover"), "{page}");
}

#[test]
fn a_column_whose_every_section_is_shut_is_a_rail_and_one_open_section_keeps_it_wide() {
    let shut = json!({"fold": {"open": false}});
    let rail = site::fragment(
        &Built::new(screen(&json!([side("list", &json!("start"), &shut), main_block()]))),
        "/act",
    );
    assert!(rail.contains("<aside class=\"scr-side start rail\""), "{rail}");
    let open = json!({"fold": {"open": true}});
    let wide = site::fragment(
        &Built::new(screen(&json!([
            side("a", &json!("start"), &shut),
            side("b", &json!("start"), &open),
            main_block()
        ]))),
        "/act",
    );
    assert!(wide.contains("<aside class=\"scr-side start\""), "{wide}");
}

#[test]
fn a_drawer_label_makes_its_column_a_popover_opened_by_a_button_with_that_label() {
    let page = site::fragment(
        &Built::new(screen(&json!([
            side("list", &json!("start"), &json!({"drawer": "☰ 3 projects"})),
            main_block()
        ]))),
        "/act",
    );
    assert!(
        page.contains("<button class=\"scr-open\" type=\"button\" popovertarget=\"scr-s-start\" aria-haspopup=\"dialog\">☰ 3 projects</button>"),
        "{page}"
    );
    assert!(page.contains("id=\"scr-s-start\" popover=\"\""), "{page}");
}

#[test]
fn a_drawer_nav_draws_no_tab_bar_and_its_screen_bar_opens_its_panel() {
    let nav = |phone: Option<&str>| {
        let mut n = json!({"type": "nav", "id": "n", "label": "main", "groups": [{"links": [{"label": "Inbox", "href": "#inbox"}]}]});
        if let Some(p) = phone {
            n["phone"] = json!(p);
        }
        site::fragment(&Built::new(screen(&json!([n, main_block()]))), "/act")
    };
    let drawer = nav(Some("drawer"));
    assert!(!drawer.contains("sdtb"), "{drawer}");
    assert!(drawer.contains("data-phone=\"drawer\""), "{drawer}");
    assert!(
        drawer.contains("<div class=\"sdp\" id=\"sd-n\" popover=\"\">"),
        "{drawer}"
    );
    let tabh = drawer.find("class=\"tabh\"").unwrap();
    let ham = drawer
        .find("<button class=\"sdo\" type=\"button\" popovertarget=\"sd-n\" aria-label=\"main\"")
        .unwrap();
    assert!(tabh < ham, "{drawer}");
    for tabs in [nav(None), nav(Some("tabs"))] {
        assert!(
            tabs.contains("sdtb") && !tabs.contains("sdo") && !tabs.contains("popover"),
            "{tabs}"
        );
    }
}

#[test]
fn a_drawer_on_a_section_that_is_no_side_section_and_a_phone_on_a_bar_are_shape_faults() {
    let faults = |v: Value| Built::new(screen(&json!([v, main_block()]))).check(&[]);
    let drawer = json!({"type": "section", "id": "a", "header": "A", "drawer": "Open", "blocks": []});
    assert_eq!(
        faults(drawer),
        vec![Fault::Shape {
            kind: "section".into(),
            why: "drawer is set on a section that is not a side section".into()
        }]
    );
    let bar = json!({"type": "nav", "id": "n", "label": "site", "variant": "bar", "phone": "drawer", "groups": [{"links": [{"label": "Docs", "href": "/docs"}]}]});
    assert_eq!(
        faults(bar),
        vec![Fault::Shape {
            kind: "nav".into(),
            why: "a bar with `phone`".into()
        }]
    );
}
