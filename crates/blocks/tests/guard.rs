use std::collections::BTreeSet;
use std::path::{Path, PathBuf};

use blocks::catalog::Catalog;
use blocks::guard::{self, Severity, RULES, VERSION};
use blocks::Built;

#[path = "guard/parity.rs"]
mod parity;

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

fn read(path: &Path) -> Built {
    Built::new(serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap())
}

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
    for r in RULES {
        assert!(ids.insert(r.id), "{}: the id twice", r.id);
        assert!(!r.what.trim().is_empty(), "{}: no what", r.id);
        assert!(r.fix.ends_with('.') && r.fix.len() > 10, "{}: no fix sentence", r.id);
        assert!((1..=VERSION).contains(&r.since), "{}: since {}", r.id, r.since);
        let (engine, name) = r.id.split_once('/').unwrap();
        assert!(
            ["lint", "render", "css", "explore", "guard", "catalog", "theme"].contains(&engine),
            "{}",
            r.id
        );
        assert!(
            !name.is_empty() && name.chars().all(|c| c.is_ascii_lowercase() || c == '-'),
            "{}",
            r.id
        );
        assert_eq!(guard::rule(r.id), Some(*r));
    }
    assert_eq!(RULES.len(), 64);
    assert_eq!(guard::rule("lint/nope"), None);
}

#[test]
fn every_lint_rule_has_a_bad_fixture_that_fires_it_and_no_other() {
    let lint: BTreeSet<String> = RULES
        .iter()
        .filter(|r| r.id.starts_with("lint/"))
        .map(|r| r.id.to_string())
        .collect();
    assert_eq!(lint.len(), 28);
    let bad: BTreeSet<String> = files("fixtures/guard/bad/lint")
        .iter()
        .map(|p| format!("lint/{}", p.file_stem().unwrap().to_string_lossy()))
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
    assert_eq!(ids.len(), 8);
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

#[test]
fn a_finding_carries_its_rules_fix_and_names_the_block_by_its_ids() {
    let path = root().join("fixtures/guard/bad/lint/label-long.json");
    let seen = guard::lint(&read(&path), &[]);
    let found: Vec<_> = seen
        .into_iter()
        .map(|s| guard::finding(s, "fixtures/guard/bad/lint/label-long.json").unwrap())
        .collect();
    assert_eq!(found.len(), 1);
    let f = &found[0];
    assert_eq!(f.at, "screen#s/button#go");
    assert_eq!(f.severity, Severity::Error);
    assert_eq!(f.file, "fixtures/guard/bad/lint/label-long.json");
    assert_eq!(
        f.message,
        "a button, act or chip label, or a message's or tool's name, over 30 characters, or a badge over 20: 38 characters"
    );
    assert_eq!(f.fix, guard::rule("lint/label-long").unwrap().fix);
    let json = serde_json::to_value(f).unwrap();
    assert_eq!(json["severity"], "error");
    assert_eq!(json["fix"], f.fix.as_str());
}

#[test]
fn a_placeholder_finding_names_the_block_and_the_word() {
    let path = root().join("fixtures/guard/bad/lint/placeholder.json");
    let found: Vec<_> = guard::lint(&read(&path), &[])
        .into_iter()
        .map(|s| guard::finding(s, "placeholder.json").unwrap())
        .collect();
    let what = guard::rule("lint/placeholder").unwrap().what;
    let got: Vec<_> = found.iter().map(|f| (f.at.as_str(), f.message.as_str())).collect();
    assert_eq!(
        got,
        [
            ("screen#s/text#intro", format!("{what}: `ipsum`").as_str()),
            ("screen#s/text#intro", format!("{what}: `lorem`").as_str()),
        ]
    );
}

#[test]
fn a_block_with_no_id_is_named_by_its_place_among_its_kind() {
    let path = root().join("fixtures/guard/bad/lint/depth.json");
    let at: Vec<String> = guard::lint(&read(&path), &[]).into_iter().map(|s| s.at).collect();
    let deep = "screen#s/list~0/list~0/list~0/list~0/list~0/list~0/text~0";
    assert_eq!(at, [deep]);
    let level = root().join("fixtures/guard/bad/lint/level-blocks.json");
    let mut built = read(&level).value().clone();
    built["blocks"][12]["id"] = "last".into();
    let walk = guard::lint(&Built::new(built), &[]);
    assert_eq!(walk.len(), 1);
    assert_eq!(walk[0].at, "screen#s");
}

#[test]
fn a_seen_of_no_rule_makes_no_finding() {
    let seen: guard::Seen = serde_json::from_str(r#"{"rule": "render/nope", "at": "", "detail": ""}"#).unwrap();
    assert_eq!(guard::finding(seen, "x.json"), None);
    let probe: guard::Seen = serde_json::from_str(
        r#"{"rule": "css/fixed-width", "at": "", "detail": "480 px", "file": "app.css", "line": 7}"#,
    )
    .unwrap();
    let f = guard::finding(probe, "fixtures/screens/queue.json").unwrap();
    assert_eq!((f.file.as_str(), f.line), ("app.css", Some(7)));
    assert_eq!(f.fix, "Use `max-width`, or a width in `%`.");
}

#[cfg(feature = "schema")]
#[test]
fn codegen_refuses_an_example_with_a_finding() {
    let tmp = Path::new(env!("CARGO_TARGET_TMPDIR")).join("skill-bad-example");
    let ok = tmp.join("fixtures/guard/ok");
    std::fs::create_dir_all(&ok).unwrap();
    std::fs::copy(
        root().join("fixtures/guard/bad/lint/title-long.json"),
        ok.join("long.json"),
    )
    .unwrap();
    let e = blocks::codegen::write(&tmp).unwrap_err().to_string();
    assert!(
        e.contains("fixtures/guard/ok/long.json: an example with a finding: lint/title-long"),
        "{e}"
    );
    assert!(!tmp.join("skill/blocks/examples").exists());
}

fn answer(a: &blocks::Action) -> blocks::Answer {
    let ops = match a.action.as_str() {
        "go" => serde_json::json!([{ "op": "merge", "id": "gone", "fields": { "title": "x" } }]),
        _ => serde_json::json!([]),
    };
    serde_json::from_value(serde_json::json!({ "ops": ops })).unwrap()
}

fn steps(json: serde_json::Value) -> Vec<blocks::tree::Step> {
    serde_json::from_value(json).unwrap()
}

#[test]
fn a_seeded_walk_finds_the_bad_answer_and_shrinks_it_to_its_shortest_steps() {
    use guard::explore::{replay, shrink, walk};
    let screen = read(&root().join("fixtures/guard/bad/explore/error-screen.json"));
    assert_eq!(guard::lint(&screen, &[]), []);
    let w = walk(&screen, &[], 7, 30, &mut |a| Some(Ok(answer(a))));
    assert_eq!(
        w,
        walk(&screen, &[], 7, 30, &mut |a| Some(Ok(answer(a)))),
        "the same seed walks the same"
    );
    assert_ne!(w.steps, walk(&screen, &[], 8, 30, &mut |a| Some(Ok(answer(a)))).steps);
    let at = "screen#s/section#box/button#go";
    assert_eq!(
        (w.seen.len(), w.seen[0].rule.as_str(), w.seen[0].at.as_str()),
        (1, "explore/error-screen", at)
    );
    assert!(w.steps.len() > 4, "{:?}", w.steps);
    assert_eq!(w.sent.last().unwrap().action, "go");
    let mut tries = 0;
    let short = shrink(
        &w.steps,
        &mut |s| {
            tries += 1;
            replay(&screen, &[], s)
                .seen
                .iter()
                .any(|x| x.rule == "explore/error-screen" && x.at == at)
        },
        40,
    );
    assert!(tries <= 40);
    let want = steps(serde_json::json!([
        { "tap": { "id": "more" } },
        { "tap": { "id": "go" } },
        { "answer": { "ops": [{ "op": "merge", "id": "gone", "fields": { "title": "x" } }] } }
    ]));
    assert_eq!(short, want);
    assert_eq!(replay(&screen, &[], &short).seen, w.seen);
    assert_eq!(
        replay(&screen, &[], &want[1..]).seen,
        [],
        "go is hidden until more is tapped"
    );
}

#[test]
fn an_action_with_no_answer_or_an_error_answer_is_seen_and_the_harness_must_send_what_was_declared() {
    use guard::explore::{replay, sent_differs, walk};
    let screen = read(&root().join("fixtures/guard/bad/explore/error-screen.json"));
    let w = walk(&screen, &[], 3, 30, &mut |_| None);
    assert_eq!(w.seen[0].rule, "explore/unanswered");
    let refused = replay(
        &screen,
        &[],
        &steps(serde_json::json!([{ "tap": { "id": "a" } }, { "refuse": { "toast": "down" } }])),
    );
    assert_eq!(refused.seen[0].rule, "explore/error-screen");
    assert_eq!(refused.seen[0].detail, "down");
    assert_eq!(sent_differs(&refused.sent, &["a".into()]), None);
    let differs = sent_differs(&refused.sent, &[]).unwrap();
    assert_eq!(
        (differs.rule.as_str(), differs.detail.as_str()),
        ("explore/sent-differs", r#"sent [], declared ["a"]"#)
    );
    let typed = walk(
        &read(&root().join("fixtures/guard/ok/ok-sheet.json")),
        &[],
        1,
        30,
        &mut |a| Some(Ok(answer(a))),
    );
    assert_eq!(typed.seen, []);
}

#[test]
fn a_message_widens_label_long_label_empty_and_empty_state() {
    let msg = |name: &str, blocks: serde_json::Value, files: serde_json::Value| {
        let m = serde_json::json!({"type": "message", "id": "m", "role": "agent", "name": name, "blocks": blocks, "files": files});
        let s = serde_json::json!({"type": "screen", "id": "s", "title": "Thread", "blocks": [m]});
        guard::lint(&Built::new(s), &[])
            .into_iter()
            .map(|x| (x.rule, x.detail))
            .collect::<Vec<_>>()
    };
    let tool = serde_json::json!([{"type": "tool", "id": "t", "name": "", "state": "done"}]);
    let file = serde_json::json!([{"name": " ", "tap": {"url": "/f"}}]);
    let long = "a name that runs past thirty characters";
    assert_eq!(
        msg(long, serde_json::json!([]), file.clone()),
        [
            ("lint/label-empty".into(), "a blank attachment name".into()),
            ("lint/label-long".into(), "39 characters".into()),
        ]
    );
    assert_eq!(
        msg("Scout", tool, serde_json::json!([])),
        [("lint/label-empty".into(), "a blank name".into())]
    );
    assert_eq!(
        msg("Scout", serde_json::json!([]), serde_json::json!([])),
        [("lint/empty-state".into(), "an empty message".into())]
    );
    assert_eq!(
        msg(
            "Scout",
            serde_json::json!([]),
            serde_json::json!([{"name": "a.pdf", "tap": {"url": "/f"}}])
        ),
        []
    );
}

fn pairs() -> (Catalog, Vec<(String, String, String)>) {
    let md = std::fs::read_to_string(root().join("skill/blocks/rules.md")).unwrap();
    let (_, tail) = md.split_once("\n## Incorrect and Correct\n").unwrap();
    let json = |t: &str| {
        t.split_once("```json\n")
            .unwrap()
            .1
            .split_once("\n```")
            .unwrap()
            .0
            .to_string()
    };
    let mut parts = tail.split("\n### `");
    let catalog = Catalog::read(&json(parts.next().unwrap())).unwrap();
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
        "guard/baseline-grew",
        "guard/baseline-stale",
        "guard/handlers-unlisted",
        "guard/seed-missing",
        "guard/unused-ignore",
        "explore/error-screen",
        "explore/sent-differs",
        "explore/unanswered",
        "explore/unstable",
        "render/frame-budget",
        "theme/stale",
        "theme/unpinned",
    ];
    let want: BTreeSet<&str> = RULES.iter().map(|r| r.id).filter(|id| !none.contains(id)).collect();
    assert_eq!(paired, want);
    let md = std::fs::read_to_string(root().join("skill/blocks/rules.md")).unwrap();
    let listed = RULES
        .iter()
        .filter(|r| none.contains(&r.id))
        .map(|r| format!("`{}`", r.id))
        .collect::<Vec<_>>()
        .join(", ");
    assert!(md.contains(&format!("\nNo pair: {listed}.")), "the rules with no pair");
}

fn pair_screen(half: &str) -> Built {
    let text = half.split_once("```json\n").unwrap().1.split_once("\n```").unwrap().0;
    Built::new(serde_json::from_str(text).unwrap())
}

#[test]
fn rules_md_shows_a_pair_for_every_rule_a_screen_can_hit_and_the_guard_flags_each_incorrect_alone() {
    let (catalog, pairs) = pairs();
    assert_every_rule_a_screen_can_hit_is_paired(&pairs);
    let mut judged = 0;
    for (id, bad, good) in &pairs {
        let screen = pair_screen;
        let lint = |half: &str| -> BTreeSet<String> {
            let screen = screen(half);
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
        if id.starts_with("guard/") {
            assert_eq!(lint(bad), BTreeSet::new(), "{id}: Incorrect");
            assert_eq!(lint(good), BTreeSet::new(), "{id}: Correct");
            assert!(!guard::hatches(&screen(bad), &[]).is_empty(), "{id}: Incorrect");
            assert_eq!(guard::hatches(&screen(good), &[]), [], "{id}: Correct");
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
    assert_eq!(judged, 36);
}

#[test]
fn catalog_media_covers_a_sidebar_links_and_items_image_icon() {
    let json = std::fs::read_to_string(root().join("fixtures/guard/bad/catalog.json")).unwrap();
    let catalog = Catalog::read(&json).unwrap();
    let media = |link: &str, item: &str| {
        let screen = Built::new(
            serde_json::from_value(serde_json::json!({
                "type": "screen", "id": "s", "title": "Agents",
                "blocks": [{"type": "sidebar", "id": "side", "label": "agents",
                    "groups": [{"links": [{"label": "Scout", "href": "#scout", "image": item}]}],
                    "footer": [{"label": "Mira", "href": "#mira", "image": link}]}]
            }))
            .unwrap(),
        );
        guard::lint_in(&screen, &catalog)
            .into_iter()
            .filter(|s| s.rule == "catalog/media")
            .map(|s| s.detail)
            .collect::<Vec<_>>()
    };
    let ok = "https://cdn.example/a.svg";
    assert_eq!(media(ok, ok), Vec::<String>::new());
    let link = media("https://evil.example/a.svg", ok);
    let item = media(ok, "data:image/svg+xml;base64,AA==");
    assert_eq!(link.len(), 1, "{link:?}");
    assert!(link[0].starts_with("`https://evil.example/a.svg`"), "{link:?}");
    assert_eq!(item.len(), 1, "{item:?}");
    assert!(item[0].starts_with("`data:image/svg+xml;base64,AA==`"), "{item:?}");
}

#[test]
fn the_menus_fixture_passes_menu_nested_and_every_lint_error() {
    let seen = guard::lint(&read(&root().join("fixtures/blocks/screen-menus.json")), &[]);
    let errors: Vec<&str> = seen
        .iter()
        .filter(|s| guard::rule(&s.rule).is_some_and(|r| r.severity == Severity::Error))
        .map(|s| s.rule.as_str())
        .collect();
    assert_eq!(errors, Vec::<&str>::new());
}

#[test]
fn format_mixed_names_both_blocks_for_money_and_for_dates() {
    let mixed = |screen: &Built| -> Vec<(String, String)> {
        guard::lint(screen, &[])
            .into_iter()
            .filter(|s| s.rule == "lint/format-mixed")
            .map(|s| (s.at, s.detail))
            .collect()
    };
    let money = read(&root().join("fixtures/guard/bad/lint/format-mixed.json"));
    assert_eq!(
        mixed(&money),
        [(
            "screen#s/text#note".to_string(),
            "money: `$1,200` in screen#s/stat#revenue, `USD 950` in screen#s/text#note".to_string()
        )]
    );
    assert_eq!(
        mixed(&read(&root().join("fixtures/guard/fixed/lint/format-mixed.json"))),
        []
    );
    let dates = |paid: &str| {
        Built::new(serde_json::json!({
            "type": "screen", "id": "s", "title": "Invoice",
            "blocks": [
                {"type": "text", "id": "due", "markdown": "Due 5 Jan 2026."},
                {"type": "text", "id": "paid", "markdown": paid}
            ]
        }))
    };
    assert_eq!(
        mixed(&dates("Paid on 2026-01-03.")),
        [(
            "screen#s/text#paid".to_string(),
            "dates: `5 Jan 2026` in screen#s/text#due, `2026-01-03` in screen#s/text#paid".to_string()
        )]
    );
    assert_eq!(mixed(&dates("Paid on 03/01/2026.")).len(), 1);
    assert_eq!(mixed(&dates("Paid on 3 Jan 2026.")), []);
}
