use serde_json::Value;

use crate::check::{Repo, BAD, CONFIG, OK};

const PRIMARY_TWICE: &str = include_str!("../../../fixtures/guard/bad/lint/primary-twice.json");
const NESTING: &str = include_str!("../../../fixtures/guard/bad/lint/nesting.json");
const CARD_NESTED: &str = include_str!("../../../fixtures/guard/bad/card/nested.json");
const OLD_KIND: &str = include_str!("../../../fixtures/guard/bad/lint/old-kind.json");

fn auto_fixable_repo(name: &str) -> Repo {
    let r = Repo::new(name);
    r.write(
        ".blocks/guard.json",
        "{\n  \"screens\": [\"screens\"],\n  \"css\": [\"web/app.css\"],\n  \"handlers\": [\"*\"]\n}\n",
    );
    r.write("screens/clean.json", OK);
    r.write("screens/primary.json", PRIMARY_TWICE);
    r.write("screens/nesting.json", NESTING);
    r.write("screens/card_nested.json", CARD_NESTED);
    r.write("screens/old.json", OLD_KIND);
    r.write(
        "web/app.css",
        ".shell {\n  background: #f7f7f6;\n  color: #1c1c1c;\n  border: 1px solid #e5e5e3;\n}\n",
    );
    r.write(
        ".blocks/baseline/clean.json",
        "{\n  \"guard\": 1,\n  \"known\": [\n    { \"rule\": \"lint/title-long\", \"at\": \"screen#s\" }\n  ]\n}\n",
    );
    r.write(
        ".blocks/ignore/clean.json",
        "[\n  { \"rule\": \"lint/title-long\", \"at\": \"screen#s\", \"reason\": \"stale\" }\n]\n",
    );
    r.commit("initial");
    r
}

fn read_all(r: &Repo, paths: &[&str]) -> Vec<Option<String>> {
    paths
        .iter()
        .map(|p| std::fs::read_to_string(r.0.join(p)).ok())
        .collect()
}

#[test]
fn check_fix_dry_run_previews_unified_diffs_without_modifying_files() {
    let r = auto_fixable_repo("fix-dry-run");
    let tracked = [
        ".blocks/guard.json",
        "screens/primary.json",
        "screens/nesting.json",
        "screens/card_nested.json",
        "screens/old.json",
        "web/app.css",
        ".blocks/baseline/clean.json",
        ".blocks/ignore/clean.json",
    ];
    let before = read_all(&r, &tracked);

    let (code, stdout, stderr) = r.run(&["--fix", "--dry-run"]);
    assert_eq!(code, 1, "stdout:\n{stdout}\nstderr:\n{stderr}");
    assert!(
        stdout.contains("would fix theme/unpinned .blocks/guard.json"),
        "{stdout}"
    );
    assert!(
        stdout.contains("would fix lint/primary-twice screens/primary.json"),
        "{stdout}"
    );
    assert!(
        stdout.contains("would fix lint/nesting screens/nesting.json"),
        "{stdout}"
    );
    assert!(
        stdout.contains("would fix card/nested screens/card_nested.json"),
        "{stdout}"
    );
    assert!(stdout.contains("would fix lint/old-kind screens/old.json"), "{stdout}");
    assert!(stdout.contains("would fix css/no-restyle web/app.css"), "{stdout}");
    assert!(
        stdout.contains("would fix guard/baseline-stale .blocks/baseline/clean.json"),
        "{stdout}"
    );
    assert!(
        stdout.contains("would fix guard/unused-ignore .blocks/ignore/clean.json"),
        "{stdout}"
    );
    assert!(stdout.contains("dry run, no files written"), "{stdout}");
    assert!(stdout.contains("--- a/web/app.css"), "{stdout}");
    assert!(stdout.contains("+++ /dev/null"), "{stdout}");
    assert_eq!(read_all(&r, &tracked), before);
}

#[test]
fn check_fix_resolves_all_supported_safe_rules_and_is_idempotent() {
    let r = auto_fixable_repo("fix-apply");
    let tracked = [
        ".blocks/guard.json",
        "screens/primary.json",
        "screens/nesting.json",
        "screens/card_nested.json",
        "screens/old.json",
        "web/app.css",
        ".blocks/baseline/clean.json",
        ".blocks/ignore/clean.json",
    ];

    let (code, stdout, stderr) = r.run(&["--fix"]);
    assert_eq!(code, 0, "stdout:\n{stdout}\nstderr:\n{stderr}");
    assert!(stdout.contains("fixed theme/unpinned .blocks/guard.json"), "{stdout}");
    assert!(
        stdout.contains("fixed lint/primary-twice screens/primary.json"),
        "{stdout}"
    );
    assert!(stdout.contains("fixed lint/nesting screens/nesting.json"), "{stdout}");
    assert!(
        stdout.contains("fixed card/nested screens/card_nested.json"),
        "{stdout}"
    );
    assert!(stdout.contains("fixed lint/old-kind screens/old.json"), "{stdout}");
    assert!(stdout.contains("fixed css/no-restyle web/app.css"), "{stdout}");
    assert!(
        stdout.contains("fixed guard/baseline-stale .blocks/baseline/clean.json"),
        "{stdout}"
    );
    assert!(
        stdout.contains("fixed guard/unused-ignore .blocks/ignore/clean.json"),
        "{stdout}"
    );
    assert!(stdout.contains("PASS"), "{stdout}");

    assert!(!r.0.join(".blocks/baseline/clean.json").exists());
    assert!(!r.0.join(".blocks/ignore/clean.json").exists());

    let primary_after = std::fs::read_to_string(r.0.join("screens/primary.json")).unwrap();
    assert!(primary_after.contains("\"action\": \"ship\""));
    assert!(primary_after.contains("\"action\": \"stage\""));

    let (plain_code, plain_json, plain_err) = r.check_json(&[]);
    assert_eq!(plain_code, 0, "{plain_json}\n{plain_err}");
    assert_eq!(plain_json["new"].as_array().unwrap().len(), 0);
    assert_eq!(plain_json["warned"].as_array().unwrap().len(), 0);

    let after_first = read_all(&r, &tracked);
    let (second_code, second_stdout, second_err) = r.run(&["--fix"]);
    assert_eq!(second_code, 0, "stdout:\n{second_stdout}\nstderr:\n{second_err}");
    assert!(!second_stdout.contains("fixed "), "{second_stdout}");
    assert_eq!(read_all(&r, &tracked), after_first);
}

#[test]
fn check_fix_preserves_unfixable_findings_and_reports_them_after_recheck() {
    let r = Repo::new("fix-mixed");
    r.write(
        ".blocks/guard.json",
        r#"{ "screens": ["screens"], "css": ["web/app.css"], "theme": "default", "handlers": ["*"] }"#,
    );
    let mixed_screen = PRIMARY_TWICE.replace(
        "\"title\": \"Queue\"",
        "\"title\": \"A screen title that is deliberately far longer than sixty characters total\"",
    );
    r.write("screens/mixed.json", &mixed_screen);
    r.write(
        "web/app.css",
        ".card-wrap {\n  background: #f7f7f6;\n  border-color: #ff00aa;\n}\n",
    );
    r.commit("mixed");

    let (code, json, stderr) = r.check_json(&["--fix"]);
    assert_eq!(code, 1, "json:\n{json}\nstderr:\n{stderr}");
    assert!(
        stderr.contains("fixed lint/primary-twice screens/mixed.json"),
        "{stderr}"
    );
    assert!(stderr.contains("fixed css/no-restyle web/app.css"), "{stderr}");

    let remaining: Vec<&str> = json["new"]
        .as_array()
        .unwrap()
        .iter()
        .map(|f| f["rule"].as_str().unwrap())
        .collect();
    assert_eq!(remaining, ["lint/title-long", "css/no-restyle"]);
    assert!(json["new"][1]["message"].as_str().unwrap().contains("#ff00aa"));

    let css_after = std::fs::read_to_string(r.0.join("web/app.css")).unwrap();
    assert!(css_after.contains("background: var(--bg);"));
    assert!(css_after.contains("border-color: #ff00aa;"));
}

#[test]
fn check_json_emits_structured_fix_patch_only_for_auto_fixable_findings() {
    let r = auto_fixable_repo("fix-json");
    r.write("screens/unfixable.json", BAD);

    let (code, json, stderr) = r.check_json(&[]);
    assert_eq!(code, 1, "{json}\n{stderr}");

    let all: Vec<&Value> = json["new"]
        .as_array()
        .unwrap()
        .iter()
        .chain(json["warned"].as_array().unwrap())
        .collect();

    for rule in [
        "theme/unpinned",
        "lint/primary-twice",
        "lint/nesting",
        "card/nested",
        "lint/old-kind",
        "css/no-restyle",
        "guard/baseline-stale",
        "guard/unused-ignore",
    ] {
        let hit = all
            .iter()
            .find(|f| f["rule"].as_str() == Some(rule))
            .unwrap_or_else(|| panic!("missing finding for {rule} in {json}"));
        let patch = hit
            .get("fix_patch")
            .unwrap_or_else(|| panic!("missing fix_patch for {rule}: {hit}"));
        assert!(patch["file"].as_str().is_some_and(|s| !s.is_empty()), "{patch}");
        assert!(patch["summary"].as_str().is_some_and(|s| !s.is_empty()), "{patch}");
        assert!(patch["before"].as_str().is_some_and(|s| !s.is_empty()), "{patch}");
        assert!(patch["after"].as_str().is_some_and(|s| !s.is_empty()), "{patch}");
        assert!(patch["diff"].as_str().is_some_and(|s| s.contains("--- a/")), "{patch}");
    }

    let unfixable = all
        .iter()
        .find(|f| f["rule"].as_str() == Some("lint/title-long"))
        .expect("missing lint/title-long");
    assert!(unfixable.get("fix_patch").is_none(), "{unfixable}");
}

#[test]
fn check_fix_flag_validation_rejects_invalid_combinations() {
    let r = Repo::new("fix-flags");
    r.write(".blocks/guard.json", CONFIG);
    r.write("screens/a.json", OK);
    r.write(
        ".blocks/baseline/a.json",
        "{\n  \"guard\": 1,\n  \"known\": [{ \"rule\": \"lint/title-long\", \"at\": \"screen#s\" }]\n}\n",
    );

    let (code, _, stderr) = r.run(&["--dry-run"]);
    assert_eq!(code, 2, "{stderr}");
    assert!(stderr.contains("--dry-run: unknown flag"), "{stderr}");

    let (code2, _, stderr2) = r.run(&["--fix", "--app", "http://127.0.0.1:1"]);
    assert_eq!(code2, 2, "{stderr2}");
    assert!(stderr2.contains("--fix and --app are separate modes"), "{stderr2}");

    let (code3, _, stderr3) = r.run(&["--fix", "--dry-run", "--tighten"]);
    assert_eq!(code3, 2, "{stderr3}");
    assert!(
        stderr3.contains("--dry-run cannot be combined with --tighten"),
        "{stderr3}"
    );
    assert!(r.0.join(".blocks/baseline/a.json").exists());
}

#[test]
fn check_json_emits_fix_patch_for_multiline_css_declaration() {
    let r = Repo::new("fix-multiline-css");
    r.write(
        ".blocks/guard.json",
        "{\n  \"screens\": [\"screens\"],\n  \"css\": [\"web/app.css\"],\n  \"theme\": \"default\",\n  \"handlers\": [\"*\"]\n}\n",
    );
    r.write("screens/a.json", OK);
    r.write("web/app.css", ".panel {\n  background:\n    #f7f7f6;\n}\n");

    let (code, json, stderr) = r.check_json(&[]);
    assert_eq!(code, 1, "{json}\n{stderr}");
    let finding = json["new"]
        .as_array()
        .unwrap()
        .iter()
        .find(|f| f["rule"].as_str() == Some("css/no-restyle"))
        .expect("missing css/no-restyle finding");
    let patch = finding.get("fix_patch").expect("missing fix_patch on multiline css");
    assert_eq!(patch["after"].as_str(), Some("var(--bg)"));
    assert_eq!(patch["line"].as_u64(), Some(3));
}

#[test]
fn check_fix_preserves_inset_frame_section_cards() {
    let r = Repo::new("fix-inset-frame");
    r.write(".blocks/guard.json", CONFIG);
    let cards = serde_json::json!([
        { "id": "summary", "subtitle": "Healthy", "title": "Status", "type": "card" },
        { "blocks": [{ "id": "t1", "markdown": "All checks green.", "type": "text" }], "id": "details", "title": "Metrics", "type": "card" }
    ]);
    let cta = serde_json::json!({
        "buttons": [
            { "action": "ship", "id": "ship", "label": "Ship", "style": "primary", "type": "button" },
            { "action": "stage", "id": "stage", "label": "Stage", "style": "primary", "type": "button" }
        ],
        "id": "actions", "title": "Release", "type": "card"
    });
    let screen = serde_json::json!({
        "blocks": [{ "blocks": cards, "frame": "inset", "header": "Highlights", "id": "inset", "type": "section" }, cta],
        "id": "s", "title": "Overview", "type": "screen"
    });
    r.write(
        "screens/inset.json",
        &(serde_json::to_string_pretty(&screen).unwrap() + "\n"),
    );

    let (dry_code, dry_out, dry_err) = r.run(&["--fix", "--dry-run"]);
    assert_eq!(dry_code, 1, "stdout:\n{dry_out}\nstderr:\n{dry_err}");
    assert!(
        dry_out.contains("would fix lint/primary-twice screens/inset.json"),
        "{dry_out}"
    );
    assert!(!dry_out.contains("lint/nesting"), "{dry_out}");
    assert!(dry_out.contains("1 fix available"), "{dry_out}");

    let (code, out, err) = r.run(&["--fix"]);
    assert_eq!(code, 0, "stdout:\n{out}\nstderr:\n{err}");
    assert!(out.contains("1 fix applied."), "{out}");
    assert!(!out.contains("lint/nesting"), "{out}");

    let after: Value = serde_json::from_str(&std::fs::read_to_string(r.0.join("screens/inset.json")).unwrap()).unwrap();
    let inset_blocks = after["blocks"][0]["blocks"].as_array().unwrap();
    assert_eq!(inset_blocks.len(), 2);
    assert_eq!(inset_blocks[0]["type"], "card");
    assert_eq!(inset_blocks[1]["type"], "card");
}

#[test]
fn check_json_css_fix_patch_matches_exact_hex_and_skips_unfixable_same_line() {
    let r = Repo::new("fix-css-exact");
    r.write(
        ".blocks/guard.json",
        "{\n  \"screens\": [\"screens\"],\n  \"css\": [\"web/app.css\"],\n  \"theme\": \"default\",\n  \"handlers\": [\"*\"]\n}\n",
    );
    r.write("screens/a.json", OK);
    r.write(
        "web/app.css",
        ".mix { background: linear-gradient(#fff, #fff000); color: #1c1c1c !important; border-color: rgb(1, 2, 3); }\n",
    );

    let (code, json, stderr) = r.check_json(&[]);
    assert_eq!(code, 1, "{json}\n{stderr}");
    let findings = json["new"].as_array().unwrap();

    let f_fff = findings
        .iter()
        .find(|f| f["message"].as_str().is_some_and(|m| m.contains("`#fff`")))
        .expect("missing #fff finding");
    assert_eq!(f_fff["fix_patch"]["before"].as_str(), Some("#fff"));

    let f_fff000 = findings
        .iter()
        .find(|f| f["message"].as_str().is_some_and(|m| m.contains("`#fff000`")))
        .expect("missing #fff000 finding");
    assert!(f_fff000.get("fix_patch").is_none(), "{f_fff000}");

    let f_imp = findings
        .iter()
        .find(|f| f["message"].as_str().is_some_and(|m| m.contains("!important")))
        .expect("missing !important finding");
    assert!(f_imp.get("fix_patch").is_none(), "{f_imp}");

    let f_rgb = findings
        .iter()
        .find(|f| f["message"].as_str().is_some_and(|m| m.contains("rgb(...)")))
        .expect("missing rgb finding");
    assert!(f_rgb.get("fix_patch").is_none(), "{f_rgb}");

    let f_fg = findings
        .iter()
        .find(|f| f["message"].as_str().is_some_and(|m| m.contains("`#1c1c1c`")))
        .expect("missing #1c1c1c finding");
    assert_eq!(f_fg["fix_patch"]["after"].as_str(), Some("var(--fg)"));
}

#[test]
fn check_fix_preserves_active_duplicate_waivers_and_root_done_patch() {
    let r = Repo::new("fix-dup-and-done");
    r.write(".blocks/guard.json", CONFIG);
    r.write("screens/base.json", BAD);
    r.write("screens/ig.json", BAD);
    r.write(
        ".blocks/baseline/base.json",
        "{\n  \"guard\": 1,\n  \"known\": [\n    { \"rule\": \"lint/title-long\", \"at\": \"screen#s\", \"reason\": \"active\" },\n    { \"rule\": \"lint/title-long\", \"at\": \"screen#s\", \"reason\": \"dup\" }\n  ]\n}\n",
    );
    r.write(
        ".blocks/ignore/ig.json",
        "[\n  { \"rule\": \"lint/title-long\", \"at\": \"screen#s\", \"reason\": \"active\" },\n  { \"rule\": \"lint/title-long\", \"at\": \"screen#s\", \"reason\": \"dup\" }\n]\n",
    );
    r.write(
        "screens/done2.json",
        r#"{
  "type": "screen",
  "id": "s",
  "title": "Review",
  "done": { "type": "button", "id": "fin", "label": "Done", "action": "fin", "style": "primary" },
  "blocks": [
    { "type": "button", "id": "a", "label": "Alpha", "action": "a", "style": "primary" },
    { "type": "button", "id": "b", "label": "Beta", "action": "b", "style": "primary" }
  ]
}
"#,
    );

    let (jcode, json, jerr) = r.check_json(&[]);
    assert_eq!(jcode, 1, "{json}\n{jerr}");
    let done_findings: Vec<&Value> = json["new"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|f| f["file"] == "screens/done2.json" && f["rule"] == "lint/primary-twice")
        .collect();
    assert_eq!(done_findings.len(), 3, "{done_findings:?}");
    for f in &done_findings {
        assert!(f.get("fix_patch").is_some(), "missing fix_patch: {f}");
    }

    let (code, out, err) = r.run(&["--fix"]);
    assert_eq!(code, 0, "stdout:\n{out}\nstderr:\n{err}");
    assert!(out.contains("PASS"), "{out}");

    let base_after = std::fs::read_to_string(r.0.join(".blocks/baseline/base.json")).unwrap();
    assert!(base_after.contains("\"active\""), "{base_after}");
    assert!(!base_after.contains("\"dup\""), "{base_after}");

    let ig_after = std::fs::read_to_string(r.0.join(".blocks/ignore/ig.json")).unwrap();
    assert!(ig_after.contains("\"active\""), "{ig_after}");
    assert!(!ig_after.contains("\"dup\""), "{ig_after}");
}
