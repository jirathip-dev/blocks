use blocks_desktop::{Kit, Stage};
use egui::accesskit::{Action, ActionData, ActionRequest, Node, NodeId, TreeId, TreeUpdate};
use serde_json::{json, Value};

use crate::support::run::{fixture, key, sent};

struct Clock {
    ctx: egui::Context,
    stage: Stage,
    time: f64,
    tree: Option<TreeUpdate>,
}

impl Clock {
    fn new(v: Value) -> Self {
        let ctx = egui::Context::default();
        ctx.enable_accesskit();
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(v).unwrap()));
        let mut c = Self {
            ctx,
            stage,
            time: 0.0,
            tree: None,
        };
        c.pass(vec![]);
        c.pass(vec![]);
        c
    }

    fn pass(&mut self, events: Vec<egui::Event>) -> Vec<(String, String, Value)> {
        self.time += 0.016;
        let input = egui::RawInput {
            events,
            time: Some(self.time),
            ..Default::default()
        };
        let mut out = vec![];
        let stage = &mut self.stage;
        let mut o = self.ctx.run_ui(input, |ui| out = stage.show(ui, &Kit::default(), 0.0));
        o.textures_delta.clear();
        self.tree = o.platform_output.accesskit_update;
        sent(&out)
    }

    fn wait(&mut self, secs: f64) -> Vec<(String, String, Value)> {
        self.time += secs;
        self.pass(vec![])
    }

    fn find(&self, f: impl Fn(&Node) -> bool) -> Option<(NodeId, &Node)> {
        self.tree
            .as_ref()
            .unwrap()
            .nodes
            .iter()
            .find(|(_, n)| f(n))
            .map(|(id, n)| (*id, n))
    }

    fn has(&self, said: &str) -> bool {
        self.find(|n| n.value() == Some(said) || n.label() == Some(said))
            .is_some()
    }

    fn at(&self, label: &str) -> egui::Pos2 {
        let b = self
            .find(|n| n.label() == Some(label))
            .and_then(|(_, n)| n.bounds())
            .unwrap();
        let f = |v: f64| egui::emath::Numeric::from_f64(v);
        egui::pos2(f(f64::midpoint(b.x0, b.x1)), f(f64::midpoint(b.y0, b.y1)))
    }

    fn ask(&self, label: &str, action: Action, data: Option<ActionData>) -> egui::Event {
        let (target_node, _) = self.find(|n| n.label() == Some(label)).unwrap();
        egui::Event::AccessKitActionRequest(ActionRequest {
            action,
            target_tree: TreeId::ROOT,
            target_node,
            data,
        })
    }
}

fn press(pos: egui::Pos2, pressed: bool) -> egui::Event {
    egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    }
}

fn moved(card: &str, lane: &str) -> Vec<(String, String, Value)> {
    vec![(
        "board".into(),
        "move-card".into(),
        json!({"to": {"card": card, "lane": lane}}),
    )]
}

#[test]
fn a_board_draws_its_lanes_side_by_side_with_their_headers_counts_and_empty_line() {
    let c = Clock::new(fixture("section-board.json"));
    for said in [
        "Deals",
        "To do",
        "Doing",
        "Done",
        "2 cards",
        "1 card",
        "0 cards",
        "No cards",
        "Move Site survey",
    ] {
        assert!(c.has(said), "no {said}");
    }
    let hits = &c.stage.drawn().unwrap().hits;
    let [todo, doing, done] = ["todo", "doing", "done"].map(|id| hits[id].rect);
    assert!(todo[0] < doing[0] && doing[0] < done[0], "{todo:?} {doing:?} {done:?}");
    assert_eq!([todo[1], doing[1]], [done[1], done[1]]);
}

#[test]
fn dragging_a_cards_handle_over_another_lane_sends_one_move_card() {
    let mut c = Clock::new(fixture("section-board.json"));
    let grip = c.at("Move Quote for Siam Steel");
    let [x, y, w, _] = c.stage.drawn().unwrap().hits["done"].rect;
    let f = |v: f64| egui::emath::Numeric::from_f64(v);
    let over = egui::pos2(f(x + w / 2.0), f(y + 10.0));
    let mut out = c.pass(vec![egui::Event::PointerMoved(grip), press(grip, true)]);
    out.extend(c.pass(vec![egui::Event::PointerMoved(grip + egui::vec2(30.0, 0.0))]));
    out.extend(c.pass(vec![egui::Event::PointerMoved(over)]));
    out.extend(c.pass(vec![press(over, false)]));
    out.extend(c.pass(vec![egui::Event::PointerGone]));
    assert_eq!(out, moved("c1", "done"));
}

#[test]
fn a_focused_handles_arrow_key_and_its_named_step_send_the_move() {
    let mut c = Clock::new(fixture("section-board.json"));
    let label = "Move Site survey";
    c.pass(vec![c.ask(label, Action::Focus, None)]);
    let out = c.pass(vec![key(egui::Key::ArrowRight, egui::Modifiers::NONE)]);
    assert_eq!(out, moved("c3", "done"));
    let (_, node) = c.find(|n| n.label() == Some(label)).unwrap();
    let steps: Vec<_> = node
        .custom_actions()
        .iter()
        .map(|a| (a.id, a.description.clone()))
        .collect();
    let first = steps.iter().find(|s| s.1 == "Move to first stage").unwrap().0;
    let out = c.pass(vec![c.ask(
        label,
        Action::CustomAction,
        Some(ActionData::CustomAction(first)),
    )]);
    assert_eq!(out, moved("c3", "todo"));
}

#[test]
fn an_autosave_form_saves_once_after_the_edits_settle_and_a_conflict_stops_it() {
    let form = fixture("form-contact.json");
    let mut c = Clock::new(form.clone());
    assert!(c.has("Saved"));
    let [x, y, w, h] = c.stage.drawn().unwrap().hits["name"].field.unwrap();
    let f = |v: f64| egui::emath::Numeric::from_f64(v);
    let at = egui::pos2(f(x + w / 2.0), f(y + h / 2.0));
    let mut out = c.pass(vec![egui::Event::PointerMoved(at), press(at, true)]);
    out.extend(c.pass(vec![press(at, false)]));
    out.extend(c.pass(vec![egui::Event::Text("Ann".into())]));
    out.extend(c.pass(vec![]));
    assert!(c.has("Unsaved changes"));
    out.extend(c.wait(0.4));
    assert_eq!(out, [], "nothing before the wait is up");
    out.extend(c.wait(0.5));
    out.extend(c.wait(1.0));
    let want = (
        "contact".to_owned(),
        "save-contact".to_owned(),
        json!({"name": "Ann", "phone": "", "version": "v7"}),
    );
    assert_eq!(out, [want]);
    assert!(c.has("Saving…"));
    let mut refused = form;
    refused["autosave"]["state"] = json!("conflict");
    c.stage.set(Some(&serde_json::from_value(refused).unwrap()));
    c.pass(vec![]);
    assert!(c.has("Not saved: changed elsewhere, reload to see it"));
    let mut out = c.pass(vec![egui::Event::Text("e".into())]);
    out.extend(c.wait(2.0));
    out.extend(c.wait(2.0));
    assert_eq!(out, []);
    assert!(c.has("Not saved: changed elsewhere, reload to see it"));
}
