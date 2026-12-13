use blocks_desktop::{Event, Kit, Stage};
use egui::epaint::{ClippedShape, Shape};
use egui::{pos2, vec2, Key, Modifiers, MouseWheelSource, MouseWheelUnit, Rect, TouchPhase};
use serde_json::{json, Value};

use crate::support::run::{fixture, key, sent, sized};

const PHONE: Rect = Rect::from_min_max(pos2(0.0, 0.0), pos2(390.0, 844.0));

struct Clocked {
    ctx: egui::Context,
    stage: Stage,
    time: f64,
}

impl Clocked {
    fn new(v: Value) -> Self {
        let ctx = egui::Context::default();
        ctx.enable_accesskit();
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(v).unwrap()));
        Self { ctx, stage, time: 0.0 }
    }

    fn pass(&mut self, after: f64, events: Vec<egui::Event>) -> (Vec<Event>, Vec<ClippedShape>) {
        self.time += after;
        let input = egui::RawInput {
            events,
            screen_rect: Some(PHONE),
            time: Some(self.time),
            ..Default::default()
        };
        let (mut sent, stage) = (vec![], &mut self.stage);
        let mut out = self.ctx.run_ui(input, |ui| sent = stage.show(ui, &Kit::default(), 0.0));
        out.textures_delta.clear();
        (sent, out.shapes)
    }

    fn pill(&mut self, after: f64, events: Vec<egui::Event>) -> f32 {
        let (_, shapes) = self.pass(after, events);
        let mut most = 0.0_f32;
        for s in &shapes {
            seen(&s.shape, "Dock talk", &mut most);
        }
        most
    }
}

fn seen(s: &Shape, title: &str, most: &mut f32) {
    match s {
        Shape::Vec(v) => v.iter().for_each(|s| seen(s, title, most)),
        Shape::Text(t) if t.galley.text() == title => *most = most.max(t.opacity_factor),
        _ => {}
    }
}

fn wheel(dy: f32) -> Vec<egui::Event> {
    vec![
        egui::Event::PointerMoved(pos2(195.0, 500.0)),
        egui::Event::MouseWheel {
            unit: MouseWheelUnit::Point,
            delta: vec2(0.0, dy),
            phase: TouchPhase::Move,
            source: MouseWheelSource::Unknown,
            modifiers: Modifiers::NONE,
        },
    ]
}

fn long_chat() -> Value {
    let mut v = fixture("screen-chat.json");
    v["title"] = "Dock talk".into();
    let say = |i: usize| {
        json!({"type": "message", "id": format!("m{i}"), "role": "agent", "name": "Pip",
            "blocks": [{"type": "text", "id": format!("t{i}"), "text": format!("Stop {i} is loaded and ready to go.")}]})
    };
    v["blocks"] = (0..40).map(say).collect();
    v
}

#[test]
fn the_floating_header_draws_round_back_and_call_buttons_that_post_their_actions() {
    let mut run = sized(fixture("screen-chat.json"), Some(PHONE));
    for name in ["Chats", "Call"] {
        let b = run.node(name).bounds().unwrap();
        assert!(b.width() >= 44.0 && b.height() >= 44.0, "{name}: {b:?}");
    }
    assert_eq!(
        sent(&run.press("Chats")),
        [(String::new(), "back".to_owned(), json!({}))]
    );
    assert_eq!(
        sent(&run.press("Call")),
        [(String::new(), "call".to_owned(), json!({}))]
    );
}

#[test]
fn the_title_pill_hides_while_the_blocks_scroll_and_returns_once_they_rest() {
    let mut c = Clocked::new(long_chat());
    c.pass(0.0, vec![]);
    assert!(c.pill(0.02, vec![]) > 0.9, "shown at rest");
    for _ in 0..4 {
        c.pill(0.02, wheel(-120.0));
    }
    for _ in 0..6 {
        c.pill(0.02, vec![]);
    }
    assert!(c.pill(0.02, wheel(-120.0)) < 0.1, "hidden while scrolling");
    for _ in 0..30 {
        c.pill(0.05, vec![]);
    }
    assert!(c.pill(0.05, vec![]) > 0.9, "back once the scroll rests");
}

#[test]
fn command_f_opens_the_search_and_typing_posts_its_action_with_q() {
    let mut c = Clocked::new(fixture("screen-inbox.json"));
    c.pass(0.0, vec![]);
    c.pass(0.02, vec![key(Key::F, Modifiers::COMMAND)]);
    c.pass(0.02, vec![]);
    let (out, _) = c.pass(0.02, vec![egui::Event::Text("ship".into())]);
    assert_eq!(sent(&out), [(String::new(), "find".to_owned(), json!({"q": "ship"}))]);
}

#[test]
fn a_query_draws_the_results_in_place_of_the_blocks() {
    let run = sized(fixture("screen-inbox-found.json"), Some(PHONE));
    assert!(run.has("Shipping desk") && run.has("Fine by me. Ship it."));
    assert!(
        !run.has("Van 7 is back from the depot."),
        "the blocks give way to the results"
    );
}

#[test]
fn a_query_with_no_results_draws_one_line_saying_so() {
    let v = fixture("screen-inbox-none.json");
    let q = v["search"]["value"].as_str().unwrap().to_owned();
    let run = sized(v, Some(PHONE));
    assert!(run.has(&format!("No chats or messages match \u{201c}{q}\u{201d}.")));
    assert!(!run.has("Thanks both."), "the blocks give way to the line");
}
