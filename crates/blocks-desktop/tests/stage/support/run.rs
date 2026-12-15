use std::path::Path;

use blocks_desktop::{Event, Kit, Stage};
use egui::accesskit::{Node, Rect, TreeUpdate};
use serde_json::Value;

pub(crate) struct Run {
    ctx: egui::Context,
    pub(crate) stage: Stage,
    tree: Option<TreeUpdate>,
    screen: Option<egui::Rect>,
    pub(crate) copied: Vec<String>,
}

pub(crate) fn fixture(name: &str) -> Value {
    let path = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../fixtures/blocks")
        .join(name);
    serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap()
}

pub(crate) fn run(v: Value) -> Run {
    sized(v, None)
}

pub(crate) fn sized(v: Value, screen: Option<egui::Rect>) -> Run {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(v).unwrap()));
    let mut r = Run {
        ctx,
        stage,
        tree: None,
        screen,
        copied: vec![],
    };
    r.pass(vec![]);
    r.pass(vec![]);
    r
}

pub(crate) fn key(key: egui::Key, modifiers: egui::Modifiers) -> egui::Event {
    egui::Event::Key {
        key,
        physical_key: None,
        pressed: true,
        repeat: false,
        modifiers,
    }
}

impl Run {
    pub(crate) fn pass(&mut self, events: Vec<egui::Event>) -> Vec<Event> {
        self.timed(events, None)
    }

    pub(crate) fn pass_at(&mut self, events: Vec<egui::Event>, time: f64) -> Vec<Event> {
        self.timed(events, Some(time))
    }

    fn timed(&mut self, events: Vec<egui::Event>, time: Option<f64>) -> Vec<Event> {
        let input = egui::RawInput {
            events,
            time,
            screen_rect: self.screen,
            ..Default::default()
        };
        let mut sent = vec![];
        let stage = &mut self.stage;
        let mut out = self.ctx.run_ui(input, |ui| sent = stage.show(ui, &Kit::default(), 0.0));
        out.textures_delta.clear();
        self.tree = out.platform_output.accesskit_update;
        for c in out.platform_output.commands {
            if let egui::OutputCommand::CopyText(t) = c {
                self.copied.push(t);
            }
        }
        sent
    }

    pub(crate) fn node(&self, name: &str) -> &Node {
        let said = |n: &&Node| n.value() == Some(name) || n.label() == Some(name);
        let found = self.tree.as_ref().unwrap().nodes.iter().map(|(_, n)| n).find(said);
        found.unwrap_or_else(|| panic!("no node {name}"))
    }

    pub(crate) fn text(&self, text: &str) -> Rect {
        let nodes = self.tree.as_ref().unwrap().nodes.iter().map(|(_, n)| n);
        let found = nodes.filter(|n| n.value() == Some(text)).find_map(Node::bounds);
        found.unwrap_or_else(|| panic!("no text {text}"))
    }

    pub(crate) fn tap(&self, id: &str) -> Rect {
        let [x, y, w, h] = self.stage.drawn().unwrap().hits[id].tap.unwrap();
        Rect::new(x, y, x + w, y + h)
    }

    pub(crate) fn has(&self, name: &str) -> bool {
        let said = |n: &&Node| n.value() == Some(name) || n.label() == Some(name);
        self.tree
            .as_ref()
            .unwrap()
            .nodes
            .iter()
            .map(|(_, n)| n)
            .any(|n| said(&n))
    }

    pub(crate) fn tree_nodes(&self) -> Vec<&Node> {
        self.tree.as_ref().unwrap().nodes.iter().map(|(_, n)| n).collect()
    }

    pub(crate) fn focus(&mut self, role: egui::accesskit::Role, name: &str) {
        let mut nodes = self.tree.as_ref().unwrap().nodes.iter();
        let (id, _) = nodes
            .find(|(_, n)| n.role() == role && n.label() == Some(name))
            .unwrap_or_else(|| panic!("no node {name}"));
        let request = egui::accesskit::ActionRequest {
            action: egui::accesskit::Action::Focus,
            target_tree: egui::accesskit::TreeId::ROOT,
            target_node: *id,
            data: None,
        };
        self.pass(vec![egui::Event::AccessKitActionRequest(request)]);
    }

    pub(crate) fn dialog(&self) -> Option<&str> {
        let nodes = self.tree.as_ref().unwrap().nodes.iter().map(|(_, n)| n);
        nodes
            .filter(|n| n.role() == egui::accesskit::Role::Dialog)
            .find_map(|n| n.label())
    }

    pub(crate) fn click(&mut self, at: Rect) -> Vec<Event> {
        let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
        let pos = egui::pos2(mid(at.x0, at.x1), mid(at.y0, at.y1));
        let press = |pressed| egui::Event::PointerButton {
            pos,
            button: egui::PointerButton::Primary,
            pressed,
            modifiers: egui::Modifiers::NONE,
        };
        let mut sent = self.pass(vec![egui::Event::PointerMoved(pos), press(true)]);
        sent.extend(self.pass(vec![press(false)]));
        sent.extend(self.pass(vec![egui::Event::PointerGone]));
        sent
    }

    pub(crate) fn press(&mut self, name: &str) -> Vec<Event> {
        let at = self
            .node(name)
            .bounds()
            .unwrap_or_else(|| panic!("{name} has no bounds"));
        self.click(at)
    }

    pub(crate) fn hit(&mut self, key: &str) -> Vec<Event> {
        let [x, y, w, h] = self.stage.drawn().unwrap().hits[key].tap.unwrap();
        self.click(Rect::new(x, y, x + w, y + h))
    }
}

pub(crate) fn sent(events: &[Event]) -> Vec<(String, String, Value)> {
    let one = |e: &Event| match e {
        Event::Act(a) => (
            a.block.clone().unwrap_or_default(),
            a.action.clone(),
            Value::Object(a.values.clone()),
        ),
        other => panic!("{other:?}"),
    };
    events.iter().map(one).collect()
}
