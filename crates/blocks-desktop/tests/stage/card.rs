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

fn crew_screen(buttons_at: Option<&str>) -> serde_json::Value {
    let mut card = serde_json::json!({
        "type": "card",
        "id": "crew",
        "title": "Crew",
        "buttons": [
            {"type": "button", "id": "planner", "label": "Planner crew", "action": "crew.planner"},
            {"type": "button", "id": "team", "label": "Team", "action": "crew.team"},
            {"type": "button", "id": "pick", "label": "Pick people", "action": "crew.pick"}
        ],
        "blocks": [
            {"type": "row", "id": "m1", "title": "Somchai", "value": "Lead"}
        ]
    });
    if let Some(at) = buttons_at {
        card["buttons_at"] = serde_json::Value::String(at.into());
    }
    serde_json::json!({"type": "screen", "id": "s", "blocks": [card]})
}

fn card_kids(r: &crate::support::run::Run) -> Vec<String> {
    r.stage.drawn().unwrap().tree.children[0]
        .children
        .iter()
        .filter_map(|n| n.id.clone())
        .collect()
}

#[test]
fn a_card_with_buttons_at_header_places_buttons_beside_title_when_wide_and_footer_by_default() {
    use crate::support::run::{sent, sized};
    let wide_rect = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(900.0, 600.0));
    let mut wide = sized(crew_screen(Some("header")), Some(wide_rect));
    let (title, row) = (wide.text("Crew"), wide.text("Somchai"));
    let (p, t, k) = (wide.tap("planner"), wide.tap("team"), wide.tap("pick"));
    assert!(p.x0 >= title.x1, "planner {p:?} should sit right of title {title:?}");
    assert!(
        p.x1 <= t.x0 + 1.0 && t.x1 <= k.x0 + 1.0,
        "reading order: {p:?} {t:?} {k:?}"
    );
    assert!((p.y0 - title.y0).abs() < 20.0, "same row as title: {p:?} vs {title:?}");
    assert!(p.y1 <= row.y0 + 1.0, "header buttons {p:?} sit above blocks {row:?}");
    let sent_wide = sent(&wide.hit("pick"));
    assert_eq!(sent_wide.len(), 1);
    assert_eq!(sent_wide[0].1, "crew.pick");
    assert_eq!(card_kids(&wide), vec!["planner", "team", "pick", "m1"]);

    let foot = sized(crew_screen(None), Some(wide_rect));
    let (row, p) = (foot.text("Somchai"), foot.tap("planner"));
    assert!(
        p.y0 >= row.y1 - 1.0,
        "default footer button {p:?} sits below blocks {row:?}"
    );
    assert_eq!(card_kids(&foot), vec!["m1", "planner", "team", "pick"]);
}

#[test]
fn a_card_with_buttons_at_header_wraps_below_title_at_44px_when_narrow() {
    use crate::support::run::{sent, sized};
    let phone_rect = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(390.0, 900.0));
    let mut phone = sized(crew_screen(Some("header")), Some(phone_rect));
    let (title, row) = (phone.text("Crew"), phone.text("Somchai"));
    for id in ["planner", "team", "pick"] {
        let b = phone.tap(id);
        assert!(b.y0 >= title.y1 - 1.0, "{id} {b:?} should wrap under title {title:?}");
        assert!(b.y1 <= row.y0 + 1.0, "{id} {b:?} should stay above row {row:?}");
        assert!(b.height() >= 44.0 && b.width() >= 44.0, "{id} tap target >= 44: {b:?}");
    }
    let sent_phone = sent(&phone.hit("planner"));
    assert_eq!(sent_phone.len(), 1);
    assert_eq!(sent_phone[0].1, "crew.planner");
    assert_eq!(card_kids(&phone), vec!["planner", "team", "pick", "m1"]);
}

#[test]
fn a_card_with_buttons_at_header_wraps_below_long_title_when_crowded() {
    use crate::support::run::sized;
    let crowded_rect = egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(640.0, 600.0));
    let crowded_screen = serde_json::json!({
        "type": "screen",
        "id": "s",
        "blocks": [{
            "type": "card",
            "id": "long",
            "title": "Very long project crew assignment overview title for North Yard site",
            "buttons_at": "header",
            "buttons": [
                {"type": "button", "id": "planner", "label": "Planner crew schedule", "action": "crew.planner"},
                {"type": "button", "id": "pick", "label": "Pick people now", "action": "crew.pick"}
            ],
            "blocks": [{"type": "row", "id": "m1", "title": "Somchai", "value": "Lead"}]
        }]
    });
    let crowded = sized(crowded_screen, Some(crowded_rect));
    let (title, row, p) = (
        crowded.text("Very long project crew assignment overview title for North Yard site"),
        crowded.text("Somchai"),
        crowded.tap("planner"),
    );
    assert!(
        p.y0 >= title.y1 - 1.0,
        "crowded header button {p:?} should wrap under title {title:?}"
    );
    assert!(
        p.y1 <= row.y0 + 1.0,
        "crowded header button {p:?} should stay above row {row:?}"
    );
}

#[test]
fn a_card_with_a_front_shows_its_picture_and_edit_then_its_form_and_done_then_its_picture_again() {
    use crate::support::run::{fixture, run};
    let mut r = run(fixture("card-name-card.json"));
    assert!(r.has("Edit") && !r.has("Name") && !r.has("Done"), "the front at first");
    r.press("Edit");
    r.pass(vec![]);
    assert!(
        r.has("Done") && r.has("Name") && r.has("Role") && !r.has("Edit"),
        "Edit turns it to its form"
    );
    r.press("Done");
    r.pass(vec![]);
    assert!(r.has("Edit"), "Done turns it back");
    assert!(!r.has("Name"), "the form hides again");
}
