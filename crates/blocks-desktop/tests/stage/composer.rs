use crate::support::run::{fixture, key, run, sent};
use blocks_desktop::{Kit, Look, Stage};
use egui::accesskit::{Rect, TreeUpdate};
use egui::{Order, RawInput};

#[test]
fn an_empty_pill_names_more_dictate_and_call_and_mic_and_call_post_their_own_actions() {
    let mut r = run(fixture("composer-pill.json"));
    assert_eq!(r.node("Call").author_id(), Some("action:call"));
    assert_eq!(r.node("Dictate").author_id(), Some("action:dictate"));
    assert!(r.node("More").bounds().is_some());
    assert_eq!(sent(&r.press("Dictate"))[0].1, "dictate");
    assert_eq!(sent(&r.press("Call"))[0].1, "call");
}

#[test]
fn typed_text_puts_send_in_calls_place_and_sending_turns_it_back_into_call() {
    let mut r = run(fixture("composer-pill-typing.json"));
    assert_eq!(r.node("Send").author_id(), Some("action:say"));
    let s = sent(&r.press("Send"));
    assert_eq!(s[0].1, "say");
    assert_eq!(s[0].2["text"], "Ship the fix tonight?");
    r.pass(vec![]);
    assert_eq!(r.node("Call").author_id(), Some("action:call"));
}

#[test]
fn more_opens_adds_menu_turns_into_close_and_a_pick_posts_its_act() {
    let mut r = run(fixture("composer-pill.json"));
    r.press("More");
    for _ in 0..30 {
        r.pass(vec![]);
    }
    assert!(r.node("Close").bounds().is_some());
    assert_eq!(sent(&r.press("Poll"))[0].1, "poll");
}

fn grown(still: bool) -> Vec<f32> {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(fixture("composer-pill.json")).unwrap()));
    let kit = Kit::new(Look {
        still,
        ..Look::default()
    });
    let mut pass = |events: Vec<egui::Event>, t: f64| -> TreeUpdate {
        let input = RawInput {
            events,
            time: Some(t),
            ..Default::default()
        };
        let mut out = ctx.run_ui(input, |ui| {
            stage.show(ui, &kit, 0.0);
        });
        out.textures_delta.clear();
        out.platform_output.accesskit_update.unwrap()
    };
    pass(vec![], 0.0);
    let tree = pass(vec![], 0.0);
    let more = tree
        .nodes
        .iter()
        .find(|(_, n)| n.label() == Some("More"))
        .unwrap()
        .1
        .clone();
    let Rect { x0, y0, x1, y1 } = more.bounds().unwrap();
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    let pos = egui::pos2(mid(x0, x1), mid(y0, y1));
    let press = |pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    pass(vec![egui::Event::PointerMoved(pos), press(true)], 0.0);
    pass(vec![press(false)], 0.0);
    pass(vec![], 0.0);
    let scale = || {
        let layers: Vec<_> = ctx.memory(|m| m.layer_ids().filter(|l| l.order == Order::Foreground).collect());
        layers
            .iter()
            .filter_map(|l| ctx.layer_transform_to_global(*l))
            .map(|t| t.scaling)
            .collect::<Vec<_>>()
    };
    let opening = scale();
    pass(vec![], 1.0);
    pass(vec![], 1.0);
    [opening, scale()].concat()
}

#[test]
fn the_menu_grows_from_plus_and_a_still_look_opens_it_at_full_size() {
    let moving = grown(false);
    assert!(moving.len() == 1 && moving[0] < 0.5, "{moving:?}");
    assert_eq!(grown(true), Vec::<f32>::new());
}

#[test]
fn box_add_menu_and_external_model_picker_dispatch_distinct_actions() {
    let mut b = fixture("composer-pill.json");
    b["look"] = "box".into();
    b["acts"]["model"] = "choose".into();
    b["chips"] = serde_json::json!([{"name":"model","cur":"Astra","all":[]}]);
    let mut r = run(b);
    let picked = sent(&r.press("Astra"));
    assert_eq!(picked[0].1, "choose");
    assert_eq!(picked[0].2["open"], "model");
    r.press("More");
    for _ in 0..30 {
        r.pass(vec![]);
    }
    assert_eq!(sent(&r.press("Poll"))[0].1, "poll");
}

#[test]
fn dictating_replaces_the_pill_and_stop_and_send_post_their_own_actions_with_the_words() {
    let mut r = run(fixture("composer-pill-dictating.json"));
    assert!(!r.has("Dictate"));
    assert!(r.has("Ship the fix tonight? and tell the team the stage tests pass"));
    assert_eq!(r.node("Stop and edit").author_id(), Some("action:dictate-stop"));
    assert!(!r.node("Send").is_disabled());
    let s = sent(&r.press("Stop and edit"));
    assert_eq!(s[0].1, "dictate-stop");
    assert_eq!(
        s[0].2["text"],
        "Ship the fix tonight? and tell the team the stage tests pass"
    );
    let s = sent(&r.press("Send"));
    assert_eq!(s[0].1, "dictate-send");
    assert_eq!(
        s[0].2["text"],
        "Ship the fix tonight? and tell the team the stage tests pass"
    );
    assert_eq!(
        sent(&r.pass(vec![key(egui::Key::Escape, egui::Modifiers::NONE)]))[0].1,
        "dictate-stop"
    );
    assert_eq!(
        sent(&r.pass(vec![key(egui::Key::Enter, egui::Modifiers::NONE)]))[0].1,
        "dictate-send"
    );
}

#[test]
fn dictating_with_nothing_heard_draws_send_disabled_and_return_sends_nothing() {
    let mut r = run(fixture("composer-pill-dictating-quiet.json"));
    assert!(r.node("Send").is_disabled());
    assert_eq!(
        sent(&r.pass(vec![key(egui::Key::Enter, egui::Modifiers::NONE)])),
        vec![]
    );
    assert_eq!(sent(&r.press("Stop and edit"))[0].1, "dictate-stop");
}
