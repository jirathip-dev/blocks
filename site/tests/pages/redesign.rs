use std::fs;

use super::pages;
use super::support::{block, build, screen_of};

fn kinds_of(v: &serde_json::Value, out: &mut Vec<String>) {
    match v {
        serde_json::Value::Object(o) => {
            if let Some(t) = o.get("type").and_then(serde_json::Value::as_str) {
                out.push(t.to_string());
            }
            o.values().for_each(|x| kinds_of(x, out));
        }
        serde_json::Value::Array(a) => a.iter().for_each(|x| kinds_of(x, out)),
        _ => {}
    }
}

#[test]
fn every_page_opens_with_one_toolbar_of_four_links_github_and_a_look_menu_of_every_look() {
    let out = build("header");
    for (f, html) in pages(&out) {
        let screen = screen_of(&html);
        let top = &screen["blocks"][0];
        assert_eq!(top["type"], "toolbar", "{f}");
        assert_eq!(top["id"], "site-top", "{f}");
        let labels = |slot: &str| -> Vec<String> {
            top[slot]
                .as_array()
                .unwrap()
                .iter()
                .map(|i| i["label"].as_str().unwrap().to_string())
                .collect()
        };
        assert_eq!(labels("center"), ["Patterns", "Gallery", "Playground", "Docs"], "{f}");
        assert_eq!(labels("end"), ["GitHub", "Look: Default ▾"], "{f}");
        let menu: Vec<&str> = top["end"][1]["menu"]
            .as_array()
            .unwrap()
            .iter()
            .map(|a| a["tap"]["sheet"].as_str().unwrap())
            .collect();
        assert_eq!(
            menu,
            [
                "look:default",
                "look:clean",
                "look:slate",
                "look:editorial",
                "look:air",
                "look:compact",
                "look:paper",
                "look:terminal",
                "look:playful",
                "look:shared"
            ],
            "{f}"
        );
        assert!(!html.contains("position:sticky"), "{f}: a sticky header");
        let foot = block(&screen, "foot-nav").unwrap_or_else(|| panic!("{f}: no Docs footer"));
        let hrefs: Vec<&str> = foot["groups"][0]["links"]
            .as_array()
            .unwrap()
            .iter()
            .map(|l| l["href"].as_str().unwrap())
            .collect();
        assert_eq!(hrefs.len(), 9, "{f}");
        for h in hrefs {
            assert!(out.join(h).is_file(), "{f}: the footer's {h} goes nowhere");
        }
    }
}

#[test]
fn the_gallery_draws_every_kind_in_its_group_and_mounts_no_overlay() {
    let out = build("lanes");
    let screen = screen_of(&fs::read_to_string(out.join("gallery.html")).unwrap());
    let mut drawn = vec![];
    kinds_of(&screen, &mut drawn);
    for overlay in ["modal", "sheet", "toast"] {
        assert!(!drawn.iter().any(|k| k == overlay), "the gallery mounts a {overlay}");
        let open = block(&screen, &format!("open-{overlay}")).unwrap();
        assert_eq!(open["tap"]["sheet"], format!("kind-{overlay}.html"));
    }
    for k in blocks_core::Block::KINDS {
        let lane = block(&screen, &format!("kind-{k}")).unwrap_or_else(|| panic!("no lane for {k}"));
        assert_eq!(lane["header"], *k);
        assert_eq!(
            block(lane, &format!("go-{k}")).unwrap()["tap"]["open"],
            format!("kind-{k}.html")
        );
    }
    let groups: Vec<&serde_json::Value> = screen["blocks"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|b| b["id"].as_str().is_some_and(|i| i.starts_with("group-")))
        .collect();
    let lanes: usize = groups.iter().map(|g| g["blocks"].as_array().unwrap().len()).sum();
    assert_eq!(lanes, blocks_core::Block::KINDS.len());
    for g in groups {
        let n = g["blocks"].as_array().unwrap().len();
        assert!(
            g["header"].as_str().unwrap().ends_with(&format!(" · {n}")),
            "{}: its count is not its lanes",
            g["id"]
        );
    }
}
