mod board;
mod capabilities;
mod catalog_media;
mod contract;
mod example;
mod explore;
mod finding;
mod format_mixed;
mod menus;
mod message;
mod no_restyle;
mod parity;
mod placeholder;
pub(crate) mod repo;
mod skill_stale;
mod state_fixtures;
mod stress;
#[cfg(feature = "testing")]
mod testing;
mod tone_unknown;

use std::collections::BTreeSet;
use std::path::{Path, PathBuf};

use blocks::catalog::Catalog;
use blocks::guard::{self, RULES, VERSION};
use blocks::Built;
use repo::{read, root};

fn fired(path: &Path) -> BTreeSet<String> {
    guard::lint(&read(path), &[]).into_iter().map(|s| s.rule).collect()
}

fn files(dir: &str) -> Vec<PathBuf> {
    let mut out: Vec<PathBuf> = std::fs::read_dir(root().join(dir))
        .unwrap()
        .map(|e| e.unwrap().path())
        .collect();
    out.sort();
    out
}

#[test]
fn every_rule_has_a_what_a_fix_an_engine_and_a_unique_id() {
    let mut ids = BTreeSet::new();
    let engines = [
        "lint", "render", "css", "explore", "guard", "catalog", "theme", "nav", "chips", "shell", "skill", "contract",
    ];
    for r in RULES {
        assert!(ids.insert(r.id), "{}: the id twice", r.id);
        assert!(!r.what.trim().is_empty(), "{}: no what", r.id);
        assert!(r.fix.ends_with('.') && r.fix.len() > 10, "{}: no fix sentence", r.id);
        assert!((1..=VERSION).contains(&r.since), "{}: since {}", r.id, r.since);
        let (engine, name) = r.id.split_once('/').unwrap();
        assert!(engines.contains(&engine), "{}", r.id);
        assert!(
            !name.is_empty() && name.chars().all(|c| c.is_ascii_lowercase() || c == '-'),
            "{}",
            r.id
        );
        assert_eq!(guard::rule(r.id), Some(*r));
    }
    assert_ne!(RULES.len(), 0);
    assert_eq!(guard::rule("lint/nope"), None);
}

#[test]
fn every_lint_rule_has_a_bad_fixture_that_fires_it_and_no_other() {
    let engines = ["lint", "nav", "chips", "shell"];
    let lint: BTreeSet<String> = RULES
        .iter()
        .filter(|r| r.id.split_once('/').is_some_and(|(e, _)| engines.contains(&e)))
        .map(|r| r.id.to_string())
        .collect();
    assert!(!lint.is_empty());
    let bad: BTreeSet<String> = engines
        .iter()
        .flat_map(|e| {
            files(&format!("fixtures/guard/bad/{e}"))
                .into_iter()
                .map(move |p| format!("{e}/{}", p.file_stem().unwrap().to_string_lossy()))
        })
        .collect();
    assert_eq!(bad, lint);
    for id in lint {
        let path = root().join("fixtures/guard/bad").join(format!("{id}.json"));
        assert_eq!(fired(&path), BTreeSet::from([id.clone()]), "{id}");
    }
}

#[test]
fn every_catalog_rule_has_a_bad_fixture_that_fires_it_under_the_catalog_beside_it_and_no_other() {
    let json = std::fs::read_to_string(root().join("fixtures/guard/bad/catalog.json")).unwrap();
    let catalog = Catalog::read(&json).unwrap();
    let ids: BTreeSet<String> = RULES
        .iter()
        .filter(|r| r.id.starts_with("catalog/"))
        .map(|r| r.id.to_string())
        .collect();
    assert!(!ids.is_empty());
    let bad: BTreeSet<String> = files("fixtures/guard/bad/catalog")
        .iter()
        .map(|p| format!("catalog/{}", p.file_stem().unwrap().to_string_lossy()))
        .collect();
    assert_eq!(bad, ids);
    for id in ids {
        let path = root().join("fixtures/guard/bad").join(format!("{id}.json"));
        let seen: BTreeSet<String> = guard::lint_in(&read(&path), &catalog)
            .into_iter()
            .map(|s| s.rule)
            .collect();
        assert_eq!(seen, BTreeSet::from([id.clone()]), "{id}");
        assert_eq!(fired(&path), BTreeSet::new(), "{id}: seen with no catalog");
    }
}

#[test]
fn no_ok_fixture_fires_a_rule() {
    let ok = files("fixtures/guard/ok");
    assert!(ok.len() >= 2);
    for path in ok {
        assert_eq!(guard::lint(&read(&path), &[]), [], "{}", path.display());
    }
}

fn fence_json(text: &str) -> &str {
    text.split_once("```json\n").unwrap().1.split_once("\n```").unwrap().0
}

fn pairs() -> (Catalog, Vec<(String, String, String)>) {
    let md = std::fs::read_to_string(root().join("skill/blocks/rules.md")).unwrap();
    let (_, tail) = md.split_once("\n## Incorrect and Correct\n").unwrap();
    let mut parts = tail.split("\n### `");
    let catalog = Catalog::read(fence_json(parts.next().unwrap())).unwrap();
    let pairs = parts
        .map(|p| {
            let (id, rest) = p.split_once('`').unwrap();
            let (bad, good) = rest.split_once("\nCorrect:\n").unwrap();
            let bad = bad.split_once("\nIncorrect:\n").unwrap().1;
            (id.to_string(), bad.to_string(), good.to_string())
        })
        .collect();
    (catalog, pairs)
}

fn assert_every_rule_a_screen_can_hit_is_paired(pairs: &[(String, String, String)]) {
    let paired: BTreeSet<&str> = pairs.iter().map(|(id, _, _)| id.as_str()).collect();
    let none = [
        "css/no-restyle",
        "guard/baseline-grew",
        "guard/baseline-stale",
        "guard/capability-undeclared",
        "guard/handlers-unlisted",
        "guard/seed-missing",
        "guard/state-fixtures",
        "guard/unused-ignore",
        "explore/error-screen",
        "explore/sent-differs",
        "explore/unanswered",
        "explore/unstable",
        "render/frame-budget",
        "skill/stale",
        "theme/stale",
        "theme/unpinned",
    ];
    let no_pair = |id: &str| none.contains(&id) || id.starts_with("contract/");
    let want: BTreeSet<&str> = RULES.iter().map(|r| r.id).filter(|id| !no_pair(id)).collect();
    assert_eq!(paired, want);
    let md = std::fs::read_to_string(root().join("skill/blocks/rules.md")).unwrap();
    let listed = RULES
        .iter()
        .filter(|r| no_pair(r.id))
        .map(|r| {
            if r.id.split_once('/').is_some_and(|(dir, _)| root().join(dir).is_dir()) {
                r.id.to_string()
            } else {
                format!("`{}`", r.id)
            }
        })
        .collect::<Vec<_>>()
        .join(", ");
    assert!(md.contains(&format!("\nNo pair: {listed}.")), "the rules with no pair");
}

fn pair_screen(half: &str) -> Built {
    Built::new(serde_json::from_str(fence_json(half)).unwrap())
}

#[test]
fn rules_md_shows_a_pair_for_every_rule_a_screen_can_hit_and_the_guard_flags_each_incorrect_alone() {
    let (catalog, pairs) = pairs();
    assert_every_rule_a_screen_can_hit_is_paired(&pairs);
    let mut judged = 0;
    for (id, bad, good) in &pairs {
        let lint = |half: &str| -> BTreeSet<String> {
            let screen = pair_screen(half);
            let seen = if id.starts_with("catalog/") {
                guard::lint_in(&screen, &catalog)
            } else {
                guard::lint(&screen, &[])
            };
            seen.into_iter().map(|s| s.rule).collect()
        };
        if id.starts_with("css/") {
            assert!(bad.starts_with("\n```css\n") && good.starts_with("\n```css\n"), "{id}");
            continue;
        }
        if id == "guard/hatch-grew" {
            assert_eq!(lint(bad), BTreeSet::new(), "{id}: Incorrect");
            assert_eq!(lint(good), BTreeSet::new(), "{id}: Correct");
            assert!(!guard::hatches(&pair_screen(bad), &[]).is_empty(), "{id}: Incorrect");
            assert_eq!(guard::hatches(&pair_screen(good), &[]), [], "{id}: Correct");
            continue;
        }
        if id.starts_with("render/") {
            assert!(bad.starts_with("\n```json\n"), "{id}");
            assert_eq!(lint(good), BTreeSet::new(), "{id}");
            continue;
        }
        assert_eq!(lint(bad), BTreeSet::from([id.clone()]), "{id}: Incorrect");
        assert_eq!(lint(good), BTreeSet::new(), "{id}: Correct");
        judged += 1;
    }
    assert!(judged > 0);
}
