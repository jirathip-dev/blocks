use std::path::{Path, PathBuf};
use std::process::Command;

use blocks_core::{Block, Built};
use blocks_guard::guard;
use serde_json::Value;

const ALL_ARCHETYPES: [&str; 6] = [
    "ops-dashboard",
    "dense-table-crud",
    "master-detail",
    "settings-form",
    "approval-detail",
    "agent-chat",
];

fn tmp(name: &str) -> PathBuf {
    let dir = Path::new(env!("CARGO_TARGET_TMPDIR")).join(name);
    if dir.exists() {
        std::fs::remove_dir_all(&dir).unwrap();
    }
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

fn run_blocks(cwd: Option<&Path>, args: &[&str]) -> (i32, String, String) {
    let mut cmd = Command::new(env!("CARGO_BIN_EXE_blocks"));
    cmd.args(args);
    if let Some(dir) = cwd {
        cmd.current_dir(dir);
    }
    let out = cmd.output().unwrap();
    (
        out.status.code().unwrap_or(-1),
        String::from_utf8_lossy(&out.stdout).into_owned(),
        String::from_utf8_lossy(&out.stderr).into_owned(),
    )
}

#[test]
fn scaffold_list_prints_all_six_archetypes() {
    let (code, stdout, stderr) = run_blocks(None, &["scaffold", "--list"]);
    assert_eq!(code, 0, "stderr={stderr}");
    assert!(stderr.is_empty(), "stderr={stderr}");
    for name in ALL_ARCHETYPES {
        assert!(stdout.contains(name), "missing archetype {name} in:\n{stdout}");
    }
    assert_eq!(stdout.lines().count(), ALL_ARCHETYPES.len(), "{stdout}");
}

#[test]
fn every_builtin_scaffold_passes_blocks_check_with_zero_findings() {
    let app = tmp("scaffold-check-all");
    let screens_dir = app.join("screens");
    std::fs::create_dir_all(app.join(".blocks")).unwrap();
    std::fs::create_dir_all(&screens_dir).unwrap();

    for name in ALL_ARCHETYPES {
        let out_path = screens_dir.join(format!("{name}.json"));
        let out_str = out_path.to_str().unwrap();
        let (code, stdout, stderr) = run_blocks(None, &["scaffold", name, "--out", out_str]);
        assert_eq!(code, 0, "{name}: stderr={stderr}");
        assert!(
            stdout.is_empty(),
            "{name}: expected empty stdout with --out, got {stdout}"
        );

        let raw = std::fs::read_to_string(&out_path).unwrap();
        let val: Value = serde_json::from_str(&raw).unwrap_or_else(|e| panic!("{name}: invalid json: {e}"));
        assert_eq!(val["type"], "screen", "{name}: root must be screen");
        assert_eq!(val["id"], name, "{name}: screen id mismatch");

        let parsed: Block = serde_json::from_value(val.clone()).unwrap_or_else(|e| panic!("{name}: Block parse: {e}"));
        let round = serde_json::to_value(&parsed).unwrap();
        assert_eq!(val, round, "{name}: wire round-trip drifted");

        let lint_seen = guard::lint(&Built::new(val), &[]);
        assert!(lint_seen.is_empty(), "{name}: guard::lint findings: {lint_seen:?}");
    }

    std::fs::write(
        app.join(".blocks/guard.json"),
        r#"{ "screens": ["screens"], "theme": "default" }"#,
    )
    .unwrap();

    let (code, stdout, stderr) = run_blocks(Some(&app), &["check", "--format", "json"]);
    assert_eq!(code, 0, "blocks check failed:\nstdout={stdout}\nstderr={stderr}");
    let outcome: Value =
        serde_json::from_str(&stdout).unwrap_or_else(|e| panic!("invalid outcome json: {e}\n{stdout}"));
    assert_eq!(outcome["pass"], true, "{outcome}");
    assert_eq!(outcome["checked"].as_array().unwrap().len(), ALL_ARCHETYPES.len());
    assert_eq!(
        outcome["new"].as_array().unwrap().len(),
        0,
        "unexpected errors: {outcome}"
    );
    let non_config_warns: Vec<&Value> = outcome["warned"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|f| f["rule"] != "guard/handlers-unlisted")
        .collect();
    assert!(
        non_config_warns.is_empty(),
        "unexpected scaffold warnings: {non_config_warns:?}"
    );
}

#[test]
fn scaffold_stdout_and_custom_title_override() {
    let (code, stdout, stderr) = run_blocks(None, &["scaffold", "dense-table-crud", "--title", "Customer orders"]);
    assert_eq!(code, 0, "stderr={stderr}");
    assert!(stderr.is_empty(), "stderr={stderr}");
    let val: Value = serde_json::from_str(&stdout).unwrap();
    assert_eq!(val["type"], "screen");
    assert_eq!(val["title"], "Customer orders");
    let lint_seen = guard::lint(&Built::new(val), &[]);
    assert!(lint_seen.is_empty(), "{lint_seen:?}");
}

#[test]
fn scaffold_rejects_unknown_archetype_and_bad_flags() {
    let (code, _, stderr) = run_blocks(None, &["scaffold", "does-not-exist"]);
    assert_eq!(code, 2, "stderr={stderr}");
    for name in ALL_ARCHETYPES {
        assert!(stderr.contains(name), "expected {name} hint in stderr: {stderr}");
    }

    let (code, _, stderr) = run_blocks(None, &["scaffold"]);
    assert_eq!(code, 2, "stderr={stderr}");

    let (code, _, stderr) = run_blocks(None, &["scaffold", "--list", "ops-dashboard"]);
    assert_eq!(code, 2, "stderr={stderr}");

    let (code, _, stderr) = run_blocks(None, &["scaffold", "ops-dashboard", "--title", "   "]);
    assert_eq!(code, 2, "stderr={stderr}");

    let (code, _, stderr) = run_blocks(None, &["scaffold", "ops-dashboard", "--bogus"]);
    assert_eq!(code, 2, "stderr={stderr}");
}
