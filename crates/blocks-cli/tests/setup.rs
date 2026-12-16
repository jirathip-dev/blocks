use std::path::{Path, PathBuf};
use std::process::Command;

use serde_json::{json, Value};

const PINNED: &str = r#"{ "screens": ["fixtures/screens"], "theme": "default" }"#;
const LOCK: &str = "[[package]]\nname = \"blocks\"\nversion = \"0.1.0\"\n";

fn repo(name: &str, files: &[(&str, &str)]) -> PathBuf {
    let dir = Path::new(env!("CARGO_TARGET_TMPDIR")).join("setup").join(name);
    if dir.exists() {
        std::fs::remove_dir_all(&dir).unwrap();
    }
    for (path, text) in files {
        let path = dir.join(path);
        std::fs::create_dir_all(path.parent().unwrap()).unwrap();
        std::fs::write(path, text).unwrap();
    }
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

fn setup(dir: &Path) -> (i32, Vec<Value>, String) {
    let out = Command::new(env!("CARGO_BIN_EXE_blocks"))
        .args(["setup", "--json"])
        .current_dir(dir)
        .output()
        .unwrap();
    let lines = String::from_utf8(out.stdout)
        .unwrap()
        .lines()
        .map(|l| serde_json::from_str(l).unwrap())
        .collect();
    (
        out.status.code().unwrap(),
        lines,
        String::from_utf8(out.stderr).unwrap(),
    )
}

fn set_up() -> Vec<(&'static str, &'static str)> {
    vec![
        ("Cargo.toml", "[package]\nname = \"app\"\n"),
        ("Cargo.lock", LOCK),
        (".blocks/guard.json", PINNED),
        ("justfile", "guard:\n    cargo run -p blocks-tool -- check\n"),
    ]
}

#[test]
fn a_fully_set_up_repo_prints_nothing() {
    let (code, lines, err) = setup(&repo("full", &set_up()));
    assert_eq!((code, lines), (0, vec![]), "{err}");
}

#[test]
fn a_repo_that_does_not_use_blocks_prints_nothing() {
    let (code, lines, err) = setup(&repo("unused", &[("Cargo.toml", "[package]\nname = \"app\"\n")]));
    assert_eq!((code, lines), (0, vec![]), "{err}");
}

#[test]
fn a_repo_missing_the_guard_recipe_prints_one_repo_gap_naming_it() {
    let files: Vec<_> = set_up().into_iter().filter(|(p, _)| *p != "justfile").collect();
    let (code, lines, err) = setup(&repo("no-recipe", &files));
    assert_eq!(code, 0, "{err}");
    assert_eq!(lines.len(), 1, "{lines:?}");
    assert_eq!(lines[0]["gap"], "guard-recipe");
    assert_eq!(lines[0]["scope"], "repo");
    assert!(lines[0]["fix"].as_str().unwrap().contains("`guard` recipe"));
}

#[test]
fn an_npm_app_with_no_guard_file_gets_the_guard_config_gap() {
    let (code, lines, err) = setup(&repo(
        "bare",
        &[(
            "package.json",
            r#"{"dependencies": {"@jirathip-dev/blocks": "^0.4.0"}}"#,
        )],
    ));
    assert_eq!(code, 0, "{err}");
    let gaps: Vec<_> = lines.iter().map(|l| (l["gap"].clone(), l["scope"].clone())).collect();
    assert_eq!(gaps, vec![(json!("guard-config"), json!("repo"))]);
    for l in &lines {
        assert_eq!(l.as_object().unwrap().len(), 4, "{l}");
    }
}

#[test]
fn an_unpinned_theme_and_no_dependency_are_repo_gaps() {
    let mut files = set_up();
    files.retain(|(p, _)| *p != "Cargo.lock" && *p != ".blocks/guard.json");
    files.push((".blocks/guard.json", r#"{ "screens": ["fixtures/screens"] }"#));
    let (code, lines, err) = setup(&repo("unpinned", &files));
    assert_eq!(code, 0, "{err}");
    let gaps: Vec<_> = lines.iter().map(|l| l["gap"].clone()).collect();
    assert_eq!(gaps, vec![json!("theme-pin"), json!("component-library")]);
}

#[test]
fn a_repo_in_a_language_with_no_recipe_prints_one_tool_gap() {
    let mut files: Vec<_> = set_up()
        .into_iter()
        .filter(|(p, _)| *p != "Cargo.toml" && *p != "Cargo.lock")
        .collect();
    files.push(("go.mod", "module example.com/app\n"));
    let (code, lines, err) = setup(&repo("go", &files));
    assert_eq!(code, 0, "{err}");
    assert_eq!(lines.len(), 1, "{lines:?}");
    assert_eq!(lines[0]["gap"], "no-recipe-go");
    assert_eq!(lines[0]["scope"], "tool");
}

#[test]
fn setup_refuses_a_call_without_json() {
    let out = Command::new(env!("CARGO_BIN_EXE_blocks"))
        .arg("setup")
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(2));
}
