mod lines;
mod pictures;
mod table;

use std::cell::Cell;
use std::path::Path;
use std::rc::Rc;

use blocks::behave::{start, view};
use blocks::theme::Theme;
use blocks::tree::{check, expect, Drawn as Way, Node};
use blocks::{Block, Built, Fields, Frame, Have, Hello, Mirror, Synced};
use blocks_desktop::{kinds, Island, Kit, Out, Pack, Stage};
use egui::accesskit::TreeUpdate;

fn pass_with(stage: &mut Stage, kit: &Kit, now: f64) -> TreeUpdate {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut out = ctx.run_ui(egui::RawInput::default(), |ui| {
        stage.show(ui, kit, now);
    });
    out.textures_delta.clear();
    out.platform_output.accesskit_update.unwrap()
}

fn pass(stage: &mut Stage) -> TreeUpdate {
    pass_with(stage, &Kit::default(), 0.0)
}

fn labels(u: &TreeUpdate) -> Vec<String> {
    u.nodes
        .iter()
        .filter_map(|(_, n)| n.value().map(String::from))
        .collect()
}

fn root() -> std::path::PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures")
}

fn json(path: &str) -> serde_json::Value {
    serde_json::from_str(&std::fs::read_to_string(root().join(path)).unwrap()).unwrap()
}

fn every(n: &Node, f: &mut impl FnMut(&Node)) {
    f(n);
    n.children.iter().for_each(|c| every(c, f));
}

fn fixtures() -> Vec<(String, serde_json::Value)> {
    let root = root();
    let mut out = vec![];
    for dir in ["blocks", "stress"] {
        for e in std::fs::read_dir(root.join(dir)).unwrap() {
            let p = e.unwrap().path();
            if dir == "stress" && p.ends_with("table.json") {
                continue;
            }
            let v = serde_json::from_str(&std::fs::read_to_string(&p).unwrap()).unwrap();
            out.push((format!("{dir}/{}", p.file_name().unwrap().to_string_lossy()), v));
        }
    }
    assert!(out.len() > 60, "{} fixtures", out.len());
    out
}

fn staged(v: serde_json::Value) -> Stage {
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(v).unwrap()));
    pass(&mut stage);
    stage
}

#[test]
fn the_kinds_of_the_first_fourth_and_fifth_slices_are_drawn_and_the_rest_are_gaps() {
    assert_eq!(
        kinds(),
        [
            "screen", "modal", "sheet", "section", "list", "row", "card", "choice", "form", "config", "secret", "run",
            "button", "chips", "stat", "text", "images", "diff", "composer", "lines", "prose", "media", "nav", "table",
            "toast", "chart", "message", "tool", "sidebar", "terminal"
        ]
    );
}

#[test]
fn every_fixture_draws_the_tree_the_crate_expects_with_rects_and_author_ids() {
    for (name, v) in fixtures() {
        let block: Block = serde_json::from_value(v.clone()).unwrap_or_else(|e| panic!("{name}: {e}"));
        let mut stage = Stage::default();
        stage.set(Some(&block));
        let update = pass(&mut stage);
        let drawn = stage.drawn().unwrap_or_else(|| panic!("{name}: nothing drawn"));
        let want = expect(&Built::new(v), &kinds(), stage.state());
        let faults = check(Some(&drawn.tree), &want, &name);
        assert!(faults.is_empty(), "{faults:#?}");
        let authors: Vec<_> = update.nodes.iter().filter_map(|(_, n)| n.author_id()).collect();
        every(&drawn.tree, &mut |n| {
            assert_eq!(n.rect.is_some(), n.drawn != Way::Hidden, "{name}: {n:?}");
            if let (Some(id), true) = (&n.id, n.drawn != Way::Hidden) {
                assert!(
                    authors.contains(&format!("block:{id}").as_str()),
                    "{name}: no block:{id}"
                );
                assert!(drawn.blocks.contains(id) && drawn.hits.contains_key(id), "{name}: {id}");
            }
        });
    }
}

#[test]
fn a_gap_kind_draws_its_fallback_row_then_its_blocks() {
    let stage = staged(
        serde_json::json!({"type": "hero", "id": "c", "title": "Ask", "blocks": [
            {"type": "text", "id": "t", "text": "inside"},
            {"type": "toast", "id": "f", "title": "Saved"}
        ]}),
    );
    let tree = &stage.drawn().unwrap().tree;
    let ways: Vec<_> = tree.children.iter().map(|c| (c.kind.as_str(), c.drawn)).collect();
    assert_eq!(tree.drawn, Way::Fallback);
    assert_eq!(ways, [("text", Way::Native), ("toast", Way::Native)]);
    assert!(tree.rect.unwrap()[3] > tree.children[0].rect.unwrap()[3]);
}

#[test]
fn a_hidden_block_is_recorded_hidden_with_no_rect_and_set_none_empties_the_stage() {
    let mut stage = staged(serde_json::json!({"type": "screen", "id": "s", "blocks": [
        {"type": "text", "id": "on", "text": "a"},
        {"type": "text", "id": "off", "text": "b", "show": {"get": "never"}}
    ]}));
    let kids = &stage.drawn().unwrap().tree.children;
    assert_eq!((kids[0].drawn, kids[1].drawn), (Way::Native, Way::Hidden));
    assert!(kids[1].rect.is_none());
    assert_eq!(stage.drawn().unwrap().blocks, ["s", "on"]);
    stage.set(None);
    assert!(stage.drawn().is_none());
}

#[test]
fn behave_view_cases_end_in_the_crates_view_through_the_stage() {
    let v = json("behave/view.json")["screen"].clone();
    let built = Built::new(v.clone());
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(v).unwrap()));
    let update = pass(&mut stage);
    assert_eq!(stage.state(), &start(&built));
    let want = view(&built, stage.state());
    let drawn = stage.drawn().unwrap();
    let mut hidden = vec![];
    every(&drawn.tree, &mut |n| {
        if n.drawn == Way::Hidden {
            hidden.push(n.id.clone().unwrap());
        }
    });
    hidden.sort();
    let blocks: Vec<_> = want.hidden.iter().filter(|h| *h != "seats").cloned().collect();
    assert_eq!(hidden, blocks);
    for id in want.disabled.iter().filter(|d| drawn.hits.contains_key(*d)) {
        assert!(!drawn.hits[id].live, "{id} is disabled but live");
    }
    assert!(drawn.hits["join"].rect[3] > 0.0 && !drawn.hits["join"].live);
    for act in ["save", "help"] {
        assert_eq!(drawn.hits[act].live, !want.acts.contains(act), "{act}");
    }
    assert!(drawn.hits["more"].live && drawn.hits["more"].tap.is_some());
    assert_eq!(drawn.actions, ["save", "help", "join"]);
    let shown = labels(&update);
    for value in want.values.values() {
        assert!(shown.iter().any(|l| l == value), "no {value} in {shown:?}");
    }
}

#[test]
fn ages_read_the_clock_the_app_hands_the_pass() {
    let file = json("times/labels.json");
    let now = 1_794_217_200.0;
    for c in file["cases"].as_array().unwrap() {
        let mut stage = Stage::default();
        let stat = serde_json::json!({"type": "stat", "id": "t", "label": "x", "value": c["value"]});
        stage.set(Some(&serde_json::from_value(stat).unwrap()));
        let shown = labels(&pass_with(&mut stage, &Kit::default(), now));
        let want = c["want"].as_str().unwrap();
        assert!(shown.iter().any(|l| l == want), "{want} not in {shown:?}");
    }
}

#[test]
fn a_pack_says_its_words_and_plain_says_the_plain_ones() {
    let theme: Theme = serde_json::from_value(json("packs/plain/theme.json")).unwrap();
    let section = serde_json::json!({"type": "section", "id": "s", "header": "working now", "blocks": []});
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(section).unwrap()));
    let packed = labels(&pass_with(&mut stage, &Kit::default().art(Pack(theme)), 0.0));
    assert!(packed.iter().any(|l| l == "busy · working now"), "{packed:?}");
    let plain = labels(&pass(&mut stage));
    assert!(plain.iter().any(|l| l == "working now"), "{plain:?}");
}

#[test]
fn each_control_names_its_block_and_its_actions_as_swiftui_does() {
    for (file, actions) in [
        ("button", vec!["save"]),
        ("choice", vec!["answer"]),
        ("run", vec!["approve", "approve"]),
        ("chips", vec![]),
        ("stat", vec![]),
        ("card", vec![]),
    ] {
        let v = json(&format!("blocks/{file}.json"));
        let id = v["id"].as_str().unwrap().to_owned();
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(v).unwrap()));
        let update = pass(&mut stage);
        let authors: Vec<_> = update.nodes.iter().filter_map(|(_, n)| n.author_id()).collect();
        assert!(authors.contains(&format!("block:{id}").as_str()), "{file}: {authors:?}");
        for a in &actions {
            assert!(authors.contains(&format!("action:{a}").as_str()), "{file}: {authors:?}");
        }
        assert_eq!(stage.drawn().unwrap().actions, actions, "{file}");
    }
}

#[test]
fn a_typed_secret_stays_out_of_the_accessible_text_and_the_state_while_a_typed_text_lands_in_state() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let form = serde_json::json!({"type": "form", "id": "f", "fields": [
        {"type": "text", "name": "who", "label": "Who"},
        {"type": "secret", "name": "key", "label": "Key"}
    ]});
    stage.set(Some(&serde_json::from_value(form).unwrap()));
    let mut run = |events: Vec<egui::Event>| {
        let input = egui::RawInput {
            events,
            ..Default::default()
        };
        let mut out = ctx.run_ui(input, |ui| {
            stage.show(ui, &Kit::default(), 0.0);
        });
        out.textures_delta.clear();
        let update = out.platform_output.accesskit_update.unwrap();
        (stage.drawn().unwrap().hits.clone(), stage.state().clone(), update)
    };
    let (hits, ..) = run(vec![]);
    let mut seen = vec![];
    for (name, text) in [("who", "Ada"), ("key", "hunter2-secret")] {
        let [x, y, w, h] = hits[name].field.unwrap();
        let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(a + b / 2.0);
        let pos = egui::pos2(mid(x, w), mid(y, h));
        let press = |pressed| egui::Event::PointerButton {
            pos,
            button: egui::PointerButton::Primary,
            pressed,
            modifiers: egui::Modifiers::NONE,
        };
        run(vec![egui::Event::PointerMoved(pos), press(true)]);
        run(vec![press(false)]);
        run(vec![egui::Event::Text(text.into())]);
        seen.push(run(vec![]));
    }
    let (_, last, update) = seen.pop().unwrap();
    assert_eq!(last["who"], blocks::expr::Lit::Str("Ada".into()));
    assert!(!format!("{last:?}").contains("hunter2"), "{last:?}");
    let values = labels(&update);
    assert!(values.iter().any(|v| v == "Ada"), "{values:?}");
    assert!(values.iter().any(|v| v.starts_with('•')), "{values:?}");
    assert!(!format!("{update:?}").contains("hunter2"));
}

fn mirror(case: &serde_json::Value, stages: &mut [(String, Stage)]) {
    let mut m = Mirror::new(u8::try_from(case["v"].as_u64().unwrap()).unwrap());
    for step in case["steps"].as_array().unwrap() {
        if step.get("hello").is_some() {
            let h: Hello = serde_json::from_value(step["hello"].clone()).unwrap();
            m.hello(&h).ok();
        } else if let Some(k) = step.get("open") {
            m.open(k.as_str().unwrap());
        } else if let Some(k) = step.get("close") {
            m.close(k.as_str().unwrap());
        } else if step.get("frame").is_some() {
            let f: Frame = serde_json::from_value(step["frame"].clone()).unwrap();
            m.frame(f);
        } else if step.get("synced").is_some() {
            let (sent, s): (Vec<Have>, Synced) = (
                serde_json::from_value(step["sent"].clone()).unwrap(),
                serde_json::from_value(step["synced"].clone()).unwrap(),
            );
            m.synced(&sent, s);
        }
        for (k, stage) in stages.iter_mut() {
            stage.set(m.screen(k));
            pass(stage);
        }
    }
}

#[test]
fn every_protocol_fixture_through_the_mirror_and_the_stage_ends_in_the_crates_screens() {
    let mut n = 0;
    for e in std::fs::read_dir(root().join("protocol")).unwrap() {
        let p = e.unwrap().path();
        let case = json(&format!("protocol/{}", p.file_name().unwrap().to_string_lossy()));
        let want = case["screens"].as_object().unwrap();
        let mut stages: Vec<_> = want.keys().map(|k| (k.clone(), Stage::default())).collect();
        mirror(&case, &mut stages);
        for (k, stage) in &stages {
            let name = format!("{}: {k}", p.display());
            match want[k].clone() {
                serde_json::Value::Null => assert!(stage.drawn().is_none(), "{name}"),
                screen => {
                    let plan = expect(&Built::new(screen), &kinds(), stage.state());
                    let faults = check(stage.drawn().map(|d| &d.tree), &plan, "");
                    assert!(faults.is_empty(), "{name}: {faults:?}");
                }
            }
        }
        n += 1;
    }
    assert!(n >= 8, "only {n} protocol fixtures");
}

struct Count;

impl Island for Count {
    fn show(&mut self, ui: &mut egui::Ui, props: &Fields, _: &mut Out<'_>) {
        ui.label(props["n"].to_string());
    }
}

#[test]
fn an_island_is_made_once_per_block_kept_through_passes_and_ops_and_dropped_when_its_block_goes() {
    let made = Rc::new(Cell::new(0));
    let count = Rc::clone(&made);
    let kit = Kit::default().island("x-count", move || {
        count.set(count.get() + 1);
        Box::new(Count)
    });
    let with = |n: u32| -> Block {
        serde_json::from_value(serde_json::json!({"type": "screen", "id": "s", "blocks": [
            {"type": "island", "id": "c", "name": "x-count", "fallback": {"title": "Count"}, "props": {"n": n}}
        ]}))
        .unwrap()
    };
    let without: Block =
        serde_json::from_value(serde_json::json!({"type": "screen", "id": "s", "blocks": []})).unwrap();
    let mut stage = Stage::default();
    for screen in [with(1), with(2), with(3)] {
        stage.set(Some(&screen));
        pass_with(&mut stage, &kit, 0.0);
        pass_with(&mut stage, &kit, 0.0);
    }
    assert_eq!(made.get(), 1);
    let shown = labels(&pass_with(&mut stage, &kit, 0.0));
    assert!(shown.iter().any(|l| l == "3"), "{shown:?}");
    stage.set(Some(&without));
    stage.set(Some(&with(4)));
    pass_with(&mut stage, &kit, 0.0);
    assert_eq!(made.get(), 2);
}

fn step(
    ctx: &egui::Context,
    stage: &mut Stage,
    events: Vec<egui::Event>,
) -> (Vec<blocks_desktop::Event>, egui::CursorIcon) {
    let input = egui::RawInput {
        events,
        ..Default::default()
    };
    let mut sent = vec![];
    let mut out = ctx.run_ui(input, |ui| sent = stage.show(ui, &Kit::default(), 0.0));
    out.textures_delta.clear();
    (sent, out.platform_output.cursor_icon)
}

fn centre([x, y, w, h]: [f64; 4]) -> egui::Pos2 {
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(a + b / 2.0);
    egui::pos2(mid(x, w), mid(y, h))
}

fn tap(ctx: &egui::Context, stage: &mut Stage, pos: egui::Pos2) -> Vec<blocks_desktop::Event> {
    let press = |pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    step(ctx, stage, vec![egui::Event::PointerMoved(pos), press(true)]);
    step(ctx, stage, vec![press(false)]).0
}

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

fn frame(ctx: &egui::Context, stage: &mut Stage, events: Vec<egui::Event>) -> (TreeUpdate, Vec<egui::OutputCommand>) {
    let input = egui::RawInput {
        events,
        ..Default::default()
    };
    let mut out = ctx.run_ui(input, |ui| {
        stage.show(ui, &Kit::default(), 0.0);
    });
    out.textures_delta.clear();
    (
        out.platform_output.accesskit_update.unwrap(),
        out.platform_output.commands,
    )
}

fn click(ctx: &egui::Context, stage: &mut Stage, at: egui::accesskit::Rect) -> Vec<egui::OutputCommand> {
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    let pos = egui::pos2(mid(at.x0, at.x1), mid(at.y0, at.y1));
    let press = |pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    frame(ctx, stage, vec![egui::Event::PointerMoved(pos), press(true)]);
    frame(ctx, stage, vec![press(false)]).1
}

#[test]
fn markdown_text_draws_its_parts_and_a_tap_on_its_link_opens_the_url() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let md = "# Notes\n\n- one\n- two `code`\n\n```\nfenced\n```\n\nSee [docs](https://example.com/docs).";
    let text = serde_json::json!({"type": "text", "id": "t", "markdown": md});
    stage.set(Some(&serde_json::from_value(text).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let said = labels(&update);
    for part in ["Notes", "one", "code", "fenced", "docs"] {
        assert!(said.iter().any(|l| l == part), "{part} not its own label: {said:?}");
    }
    assert!(
        !said.iter().any(|l| l.contains("# Notes") || l.contains("](")),
        "{said:?}"
    );
    let link = update
        .nodes
        .iter()
        .find(|(_, n)| n.role() == egui::accesskit::Role::Link)
        .and_then(|(_, n)| n.bounds())
        .expect("a link node");
    let commands = click(&ctx, &mut stage, link);
    let opened = commands
        .iter()
        .any(|c| matches!(c, egui::OutputCommand::OpenUrl(u) if u.url == "https://example.com/docs"));
    assert!(opened, "{commands:?}");
}

type Sent = Vec<(String, String, Fields)>;

fn taps_stage(ctx: &egui::Context) -> Stage {
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(json("blocks/screen-taps.json")).unwrap()));
    tapped(ctx, &mut stage, vec![]);
    stage
}

fn tapped(ctx: &egui::Context, stage: &mut Stage, events: Vec<egui::Event>) -> Sent {
    let input = egui::RawInput {
        events,
        ..Default::default()
    };
    let mut sent = vec![];
    ctx.run_ui(input, |ui| sent = stage.show(ui, &Kit::default(), 0.0))
        .textures_delta
        .clear();
    sent.into_iter()
        .map(|e| match e {
            blocks_desktop::Event::Act(a) => (a.block.unwrap_or_default(), a.action, a.values),
            other => panic!("{other:?}"),
        })
        .collect()
}

fn click_at(ctx: &egui::Context, stage: &mut Stage, pos: egui::Pos2) -> Sent {
    let press = |pressed| egui::Event::PointerButton {
        pos,
        button: egui::PointerButton::Primary,
        pressed,
        modifiers: egui::Modifiers::NONE,
    };
    let mut sent = tapped(ctx, stage, vec![egui::Event::PointerMoved(pos), press(true)]);
    sent.extend(tapped(ctx, stage, vec![press(false)]));
    sent.extend(tapped(ctx, stage, vec![egui::Event::PointerGone]));
    sent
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
fn a_tap_on_a_nav_link_opens_its_href_and_the_current_link_says_it_is_the_page() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    let nav = serde_json::json!({"type": "nav", "id": "n", "label": "site", "variant": "bar", "brand": {"label": "Blocks", "href": "/"}, "groups": [{"links": [
        {"label": "Docs", "href": "https://example.com/docs", "current": true},
        {"label": "Blog", "href": "/blog"}
    ]}]});
    stage.set(Some(&serde_json::from_value(nav).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let links: Vec<_> = update
        .nodes
        .iter()
        .filter(|(_, n)| n.role() == egui::accesskit::Role::Link)
        .map(|(_, n)| n)
        .collect();
    let named = |l: &str| {
        *links
            .iter()
            .find(|n| n.value() == Some(l) || n.label() == Some(l))
            .unwrap_or_else(|| panic!("{l}: {links:?}"))
    };
    assert_eq!(links.len(), 3, "{links:?}");
    assert_eq!(named("Docs").aria_current(), Some(egui::accesskit::AriaCurrent::Page));
    assert_eq!(named("Blog").aria_current(), None);
    for (label, href) in [("Docs", "https://example.com/docs"), ("Blog", "/blog"), ("Blocks", "/")] {
        let commands = click(&ctx, &mut stage, named(label).bounds().unwrap());
        let opened = commands
            .iter()
            .any(|c| matches!(c, egui::OutputCommand::OpenUrl(u) if u.url == href));
        assert!(opened, "{label}: {commands:?}");
    }
}

#[test]
fn a_toast_draws_its_title_and_a_click_on_its_undo_sends_the_undo_action_with_its_values() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(json("blocks/toast.json")).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    assert!(
        labels(&update).iter().any(|l| l == "Archived 3 orders"),
        "{:?}",
        labels(&update)
    );
    let undo = update
        .nodes
        .iter()
        .find(|(_, n)| n.author_id() == Some("action:unarchive"))
        .and_then(|(_, n)| n.bounds())
        .expect("an undo button");
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    let sent = click_at(
        &ctx,
        &mut stage,
        egui::pos2(mid(undo.x0, undo.x1), mid(undo.y0, undo.y1)),
    );
    let ids = serde_json::from_value(serde_json::json!({"ids": ["o-4821", "o-4822", "o-4825"]})).unwrap();
    assert_eq!(sent, [("archived".to_owned(), "unarchive".to_owned(), ids)]);
}

#[test]
fn an_empty_toast_draws_its_fallback_title_else_done() {
    for (toast, want) in [
        (serde_json::json!({"type": "toast", "id": "e", "title": ""}), "Done"),
        (
            serde_json::json!({"type": "toast", "id": "e", "title": "", "fallback": {"title": "Saved"}}),
            "Saved",
        ),
    ] {
        let mut stage = Stage::default();
        stage.set(Some(&serde_json::from_value(toast).unwrap()));
        let said = labels(&pass(&mut stage));
        assert!(said.iter().any(|l| l == want), "{want}: {said:?}");
    }
}

fn node_at(update: &TreeUpdate, name: &str) -> egui::Pos2 {
    let b = update
        .nodes
        .iter()
        .find(|(_, n)| n.label() == Some(name))
        .and_then(|(_, n)| n.bounds())
        .unwrap_or_else(|| panic!("no {name}"));
    let mid = |a: f64, b: f64| egui::emath::Numeric::from_f64(f64::midpoint(a, b));
    egui::pos2(mid(b.x0, b.x1), mid(b.y0, b.y1))
}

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
fn a_diff_draws_its_file_summary_hunk_heads_and_each_line_with_its_mark() {
    let mut v = json("blocks/diff.json");
    v["summary"] = "+1 −1".into();
    v["hunks"][0]["lines"] = serde_json::json!(["-a", "+b", " c", ""]);
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(v).unwrap()));
    let said = labels(&pass(&mut stage));
    assert_eq!(stage.drawn().unwrap().tree.drawn, Way::Native);
    let said: std::collections::BTreeSet<&str> = said.iter().map(String::as_str).collect();
    let want = ["src/lib.rs", "+1 −1", "@@ -1 +1 @@", "-", "a", "+", "b", " ", "c", ""];
    assert_eq!(said, want.into_iter().collect(), "{said:?}");
}

#[test]
fn a_diff_with_no_hunks_draws_only_its_file() {
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(json("stress/diff-empty.json")).unwrap()));
    let said = labels(&pass(&mut stage));
    assert_eq!(stage.drawn().unwrap().tree.drawn, Way::Native);
    assert!(!said.is_empty() && said.iter().all(|l| l == "src/lib.rs"), "{said:?}");
}

#[test]
fn a_folding_sections_header_sends_fold_with_its_id_and_the_other_state_and_a_shut_one_draws_no_blocks() {
    let ctx = egui::Context::default();
    let mut stage = Stage::default();
    let screen = serde_json::json!({"type": "screen", "id": "s", "blocks": [
        {"type": "section", "id": "working", "header": "Working", "fold": {"open": true},
            "blocks": [{"type": "text", "id": "w1", "markdown": "impl 12"}]},
        {"type": "section", "id": "needs", "header": "Needs approval", "fold": {"open": false},
            "blocks": [{"type": "text", "id": "n1", "markdown": "ask 4"}]}
    ]});
    stage.set(Some(&serde_json::from_value(screen).unwrap()));
    step(&ctx, &mut stage, vec![]);
    let drawn = stage.drawn().unwrap().clone();
    let has = |id: &str| drawn.blocks.iter().any(|b| b == id);
    assert!(has("w1") && !has("n1"), "{:?}", drawn.blocks);
    let mut sent = vec![];
    for id in ["working", "needs"] {
        sent.extend(tap(&ctx, &mut stage, centre(drawn.hits[id].tap.unwrap())));
    }
    let fold = |block: &str, open: bool| {
        blocks_desktop::Event::Act(blocks::Action {
            screen: "s".into(),
            block: Some(block.into()),
            action: "fold".into(),
            values: [("open".to_string(), serde_json::Value::Bool(open))]
                .into_iter()
                .collect(),
        })
    };
    assert_eq!(sent, [fold("working", false), fold("needs", true)]);
}

#[test]
fn a_diff_draws_its_status_counts_and_numbers_opens_a_folded_run_on_a_click_and_its_header_folds_it() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut lines = vec!["-x".to_string(), "+y".to_string()];
    lines.extend((0..12).map(|i| format!(" k{i}")));
    let v = serde_json::json!({"type": "diff", "id": "d", "file": "b.rs", "from": "a.rs", "status": "renamed", "added": 1, "removed": 1,
        "folded": false, "hunks": [{"at": "@@ -7,13 +9,13 @@", "old": 7, "new": 9, "lines": lines}]});
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(v).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let said = labels(&update);
    for want in ["renamed", "+1", "−1", "7", "9", "k2"] {
        assert!(said.iter().any(|l| l.trim() == want), "{want}: {said:?}");
    }
    assert!(!said.iter().any(|l| l == "k3"), "{said:?}");
    let node = |u: &TreeUpdate, name: &str| {
        u.nodes
            .iter()
            .find(|(_, n)| n.value() == Some(name) || n.label() == Some(name))
            .and_then(|(_, n)| n.bounds())
            .unwrap_or_else(|| panic!("{name}"))
    };
    click(&ctx, &mut stage, node(&update, "6 unchanged lines"));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let said = labels(&update);
    assert!(
        said.iter().any(|l| l == "k3") && !said.iter().any(|l| l == "6 unchanged lines"),
        "{said:?}"
    );
    click(&ctx, &mut stage, node(&update, "▾ a.rs → b.rs"));
    let update = frame(&ctx, &mut stage, vec![]).0;
    node(&update, "▸ a.rs → b.rs");
    let said = labels(&update);
    assert!(!said.iter().any(|l| l == "k0"), "{said:?}");
}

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
