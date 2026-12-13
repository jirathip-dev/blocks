use std::path::{Path, PathBuf};

use serde_json::{json, Value};

use crate::check::Repo;

fn repo_root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .unwrap()
        .parent()
        .unwrap()
        .to_path_buf()
}

fn well_built_screen() -> String {
    json!({
        "type": "screen",
        "id": "billing",
        "title": "Billing",
        "blocks": [
            {
                "type": "stat",
                "id": "total",
                "label": "Revenue",
                "value": "$120"
            },
            {
                "type": "choice",
                "id": "filter",
                "name": "status",
                "options": [
                    { "value": "open", "label": "Open" },
                    { "value": "paid", "label": "Paid" }
                ]
            },
            {
                "type": "list",
                "id": "orders",
                "empty": "No orders yet",
                "rows": [
                    {
                        "type": "row",
                        "id": "r1",
                        "title": "Order #1",
                        "subtitle": "Pending",
                        "badge": { "text": "open" }
                    }
                ]
            },
            {
                "type": "table",
                "id": "ledger",
                "columns": [
                    { "id": "org", "label": "Company", "kind": "text" },
                    { "id": "amount", "label": "Amount", "kind": "money" },
                    { "id": "due", "label": "Due", "kind": "date" }
                ],
                "rows": [
                    { "id": "t1", "cells": { "org": "Siam Bakery", "amount": 100, "due": "2026-01-01" } }
                ]
            },
            {
                "type": "button",
                "id": "pay",
                "label": "Pay",
                "action": "pay"
            }
        ]
    })
    .to_string()
}

fn missing_empty_screen() -> String {
    json!({
        "type": "screen",
        "id": "empty-bad",
        "title": "Orders",
        "blocks": [
            {
                "type": "list",
                "id": "items",
                "rows": [
                    { "type": "row", "id": "r1", "title": "First" },
                    { "type": "row", "id": "r2", "title": "Second" }
                ]
            }
        ]
    })
    .to_string()
}

fn write_fake_harness(repo: &Repo) {
    let script = r#"#!/usr/bin/env python3
import json, os, sys
plan_path = sys.argv[sys.argv.index("--plan") + 1]
with open(plan_path) as f:
    plan = json.load(f)
out = plan["out"]
with open(os.path.join(os.path.dirname(out), "captured-plan.json"), "w") as f:
    json.dump(plan, f)
png = b"\x89PNG\r\n\x1a\nfake"
seen = []
for run in plan["runs"]:
    slug = os.path.splitext(os.path.basename(run["screen"]))[0]
    run_dir = os.path.join(out, run["name"])
    os.makedirs(run_dir, exist_ok=True)
    with open(os.path.join(run_dir, f"{slug}.png"), "wb") as f:
        f.write(png)
    if run["name"].endswith("/thai-390-dark"):
        seen.append({
            "rule": "render/clipped-text",
            "at": "screen#billing/button#pay",
            "detail": "clipped Thai label",
            "run": run["name"],
        })
    if run["name"].endswith("/thai-1440-dark"):
        seen.append({
            "rule": "render/tap-target",
            "at": "screen#billing/button#pay",
            "detail": "the button is 120 by 30 px",
            "run": run["name"],
        })
    if run["name"].endswith("/thai-390-light"):
        seen.append({
            "rule": "render/tap-target",
            "at": "screen#billing/button#pay",
            "detail": "the button is 32 by 32 px",
            "run": run["name"],
        })
    if run["name"].endswith("/scale-500-390-light"):
        seen.append({
            "rule": "render/overflow",
            "at": "screen#billing/table#ledger",
            "detail": "table wider than 390 px",
            "run": run["name"],
        })
with open(os.path.join(out, "seen.json"), "w") as f:
    json.dump(seen, f)
"#;
    repo.write("fake-harness.py", script);
}

fn setup_mock_stress_repo(name: &str) -> (Repo, String) {
    let r = Repo::new(name);
    write_fake_harness(&r);
    let config = json!({
        "screens": ["screens"],
        "theme": "default",
        "handlers": ["*"],
        "harness": [["python3", "fake-harness.py"]]
    })
    .to_string();
    let src = well_built_screen();
    r.write(".blocks/guard.json", &config);
    r.write("screens/billing.json", &src);
    r.write("screens/empty-bad.json", &missing_empty_screen());
    r.commit("init");
    (r, src)
}

fn assert_stress_plan_matrix(plan: &Value) {
    let runs = plan["runs"].as_array().unwrap();
    assert_eq!(runs.len(), 32);
    let billing_runs: Vec<&Value> = runs
        .iter()
        .filter(|run| run["name"].as_str().unwrap().starts_with("billing/"))
        .collect();
    assert_eq!(billing_runs.len(), 16);
    assert!(billing_runs.iter().any(|run| {
        run["name"] == "billing/thai-390-dark"
            && run["size"] == "390x844"
            && run["scheme"] == "dark"
            && run["probes"] == true
    }));
    assert!(billing_runs.iter().any(|run| {
        run["name"] == "billing/scale-500-1440-light"
            && run["size"] == "1440x900"
            && run["scheme"] == "light"
            && run["probes"] == true
    }));
}

fn assert_stress_findings(findings: &[Value]) {
    assert!(findings.iter().any(|f| {
        f["rule"] == "render/clipped-text"
            && f["at"] == "screen#billing/button#pay"
            && f["message"].as_str().unwrap().contains("[thai-390-dark]")
            && f["message"]
                .as_str()
                .unwrap()
                .contains("out/fail-only/billing/thai-390-dark.png")
    }));
    assert!(findings
        .iter()
        .any(|f| { f["rule"] == "render/tap-target" && f["message"].as_str().unwrap().contains("[thai-390-light]") }));
    assert!(!findings
        .iter()
        .any(|f| { f["rule"] == "render/tap-target" && f["message"].as_str().unwrap().contains("[thai-1440-dark]") }));
    assert!(findings.iter().any(|f| {
        f["rule"] == "render/overflow"
            && f["at"] == "screen#billing/table#ledger"
            && f["message"].as_str().unwrap().contains("[scale-500-390-light]")
    }));
    assert!(findings.iter().any(|f| {
        f["rule"] == "lint/empty-state"
            && f["at"] == "screen#empty-bad/list#items"
            && f["message"].as_str().unwrap().contains("[scale-0]")
    }));
}

fn assert_fail_only_shots(root: &Path) {
    assert!(root.join("out/fail-only/billing/thai-390-dark.png").exists());
    assert!(root.join("out/fail-only/billing/thai-390-light.png").exists());
    assert!(root.join("out/fail-only/billing/scale-500-390-light.png").exists());
    assert!(root.join("out/fail-only/empty-bad/scale-0-390-dark.png").exists());
    assert!(!root.join("out/fail-only/billing/thai-1440-dark.png").exists());
    assert!(!root.join("out/fail-only/billing/scale-1-390-light.png").exists());
}

#[test]
fn stress_builds_matrix_plan_filters_desktop_tap_target_and_saves_failing_or_all_shots() {
    let (r, src) = setup_mock_stress_repo("stress-mock");

    let (code, report, stderr) = r.check_json(&["--stress", "--shots", "out/fail-only"]);
    assert_eq!(code, 1, "stderr: {stderr}\nreport: {report}");
    assert_eq!(report["checked"].as_array().unwrap().len(), 2, "{report}");
    assert_eq!(std::fs::read_to_string(r.0.join("screens/billing.json")).unwrap(), src);
    assert!(!r.0.join("out/fail-only/.variants").exists());

    let plan: Value =
        serde_json::from_str(&std::fs::read_to_string(r.0.join("out/captured-plan.json")).unwrap()).unwrap();
    assert_stress_plan_matrix(&plan);
    assert_stress_findings(report["new"].as_array().unwrap());
    assert_fail_only_shots(&r.0);

    let (code_all, _, stderr_all) = r.check_json(&["--stress", "--shot", "--shots", "out/all-shots"]);
    assert_eq!(code_all, 1, "stderr: {stderr_all}");
    assert!(r.0.join("out/all-shots/billing/thai-1440-dark.png").exists());
    assert!(r.0.join("out/all-shots/billing/scale-1-390-light.png").exists());
}

#[test]
fn help_mentions_stress_and_bare_shot_without_stress_still_errors() {
    let r = Repo::new("stress-flags");
    let (code, stdout, _) = r.run(&["--help"]);
    assert_eq!(code, 0);
    assert!(stdout.contains("--stress"), "{stdout}");
    let (code, _, stderr) = r.run(&["--shot"]);
    assert_eq!(code, 2);
    assert!(stderr.contains("--shot needs a value"), "{stderr}");
}

fn webkit_config(css: &[&str]) -> String {
    let cli = repo_root().join("web/shot/cli.ts");
    json!({
        "screens": ["screens"],
        "theme": "default",
        "css": css,
        "handlers": ["*"],
        "harness": [["node", cli.to_string_lossy()]]
    })
    .to_string()
}

fn assert_is_png(path: &Path) {
    let bytes = std::fs::read(path).unwrap_or_else(|e| panic!("{}: {e}", path.display()));
    assert!(
        bytes.starts_with(b"\x89PNG\r\n\x1a\n"),
        "{} is not a valid PNG",
        path.display()
    );
}

fn assert_webkit_good_passes() {
    let good = Repo::new("stress-webkit-good");
    good.write(".blocks/guard.json", &webkit_config(&[]));
    good.write("screens/billing.json", &well_built_screen());
    good.commit("good");
    let (code, report, stderr) = good.check_json(&["--stress", "--shots", "shots-good"]);
    assert_eq!(code, 0, "stderr: {stderr}\nreport: {report}");
    assert_eq!(report["new"].as_array().unwrap().len(), 0, "{report}");
    assert!(!good.0.join("shots-good/billing").exists());
}

fn assert_webkit_catches_thai_clip() {
    let bad_thai = Repo::new("stress-webkit-thai");
    bad_thai.write(".blocks/guard.json", &webkit_config(&["app.css"]));
    bad_thai.write(
        "app.css",
        "[data-id=pay], [data-id=pay] * { max-width: 72px; overflow: hidden; text-overflow: clip; white-space: nowrap; }\n",
    );
    bad_thai.write(
        "screens/bad-thai.json",
        &json!({
            "type": "screen",
            "id": "thai-bad",
            "title": "Pay",
            "blocks": [
                { "type": "button", "id": "pay", "label": "Pay", "action": "pay" }
            ]
        })
        .to_string(),
    );
    bad_thai.commit("bad-thai");
    let (render_code, render_report, render_err) = bad_thai.check_json(&["--render"]);
    assert_eq!(render_code, 0, "stderr: {render_err}\nreport: {render_report}");
    let (code, report, stderr) = bad_thai.check_json(&["--stress", "--shots", "shots-thai"]);
    assert_eq!(code, 1, "stderr: {stderr}\nreport: {report}");
    let findings = report["new"].as_array().unwrap();
    assert!(
        findings.iter().any(|f| {
            (f["rule"] == "render/clipped-text" || f["rule"] == "render/overflow")
                && f["at"] == "screen#thai-bad/button#pay"
                && f["message"].as_str().unwrap().contains("[thai-390-dark]")
        }),
        "{report}"
    );
    assert_is_png(&bad_thai.0.join("shots-thai/bad-thai/thai-390-dark.png"));
}

fn assert_webkit_catches_dark_contrast() {
    let bad_dark = Repo::new("stress-webkit-dark");
    bad_dark.write(".blocks/guard.json", &webkit_config(&["app.css"]));
    bad_dark.write(
        "app.css",
        "@media (prefers-color-scheme: dark) { [data-id=note], [data-id=note] * { color: var(--bg); } }\n",
    );
    bad_dark.write(
        "screens/bad-dark.json",
        &json!({
            "type": "screen",
            "id": "dark-bad",
            "title": "Billing",
            "blocks": [
                { "type": "text", "id": "note", "markdown": "Invoice status" }
            ]
        })
        .to_string(),
    );
    bad_dark.commit("bad-dark");
    let (render_code, render_report, render_err) = bad_dark.check_json(&["--render"]);
    assert_eq!(render_code, 0, "stderr: {render_err}\nreport: {render_report}");
    let (code, report, stderr) = bad_dark.check_json(&["--stress", "--shots", "shots-dark"]);
    assert_eq!(code, 1, "stderr: {stderr}\nreport: {report}");
    let findings = report["new"].as_array().unwrap();
    assert!(
        findings.iter().any(|f| {
            f["rule"] == "render/contrast"
                && f["at"] == "screen#dark-bad/text#note"
                && f["message"].as_str().unwrap().contains("[thai-390-dark]")
        }),
        "{report}"
    );
    assert_is_png(&bad_dark.0.join("shots-dark/bad-dark/thai-390-dark.png"));
}

fn assert_webkit_catches_missing_empty() {
    let bad_empty = Repo::new("stress-webkit-empty");
    bad_empty.write(".blocks/guard.json", &webkit_config(&[]));
    bad_empty.write("screens/bad-empty.json", &missing_empty_screen());
    bad_empty.commit("bad-empty");
    let (render_code, render_report, render_err) = bad_empty.check_json(&["--render"]);
    assert_eq!(render_code, 0, "stderr: {render_err}\nreport: {render_report}");
    let (code, report, stderr) = bad_empty.check_json(&["--stress", "--shots", "shots-empty"]);
    assert_eq!(code, 1, "stderr: {stderr}\nreport: {report}");
    let findings = report["new"].as_array().unwrap();
    assert!(
        findings.iter().any(|f| {
            f["rule"] == "lint/empty-state"
                && f["at"] == "screen#empty-bad/list#items"
                && f["message"].as_str().unwrap().contains("[scale-0]")
        }),
        "{report}"
    );
    assert_is_png(&bad_empty.0.join("shots-empty/bad-empty/scale-0-390-dark.png"));
}

#[test]
#[ignore = "requires Playwright WebKit; run sh scripts/web-install.sh then cargo-nextest nextest run -p blocks-cli --run-ignored all"]
fn blocks_check_stress_passes_well_built_and_catches_thai_clip_dark_contrast_and_empty_in_webkit() {
    assert_webkit_good_passes();
    assert_webkit_catches_thai_clip();
    assert_webkit_catches_dark_contrast();
    assert_webkit_catches_missing_empty();
}
