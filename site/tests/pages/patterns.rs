use std::fs;
use std::path::Path;

use super::support::{block, build, screen_of};

fn bare(v: &serde_json::Value) -> serde_json::Value {
    match v {
        serde_json::Value::Object(o) => o
            .iter()
            .filter(|(k, _)| *k != "fallback")
            .map(|(k, x)| (k.clone(), bare(x)))
            .collect(),
        serde_json::Value::Array(a) => a.iter().map(bare).collect(),
        x => x.clone(),
    }
}

#[test]
fn both_pattern_pages_draw_their_guard_clean_screen_in_the_site_frame_with_every_look() {
    let out = build("patterns");
    let home = fs::read_to_string(out.join("index.html")).unwrap();
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("..");
    for (file, fixture, ids) in [
        (
            "pattern-ops.html",
            "ok-ops-dashboard",
            [
                "ops-kpis",
                "ops-filter",
                "ops-services",
                "ops-incidents",
                "ops-inspector",
            ],
        ),
        (
            "pattern-agent.html",
            "ok-agent-console",
            ["ac-m1", "ac-trace", "ac-diff", "ac-m3-t", "ac-say"],
        ),
    ] {
        assert!(home.contains(&format!("href=\"{file}\"")), "home: no link to {file}");
        let html = fs::read_to_string(out.join(file)).unwrap();
        let drawn = screen_of(&html);
        let path = root.join(format!("fixtures/guard/ok/{fixture}.json"));
        let want: serde_json::Value = serde_json::from_str(&fs::read_to_string(path).unwrap()).unwrap();
        for id in ids {
            assert_eq!(block(&drawn, id).map(bare), block(&want, id).cloned(), "{file}: {id}");
            assert!(html.contains(&format!("data-id=\"{id}\"")), "{file}: {id} not drawn");
        }
        for key in ["title", "header", "follow", "search", "status", "actions", "width"] {
            assert_eq!(drawn.get(key), want.get(key), "{file}: screen {key}");
        }
        assert!(
            html.contains("href=\"pattern-ops.html\""),
            "{file}: no patterns nav link"
        );
        for name in ["default", "paper", "terminal", "compact"] {
            assert!(
                html.contains(&format!("data-sheet=\"look:{name}\"")),
                "{file}: no {name} look"
            );
        }
    }
}
