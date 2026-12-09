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
