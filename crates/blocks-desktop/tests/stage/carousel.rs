use blocks_desktop::{Event, Kit, Stage};
use egui::accesskit::{Node, Role, TreeUpdate};
use serde_json::{json, Value};

use crate::support::run::{fixture, key, sent, sized, Run};

fn wide() -> egui::Rect {
    egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(1024.0, 700.0))
}

fn is(r: &Run, role: Role, name: &str) -> bool {
    r.tree_nodes()
        .iter()
        .any(|n| n.role() == role && n.label() == Some(name))
}

fn role(r: &Run, name: &str) -> Role {
    r.node(name).role()
}

fn slides(n: usize) -> Value {
    let blocks: Vec<Value> = (1..=n)
        .map(|i| json!({"type": "text", "id": format!("s{i}"), "text": format!("Slide {i}")}))
        .collect();
    json!({"type": "carousel", "id": "c", "blocks": blocks})
}

#[test]
fn a_carousel_is_a_named_region_whose_buttons_and_arrow_keys_step_the_dots() {
    let mut r = sized(fixture("carousel.json"), Some(wide()));
    assert!(is(&r, Role::Region, "Regional deployments"));
    assert_eq!(role(&r, "Previous item"), Role::Button);
    assert!(r.node("Previous item").is_disabled());
    assert!(!r.node("Next item").is_disabled());
    assert_eq!(role(&r, "Item 1 of 4"), Role::Status);
    assert!(!r.has("1 / 4"));
    r.press("Next item");
    r.pass(vec![]);
    assert!(r.has("Item 2 of 4") && !r.node("Previous item").is_disabled());
    r.press("Previous item");
    r.pass(vec![]);
    assert!(r.has("Item 1 of 4"));
    assert!(is(&r, Role::ScrollView, "Regional deployments"));
    r.focus(Role::ScrollView, "Regional deployments");
    for (k, want) in [
        (egui::Key::End, "Item 4 of 4"),
        (egui::Key::ArrowLeft, "Item 3 of 4"),
        (egui::Key::Home, "Item 1 of 4"),
    ] {
        r.pass(vec![key(k, egui::Modifiers::NONE)]);
        r.pass(vec![]);
        assert!(r.has(want), "{k:?}: no {want}");
    }
}

#[test]
fn past_eight_slides_dots_become_a_counter_and_one_slide_draws_neither_nor_buttons() {
    let r = sized(slides(9), Some(wide()));
    assert!(r.has("1 / 9") && !r.has("Item 1 of 9"));
    assert!(is(&r, Role::Region, "c") && is(&r, Role::ScrollView, "c"));
    let r = sized(slides(1), Some(wide()));
    assert!(r.has("Slide 1") && !r.has("Item 1 of 1") && !r.has("1 / 1") && !r.has("Next item"));
}

#[test]
fn an_empty_carousel_says_its_empty_text_or_no_items() {
    assert!(sized(slides(0), Some(wide())).has("No items"));
    let mut v = slides(0);
    v["empty"] = json!("Nothing deployed");
    assert!(sized(v, Some(wide())).has("Nothing deployed"));
}

fn cited(open: bool) -> Value {
    let rows: Vec<Value> = (1..=12)
        .map(|i| {
            json!({"type": "row", "id": format!("r{i}"), "title": format!("Source title {i}"), "subtitle": "a.rs:1-9",
            "body": "snippet", "tap": {"url": format!("https://x.dev/{i}")}})
        })
        .collect();
    json!({"type": "screen", "id": "s", "blocks": [
        {"type": "text", "id": "t", "sources": "src", "parts": [{"part": "para", "spans": [
            {"text": "Claim"}, {"text": "[1]", "cite": 1}, {"text": " more"}, {"text": "[12]", "cite": 12}]}]},
        {"type": "text", "id": "loose", "parts": [{"part": "para", "spans": [{"text": "Plain"}, {"text": "[7]", "cite": 7}]}]},
        {"type": "section", "id": "strip", "header": "12 sources", "fold": {"open": open}, "blocks": [
            {"type": "list", "id": "src", "style": "sources", "rows": rows}]}
    ]})
}

fn small() -> egui::Rect {
    egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(800.0, 300.0))
}

struct Host {
    ctx: egui::Context,
    stage: Stage,
    tree: Option<TreeUpdate>,
    time: f64,
}

impl Host {
    fn new(v: Value) -> Self {
        let ctx = egui::Context::default();
        ctx.enable_accesskit();
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(v).unwrap()));
        let mut h = Self {
            ctx,
            stage,
            tree: None,
            time: 0.0,
        };
        h.pass(vec![]);
        h.pass(vec![]);
        h
    }

    fn pass(&mut self, events: Vec<egui::Event>) {
        self.time += 0.1;
        let input = egui::RawInput {
            events,
            time: Some(self.time),
            screen_rect: Some(small()),
            ..Default::default()
        };
        let stage = &mut self.stage;
        let mut out = self.ctx.run_ui(input, |ui| {
            egui::ScrollArea::vertical().show(ui, |ui| stage.show(ui, &Kit::default(), 0.0));
        });
        out.textures_delta.clear();
        self.tree = out.platform_output.accesskit_update;
    }

    fn node(&self, name: &str) -> &Node {
        let mut nodes = self.tree.as_ref().unwrap().nodes.iter().map(|(_, n)| n);
        nodes
            .rfind(|n| n.label() == Some(name))
            .unwrap_or_else(|| panic!("no {name}"))
    }

    fn press(&mut self, name: &str) {
        let b = self.node(name).bounds().unwrap();
        let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
        let pos = egui::pos2(mid(b.x0, b.x1), mid(b.y0, b.y1));
        let press = |pressed| egui::Event::PointerButton {
            pos,
            button: egui::PointerButton::Primary,
            pressed,
            modifiers: egui::Modifiers::NONE,
        };
        self.pass(vec![egui::Event::PointerMoved(pos), press(true)]);
        self.pass(vec![press(false)]);
        self.pass(vec![egui::Event::PointerGone]);
    }
}

#[test]
fn a_linked_cite_is_a_link_named_source_n_that_scrolls_its_entry_into_view_and_a_loose_one_is_a_note_ref() {
    let r = sized(cited(true), Some(small()));
    assert_eq!(role(&r, "Source 1"), Role::Link);
    assert_eq!(role(&r, "Source 7"), Role::DocNoteRef);
    assert_eq!(role(&r, "Source title 1"), Role::Link);
    let mut h = Host::new(cited(true));
    let y = |h: &Host| h.node("Source title 12").bounds().unwrap();
    assert!(y(&h).y0 > 300.0, "{:?}", y(&h));
    h.press("Source 12");
    for _ in 0..5 {
        h.pass(vec![]);
    }
    let at = y(&h);
    assert!(at.y0 >= 0.0 && at.y1 <= 300.0, "{at:?}");
}

#[test]
fn a_cite_whose_source_sits_in_a_shut_section_asks_the_app_to_open_it_once() {
    let mut r = sized(cited(false), Some(small()));
    assert!(!r.has("Source title 1"));
    let mut got = r.press("Source 1");
    got.extend(r.pass(vec![]));
    assert_eq!(sent(&got), [("strip".into(), "fold".into(), json!({"open": true}))]);
    let tap: Vec<Event> = r.press("Source 7");
    assert_eq!(tap.len(), 0);
}
