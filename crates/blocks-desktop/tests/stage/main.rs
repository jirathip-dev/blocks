mod avatar;
mod board;
mod card;
mod carousel;
mod chart;
mod choice;
mod chrome;
mod composer;
mod diff;
mod form;
mod hint;
mod inline_craft;
mod island;
mod lines;
mod media;
mod message;
mod modal;
mod mood;
mod nav;
mod outline;
mod palette;
mod peek;
mod pictures;
mod row;
mod screen;
mod section;
mod settled;
mod support;
mod table;
mod text;
mod ticks;
mod toast;
mod tokens;
mod tones;
mod toolbar;
mod trail;

use blocks_core::{tree::check, tree::expect, tree::Drawn as Way, Block, Built, Have, Mirror, Synced};
use blocks_desktop::{kinds, Kit, Pack, Stage};
use support::{every, json, labels, pass, pass_with, root, staged};

fn fixtures() -> Vec<(String, serde_json::Value)> {
    let mut out = vec![];
    for dir in ["blocks", "stress"] {
        for e in std::fs::read_dir(root().join(dir)).unwrap() {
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
                let want_id = format!("block:{id}");
                assert!(authors.contains(&want_id.as_str()), "{name}: no {want_id}");
                assert!(drawn.blocks.contains(id) && drawn.hits.contains_key(id), "{name}: {id}");
            }
        });
    }
}

#[test]
fn a_gap_kind_draws_its_fallback_row_then_its_blocks() {
    let stage = staged(
        serde_json::json!({"type": "pages", "id": "c", "title": "Ask", "pages": [], "blocks": [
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
    assert_eq!(stage.state(), &blocks_core::behave::start(&built));
    let want = blocks_core::behave::view(&built, stage.state());
    let drawn = stage.drawn().unwrap();
    let mut hidden = vec![];
    every(&drawn.tree, &mut |n| {
        hidden.extend((n.drawn == Way::Hidden).then(|| n.id.clone().unwrap()));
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
    let theme: blocks_core::theme::Theme = serde_json::from_value(json("packs/plain/theme.json")).unwrap();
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
        ("card", vec!["filter-label"]),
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

fn mirror(case: &serde_json::Value, stages: &mut [(String, Stage)]) {
    let mut m = Mirror::new(u8::try_from(case["v"].as_u64().unwrap()).unwrap());
    for step in case["steps"].as_array().unwrap() {
        if let Some(h) = step.get("hello") {
            m.hello(&serde_json::from_value(h.clone()).unwrap()).ok();
        } else if let Some(k) = step.get("open") {
            m.open(k.as_str().unwrap());
        } else if let Some(k) = step.get("close") {
            m.close(k.as_str().unwrap());
        } else if step.get("frame").is_some() {
            m.frame(serde_json::from_value(step["frame"].clone()).unwrap());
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
