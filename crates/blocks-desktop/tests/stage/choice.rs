use crate::support::{click, click_at, frame, json, labels};
use blocks_desktop::Stage;

#[test]
fn a_launcher_tile_with_a_tap_url_opens_it_and_one_without_sends_the_choice_action() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [json("blocks/choice-apps.json")]});
    stage.set(Some(&serde_json::from_value(screen).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let tile = |name: &str| {
        update
            .nodes
            .iter()
            .find(|(_, n)| n.role() == egui::accesskit::Role::Button && n.label() == Some(name))
            .and_then(|(_, n)| n.bounds())
            .unwrap_or_else(|| panic!("{name} in {:?}", labels(&update)))
    };
    let (mail, people) = (tile("Mail"), tile("People"));
    let commands = click(&ctx, &mut stage, mail);
    let opened = commands
        .iter()
        .any(|c| matches!(c, egui::OutputCommand::OpenUrl(u) if u.url == "https://mail.example.com"));
    assert!(opened, "{commands:?}");
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    let sent = click_at(
        &ctx,
        &mut stage,
        egui::pos2(mid(people.x0, people.x1), mid(people.y0, people.y1)),
    );
    let [(block, action, values)] = &sent[..] else {
        panic!("{sent:?}")
    };
    assert_eq!((block.as_str(), action.as_str()), ("apps", "open-app"));
    assert_eq!(values["choice"], "people");
}

#[test]
fn a_tabs_act_sends_its_own_action_and_never_picks_the_tab_while_the_tab_still_picks() {
    use crate::support::run::{fixture, run, sent};
    let mut tabs = fixture("choice-tabs.json");
    if let Some(ok) = tabs.pointer_mut("/options/0/acts/2/confirm/ok") {
        *ok = "Delete option".into();
    }
    let mut r = run(serde_json::json!({"type": "screen", "id": "s", "blocks": [tabs]}));
    for name in ["Option B", "Mark final", "Final", "Copy", "Delete"] {
        assert!(r.has(name), "{name}");
    }
    assert_eq!(r.press("Delete"), Vec::<blocks_desktop::Event>::new());
    r.pass(vec![]);
    assert!(r.has("Delete Option A?"));
    let acted = sent(&r.press("Delete option"));
    r.pass(vec![]);
    assert_eq!(
        acted,
        vec![(
            "tabs".into(),
            "delete-option".into(),
            serde_json::json!({"option": "a"})
        )]
    );
    let picked = sent(&r.press("Option C"));
    assert_eq!(
        picked,
        vec![("tabs".into(), "open-option".into(), serde_json::json!({"option": "c"}))]
    );
}

#[test]
fn a_card_sends_its_pick_and_a_multi_card_sends_the_next_selection() {
    use crate::support::run::{fixture, run, sent};
    let mut r = run(serde_json::json!({"type": "screen", "id": "s", "blocks": [fixture("choice-cards.json")]}));
    let patch = "⚙ Patch in place · Fastest\nChange the one failing call and keep the API as it is.";
    assert!(r.has("↺ Revert the change\nBack out the last merge and reopen the issue."));
    assert_eq!(
        sent(&r.press(patch)),
        vec![("cards".into(), "plan".into(), serde_json::json!({"choice": "patch"}))]
    );
    let mut multi = fixture("choice-cards.json");
    multi["name"] = "plan".into();
    multi["multi"] = true.into();
    multi["selected"] = serde_json::json!(["refactor"]);
    let mut r = run(serde_json::json!({"type": "screen", "id": "s", "blocks": [multi]}));
    assert_eq!(
        sent(&r.press(patch))[0].2,
        serde_json::json!({"plan": ["refactor", "patch"]})
    );
}

#[test]
fn a_follow_up_prompt_sends_itself_and_a_filling_one_puts_its_text_in_the_composer() {
    use crate::support::run::{fixture, run, sent};
    let mut r = run(serde_json::json!({"type": "screen", "id": "s", "blocks": [fixture("choice-follow-up.json")]}));
    assert_eq!(
        sent(&r.press("▶ Run tests")),
        vec![(
            "follow-up".into(),
            "ask".into(),
            serde_json::json!({"choice": "Run tests"})
        )]
    );
    let mut fills = fixture("choice-follow-up.json");
    fills["mode"] = "fill".into();
    let mut r = run(serde_json::json!({"type": "screen", "id": "s", "blocks": [fills, fixture("composer-pill.json")]}));
    assert!(sent(&r.press("Compare options")).is_empty(), "a fill sends nothing");
    r.pass(vec![]);
    let s = sent(&r.press("Send"));
    assert_eq!(s[0].2["text"], "Compare options");
}

#[test]
fn desktop_picture_choices_keep_labels_and_selection_at_narrow_and_wide_widths() {
    use blocks_desktop::{Desktop, Event, Kit};
    use egui::{pos2, vec2, Event as Input, Modifiers, PointerButton, RawInput, Rect};
    let kit = Kit::default().desktop(Desktop::default().presentation(blocks_desktop::Presentation::default()));
    for width in [320.0, 870.0] {
        let ctx = egui::Context::default();
        ctx.enable_accesskit();
        let mut stage = Stage::default();
        let screen = serde_json::json!({"type":"screen","id":"test","blocks":[{
            "type":"choice","id":"covers","name":"cover","action":"choose","selected":"one",
            "options":[{"label":"First","value":"one","src":"one.png"},
                       {"label":"Second","value":"two","src":"two.png"}]
        }]});
        stage.set(Some(&serde_json::from_value(screen).unwrap()));
        let mut paint = |events| {
            let mut sent = vec![];
            let mut output = ctx.run_ui(
                RawInput {
                    events,
                    screen_rect: Some(Rect::from_min_size(pos2(0.0, 0.0), vec2(width, 800.0))),
                    ..Default::default()
                },
                |ui| sent.extend(stage.show(ui, &kit, 0.0)),
            );
            output.textures_delta.clear();
            (output.platform_output.accesskit_update.unwrap(), sent)
        };
        let (update, _) = paint(vec![]);
        let a = crate::support::node_at(&update, "First");
        let b = crate::support::node_at(&update, "Second");
        assert!(b.x < width && if width < 400.0 { b.y > a.y } else { b.x > a.x });
        let press = |pressed| Input::PointerButton {
            pos: b,
            button: PointerButton::Primary,
            pressed,
            modifiers: Modifiers::NONE,
        };
        paint(vec![Input::PointerMoved(b), press(true)]);
        let (_, sent) = paint(vec![press(false)]);
        assert!(matches!(sent.as_slice(), [Event::Act(a)] if a.action == "choose" && a.values["cover"] == "two"));
    }
}
