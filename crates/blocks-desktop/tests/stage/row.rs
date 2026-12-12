use crate::support::{centre, click_at, step, tap, tapped, taps_stage};
use blocks::Fields;
use blocks_desktop::Stage;

#[test]
fn a_button_a_chip_and_a_tappable_row_ask_for_the_pointer_and_the_row_taps() {
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [
        {"type": "button", "id": "save", "label": "Save", "action": "save"},
        {"type": "chips", "id": "effort", "name": "effort", "options": [{"value": "low", "label": "low"}]},
        {"type": "list", "id": "rows", "rows": [
            {"type": "row", "id": "build", "title": "Build", "tap": {"action": "open-build"}},
            {"type": "row", "id": "plain", "title": "Plain"}
        ]}
    ]});
    stage.set(Some(&serde_json::from_value(screen).unwrap()));
    step(&ctx, &mut stage, vec![]);
    let hits = stage.drawn().unwrap().hits.clone();
    let at = |id: &str| centre(hits[id].tap.unwrap_or(hits[id].rect));
    for id in ["save", "effort", "build"] {
        step(&ctx, &mut stage, vec![egui::Event::PointerMoved(at(id))]);
        let (_, cursor) = step(&ctx, &mut stage, vec![]);
        assert_eq!(cursor, egui::CursorIcon::PointingHand, "{id}");
    }
    step(&ctx, &mut stage, vec![egui::Event::PointerMoved(at("plain"))]);
    assert_ne!(step(&ctx, &mut stage, vec![]).1, egui::CursorIcon::PointingHand);
    let events = tap(&ctx, &mut stage, at("build"));
    assert!(
        matches!(&events[..], [blocks_desktop::Event::Act(a)] if a.action == "open-build" && a.block.as_deref() == Some("build")),
        "{events:?}"
    );
}

#[test]
fn a_click_on_a_rows_text_its_button_its_swipe_acts_and_anywhere_on_a_card_sends_its_action() {
    let ctx = egui::Context::default();
    let mut stage = taps_stage(&ctx);
    let hits = stage.drawn().unwrap().hits.clone();
    let at = |key: &str, fx: f64, fy: f64| {
        let [x, y, w, h] = hits[key].tap.unwrap_or_else(|| panic!("{key} has no tap target"));
        let f = |v: f64| egui::emath::Numeric::from_f64(v);
        egui::pos2(f(x + w * fx), f(y + h * fy))
    };
    let card = hits["digest"].tap.unwrap();
    assert!(
        card[3] > 40.0 && card[2] > 200.0,
        "the card's tap target is its whole box: {card:?}"
    );
    let thread = serde_json::from_value(serde_json::json!({"thread": "1"})).unwrap();
    let none = Fields::new;
    for (pos, want) in [
        (at("thread-1", 0.05, 0.3), ("thread-1", "open-thread", thread)),
        (at("mute", 0.5, 0.5), ("thread-2", "mute", none())),
        (at("archive", 0.5, 0.5), ("thread-3", "archive", none())),
        (at("delete", 0.5, 0.5), ("thread-3", "delete", none())),
        (at("digest", 0.5, 0.5), ("digest", "open-digest", none())),
        (at("digest", 0.05, 0.2), ("digest", "open-digest", none())),
        (at("digest", 0.9, 0.85), ("digest", "open-digest", none())),
    ] {
        let sent = click_at(&ctx, &mut stage, pos);
        assert_eq!(sent, [(want.0.to_owned(), want.1.to_owned(), want.2)], "{pos:?}");
    }
}

#[test]
fn tab_focuses_the_first_tappable_row_and_enter_sends_its_tap() {
    let ctx = egui::Context::default();
    let mut stage = taps_stage(&ctx);
    let key = |key, pressed| egui::Event::Key {
        key,
        physical_key: None,
        pressed,
        repeat: false,
        modifiers: egui::Modifiers::NONE,
    };
    let mut sent = tapped(&ctx, &mut stage, vec![key(egui::Key::Tab, true)]);
    sent.extend(tapped(&ctx, &mut stage, vec![key(egui::Key::Tab, false)]));
    sent.extend(tapped(&ctx, &mut stage, vec![key(egui::Key::Enter, true)]));
    sent.extend(tapped(&ctx, &mut stage, vec![key(egui::Key::Enter, false)]));
    let acts: Vec<_> = sent.into_iter().map(|(_, a, _)| a).collect();
    assert_eq!(acts, ["open-thread"]);
}

#[test]
fn a_rows_key_draws_before_its_title_on_its_line() {
    let mut stage = crate::support::staged(serde_json::json!({"type": "screen", "id": "s", "blocks": [
        {"type": "row", "id": "r", "key": "#686", "title": "Build"}
    ]}));
    let update = crate::support::pass(&mut stage);
    let at = |text: &str| {
        update
            .nodes
            .iter()
            .find(|(_, n)| n.label() == Some(text) || n.value() == Some(text))
            .and_then(|(_, n)| n.bounds())
            .unwrap_or_else(|| panic!("{text} not drawn: {:?}", crate::support::labels(&update)))
    };
    let (key, title) = (at("#686"), at("Build"));
    assert!(key.x1 <= title.x0, "key {key:?} not before title {title:?}");
    assert!(
        (key.y0 - title.y0).abs() < 1.0,
        "key {key:?} off title {title:?}'s line"
    );
}

#[test]
fn a_rows_badge_with_a_popover_opens_it_on_a_click() {
    use crate::support::run::run;
    let mut r = run(serde_json::json!({
        "type": "row", "id": "p", "title": "Siam Steel",
        "badge": {"text": "Docs 1/2", "popover": {"items": [{"text": "Quotation", "tone": "ok"}, {"text": "Tax invoice"}]}}
    }));
    assert!(!r.has("Tax invoice"));
    r.press("Docs 1/2");
    assert!(r.has("Quotation") && r.has("Tax invoice"));
}

#[test]
fn a_rows_tick_is_a_named_checkbox_whose_click_sends_its_action_with_its_values_and_the_new_state_and_a_disabled_one_sends_nothing(
) {
    let box_at = |tick: serde_json::Value| {
        let ctx = egui::Context::default();
        ctx.enable_accesskit();
        let mut stage = Stage::default();
        let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [
            {"type": "row", "id": "doc", "title": "Technical", "tick": tick,
             "button": {"label": "Attach", "action": "attach"}, "menu": [{"label": "Remove", "action": "remove"}]}
        ]});
        stage.set(Some(&serde_json::from_value(screen).unwrap()));
        let (update, _) = crate::support::frame(&ctx, &mut stage, vec![]);
        let (_, n) = update
            .nodes
            .iter()
            .find(|(_, n)| n.role() == egui::accesskit::Role::CheckBox)
            .expect("a checkbox");
        assert_eq!(n.label(), Some("Technical"));
        let b = n.bounds().unwrap();
        let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
        let at = egui::pos2(mid(b.x0, b.x1), mid(b.y0, b.y1));
        (ctx, stage, at)
    };
    let (ctx, mut stage, at) =
        box_at(serde_json::json!({"checked": true, "action": "tick-doc", "values": {"doc": "tech"}}));
    let values = serde_json::from_value(serde_json::json!({"doc": "tech", "checked": false})).unwrap();
    assert_eq!(
        click_at(&ctx, &mut stage, at),
        [("doc".to_owned(), "tick-doc".to_owned(), values)]
    );
    let (ctx, mut stage, at) = box_at(serde_json::json!({"action": "tick-doc"}));
    let values = serde_json::from_value(serde_json::json!({"checked": true})).unwrap();
    assert_eq!(
        click_at(&ctx, &mut stage, at),
        [("doc".to_owned(), "tick-doc".to_owned(), values)]
    );
    for tick in [
        serde_json::json!({"checked": true, "action": "tick-doc", "disabled": true}),
        serde_json::json!({"checked": true}),
    ] {
        let (ctx, mut stage, at) = box_at(tick);
        assert_eq!(click_at(&ctx, &mut stage, at), []);
    }
}

#[test]
fn a_click_on_a_rows_chip_sends_the_chips_tap_not_the_rows_and_a_click_on_its_title_still_sends_the_rows() {
    use crate::support::run::{run, sent};
    let mut r = run(serde_json::json!({
        "type": "row", "id": "issue", "title": "Checkout fails", "subtitle": "opened 2d ago",
        "tap": {"action": "open-issue"},
        "badges": [
            {"text": "bug", "color": "#d73a4a", "tap": {"action": "filter-bug", "values": {"label": "bug"}}},
            {"text": "ui", "color": "#c5def5", "tap": {"action": "filter-ui"}}
        ]
    }));
    let bug = serde_json::json!({"label": "bug"});
    assert_eq!(
        sent(&r.press("bug")),
        [("issue".to_owned(), "filter-bug".to_owned(), bug)]
    );
    assert_eq!(
        sent(&r.press("ui")),
        [("issue".to_owned(), "filter-ui".to_owned(), serde_json::json!({}))]
    );
    let title = r.text("Checkout fails");
    assert_eq!(
        sent(&r.click(title)),
        [("issue".to_owned(), "open-issue".to_owned(), serde_json::json!({}))]
    );
}
