use std::path::Path;

use blocks_desktop::{Event, Kit, Stage};
use egui::accesskit::{Node, Rect, TreeUpdate};
use serde_json::{json, Value};

pub(crate) struct Run {
    ctx: egui::Context,
    stage: Stage,
    tree: Option<TreeUpdate>,
}

pub(crate) fn fixture(name: &str) -> Value {
    let path = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../fixtures/blocks")
        .join(name);
    serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap()
}

pub(crate) fn run(v: Value) -> Run {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(v).unwrap()));
    let mut r = Run { ctx, stage, tree: None };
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
        let input = egui::RawInput {
            events,
            ..Default::default()
        };
        let mut sent = vec![];
        let stage = &mut self.stage;
        let mut out = self.ctx.run_ui(input, |ui| sent = stage.show(ui, &Kit::default(), 0.0));
        out.textures_delta.clear();
        self.tree = out.platform_output.accesskit_update;
        sent
    }

    pub(crate) fn node(&self, name: &str) -> &Node {
        let said = |n: &&Node| n.value() == Some(name) || n.label() == Some(name);
        let found = self.tree.as_ref().unwrap().nodes.iter().map(|(_, n)| n).find(said);
        found.unwrap_or_else(|| panic!("no node {name}"))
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

#[test]
fn a_click_on_a_rows_cell_opens_the_rows_tap() {
    let mut r = run(fixture("table.json"));
    let events = r.press("Orchard Lane Clinic");
    assert_eq!(events, [Event::Open("/invoice/INV-0133".into())]);
}

#[test]
fn a_bulk_action_sends_the_ticked_rows() {
    let mut r = run(fixture("table.json"));
    assert_eq!(sent(&r.press("Select INV-0133")), Vec::<(String, String, Value)>::new());
    assert_eq!(sent(&r.press("Select INV-0136")), Vec::<(String, String, Value)>::new());
    let events = r.hit("void");
    let rows = json!({"rows": ["INV-0133", "INV-0136"]});
    assert_eq!(sent(&events), [("invoices".into(), "void".into(), rows)]);
}

#[test]
fn export_sends_the_format_shown_columns_sort_filter_and_ticked_rows() {
    let mut r = run(fixture("table.json"));
    r.press("Select INV-0133");
    let events = r.hit("export:excel");
    let want = json!({
        "format": "xlsx",
        "columns": ["inv", "client", "status", "due", "late", "amount"],
        "sort": {"by": "due", "dir": "asc"},
        "q": "",
        "rows": ["INV-0133"]
    });
    assert_eq!(sent(&events), [("invoices".into(), "export".into(), want)]);
}

#[test]
fn a_typed_cell_sends_the_edit_on_enter_and_a_bad_number_sends_nothing() {
    let mut r = run(fixture("table-grid.json"));
    r.press("40");
    let all = key(egui::Key::A, egui::Modifiers::COMMAND);
    r.pass(vec![all.clone(), egui::Event::Text("x".into())]);
    assert_eq!(
        sent(&r.pass(vec![key(egui::Key::Enter, egui::Modifiers::NONE)])),
        Vec::<(String, String, Value)>::new()
    );
    r.press("x");
    r.pass(vec![all, egui::Event::Text("1,250".into())]);
    let events = r.pass(vec![key(egui::Key::Enter, egui::Modifiers::NONE)]);
    let cell = json!({"cell": {"row": "p1", "column": "qty", "value": 1250}});
    assert_eq!(sent(&events), [("grid".into(), "set-cell".into(), cell)]);
}

#[test]
fn a_rows_move_down_sends_the_new_order_and_a_fixed_row_has_none() {
    let mut r = run(fixture("table-grid.json"));
    let events = r.hit("order:p1:down");
    let rows = json!({"rows": ["g-pipe", "p2", "p1", "g-valve", "v1", "v2", "g-lab", "l1", "l2"]});
    assert_eq!(sent(&events), [("grid".into(), "order".into(), rows)]);
    assert!(!r.stage.drawn().unwrap().hits.contains_key("order:l2:down"));
}

#[test]
fn load_more_sends_the_cursor() {
    let mut r = run(fixture("table-ot.json"));
    let events = r.hit("ot-more");
    let want = ("ot".into(), "ot-more".into(), json!({"cursor": "c:2397"}));
    assert_eq!(sent(&events), [want]);
}
