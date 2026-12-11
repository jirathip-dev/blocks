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
    let mut r = run(serde_json::json!({"type": "screen", "id": "s", "blocks": [fixture("choice-tabs.json")]}));
    for name in ["Option B", "Mark final", "Final", "Copy", "Delete"] {
        assert!(r.has(name), "{name}");
    }
    let acted = sent(&r.press("Delete"));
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
