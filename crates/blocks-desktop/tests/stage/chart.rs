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
