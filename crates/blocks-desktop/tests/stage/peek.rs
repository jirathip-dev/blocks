use crate::support::run::{key, run, sent, Run};

fn crit(across: bool) -> Run {
    let row = serde_json::json!({"type": "row", "id": "crit", "title": "Design crit",
        "figure": {"avatars": [{"name": "Ana"}, {"name": "Ben"}, {"name": "Chai"}]},
        "tap": {"action": "open-crit"},
        "menu": [{"label": "Pin", "action": "pin"}, {"label": "Hide", "action": "hide", "tone": "bad"}],
        "peek": [{"type": "text", "id": "said", "markdown": "Pushed the new header."}]});
    run(serde_json::json!({"type": "list", "id": "l", "across": across, "rows": [row]}))
}

fn right_click(r: &mut Run, id: &str, at: f64) {
    let b = r.tap(id);
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    let pos = egui::pos2(mid(b.x0, b.x1), mid(b.y0, b.y1));
    let press = |pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Secondary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    r.pass(vec![egui::Event::PointerMoved(pos), press(true)]);
    r.pass(vec![press(false)]);
    r.pass_at(vec![], at);
}

#[test]
fn a_right_click_lifts_the_peek_over_its_menu_and_a_click_on_it_sends_the_rows_tap() {
    for across in [false, true] {
        let mut r = crit(across);
        assert!(!r.has("Pushed the new header.") && r.dialog().is_none());
        right_click(&mut r, "crit", 10.0);
        assert_eq!(r.dialog(), Some("Design crit"), "across {across}");
        assert!(r.has("Pushed the new header.") && r.has("Pin") && r.has("Hide"));
        let did = r.hit("crit menu peek");
        assert_eq!(sent(&did), [("crit".into(), "open-crit".into(), serde_json::json!({}))]);
        assert!(r.dialog().is_none() && !r.has("Pushed the new header."));
    }
}

#[test]
fn a_menu_pick_in_the_peek_sends_its_action_and_escape_or_an_outside_click_closes_it() {
    let mut r = crit(false);
    right_click(&mut r, "crit", 20.0);
    let did = r.press("Pin");
    assert_eq!(sent(&did), [("crit".into(), "pin".into(), serde_json::json!({}))]);
    assert!(r.dialog().is_none());
    right_click(&mut r, "crit", 30.0);
    r.pass(vec![key(egui::Key::Escape, egui::Modifiers::NONE)]);
    r.pass(vec![]);
    assert!(r.dialog().is_none());
    right_click(&mut r, "crit", 40.0);
    let sent_out = r.click(egui::accesskit::Rect::new(1.0, 700.0, 3.0, 702.0));
    assert!(sent_out.is_empty() && r.dialog().is_none());
}

#[test]
fn holding_a_row_opens_its_peek_and_letting_go_sends_no_tap() {
    let mut r = crit(false);
    let b = r.tap("crit");
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    let pos = egui::pos2(mid(b.x0, b.x1), mid(b.y0, b.y1));
    let press = |pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    let mut did = r.pass_at(vec![egui::Event::PointerMoved(pos), press(true)], 0.0);
    did.extend(r.pass_at(vec![], 0.5));
    did.extend(r.pass_at(vec![press(false)], 0.55));
    did.extend(r.pass_at(vec![], 0.6));
    assert_eq!(r.dialog(), Some("Design crit"));
    assert!(sent(&did).is_empty(), "{did:?}");
}

#[test]
fn a_right_click_on_a_top_row_tile_with_a_menu_and_no_peek_opens_that_menu_and_a_pick_sends_its_action() {
    let row = serde_json::json!({"type": "row", "id": "nori", "title": "Nori",
        "figure": {"avatars": [{"name": "Nori"}]},
        "tap": {"action": "open-nori"},
        "menu": [{"label": "Mark unread", "action": "unread"}, {"label": "Hide", "action": "hide"}]});
    let mut r = run(serde_json::json!({"type": "list", "id": "top", "across": true, "rows": [row]}));
    right_click(&mut r, "nori", 10.0);
    assert_eq!(r.dialog(), Some("Nori"));
    assert!(r.has("Mark unread") && r.has("Hide"));
    let did = r.press("Hide");
    assert_eq!(sent(&did), [("nori".into(), "hide".into(), serde_json::json!({}))]);
    assert!(r.dialog().is_none());
}
