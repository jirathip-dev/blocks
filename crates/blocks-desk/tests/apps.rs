use std::cell::RefCell;
use std::rc::Rc;

use blocks_core::tree::{Drawn, Node, Step};
use blocks_core::{Action, Block, Built, Refused, Tone};
use blocks_desk::{echo, Desk, Want, ECHO};
use blocks_desktop::{Extensions, Kit};
use serde_json::json;

fn screen(blocks: &serde_json::Value) -> Block {
    serde_json::from_value(json!({"type": "screen", "id": "s", "blocks": blocks})).unwrap()
}

fn steps(v: serde_json::Value) -> Vec<Step> {
    serde_json::from_value(v).unwrap()
}

fn find<'a>(n: &'a Node, id: &str) -> &'a Node {
    fn at<'a>(n: &'a Node, id: &str) -> Option<&'a Node> {
        if n.id.as_deref() == Some(id) {
            return Some(n);
        }
        n.children.iter().find_map(|c| at(c, id))
    }
    at(n, id).unwrap()
}

#[test]
fn the_echo_island_mounts_in_its_box_takes_its_props_and_sends_only_its_named_events() {
    let props = json!({"send": "pick", "n": 1});
    let s = screen(&json!([
        {"type": "island", "id": "e", "name": ECHO, "fallback": {"title": "Echo"}, "props": props, "events": ["pick"], "size": {"height": 120}},
        {"type": "island", "id": "f", "name": ECHO, "fallback": {"title": "Echo"}, "props": {"send": "other"}, "events": ["pick"], "size": {"width": 200, "aspect": "2/1"}},
        {"type": "island", "id": "m", "name": "x-map", "fallback": {"title": "The map"}, "events": ["pick"]}
    ]));
    let mut run = Desk::new(s).run(&steps(json!([
        {"tap": {"id": "e"}}, {"tap": {"id": "f"}}, {"tap": {"id": "m"}}, {"shot": {"name": "s"}}
    ])));
    let pick = Action {
        screen: "s".into(),
        block: Some("e".into()),
        action: "pick".into(),
        values: serde_json::from_value(props).unwrap(),
    };
    assert_eq!(run.report.sent, [pick]);
    assert_eq!(run.report.dropped, ["event f other", "tap m"]);
    let tree = &run.shots[0].tree;
    let [_, _, w, h] = find(tree, "e").rect.unwrap();
    assert_eq!((w > 300.0, h), (true, 120.0));
    let [_, _, w, h] = find(tree, "f").rect.unwrap();
    assert_eq!((w, h), (200.0, 100.0));
    run.check(&Want::default());
    assert!(run.faults.is_empty(), "{:?}", run.faults);
}

#[test]
fn an_app_kind_draws_and_sends_and_one_nobody_registered_or_named_like_a_core_kind_draws_the_fallback() {
    let s = screen(&json!([
        {"type": "herd", "id": "h", "events": ["go"], "fallback": {"title": "Herd"}},
        {"type": "flock", "id": "k", "fallback": {"title": "Flock"}}
    ]));
    let ext = Extensions::new()
        .kind("herd", |ui, b, out| {
            if ui.button(format!("{} herd", b.kind)).clicked() {
                out.send("go", serde_json::Map::new());
            }
        })
        .unwrap();
    let kit = Kit::default().extensions(ext);
    let taps = steps(json!([{"tap": {"id": "h"}}, {"tap": {"id": "k"}}]));
    let run = Desk::new(s.clone()).kit(kit).run(&taps);
    let go = Action {
        screen: "s".into(),
        block: Some("h".into()),
        action: "go".into(),
        values: serde_json::Map::new(),
    };
    assert_eq!(run.report.sent, [go]);
    assert_eq!(run.report.dropped, ["tap k"]);
    let plain = Desk::new(s).run(&taps);
    assert_eq!(plain.report.sent, []);
    assert_eq!(plain.report.dropped, ["tap h", "tap k"]);
    for core in ["card", "island", "row"] {
        let refused = Extensions::new().kind(core, |_, _, _| {}).err();
        assert_eq!(refused, Some(Refused::Core { kind: core.into() }));
    }
}

#[test]
fn a_wrap_frames_every_drawn_block_of_its_kind_and_is_told_its_id_variant_and_tone() {
    let s = screen(&json!([
        {"type": "text", "id": "t", "text": "hello", "tone": "warn"},
        {"type": "pages", "id": "g", "title": "Gap", "pages": []}
    ]));
    let seen = Rc::new(RefCell::new(vec![]));
    let log = Rc::clone(&seen);
    let wrapped = ["text", "pages"].into_iter().fold(echo(), |k, kind| {
        let log = Rc::clone(&log);
        k.wrap(kind, move |ui, st, content| {
            log.borrow_mut().push((
                st.kind.to_owned(),
                st.id.map(String::from),
                st.tone.clone(),
                st.fallback,
            ));
            egui::Frame::new().inner_margin(20).show(ui, |ui| content(ui));
        })
    });
    let shot = steps(json!([{"shot": {"name": "s"}}]));
    let mut run = Desk::new(s.clone()).kit(Kit::default().extensions(wrapped)).run(&shot);
    let bare = Desk::new(s).kit(Kit::default().extensions(echo())).run(&shot);
    let tall = |n: &Node, id| find(n, id).rect.unwrap()[3];
    assert_eq!(tall(&run.shots[0].tree, "t"), tall(&bare.shots[0].tree, "t") + 40.0);
    assert_eq!(find(&run.shots[0].tree, "g").drawn, Drawn::Fallback);
    assert_eq!(
        seen.borrow()[..2],
        [
            ("text".into(), Some("t".into()), Some(Tone::Warn), false),
            ("pages".into(), Some("g".into()), None, true)
        ]
    );
    run.check(&Want::default());
    assert!(run.faults.is_empty(), "{:?}", run.faults);
}

#[test]
fn the_check_faults_an_app_kind_s_right_to_left_text_drawn_without_bidi() {
    let s = screen(&json!([{"type": "note", "id": "n", "fallback": {"title": "Note"}}]));
    let shot = steps(json!([{"shot": {"name": "s"}}]));
    let kit = |plain: bool| {
        let ext = Extensions::new()
            .kind("note", move |ui, _, _| {
                if plain {
                    ui.label("אב גד");
                } else {
                    blocks_desktop::bidi::para(ui, "אב גד");
                }
            })
            .unwrap();
        Kit::default().extensions(ext)
    };
    let mut run = Desk::new(s.clone()).kit(kit(true)).run(&shot);
    run.check(&blocks_desk::Want::default());
    assert_eq!(run.faults, ["s: \"אב גד\" is drawn out of order"]);
    let mut run = Desk::new(s).kit(kit(false)).run(&shot);
    run.check(&blocks_desk::Want::default());
    assert!(run.faults.is_empty(), "{:?}", run.faults);
}

#[test]
fn a_busy_composer_draws_its_chips_queue_attach_and_stop_and_each_control_sends_its_action() {
    let p = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/screens/composer-busy.json");
    let screen: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(p).unwrap()).unwrap();
    let script = json!([
        {"shot": {"name": "busy"}},
        {"tap": {"id": "say", "menu": "effort"}},
        {"tap": {"id": "say", "menu": "effort", "entry": "low"}},
        {"tap": {"id": "say:attach"}},
        {"type": {"id": "say", "text": "hello"}},
        {"tap": {"id": "say"}},
        {"tap": {"id": "say:unqueue:2"}},
        {"tap": {"id": "say:stop"}},
        {"tap": {"id": "say:stop"}},
        {"shot": {"name": "stopping"}}
    ]);
    let mut run = Desk::new(serde_json::from_value(screen).unwrap())
        .size(1440, 900)
        .run(&steps(script));
    run.check(&Want::default());
    assert!(run.faults.is_empty(), "{:?}", run.faults);
    let sent: Vec<_> = run
        .report
        .sent
        .iter()
        .map(|a| serde_json::to_value(a).unwrap())
        .collect();
    let at = |action: &str, values: serde_json::Value| json!({"screen": "say", "block": "say", "action": action, "values": values});
    assert_eq!(
        sent,
        [
            json!({"screen": "say", "block": "say", "action": "attach"}),
            at("enqueue", json!({"effort": "low", "text": "hello"})),
            at("unqueue", json!({"q": 2})),
            json!({"screen": "say", "block": "say", "action": "stop"}),
        ]
    );
    assert_eq!(run.report.dropped, ["tap say:stop"]);
}

fn menu_fixture(path: &str) -> serde_json::Value {
    let at = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../fixtures")
        .join(path);
    serde_json::from_str(&std::fs::read_to_string(at).unwrap()).unwrap()
}

fn play_menu(script: &serde_json::Value) -> blocks_desk::Run {
    let screen = serde_json::from_value(menu_fixture("blocks/screen-menus.json")).unwrap();
    let mut run = Desk::new(screen)
        .size(1440, 900)
        .run(&serde_json::from_value::<Vec<_>>(script.clone()).unwrap());
    run.check(&Want::default());
    assert!(run.faults.is_empty(), "{:?}", run.faults);
    run
}

#[test]
fn each_menu_of_the_shared_fixture_opens_on_its_own_at_1440_and_its_shots_differ_from_closed() {
    let run = play_menu(&menu_fixture("menu/open.steps.json"));
    assert_eq!(run.report.dropped, Vec::<String>::new());
    assert_eq!(run.report.sent, Vec::<Action>::new());
    let names: Vec<_> = run.shots.iter().map(|s| s.name.as_str()).collect();
    assert_eq!(names, ["closed", "account", "card", "row", "model", "project"]);
    for (i, a) in run.shots.iter().enumerate() {
        for b in &run.shots[i + 1..] {
            assert_ne!(a.png, b.png, "{} and {} drew the same", a.name, b.name);
        }
    }
}

#[test]
fn a_pick_in_each_menu_sends_its_action_and_an_off_entry_or_the_checked_option_sends_nothing() {
    let mut script = menu_fixture("menu/pick.steps.json");
    let steps = script.as_array_mut().unwrap();
    let off = steps.iter().position(|s| s["tap"]["entry"] == "Archive").unwrap();
    steps.insert(off + 1, serde_json::json!({"key": {"key": "Escape"}}));
    let run = play_menu(&script);
    let want: Vec<Action> = serde_json::from_value(menu_fixture("menu/pick.sent.json")).unwrap();
    assert_eq!(run.report.sent, want);
    assert_eq!(run.report.dropped, ["tap pack menu menu entry Archive"]);
}

#[test]
fn escape_and_a_click_outside_close_an_open_menu_so_its_entry_can_no_longer_be_picked() {
    let menu = json!({"tap": {"id": "pack", "menu": "menu"}});
    let rename = json!({"tap": {"id": "pack", "menu": "menu", "entry": "Rename"}});
    let run = play_menu(&json!([
        menu, {"key": {"key": "Escape"}}, rename,
        menu, {"tap": {"id": "hint"}}, rename,
        menu, rename
    ]));
    let sent: Vec<_> = run
        .report
        .sent
        .iter()
        .map(|a| (a.block.as_deref(), a.action.as_str()))
        .collect();
    assert_eq!(sent, [(Some("pack"), "rename")]);
    let gone = "tap pack menu menu entry Rename";
    assert_eq!(run.report.dropped, [gone, "tap hint", gone]);
}

#[test]
fn the_arrow_keys_and_enter_pick_in_an_open_menu() {
    let run = play_menu(&menu_fixture("menu/keys.steps.json"));
    let sent: Vec<_> = run
        .report
        .sent
        .iter()
        .map(|a| (a.block.as_deref(), a.action.as_str()))
        .collect();
    assert_eq!(sent[..1], [(Some("brakes"), "up")]);
    assert_eq!(run.report.dropped, ["tap hint"]);
}

#[test]
fn two_bundles_merge_into_one_kit_whose_names_are_the_kinds_it_draws_and_a_name_both_take_is_refused() {
    let herd = || {
        Extensions::new().kind("herd", |ui, _, _| {
            ui.label("herd");
        })
    };
    let charts = Extensions::new().kind("candles", |_, _, _| {}).unwrap();
    let kit = Kit::default().extensions(herd().unwrap().and(charts.clone()).unwrap().and(echo()).unwrap());
    assert_eq!(kit.names().kinds(), ["candles", "herd"]);
    let s = screen(
        &json!([{"type": "herd", "id": "h", "fallback": {"title": "Herd"}}, {"type": "candles", "id": "c", "fallback": {"title": "Candles"}}]),
    );
    assert_eq!(
        Built::new(serde_json::to_value(&s).unwrap()).check(&kit.names().kinds()),
        []
    );
    let twice = |name: &str| Some(Refused::Twice { name: name.into() });
    assert_eq!(charts.clone().and(charts).err(), twice("candles"));
    assert_eq!(echo().and(echo()).err(), twice(ECHO));
    assert_eq!(herd().unwrap().kind("herd", |_, _, _| {}).err(), twice("herd"));
}

#[test]
fn a_centred_hero_is_drawn_natively_fills_the_screen_and_both_its_actions_send() {
    let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/blocks/hero-flock.json");
    let hero: Block = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let script = steps(json!([{"tap": {"id": "get"}}, {"tap": {"id": "how"}}, {"shot": {"name": "s"}}]));
    let mut run = Desk::new(hero).run(&script);
    run.check(&Want::default());
    assert!(run.faults.is_empty(), "{:?}", run.faults);
    let actions: Vec<_> = run.report.sent.iter().map(|a| a.action.clone()).collect();
    assert_eq!(actions, ["get", "how"]);
    let tree = &run.shots[0].tree;
    assert_eq!(tree.drawn, Drawn::Native);
    let [_, _, _, tall] = tree.rect.unwrap();
    assert!(tall >= 844.0 - 1.0, "the hero is {tall} tall on an 844 screen");
}
