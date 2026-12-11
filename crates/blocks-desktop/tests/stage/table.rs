use crate::support::run::{fixture, key, run, sent};
use blocks_desktop::Event;
use serde_json::{json, Value};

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

#[test]
fn a_check_cells_tick_box_sends_the_opposite_tick_as_a_cell_edit() {
    let mut r = run(fixture("table-requirements.json"));
    let events = r.press("Welder ×2, Medical check");
    let cell = json!({"cell": {"row": "med", "column": "welder", "value": true}});
    assert_eq!(sent(&events), [("requirements".into(), "set-need".into(), cell)]);
    let events = r.press("Rigger ×1, Medical check");
    let cell = json!({"cell": {"row": "med", "column": "rigger", "value": false}});
    assert_eq!(sent(&events), [("requirements".into(), "set-need".into(), cell)]);
}

#[test]
fn a_pick_cell_draws_its_options_label_and_a_picked_option_sends_its_value_as_a_cell_edit() {
    let mut drawn = fixture("table-lines.json");
    drawn.as_object_mut().unwrap().remove("edit");
    let r = run(drawn);
    for label in ["piece", "metre", "US dollar", "Thai baht", "Euro"] {
        r.node(label);
    }
    let mut r = run(fixture("table-lines.json"));
    assert_eq!(
        sent(&r.press("Currency, Gate valve 3in")),
        Vec::<(String, String, Value)>::new()
    );
    let events = r.press(" Euro");
    let cell = json!({"cell": {"row": "valve", "column": "ccy", "value": "EUR"}});
    assert_eq!(sent(&events), [("lines".into(), "set-line".into(), cell)]);
}

fn painted(v: Value) -> Vec<egui::Shape> {
    fn flat(s: egui::Shape, all: &mut Vec<egui::Shape>) {
        match s {
            egui::Shape::Vec(v) => v.into_iter().for_each(|s| flat(s, all)),
            s => all.push(s),
        }
    }
    let ctx = egui::Context::default();
    let mut stage = blocks_desktop::Stage::default();
    stage.set(Some(&serde_json::from_value(v).unwrap()));
    let mut all = vec![];
    for _ in 0..2 {
        let mut out = ctx.run_ui(egui::RawInput::default(), |ui| {
            stage.show(ui, &blocks_desktop::Kit::default(), 0.0);
        });
        out.textures_delta.clear();
        all.clear();
        out.shapes.into_iter().for_each(|c| flat(c.shape, &mut all));
    }
    all
}

fn text<'a>(shapes: &'a [egui::Shape], said: &str) -> &'a egui::epaint::TextShape {
    shapes
        .iter()
        .find_map(|s| match s {
            egui::Shape::Text(t) if t.galley.text() == said => Some(t),
            _ => None,
        })
        .unwrap_or_else(|| {
            let all: Vec<_> = shapes
                .iter()
                .filter_map(|s| match s {
                    egui::Shape::Text(t) => Some(t.galley.text()),
                    _ => None,
                })
                .collect();
            panic!("no text {said} in {all:?}")
        })
}

fn fills(shapes: &[egui::Shape], y: f32) -> Vec<(egui::Rect, egui::Color32)> {
    shapes
        .iter()
        .filter_map(|s| match s {
            egui::Shape::Rect(r) if r.fill.a() > 0 && r.rect.y_range().contains(y) => Some((r.rect, r.fill)),
            _ => None,
        })
        .collect()
}

#[test]
fn a_folded_group_hides_its_items_and_its_toggle_sends_fold_with_the_row_and_the_flipped_state() {
    let mut r = run(fixture("table-grid.json"));
    assert!(r.has("Steel pipe 2in, sch 40"));
    assert!(!r.has("Gate valve 3in") && !r.has("Ball valve 2in"));
    assert!(r.has("Valves  2"));
    assert_eq!(r.node("Collapse Pipework").is_expanded(), Some(true));
    assert_eq!(r.node("Expand Valves").is_expanded(), Some(false));
    assert!(!r.has("Expand Labour") && !r.has("Collapse Labour"));
    let events = r.press("Expand Valves");
    let want = json!({"row": "g-valve", "open": true});
    assert_eq!(sent(&events), [("grid".into(), "fold".into(), want)]);
    let events = r.press("Collapse Pipework");
    let want = json!({"row": "g-pipe", "open": false});
    assert_eq!(sent(&events), [("grid".into(), "fold".into(), want)]);
}

#[test]
fn a_group_rows_own_cell_replaces_its_subtotal_and_an_editable_one_sends_the_groups_cell_edit() {
    let mut grid = fixture("table-grid.json");
    let shapes = painted(grid.clone());
    let said: Vec<String> = shapes
        .iter()
        .filter_map(|s| match s {
            egui::Shape::Text(t) => Some(t.galley.text().to_owned()),
            _ => None,
        })
        .collect();
    assert!(said.iter().any(|s| s.contains("26,500")), "{said:?}");
    assert!(!said.iter().any(|s| s.contains("24,100")), "{said:?}");
    grid["rows"][0]["cells"].as_object_mut().unwrap().remove("final");
    let said = painted(grid);
    assert!(said
        .iter()
        .any(|s| matches!(s, egui::Shape::Text(t) if t.galley.text().contains("24,100"))));
    let mut r = run(fixture("table-grid.json"));
    r.press("20");
    let all = key(egui::Key::A, egui::Modifiers::COMMAND);
    r.pass(vec![all, egui::Event::Text("21".into())]);
    let events = r.pass(vec![key(egui::Key::Enter, egui::Modifiers::NONE)]);
    let cell = json!({"cell": {"row": "g-pipe", "column": "margin", "value": 21}});
    assert_eq!(sent(&events), [("grid".into(), "set-cell".into(), cell)]);
}

#[test]
fn an_estimated_cell_is_italic_in_another_ink_and_a_toned_row_is_tinted_with_a_leading_bar() {
    let shapes = painted(fixture("table-costs.json"));
    let guess = text(&shapes, "402,000.00");
    let plain = text(&shapes, "98,500.00");
    let (g, p) = (
        &guess.galley.job.sections[0].format,
        &plain.galley.job.sections[0].format,
    );
    assert!(g.italics && !p.italics);
    assert_ne!(g.color, p.color);
    let toned = fills(&shapes, text(&shapes, "200 · Structure").pos.y + 2.0);
    let plain = fills(&shapes, text(&shapes, "100 · Site prep").pos.y + 2.0);
    let wash = toned
        .iter()
        .any(|(r, c)| r.width() > 200.0 && r.width() < 1000.0 && plain.iter().all(|(_, p)| p != c));
    let edge = toned.iter().any(|(r, c)| r.width() < 6.0 && c != &p.color);
    assert!(wash && edge, "{toned:?} {plain:?}");
    assert!(plain.iter().all(|(r, _)| r.width() >= 6.0), "{plain:?}");
}

#[test]
fn hide_drops_the_row_count_and_the_columns_menu_from_the_bar() {
    let mut costs = fixture("table-costs.json");
    let r = run(costs.clone());
    assert!(!r.has("4 rows") && !r.has("columns"));
    assert!(r.has("Cost by code"));
    costs.as_object_mut().unwrap().remove("hide");
    let r = run(costs);
    assert!(r.has("4 rows") && r.has("columns"));
}
