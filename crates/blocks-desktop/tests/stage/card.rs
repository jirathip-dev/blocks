use blocks_desktop::{Kit, Stage};
use egui::{RawInput, Shape};

use crate::support::{labels, pass, staged};

#[test]
fn a_card_draws_its_dot_avatars_and_wrapping_badges_with_glyph_and_mono() {
    let mut stage = staged(serde_json::json!({
        "type": "screen",
        "id": "s",
        "blocks": [{
            "type": "card",
            "id": "deal",
            "dot": "ok",
            "title": "ACME Line",
            "avatars": ["JK", "AL"],
            "badges": [
                {"text": "Quoted", "tone": "info"},
                {"text": "CR-2611-09", "mono": true},
                {"text": "SC", "tone": "ok", "glyph": "✓"},
                {"text": "Costing", "glyph": "📄"}
            ]
        }]
    }));
    let update = pass(&mut stage);
    let shown = labels(&update);
    for want in ["ACME Line", "JK", "AL", "Quoted", "CR-2611-09", "✓ SC", "📄 Costing"] {
        assert!(shown.iter().any(|l| l == want), "{want} not in {shown:?}");
    }
    let at = |text: &str| {
        update
            .nodes
            .iter()
            .find_map(|(_, n)| {
                (n.label() == Some(text) || n.value() == Some(text))
                    .then(|| n.bounds())
                    .flatten()
            })
            .unwrap_or_else(|| panic!("{text} has no bounds: {shown:?}"))
    };
    let (title, jk, quoted) = (at("ACME Line"), at("JK"), at("Quoted"));
    assert!(jk.x0 >= title.x1, "avatar {jk:?} not after title {title:?}");
    assert!(
        quoted.y0 >= title.y1 - 2.0,
        "badges {quoted:?} not below title {title:?}"
    );
}

#[test]
fn a_bad_card_draws_a_red_border_and_a_washed_fill_unlike_a_plain_card() {
    let shapes = |tone: Option<&str>| {
        let mut card = serde_json::json!({"type": "card", "id": "c", "title": "Overdue"});
        if let Some(t) = tone {
            card["tone"] = serde_json::Value::String(t.into());
        }
        let mut stage = Stage::default();
        stage.set(Some(
            &serde_json::from_value(serde_json::json!({"type": "screen", "id": "s", "blocks": [card]})).unwrap(),
        ));
        let ctx = egui::Context::default();
        let kit = Kit::default();
        let mut full = ctx.run_ui(RawInput::default(), |ui| {
            stage.show(ui, &kit, 0.0);
        });
        full.textures_delta.clear();
        full.shapes
            .into_iter()
            .filter_map(|c| match c.shape {
                Shape::Rect(r) if r.rect.width() > 200.0 && r.stroke.width > 0.0 => Some((r.fill, r.stroke.color)),
                _ => None,
            })
            .collect::<Vec<_>>()
    };
    let plain = shapes(None);
    let bad = shapes(Some("bad"));
    assert!(!plain.is_empty() && !bad.is_empty(), "plain={plain:?} bad={bad:?}");
    assert_ne!(
        bad[0].0, plain[0].0,
        "bad card fill should be washed: {bad:?} vs {plain:?}"
    );
    assert_ne!(
        bad[0].1, plain[0].1,
        "bad card border should be toned: {bad:?} vs {plain:?}"
    );
}

#[test]
fn a_chips_popover_opens_on_a_hover_or_a_click_lists_its_lines_and_closes_on_escape_or_a_click_outside() {
    use crate::support::run::{fixture, key, run};
    let mut r = run(fixture("card-docs.json"));
    assert!(r.has("Docs 2/4") && !r.has("Company certificate"), "closed at first");
    let b = r.node("Docs 2/4").bounds().unwrap();
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    let on = egui::pos2(mid(b.x0, b.x1), mid(b.y0, b.y1));
    r.pass(vec![egui::Event::PointerMoved(on)]);
    r.pass(vec![]);
    assert!(r.has("Company certificate"), "a hover opens it");
    r.pass(vec![egui::Event::PointerGone]);
    r.pass(vec![key(egui::Key::Escape, egui::Modifiers::NONE)]);
    r.pass(vec![]);
    assert!(!r.has("Company certificate"), "Escape closes it");
    assert!(r.press("Docs 2/4").is_empty(), "opening sends nothing");
    assert!(
        r.has("Docs") && r.has("Company certificate") && r.has("Tax invoice"),
        "a click opens it"
    );
    r.press("Siam Steel Co.");
    r.pass(vec![]);
    assert!(!r.has("Company certificate"), "a click outside closes it");
}
