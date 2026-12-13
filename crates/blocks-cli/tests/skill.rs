use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::process::Command;

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

fn tmp(name: &str) -> PathBuf {
    let dir = Path::new(env!("CARGO_TARGET_TMPDIR")).join(name);
    if dir.exists() {
        std::fs::remove_dir_all(&dir).unwrap();
    }
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

fn tree(dir: &Path) -> BTreeMap<String, String> {
    let mut out = BTreeMap::new();
    let mut todo = vec![dir.to_path_buf()];
    while let Some(d) = todo.pop() {
        for e in std::fs::read_dir(d).unwrap() {
            let p = e.unwrap().path();
            if p.is_dir() {
                todo.push(p);
            } else {
                let rel = p.strip_prefix(dir).unwrap().to_string_lossy().into_owned();
                out.insert(rel, std::fs::read_to_string(&p).unwrap());
            }
        }
    }
    out
}

fn skill(cwd: &Path, to: &Path) -> (i32, String) {
    let out = Command::new(env!("CARGO_BIN_EXE_blocks"))
        .args(["skill", "--to"])
        .arg(to)
        .current_dir(cwd)
        .output()
        .unwrap();
    (
        out.status.code().unwrap(),
        String::from_utf8_lossy(&out.stderr).into_owned(),
    )
}

#[test]
fn skill_to_on_this_repo_is_the_generated_skill_plus_its_examples() {
    let to = tmp("skill-here");
    assert_eq!(skill(&root(), &to), (0, String::new()));
    let mut got = tree(&to);
    let lanes = got.remove("examples/lanes.md").expect("the repo's example `lanes`");
    assert!(lanes.starts_with("# Example: `lanes`\n"), "{lanes}");
    let screen = std::fs::read_to_string(root().join("fixtures/screens/sample-dashboard/lanes.json")).unwrap();
    let want: serde_json::Value = serde_json::from_str(&screen).unwrap();
    assert!(lanes.contains(&serde_json::to_string_pretty(&want).unwrap()));
    let generated = tree(&root().join("skill/blocks"));
    assert!(generated.contains_key("SKILL.md") && generated.contains_key("rules.md"));
    assert!(generated.contains_key("examples/ok-queue.md") && generated.contains_key("kinds/button.md"));
    assert!(generated.contains_key("upgrade.md") && generated.contains_key("upgrading-blocks.md"));
    for extra in [
        "rules/compose.md",
        "rules/dense-screens.md",
        "rules/quality.md",
        "rules/anti-patterns.md",
        "rules/components.md",
        "rules/steering.md",
        "rules/design-read.md",
        "rules/delivery-gate.md",
        "templates/design.md",
    ] {
        assert!(generated.contains_key(extra), "missing generated {extra}");
    }
    assert_eq!(got, generated, "skill/blocks/ is not what `just gen` writes: rerun it");
}

#[test]
fn blocks_check_fails_with_skill_stale_when_components_misses_a_kind() {
    let app = tmp("skill-stale-cli");
    std::fs::create_dir_all(app.join(".blocks")).unwrap();
    std::fs::create_dir_all(app.join("screens")).unwrap();
    std::fs::create_dir_all(app.join("skill/blocks/rules")).unwrap();
    std::fs::write(
        app.join(".blocks/guard.json"),
        r#"{ "screens": ["screens"], "theme": "default", "handlers": [] }"#,
    )
    .unwrap();
    let skill_md = std::fs::read_to_string(root().join("skill/blocks/SKILL.md")).unwrap();
    let components_md = std::fs::read_to_string(root().join("skill/blocks/rules/components.md")).unwrap();
    std::fs::write(app.join("skill/blocks/SKILL.md"), &skill_md).unwrap();
    for name in [
        "compose.md",
        "dense-screens.md",
        "quality.md",
        "anti-patterns.md",
        "steering.md",
        "design-read.md",
        "delivery-gate.md",
        "refactor-contract.md",
    ] {
        std::fs::write(app.join("skill/blocks/rules").join(name), "# ok\n").unwrap();
    }
    let stale_components: String = components_md
        .lines()
        .filter(|l| !l.starts_with("| `gauge` |"))
        .collect::<Vec<_>>()
        .join("\n");
    std::fs::write(app.join("skill/blocks/rules/components.md"), stale_components).unwrap();
    let out = Command::new(env!("CARGO_BIN_EXE_blocks"))
        .arg("check")
        .current_dir(&app)
        .output()
        .unwrap();
    let stdout = String::from_utf8_lossy(&out.stdout);
    let stderr = String::from_utf8_lossy(&out.stderr);
    assert_eq!(out.status.code(), Some(1), "stdout={stdout}\nstderr={stderr}");
    assert!(
        stdout.contains("skill/stale") && stdout.contains("gauge"),
        "stdout={stdout}\nstderr={stderr}"
    );
}

#[test]
fn skill_links_the_upgrade_pages_and_no_retired_kind() {
    let to = tmp("skill-upgrade");
    assert_eq!(skill(&root(), &to), (0, String::new()));
    let index = std::fs::read_to_string(to.join("SKILL.md")).unwrap();
    assert!(
        index.contains("](upgrade.md)") && index.contains("](upgrading-blocks.md)"),
        "{index}"
    );
    let upgrade = std::fs::read_to_string(to.join("upgrade.md")).unwrap();
    assert!(upgrade.contains("## 2.x → 3.0.0 · `SCHEMA_VERSION` 2 → 3"), "{upgrade}");
    let pages = tree(&to);
    for (old, new) in [
        ("prose", "text"),
        ("sidebar", "nav"),
        ("sheet", "modal"),
        ("boxplot", "chart"),
        ("heat", "chart"),
        ("plot", "chart"),
        ("chips", "choice"),
    ] {
        assert!(
            upgrade.contains(&format!("### `{old}` → `{new}`")),
            "upgrade.md: no {old}"
        );
        assert!(
            !pages.contains_key(&format!("kinds/{old}.md")),
            "kinds/{old}.md is back"
        );
        for (path, page) in &pages {
            assert!(
                !page.contains(&format!("kinds/{old}.md")),
                "{path} links kinds/{old}.md"
            );
        }
    }
}

#[test]
fn skill_to_refuses_an_example_with_a_finding_and_writes_nothing() {
    let app = tmp("skill-bad-app");
    let bad = std::fs::read_to_string(root().join("fixtures/guard/bad/lint/title-long.json")).unwrap();
    std::fs::create_dir_all(app.join(".blocks")).unwrap();
    std::fs::create_dir_all(app.join("screens")).unwrap();
    std::fs::write(app.join("screens/long.json"), bad).unwrap();
    let config = r#"{ "screens": ["screens"], "examples": ["long"] }"#;
    std::fs::write(app.join(".blocks/guard.json"), config).unwrap();
    let to = app.join("out");
    let (code, err) = skill(&app, &to);
    assert_eq!(code, 1, "{err}");
    assert!(
        err.contains("screens/long.json: an example with lint/title-long"),
        "{err}"
    );
    assert!(!to.exists());
    std::fs::write(
        app.join(".blocks/guard.json"),
        r#"{ "screens": ["screens"], "examples": ["gone"] }"#,
    )
    .unwrap();
    let (code, err) = skill(&app, &to);
    assert_eq!(code, 2, "{err}");
    assert!(err.contains("example `gone` is no fixture"), "{err}");
}

#[test]
fn each_kind_in_the_skill_index_has_its_own_description() {
    let to = tmp("skill-abouts");
    assert_eq!(skill(&root(), &to), (0, String::new()));
    let index = std::fs::read_to_string(to.join("SKILL.md")).unwrap();
    let mut seen: BTreeMap<&str, &str> = BTreeMap::new();
    for line in index.lines().filter(|l| l.starts_with("- [`")) {
        let (kind, about) = line.split_once("): ").unwrap();
        assert!(!about.is_empty(), "{kind} has no description");
        if let Some(other) = seen.insert(about, kind) {
            panic!("{other} and {kind} share the description {about:?}");
        }
    }
    assert!(seen.len() > 30, "{index}");
}

fn skill_in_app(name: &str, files: &[(&str, &str)]) -> String {
    let app = tmp(name);
    for (file, text) in files {
        std::fs::write(app.join(file), text).unwrap();
    }
    let to = app.join("out");
    let out = Command::new(env!("CARGO_BIN_EXE_blocks"))
        .args(["skill", "--to"])
        .arg(&to)
        .current_dir(&app)
        .output()
        .unwrap();
    let err = String::from_utf8_lossy(&out.stderr).into_owned();
    assert_eq!(out.status.code(), Some(0), "{err}");
    assert_eq!(String::from_utf8_lossy(&out.stdout), "");
    assert_eq!(tree(&to), tree(&root().join("skill/blocks")), "{name}: the skill moved");
    err
}

const CLI: &str = env!("CARGO_PKG_VERSION");
const SHA: &str = "0123456789abcdef0123456789abcdef01234567";

fn cargo_lock(version: &str) -> String {
    format!("version = 4\n\n[[package]]\nname = \"blocks-cli\"\nversion = \"0.1.0\"\n\n[[package]]\nname = \"blocks\"\nversion = \"{version}\"\nsource = \"registry+https://github.com/rust-lang/crates.io-index\"\n")
}

fn one_line(err: &str) -> &str {
    assert_eq!(err.lines().count(), 1, "{err}");
    err.trim_end()
}

#[test]
fn skill_says_nothing_when_the_app_pins_the_cli_version_or_nothing() {
    assert_eq!(skill_in_app("pin-match-cargo", &[("Cargo.lock", &cargo_lock(CLI))]), "");
    let resolved = format!(
        r#"{{ "pins": [{{ "identity": "blocks", "state": {{ "revision": "{SHA}", "version": "{CLI}" }} }}], "version": 3 }}"#
    );
    assert_eq!(skill_in_app("pin-match-swift", &[("Package.resolved", &resolved)]), "");
    assert_eq!(skill_in_app("pin-none", &[]), "");
    let other = "[[package]]\nname = \"serde\"\nversion = \"1.0.0\"\n";
    let package = r#"{ "dependencies": { "react": "19.0.0" } }"#;
    assert_eq!(
        skill_in_app("pin-none-other", &[("Cargo.lock", other), ("package.json", package)]),
        ""
    );
}

#[test]
fn skill_warns_once_naming_both_versions_and_the_install_when_the_pin_differs() {
    let err = skill_in_app("pin-cargo", &[("Cargo.lock", &cargo_lock("2.0.0"))]);
    let line = one_line(&err);
    assert!(
        line.contains("pins blocks 2.0.0") && line.contains(&format!("this CLI is {CLI}")),
        "{line}"
    );
    assert!(
        line.ends_with("cargo install blocks-cli --version 2.0.0 --locked"),
        "{line}"
    );
    let package = r#"{ "dependencies": { "@jirathip-dev/blocks": "^2.1.0" } }"#;
    let err = skill_in_app("pin-npm", &[("package.json", package)]);
    assert!(one_line(&err).contains("pins blocks 2.1.0"), "{err}");
    let resolved = format!(
        r#"{{ "pins": [{{ "identity": "blocks", "state": {{ "revision": "{SHA}", "version": "2.2.0" }} }}] }}"#
    );
    let err = skill_in_app("pin-swift", &[("Package.resolved", &resolved)]);
    assert!(one_line(&err).contains("pins blocks 2.2.0"), "{err}");
    let both = [
        ("Cargo.lock", cargo_lock("2.3.0")),
        ("package.json", package.to_string()),
    ];
    let both: Vec<(&str, &str)> = both.iter().map(|(f, t)| (*f, t.as_str())).collect();
    let err = skill_in_app("pin-cargo-first", &both);
    assert!(one_line(&err).contains("pins blocks 2.3.0"), "{err}");
}

#[test]
fn skill_compares_a_sha_pin_by_its_resolved_version_or_says_it_is_unresolved() {
    let package = format!(r#"{{ "dependencies": {{ "@jirathip-dev/blocks": "github:jirathip-dev/blocks#{SHA}" }} }}"#);
    let lock = r#"{ "packages": { "node_modules/@jirathip-dev/blocks": { "version": "2.4.0", "resolved": "git+ssh://git@github.com/jirathip-dev/blocks.git#0123" } } }"#;
    let err = skill_in_app(
        "pin-npm-sha-locked",
        &[("package.json", &package), ("package-lock.json", lock)],
    );
    assert!(one_line(&err).contains("pins blocks 2.4.0"), "{err}");
    let matched = lock.replace("2.4.0", CLI);
    assert_eq!(
        skill_in_app(
            "pin-npm-sha-match",
            &[("package.json", &package), ("package-lock.json", &matched)]
        ),
        ""
    );
    let err = skill_in_app("pin-npm-sha", &[("package.json", &package)]);
    let line = one_line(&err);
    assert!(line.contains(&format!("pins blocks at {SHA}, unresolved")), "{line}");
    assert!(line.ends_with(&format!("--rev {SHA} --locked")), "{line}");
    let resolved =
        format!(r#"{{ "pins": [{{ "identity": "blocks", "state": {{ "branch": null, "revision": "{SHA}" }} }}] }}"#);
    let err = skill_in_app("pin-swift-sha", &[("Package.resolved", &resolved)]);
    assert!(
        one_line(&err).contains(&format!("pins blocks at {SHA}, unresolved")),
        "{err}"
    );
}
