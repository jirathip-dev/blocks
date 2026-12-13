use crate::check::{Repo, BAD, CONFIG, OK};

#[test]
fn css_no_restyle_flags_adopter_css_and_html_and_passes_token_styles() {
    let r = Repo::new("css-no-restyle-cli");
    r.write(
        ".blocks/guard.json",
        r#"{ "screens": ["screens"], "theme": "default", "handlers": ["*"], "css": ["assets/app.css"] }"#,
    );
    r.write("screens/a.json", OK);
    r.write("assets/app.css", ".card { color: #ff0000; border-radius: 10px; }\n");
    r.write(
        "assets/index.html",
        "<html><head><style>\n.b-row { background: rgb(1, 2, 3); }\n</style></head></html>\n",
    );

    let (code, o, stderr) = r.check_json(&["--all", "--css", "assets"]);
    assert_eq!(code, 1, "stdout={o} stderr={stderr}");
    let new = o["new"].as_array().unwrap();
    assert_eq!(new.len(), 5, "{o}");
    assert!(new.iter().all(|f| f["rule"] == "css/no-restyle"), "{o}");
    assert!(
        new.iter().all(|f| f["doc"] == "skill/blocks/rules/anti-patterns.md"),
        "{o}"
    );

    r.write(
        "assets/app.css",
        ".app-shell { color: var(--fg); border-radius: var(--radius); }\n",
    );
    r.write(
        "assets/index.html",
        "<html><head><style>\n.app-bar { background: var(--bg); }\n</style></head></html>\n",
    );
    let (code, o, stderr) = r.check_json(&["--all", "--css", "assets"]);
    assert_eq!(code, 0, "stdout={o} stderr={stderr}");
}

#[test]
fn state_fixtures_enforces_coverage_and_allows_reasoned_baseline_waiver() {
    let r = Repo::new("state-fixtures-cli");
    r.write(
        ".blocks/guard.json",
        r#"{ "screens": ["screens"], "theme": "default", "handlers": ["*"], "states": true }"#,
    );
    r.write("screens/inbox.json", OK);
    r.write("screens/about.json", OK);
    r.write(
        ".blocks/baseline/about.json",
        r#"{ "guard": 18, "known": [{ "rule": "guard/state-fixtures", "at": "state/*", "reason": "static screen" }] }"#,
    );

    let (code, o, stderr) = r.check_json(&["--all"]);
    assert_eq!(code, 1, "stdout={o} stderr={stderr}");
    let new = o["new"].as_array().unwrap();
    assert_eq!(new.len(), 4, "{o}");
    assert!(new.iter().all(|f| f["file"] == "screens/inbox.json"), "{o}");
    assert!(new.iter().all(|f| f["rule"] == "guard/state-fixtures"), "{o}");
    assert!(new.iter().all(|f| f["doc"] == "skill/blocks/rules/quality.md"), "{o}");
    assert_eq!(o["known"].as_array().unwrap().len(), 4, "{o}");

    for state in ["empty", "loading", "error", "long"] {
        r.write(&format!("screens/inbox-{state}.json"), OK);
    }
    let (code, o, stderr) = r.check_json(&["--all"]);
    assert_eq!(code, 0, "stdout={o} stderr={stderr}");

    let (code, o, stderr) = r.check_json(&["--tighten"]);
    assert_eq!(
        code, 0,
        "tighten must keep active state waiver: stdout={o} stderr={stderr}"
    );
    let kept: serde_json::Value =
        serde_json::from_str(&std::fs::read_to_string(r.0.join(".blocks/baseline/about.json")).unwrap()).unwrap();
    assert_eq!(kept["known"].as_array().unwrap().len(), 1, "{kept}");
    assert_eq!(kept["known"][0]["rule"], "guard/state-fixtures");
    assert_eq!(kept["known"][0]["reason"], "static screen");

    r.commit("base");
    r.branch();
    r.write("screens/about.json", OK.replace("Queue", "About").as_str());
    r.commit("touch about");
    let (code, o, stderr) = r.check_json(&["--base", "main"]);
    assert_eq!(code, 0, "stdout={o} stderr={stderr}");

    std::fs::remove_file(r.0.join("screens/inbox-empty.json")).unwrap();
    r.commit("drop inbox empty state");
    let (code, o, stderr) = r.check_json(&["--base", "main"]);
    assert_eq!(
        code, 1,
        "deleting a state variant must fail --base: stdout={o} stderr={stderr}"
    );
    let new = o["new"].as_array().unwrap();
    assert_eq!(new.len(), 1, "{o}");
    assert_eq!(new[0]["rule"], "guard/state-fixtures");
    assert_eq!(new[0]["file"], "screens/inbox.json");
    assert_eq!(new[0]["at"], "state/empty");

    r.write("screens/inbox-empty.json", OK);
    for state in ["empty", "loading", "error", "long"] {
        r.write(&format!("screens/about-{state}.json"), OK);
    }
    let (code, o, stderr) = r.check_json(&["--tighten"]);
    assert_eq!(
        code, 0,
        "tighten must prune resolved state waiver: stdout={o} stderr={stderr}"
    );
    let pruned: serde_json::Value =
        serde_json::from_str(&std::fs::read_to_string(r.0.join(".blocks/baseline/about.json")).unwrap()).unwrap();
    assert_eq!(pruned["known"].as_array().unwrap().len(), 0, "{pruned}");
}

#[test]
fn strict_baseline_waivers_and_inline_suppressions_are_rejected_and_text_shows_doc_pointer() {
    let r = Repo::new("strict-waivers-cli");
    r.write(".blocks/guard.json", CONFIG);
    r.write("screens/bad.json", BAD);

    let (code, stdout, stderr) = r.run(&["--all"]);
    assert_eq!(code, 1, "stdout={stdout} stderr={stderr}");
    assert!(
        stdout.contains("doc: skill/blocks/rules/quality.md"),
        "expected doc pointer in text output: {stdout}"
    );

    r.write(
        ".blocks/baseline/bad.json",
        r#"{ "guard": 18, "known": [{ "rule": "lint/title-long", "at": "screen#s" }] }"#,
    );
    let (code, _, stderr) = r.run(&["--all"]);
    assert_eq!(code, 2, "missing reason in v18 baseline must fail setup: {stderr}");
    assert!(stderr.contains("reason"), "{stderr}");

    std::fs::remove_file(r.0.join(".blocks/baseline/bad.json")).unwrap();
    r.write(
        "screens/bad.json",
        include_str!("../../../fixtures/guard/bad/guard/no-inline-waiver.json"),
    );
    let (code, o, stderr) = r.check_json(&["--all"]);
    assert_eq!(code, 1, "stdout={o} stderr={stderr}");
    let new = o["new"].as_array().unwrap();
    assert_eq!(new.len(), 1, "{o}");
    assert_eq!(new[0]["rule"], "guard/no-inline-waiver");
    assert_eq!(new[0]["doc"], "skill/blocks/rules/anti-patterns.md");

    r.write(
        "screens/bad.json",
        "// blocks-ignore lint/title-long\n{ \"type\": \"screen\", \"id\": \"s\", \"title\": \"Queue\", \"blocks\": [] }\n",
    );
    let (code, _, stderr) = r.run(&["--all"]);
    assert_eq!(code, 2, "comment inline waiver must be rejected: {stderr}");
    assert!(stderr.contains("guard/no-inline-waiver"), "{stderr}");
}
