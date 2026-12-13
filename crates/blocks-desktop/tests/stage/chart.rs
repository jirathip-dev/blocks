use crate::support::{click_at, frame, json, labels, node_at, tapped};
use blocks_desktop::Stage;

#[test]
fn a_chart_draws_its_legend_in_its_format_and_era_and_a_click_on_a_month_sends_its_tap_with_the_x() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(json("blocks/chart.json")).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let said = labels(&update);
    for part in ["Revenue and target", "Mar 2567", "฿12.9M", "฿12M", "฿20M", "Mar 67"] {
        assert!(said.iter().any(|l| l == part), "{part}: {said:?}");
    }
    let april = node_at(&update, "Apr 2567: Revenue ฿11.8M, Target ฿12M");
    let sent = click_at(&ctx, &mut stage, april);
    let values = serde_json::from_value(serde_json::json!({"x": "2024-04"})).unwrap();
    assert_eq!(sent, [("revenue".to_owned(), "sales.month".to_owned(), values)]);
}

#[test]
fn a_drag_up_on_a_target_point_previews_then_sends_its_move_in_whole_steps_and_a_fixed_series_has_no_point() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    stage.set(Some(
        &serde_json::from_value(json("blocks/chart-targets.json")).unwrap(),
    ));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    assert!(
        !update
            .nodes
            .iter()
            .any(|(_, n)| n.label().is_some_and(|l| l.starts_with("Actual, "))),
        "a fixed series takes no move"
    );
    let from = node_at(&update, "Target, Apr 2026: $1.20M");
    let press = |pos, pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    let to = from - egui::vec2(0.0, 46.0);
    let mut sent = tapped(
        &ctx,
        &mut stage,
        vec![egui::Event::PointerMoved(from), press(from, true)],
    );
    sent.extend(tapped(
        &ctx,
        &mut stage,
        vec![egui::Event::PointerMoved(from - egui::vec2(0.0, 20.0))],
    ));
    let (update, _) = frame(&ctx, &mut stage, vec![egui::Event::PointerMoved(to)]);
    let said = labels(&update);
    assert!(said.iter().any(|l| l == "+$500K from $1.20M"), "{said:?}");
    sent.extend(tapped(&ctx, &mut stage, vec![press(to, false)]));
    sent.extend(tapped(&ctx, &mut stage, vec![egui::Event::PointerGone]));
    let values =
        serde_json::from_value(serde_json::json!({"point": {"series": "Target", "at": "2026-04", "y": 1_700_000}}))
            .unwrap();
    assert_eq!(sent, [("targets".to_owned(), "plan.target".to_owned(), values)]);
}

#[test]
fn a_combo_chart_with_a_negative_line_draws_negative_and_zero_y_ticks() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let block = serde_json::json!({
        "type": "chart", "id": "cash", "title": "Monthly cash flow", "chart": "combo",
        "x": ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"],
        "format": "money", "currency": "THB", "selected": "2026-01",
        "series": [
            {"name": "Revenue", "values": [820_000, 740_000, 620_000, 680_000, 880_000, 940_000]},
            {"name": "Balance", "as": "line", "tone": "bad", "values": [250_000, 80_000, -180_000, -320_000, -140_000, 120_000]}
        ]
    });
    stage.set(Some(&serde_json::from_value(block).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let said = labels(&update);
    assert!(
        said.iter().any(|l| l.starts_with("-฿")),
        "expected negative y tick: {said:?}"
    );
    assert!(said.iter().any(|l| l == "฿0"), "expected zero y tick: {said:?}");
}

fn at_prefix(update: &egui::accesskit::TreeUpdate, start: &str) -> (egui::Pos2, bool) {
    let (_, n) = update
        .nodes
        .iter()
        .find(|(_, n)| n.label().is_some_and(|l| l.starts_with(start)))
        .unwrap_or_else(|| panic!("no {start}"));
    let b = n.bounds().unwrap();
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    (
        egui::pos2(mid(b.x0, b.x1), mid(b.y0, b.y1)),
        n.toggled() == Some(egui::accesskit::Toggled::True),
    )
}

fn spans(update: &egui::accesskit::TreeUpdate, said: &str) -> Vec<(f64, f64)> {
    let nodes = update.nodes.iter().map(|(_, n)| n);
    let found = nodes
        .filter(|n| n.role() == egui::accesskit::Role::Label && n.value() == Some(said))
        .filter_map(egui::accesskit::Node::bounds);
    let mut out: Vec<(f64, f64, f64)> = vec![];
    for b in found.filter(|b| b.x1 > b.x0) {
        if !out.contains(&(b.x0, b.x1, b.y0)) {
            out.push((b.x0, b.x1, b.y0));
        }
    }
    out.into_iter().map(|(x0, x1, _)| (x0, x1)).collect()
}

#[test]
fn hovering_a_month_of_a_two_series_chart_floats_its_readout_beside_the_column_and_leaving_drops_it() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(json("blocks/chart.json")).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    assert!(spans(&update, "Jan 2567").is_empty(), "the legend reads the selection");
    let (jan, _) = at_prefix(&update, "Jan 2567:");
    frame(&ctx, &mut stage, vec![egui::Event::PointerMoved(jan)]);
    frame(&ctx, &mut stage, vec![]);
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let seen = spans(&update, "Jan 2567");
    assert_eq!(seen.len(), 2, "the legend and the float: {seen:?}");
    assert!(
        seen.iter().any(|(x0, _)| *x0 > f64::from(jan.x)),
        "the float sits right of an early column: {seen:?}"
    );
    let (jun, _) = at_prefix(&update, "Jun 2567:");
    frame(&ctx, &mut stage, vec![egui::Event::PointerMoved(jun)]);
    frame(&ctx, &mut stage, vec![]);
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let seen = spans(&update, "Jun 2567");
    assert!(
        seen.iter().any(|(_, x1)| *x1 < f64::from(jun.x)),
        "and left of a late one: {seen:?}"
    );
    frame(&ctx, &mut stage, vec![egui::Event::PointerGone]);
    frame(&ctx, &mut stage, vec![]);
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    assert!(
        spans(&update, "Jun 2567").is_empty(),
        "{:?}",
        spans(&update, "Jun 2567")
    );
}

#[test]
fn a_click_on_the_selected_month_clears_it_without_sending_and_a_click_on_another_sends_it() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(json("blocks/chart.json")).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let (mar, selected) = at_prefix(&update, "Mar 2567:");
    assert!(selected);
    assert!(click_at(&ctx, &mut stage, mar).is_empty(), "clearing sends nothing");
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    assert!(!at_prefix(&update, "Mar 2567:").1);
    let sent = click_at(&ctx, &mut stage, mar);
    let values = serde_json::from_value(serde_json::json!({"x": "2024-03"})).unwrap();
    assert_eq!(sent, [("revenue".to_owned(), "sales.month".to_owned(), values)]);
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    assert!(at_prefix(&update, "Mar 2567:").1);
}

#[test]
fn a_donut_reads_out_the_slice_under_the_pointer_on_its_row_or_its_arc_and_a_click_on_the_selected_one_clears_it() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let donut = serde_json::json!({"type": "chart", "id": "mix", "title": "Mix", "chart": "donut", "tap": {"action": "pick"},
        "x": ["Web", "Shop", "Phone"], "selected": "Shop", "series": [{"name": "Orders", "values": [50, 30, 20]}]});
    stage.set(Some(&serde_json::from_value(donut).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let count = |u: &egui::accesskit::TreeUpdate, s: &str| spans(u, s).len();
    assert_eq!(
        (count(&update, "Shop"), count(&update, "Web")),
        (2, 1),
        "the centre reads the selection"
    );
    let (web, _) = at_prefix(&update, "Web: ");
    frame(&ctx, &mut stage, vec![egui::Event::PointerMoved(web)]);
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    assert_eq!(
        (count(&update, "Shop"), count(&update, "Web")),
        (1, 2),
        "the centre reads the hovered row"
    );
    let centre = update
        .nodes
        .iter()
        .filter(|(_, n)| n.value() == Some("Web"))
        .filter_map(|(_, n)| n.bounds())
        .min_by(|a, b| a.x0.total_cmp(&b.x0))
        .unwrap();
    let (cx, cy) = (f64::midpoint(centre.x0, centre.x1), centre.y1 + 4.0);
    let top_left = egui::pos2(
        egui::emath::Numeric::from_f64(cx - 4.0),
        egui::emath::Numeric::from_f64(cy - 72.0),
    );
    frame(&ctx, &mut stage, vec![egui::Event::PointerMoved(top_left)]);
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    assert_eq!(count(&update, "Phone"), 2, "the arc at the top left is the last slice");
    let (shop, _) = at_prefix(&update, "Shop: ");
    assert!(click_at(&ctx, &mut stage, shop).is_empty(), "clearing sends nothing");
    frame(&ctx, &mut stage, vec![]);
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    assert_eq!(count(&update, "Total"), 1, "the centre reads the total again");
}
