use blocks_core::tree::Drawn as Way;
use blocks_desktop::{Event, Kit, Stage};
use egui::accesskit::{Action, ActionRequest, Node, NodeId, Role, TreeId, TreeUpdate};
use serde_json::{json, Value};

use crate::support::run::{key, sent};
use crate::support::{centre, click_at};

struct Pane {
    ctx: egui::Context,
    stage: Stage,
    tree: Option<TreeUpdate>,
    shapes: Vec<egui::Shape>,
}

fn flat(s: egui::Shape, all: &mut Vec<egui::Shape>) {
    match s {
        egui::Shape::Vec(v) => v.into_iter().for_each(|s| flat(s, all)),
        s => all.push(s),
    }
}

impl Pane {
    fn new(v: Value) -> Self {
        let ctx = egui::Context::default();
        ctx.enable_accesskit();
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(v).unwrap()));
        let mut p = Self {
            ctx,
            stage,
            tree: None,
            shapes: vec![],
        };
        p.pass(vec![]);
        p
    }

    fn pass(&mut self, events: Vec<egui::Event>) -> Vec<Event> {
        let input = egui::RawInput {
            events,
            ..Default::default()
        };
        let (stage, mut got) = (&mut self.stage, vec![]);
        let mut out = self.ctx.run_ui(input, |ui| got = stage.show(ui, &Kit::default(), 0.0));
        out.textures_delta.clear();
        self.tree = out.platform_output.accesskit_update;
        self.shapes.clear();
        out.shapes.into_iter().for_each(|c| flat(c.shape, &mut self.shapes));
        got
    }

    fn nodes(&self) -> Vec<(NodeId, &Node)> {
        self.tree
            .as_ref()
            .unwrap()
            .nodes
            .iter()
            .map(|(id, n)| (*id, n))
            .collect()
    }

    fn items(&self) -> Vec<(String, usize)> {
        let mut rows: Vec<&Node> = self
            .nodes()
            .into_iter()
            .map(|(_, n)| n)
            .filter(|n| n.role() == Role::TreeItem)
            .collect();
        rows.sort_by(|a, b| a.bounds().unwrap().y0.total_cmp(&b.bounds().unwrap().y0));
        let said = |n: &&Node| (n.label().unwrap_or_default().to_owned(), n.level().unwrap());
        rows.iter().map(said).collect()
    }

    fn says(&self, text: &str) -> bool {
        self.nodes().iter().any(|(_, n)| n.value() == Some(text))
    }

    fn click(&mut self, key: &str) -> Vec<(String, String, Value)> {
        let pos = centre(self.stage.drawn().unwrap().hits[key].tap.unwrap());
        let got = click_at(&self.ctx, &mut self.stage, pos);
        self.pass(vec![]);
        got.into_iter().map(|(b, a, v)| (b, a, Value::Object(v))).collect()
    }

    fn focus(&mut self, label: &str) {
        let found = self
            .nodes()
            .into_iter()
            .find(|(_, n)| n.role() == Role::TreeItem && n.label() == Some(label));
        let request = ActionRequest {
            action: Action::Focus,
            target_tree: TreeId::ROOT,
            target_node: found.unwrap().0,
            data: None,
        };
        self.pass(vec![egui::Event::AccessKitActionRequest(request)]);
    }

    fn guides(&self) -> usize {
        let upright = |s: &&egui::Shape| matches!(s, egui::Shape::LineSegment { points: [a, b], .. } if (a.x - b.x).abs() < f32::EPSILON);
        self.shapes.iter().filter(upright).count()
    }
}

fn files() -> Value {
    json!({"type": "tree", "id": "files", "title": "Files", "toggle": "toggle", "nodes": [
        {"id": "src", "label": "src", "expanded": true, "children": [
            {"id": "lib", "label": "lib.rs"},
            {"id": "kind", "label": "kind", "more": {"action": "load", "cursor": "k2"}}
        ]},
        {"id": "docs", "label": "docs", "children": [{"id": "readme", "label": "README.md"}]}
    ]})
}

fn toggled(id: &str, open: bool) -> (String, String, Value) {
    ("files".into(), "toggle".into(), json!({"id": id, "open": open}))
}

#[test]
fn a_tree_draws_its_open_rows_with_a_guide_per_ancestor_and_a_chevron_toggles_at_once_sending_id_and_open() {
    let mut p = Pane::new(files());
    let at = |l: &str, n: usize| (l.to_owned(), n);
    assert_eq!(p.items(), [at("src", 1), at("lib.rs", 2), at("kind", 2), at("docs", 1)]);
    assert_eq!(p.guides(), 2);
    assert_eq!(p.click("open:docs"), [toggled("docs", true)]);
    assert_eq!(p.items().len(), 5);
    assert!(p.items().contains(&at("README.md", 2)));
    assert_eq!(p.guides(), 3);
    assert_eq!(p.click("open:src"), [toggled("src", false)]);
    assert_eq!(p.items(), [at("src", 1), at("docs", 1), at("README.md", 2)]);
}

#[test]
fn opening_a_branch_with_only_more_loads_it_and_arrow_keys_move_open_and_close() {
    let mut p = Pane::new(files());
    let opened = p.click("open:kind");
    let load = ("files".into(), "load".into(), json!({"cursor": "k2", "parent": "kind"}));
    assert_eq!(opened, [toggled("kind", true), load.clone()]);
    assert!(p.items().iter().any(|(l, n)| l == "Load more…" && *n == 3));
    assert_eq!(p.click("more:kind"), [load]);
    p.focus("docs");
    let right = p.pass(vec![key(egui::Key::ArrowRight, egui::Modifiers::NONE)]);
    assert_eq!(sent(&right), [toggled("docs", true)]);
    p.pass(vec![]);
    let left = p.pass(vec![key(egui::Key::ArrowLeft, egui::Modifiers::NONE)]);
    assert_eq!(sent(&left), [toggled("docs", false)]);
}

#[test]
fn a_tree_filter_keeps_the_ancestors_of_a_match_and_shows_its_empty_text_when_none_is_left() {
    let mut v = files();
    v["search"] = json!({"placeholder": "Filter", "value": "read"});
    v["empty"] = json!("No file matches");
    let p = Pane::new(v.clone());
    let labels: Vec<String> = p.items().into_iter().map(|(l, _)| l).collect();
    assert_eq!(labels, ["docs", "README.md"]);
    v["search"]["value"] = json!("nothing-here");
    let p = Pane::new(v);
    assert!(p.items().is_empty() && p.says("No file matches"));
}

fn activity() -> Value {
    json!({"type": "list", "id": "activity", "style": "feed", "more": {"action": "earlier", "cursor": "e2"}, "rows": [
        {"type": "row", "id": "e1", "title": "Check failed", "tone": "bad", "open": true, "detail_label": "Show the run",
            "detail": [{"type": "text", "id": "run", "text": "412 tests"}]},
        {"type": "row", "id": "e2", "title": "Baseline recorded", "tone": "info",
            "detail": [{"type": "text", "id": "note", "text": "Median 41 ms"}]}
    ]})
}

#[test]
fn a_feed_list_draws_each_row_as_a_group_with_an_open_detail_s_blocks_and_none_of_a_shut_one_and_its_disclosure_flips_them(
) {
    let mut p = Pane::new(activity());
    let drawn = p.stage.drawn().unwrap().clone();
    let said = |n: &blocks_core::tree::Node| {
        (
            n.kind.clone(),
            n.id.clone().unwrap(),
            n.role.clone(),
            n.name.clone(),
            n.drawn,
        )
    };
    let rows: Vec<_> = drawn.tree.children.iter().map(said).collect();
    let row = |id: &str, name: &str| {
        (
            "row".to_owned(),
            id.to_owned(),
            "group".to_owned(),
            name.to_owned(),
            Way::Native,
        )
    };
    assert_eq!(rows, [row("e1", "Check failed"), row("e2", "Baseline recorded")]);
    let kids: Vec<_> = drawn
        .tree
        .children
        .iter()
        .map(|r| {
            r.children
                .iter()
                .map(|c| (c.id.clone().unwrap(), c.drawn))
                .collect::<Vec<_>>()
        })
        .collect();
    assert_eq!(kids, [vec![("run".to_owned(), Way::Native)], vec![]]);
    let group = |name: &str| {
        p.nodes()
            .iter()
            .any(|(_, n)| n.role() == Role::Group && n.label() == Some(name))
    };
    assert!(group("Check failed") && group("Baseline recorded"));
    assert!(drawn.blocks.contains(&"run".to_owned()) && !drawn.blocks.contains(&"note".to_owned()));
    assert!(p.says("412 tests") && !p.says("Median 41 ms"));
    assert_eq!(p.click("detail:e2"), vec![]);
    assert!(p.says("Median 41 ms"));
    p.click("detail:e1");
    assert!(!p.says("412 tests"));
    let run = &p.stage.drawn().unwrap().tree.children[0].children[0];
    assert_eq!((run.drawn, run.rect), (Way::Hidden, None));
    let earlier = ("activity".into(), "earlier".into(), json!({"cursor": "e2"}));
    assert_eq!(p.click("more"), [earlier]);
}
