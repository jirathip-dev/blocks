#[path = "filter.rs"]
mod filter;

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
        "facets": {},
        "filters": [],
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

fn budget() -> crate::support::run::Run {
    let wide = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(1440.0, 900.0));
    crate::support::run::sized(fixture("table-budget.json"), Some(wide))
}

#[test]
fn header_bands_name_their_quarters() {
    let r = budget();
    assert!(["Q1", "Q2", "Q3", "Q4"].iter().all(|q| r.has(q)));
}

#[test]
fn a_facet_keeps_the_rows_with_a_ticked_value_and_the_filter_narrows_them_further() {
    let mut r = budget();
    r.press("+ Add filter");
    r.press("Filter by Department");
    r.press("Engineering (2)");
    r.press("Apply");
    assert!(r.has("Cloud hosting") && r.has("Laptops") && !r.has("Office rent"));
    assert!(r.has("2 of 6 rows"));
    r.press("Filter Budget 2027");
    r.pass(vec![egui::Event::Text("lap".into())]);
    r.pass(vec![]);
    assert!(r.has("Laptops") && !r.has("Cloud hosting"));
}

#[test]
fn at_1440_a_pinned_column_stays_put_while_the_middle_scrolls_sideways() {
    let mut v = fixture("table-budget.json");
    for c in v["columns"]
        .as_array_mut()
        .unwrap()
        .iter_mut()
        .filter(|c| c.get("pin").is_none())
    {
        c["label"] = json!(format!("{} spent against plan", c["label"].as_str().unwrap()));
    }
    let wide = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(1440.0, 900.0));
    let mut r = crate::support::run::sized(v, Some(wide));
    let x = |r: &crate::support::run::Run, name: &str| r.node(name).bounds().unwrap().x0;
    let (line, jan, year) = (x(&r, "Office rent"), x(&r, "85,000.00"), x(&r, "1,020,066.00"));
    scroll_x(&mut r, egui::pos2(720.0, 200.0), -400.0);
    assert!((x(&r, "Office rent") - line).abs() < 0.5);
    assert!((x(&r, "1,020,066.00") - year).abs() < 0.5);
    assert!(
        jan - x(&r, "85,000.00") > 100.0,
        "Jan moved {}",
        jan - x(&r, "85,000.00")
    );
    assert!(year > 1200.0, "the year column sits at the right edge: {year}");
}

#[test]
fn a_column_layout_set_before_a_remount_comes_back_after_it() {
    let mut r = budget();
    r.press("columns");
    r.press("Show Department");
    r.press("Move Status earlier");
    r.press("columns · 1 hidden");
    assert!(!r.has("Department"));
    let moved =
        json!({"type": "section", "id": "elsewhere", "header": "Elsewhere", "blocks": [fixture("table-budget.json")]});
    r.stage.set(Some(&serde_json::from_value(moved).unwrap()));
    r.pass(vec![]);
    r.pass(vec![]);
    assert!(r.has("Status") && !r.has("Department"));
    let x = |name: &str| r.node(name).bounds().unwrap().x0;
    assert!(x("Status") < x("85,000.00"));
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

fn scroll_x(r: &mut crate::support::run::Run, over: egui::Pos2, dx: f32) {
    let wheel = egui::Event::MouseWheel {
        unit: egui::MouseWheelUnit::Point,
        delta: egui::vec2(dx, 0.0),
        phase: egui::TouchPhase::Move,
        source: egui::MouseWheelSource::Unknown,
        modifiers: egui::Modifiers::NONE,
    };
    r.pass(vec![egui::Event::PointerMoved(over), wheel]);
    for _ in 0..30 {
        r.pass(vec![egui::Event::PointerMoved(over)]);
    }
}

#[test]
fn at_390_a_phone_grid_table_pins_its_first_column_while_the_rest_scrolls_sideways() {
    let phone = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(390.0, 844.0));
    let mut r = crate::support::run::sized(fixture("table-matrix.json"), Some(phone));
    assert!(r.has("~26.65"));
    let x = |r: &crate::support::run::Run, name: &str| r.node(name).bounds().unwrap().x0;
    let (wb, f90) = (x(&r, "24"), x(&r, "26.8"));
    let over = egui::pos2(260.0, 100.0);
    scroll_x(&mut r, over, -200.0);
    assert!((x(&r, "24") - wb).abs() < 0.5, "first column moved");
    assert!(f90 - x(&r, "26.8") > 20.0, "body moved {}", f90 - x(&r, "26.8"));
    let mut plain = fixture("table-matrix.json");
    plain.as_object_mut().unwrap().remove("phone");
    let mut p = crate::support::run::sized(plain, Some(phone));
    let wb2 = x(&p, "24");
    scroll_x(&mut p, over, -200.0);
    assert!(wb2 - x(&p, "24") > 20.0, "unpinned first column stayed put");
}

#[test]
fn density_switcher_adjusts_row_pitch_and_hide_density_suppresses_it() {
    let mut r = run(fixture("table.json"));
    assert!(r.has("density"));
    let pitch = |r: &crate::support::run::Run| {
        let y0 = r.node("Orchard Lane Clinic").bounds().unwrap().y0;
        let y1 = r.node("Bluepeak Logistics").bounds().unwrap().y0;
        (y1 - y0).abs()
    };
    let def = pitch(&r);
    r.press("density");
    r.press("compact");
    assert!(r.has("density · compact"));
    let compact = pitch(&r);
    assert!(compact < def, "compact {compact} not tighter than default {def}");
    r.press("density · compact");
    r.press("comfortable");
    assert!(r.has("density · comfortable"));
    let comfy = pitch(&r);
    assert!(comfy > def, "comfortable {comfy} not roomier than default {def}");
    let mut hidden = fixture("table.json");
    hidden["hide"] = json!(["density"]);
    let r = run(hidden);
    assert!(!r.has("density"));
}

#[test]
fn column_resize_handle_resizes_via_keyboard_and_resets_from_columns_menu() {
    let mut r = budget();
    let line_x = |r: &crate::support::run::Run| r.node("Department").bounds().unwrap().x0;
    let before = line_x(&r);
    r.press("Resize Line column");
    r.pass(vec![key(egui::Key::ArrowRight, egui::Modifiers::SHIFT)]);
    r.pass(vec![key(egui::Key::ArrowRight, egui::Modifiers::SHIFT)]);
    let after = line_x(&r);
    assert!(
        after > before + 20.0,
        "expected Department to shift right: {before} -> {after}"
    );
    r.press("columns");
    assert!(r.has("reset widths"));
    r.press("reset widths");
    let reset = line_x(&r);
    assert!(
        (reset - before).abs() < 2.0,
        "expected width reset: {before} vs {reset}"
    );
}

fn long_budget() -> Value {
    let mut v = fixture("table-budget.json");
    for c in v["columns"]
        .as_array_mut()
        .unwrap()
        .iter_mut()
        .filter(|c| c.get("pin").is_none())
    {
        c["label"] = json!(format!("{} spent against plan", c["label"].as_str().unwrap()));
    }
    v
}

fn flat(s: egui::Shape, all: &mut Vec<egui::Shape>) {
    match s {
        egui::Shape::Vec(v) => v.into_iter().for_each(|s| flat(s, all)),
        s => all.push(s),
    }
}

fn draw_shapes(ctx: &egui::Context, stage: &mut blocks_desktop::Stage, input: egui::RawInput) -> Vec<egui::Shape> {
    let mut out = ctx.run_ui(input, |ui| {
        stage.show(ui, &blocks_desktop::Kit::default(), 0.0);
    });
    out.textures_delta.clear();
    let mut all = vec![];
    out.shapes.into_iter().for_each(|c| flat(c.shape, &mut all));
    all
}

fn seam_strips(shapes: &[egui::Shape], min_x: f32, max_x: f32) -> usize {
    shapes
        .iter()
        .filter(|s| matches!(s, egui::Shape::Rect(r) if r.rect.width() <= 1.5 && r.rect.height() > 50.0 && r.rect.left() >= min_x && r.rect.right() <= max_x && r.fill.a() > 0))
        .count()
}

#[test]
fn pinned_seam_scrim_paints_only_when_scrolled_past_edge() {
    let wide = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(1440.0, 900.0));
    let ctx = egui::Context::default();
    let mut stage = blocks_desktop::Stage::default();
    stage.set(Some(&serde_json::from_value(long_budget()).unwrap()));
    let mut raw = egui::RawInput {
        screen_rect: Some(wide),
        ..egui::RawInput::default()
    };
    let _ = draw_shapes(&ctx, &mut stage, raw.clone());
    let flush = draw_shapes(&ctx, &mut stage, raw.clone());
    assert_eq!(
        seam_strips(&flush, 60.0, 400.0),
        0,
        "start seam should be hidden when flush"
    );
    assert!(
        seam_strips(&flush, 1000.0, 1440.0) >= 6,
        "end seam should be visible when overflowed at start"
    );
    raw.events = vec![
        egui::Event::PointerMoved(egui::pos2(720.0, 200.0)),
        egui::Event::MouseWheel {
            unit: egui::MouseWheelUnit::Point,
            delta: egui::vec2(-300.0, 0.0),
            phase: egui::TouchPhase::Move,
            source: egui::MouseWheelSource::Unknown,
            modifiers: egui::Modifiers::NONE,
        },
    ];
    let _ = draw_shapes(&ctx, &mut stage, raw);
    let scrolled = draw_shapes(
        &ctx,
        &mut stage,
        egui::RawInput {
            screen_rect: Some(wide),
            ..egui::RawInput::default()
        },
    );
    assert!(
        seam_strips(&scrolled, 60.0, 400.0) >= 6,
        "start seam should appear once scrolled right"
    );
}

#[test]
fn a_narrow_budget_releases_the_secondary_start_pin() {
    let mut multi = long_budget();
    multi["columns"][1]["pin"] = json!("start");
    let narrow = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(390.0, 844.0));
    let mut nr = crate::support::run::sized(multi, Some(narrow));
    let x = |r: &crate::support::run::Run, name: &str| r.node(name).bounds().unwrap().x0;
    let line0 = x(&nr, "Office rent");
    let dept0 = x(&nr, "Admin");
    scroll_x(&mut nr, egui::pos2(260.0, 200.0), -200.0);
    assert!(
        (x(&nr, "Office rent") - line0).abs() < 1.0,
        "primary start pin should stay put"
    );
    assert!(
        dept0 - x(&nr, "Admin") > 20.0,
        "secondary pin should release under 50% narrow budget"
    );
}

#[test]
fn a_cell_badge_draws_beside_text_and_editable_money_cells_and_editing_sends_the_plain_value() {
    let mut r = run(fixture("table-badges.json"));
    for label in ["AUTO", "MANUAL", "LOCKED", "12,000.00", "41,350.00"] {
        assert!(r.has(label), "missing {label}");
    }
    assert_eq!(
        r.node("AUTO").description(),
        Some("Filled from position-rate catalogue")
    );
    r.press("2,400.00");
    let all = key(egui::Key::A, egui::Modifiers::COMMAND);
    r.pass(vec![all, egui::Event::Text("2600".into())]);
    let events = r.pass(vec![key(egui::Key::Enter, egui::Modifiers::NONE)]);
    let cell = json!({"cell": {"row": "w1", "column": "rate", "value": 2600}});
    assert_eq!(sent(&events), [("badges".into(), "set-cell".into(), cell)]);

    let mut grid = fixture("table-grid.json");
    grid["rows"][0]["cells"]["name"] = json!({"value": "Pipework", "badge": {"text": "GROUP", "tone": "info"}});
    let r = run(grid);
    assert!(r.has("GROUP"));
}

#[test]
fn a_group_head_draws_its_label_meta_and_count_and_a_sub_line_draws_under_its_value() {
    let r = run(fixture("table-request.json"));
    for label in [
        "2. Gas detector",
        "· L100306",
        "Site B, night shift",
        "Already on other PRs: 1",
    ] {
        assert!(r.has(label), "missing {label}");
    }
    let main = r.node("Compressor hire").bounds().unwrap();
    let sub = r.node("Site B, night shift").bounds().unwrap();
    assert!(sub.y0 >= main.y1 - 1.0, "{main:?} {sub:?}");
}

fn wide_rates() -> crate::support::run::Run {
    let wide = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(1440.0, 900.0));
    crate::support::run::sized(fixture("table-rates.json"), Some(wide))
}

fn rate_edits(column: &str, rows: &[&str], value: u64) -> Vec<(String, String, Value)> {
    rows.iter()
        .map(|row| {
            (
                "rates".into(),
                "set-rate".into(),
                json!({"cell": {"row": row, "column": column, "value": value}}),
            )
        })
        .collect()
}

#[test]
fn fill_down_keyboard_respects_group_boundary_all_opt_out_and_edit() {
    let mut r = wide_rates();
    assert!(!r.has("Fill down Worker, Somchai P."));
    assert!(r.has("Fill down Daily rate, Somchai P."));
    assert!(r.has("Fill down Fuel, Somchai P."));
    r.press("Somchai P.");
    assert_eq!(
        sent(&r.pass(vec![key(egui::Key::D, egui::Modifiers::CTRL)])),
        Vec::<(String, String, Value)>::new()
    );
    r.press("1,000");
    let events = r.pass(vec![key(egui::Key::D, egui::Modifiers::CTRL)]);
    assert_eq!(sent(&events), rate_edits("rate", &["w2", "w3"], 1000));
    r.pass(vec![]);
    r.press("180");
    let events = r.pass(vec![key(egui::Key::ArrowDown, egui::Modifiers::ALT)]);
    assert_eq!(sent(&events), rate_edits("fuel", &["w2", "w3", "w4", "w5"], 180));
    r.pass(vec![]);
    r.press("1,000");
    r.pass(vec![
        key(egui::Key::A, egui::Modifiers::COMMAND),
        egui::Event::Text("1200".into()),
    ]);
    let edited = r.pass(vec![key(egui::Key::D, egui::Modifiers::CTRL)]);
    assert_eq!(sent(&edited), rate_edits("rate", &["w1", "w2", "w3"], 1200));
    let phone = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(390.0, 844.0));
    let narrow = crate::support::run::sized(fixture("table-rates.json"), Some(phone));
    assert!(narrow.has("Workers & rates") && narrow.has("Somchai P."));
}

#[test]
fn fill_down_drag_previews_cancels_on_escape_and_fills_on_release() {
    let mut r = wide_rates();
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    let grip = r.node("Fill down Daily rate, Somchai P.").bounds().unwrap();
    let start = egui::pos2(mid(grip.x0, grip.x1), mid(grip.y0, grip.y1));
    let target = r.node("Wanida T.").bounds().unwrap();
    let over = egui::pos2(start.x, mid(target.y0, target.y1));
    let button = |pos, pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    let none = Vec::<(String, String, Value)>::new();
    let status = "1,000 → 2 rows · release to fill · Escape cancels";
    r.pass(vec![egui::Event::PointerMoved(start), button(start, true)]);
    r.pass(vec![egui::Event::PointerMoved(over)]);
    assert!(r.has(status));
    assert_eq!(sent(&r.pass(vec![key(egui::Key::Escape, egui::Modifiers::NONE)])), none);
    assert!(!r.has(status));
    assert_eq!(sent(&r.pass(vec![egui::Event::PointerMoved(over)])), none);
    assert!(!r.has(status));
    assert_eq!(sent(&r.pass(vec![button(over, false)])), none);
    r.pass(vec![egui::Event::PointerMoved(start), button(start, true)]);
    r.pass(vec![egui::Event::PointerMoved(over)]);
    assert!(r.has(status));
    let done = r.pass(vec![button(over, false)]);
    assert_eq!(sent(&done), rate_edits("rate", &["w2", "w3"], 1000));
}

#[test]
fn fill_down_drag_preview_keeps_target_cell_badge() {
    let mut rates = fixture("table-rates.json");
    rates["rows"][2]["cells"]["rate"] = json!({
        "value": 850,
        "badge": { "text": "KEEP", "tone": "warn", "hint": "Custom rate" }
    });
    let wide = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(1440.0, 900.0));
    let mut r = crate::support::run::sized(rates, Some(wide));
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    let grip = r.node("Fill down Daily rate, Somchai P.").bounds().unwrap();
    let start = egui::pos2(mid(grip.x0, grip.x1), mid(grip.y0, grip.y1));
    let target = r.node("Wanida T.").bounds().unwrap();
    let over = egui::pos2(start.x, mid(target.y0, target.y1));
    let press = egui::Event::PointerButton {
        pos: start,
        button: egui::PointerButton::Primary,
        pressed: true,
        modifiers: egui::Modifiers::NONE,
    };
    assert!(r.has("850"));
    r.pass(vec![egui::Event::PointerMoved(start), press]);
    r.pass(vec![egui::Event::PointerMoved(over)]);
    r.pass(vec![egui::Event::PointerMoved(over)]);
    assert!(r.has("1,000 → 2 rows · release to fill · Escape cancels"));
    assert!(!r.has("850"));
    assert!(r.has("KEEP"));
    assert_eq!(r.node("KEEP").description(), Some("Custom rate"));
}

#[test]
fn an_act_cell_button_fires_its_own_action_without_firing_the_rows_tap() {
    let mut r = run(fixture("table-deliveries.json"));
    assert!(r.has("Add invoice"));
    assert!(r.has("New promised date"));
    assert!(r.has("Dispatch to site"));
    assert!(r.has("Close PO"));
    let events = r.press("Add invoice");
    assert_eq!(
        sent(&events),
        [("deliveries".into(), "add-invoice".into(), json!({"po": "PO-4102"}))]
    );
    assert!(
        !events.iter().any(|e| matches!(e, Event::Open(_))),
        "button press must not fire row tap: {events:?}"
    );
    let events = r.press("New promised date");
    assert_eq!(
        sent(&events),
        [("deliveries".into(), "reschedule".into(), json!({"po": "PO-4105"}))]
    );
    assert!(!events.iter().any(|e| matches!(e, Event::Open(_))));
    let events = r.press("Siam Steel Co.");
    assert_eq!(events, [Event::Open("/po/PO-4102".into())]);
    let events = r.press("Pacific Timber");
    assert_eq!(events, [Event::Open("/po/PO-4118".into())]);
}

#[test]
fn a_highlighted_column_is_tinted_and_a_figure_opens_its_jobs_under_its_row_and_sends_fold() {
    let shapes = painted(fixture("table-commission.json"));
    let head = text(&shapes, "Invoiced ฿");
    let (band, tint) = fills(&shapes, head.pos.y + 2.0)
        .into_iter()
        .min_by(|a, b| a.0.width().total_cmp(&b.0.width()))
        .unwrap();
    assert!(band.x_range().contains(head.pos.x));
    assert!(!band.x_range().contains(text(&shapes, "Sold ฿").pos.x));
    assert!(!band.x_range().contains(text(&shapes, "Received ฿").pos.x));
    for said in ["Somchai P.", "Nattaya K.", "Arthit W.", "Total"] {
        let lit = fills(&shapes, text(&shapes, said).pos.y + 2.0)
            .into_iter()
            .filter(|(_, c)| *c == tint)
            .map(|(r, _)| r.left())
            .collect::<Vec<_>>();
        assert_eq!(
            lit,
            [band.left()],
            "{said}'s row is tinted in the highlighted column only"
        );
    }
    let jobs = text(&shapes, "J-1042").pos.y;
    assert!(text(&shapes, "Somchai P.").pos.y < jobs && jobs < text(&shapes, "Nattaya K.").pos.y);
    let said = |s: &egui::Shape, t: &str| matches!(s, egui::Shape::Text(x) if x.galley.text() == t);
    assert!(
        !shapes.iter().any(|s| said(s, "J-1060")),
        "Arthit's folded jobs are not drawn"
    );
    let mut r = run(fixture("table-commission.json"));
    assert_eq!(r.node("Close Invoiced of Somchai P.").is_expanded(), Some(true));
    for (name, want) in [
        (
            "Open Sold of Somchai P.",
            json!({"row": "somchai", "column": "sold", "open": true}),
        ),
        (
            "Close Invoiced of Somchai P.",
            json!({"row": "somchai", "column": "invoiced", "open": false}),
        ),
        ("Open Arthit W.", json!({"row": "arthit", "open": true})),
    ] {
        assert_eq!(
            sent(&r.press(name)),
            [("commission".into(), "fold".into(), want)],
            "{name}"
        );
    }
}
