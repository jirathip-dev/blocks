use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};

use serde_json::{json, Value};

use super::app::{blocks_cmd, repo_root};

static SEQ: AtomicUsize = AtomicUsize::new(1);

fn tmp(name: &str) -> PathBuf {
    let n = SEQ.fetch_add(1, Ordering::Relaxed);
    let dir = std::env::temp_dir().join(format!("blocks-contract-{name}-{}-{n}", std::process::id()));
    drop(std::fs::remove_dir_all(&dir));
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

fn before_screen_json() -> String {
    serde_json::to_string_pretty(&json!({
        "type": "screen",
        "id": "billing",
        "title": "Billing",
        "blocks": [
            { "type": "button", "id": "b-pay", "label": "Record payment", "action": "pay_record" },
            { "type": "button", "id": "b-refund", "label": "Issue refund", "action": "pay_refund", "tone": "danger", "confirm": { "title": "Issue refund?", "ok": "Refund" } },
            { "type": "stat", "id": "st-mrr", "label": "MRR", "value": "$12,000" },
            {
                "type": "form",
                "id": "f-filter",
                "action": "filter",
                "submit": "Filter",
                "fields": [
                    { "type": "text", "name": "query", "label": "Search", "required": true },
                    { "type": "picker", "name": "status", "label": "Status", "options": ["paid", "overdue"] }
                ]
            },
            {
                "type": "table",
                "id": "t-inv",
                "columns": [
                    { "key": "invoice", "label": "Invoice" },
                    { "key": "amount", "label": "Amount" }
                ],
                "rows": []
            }
        ]
    }))
    .unwrap()
}

fn refactored_screen_json() -> String {
    serde_json::to_string_pretty(&json!({
        "type": "screen",
        "id": "billing",
        "title": "Billing",
        "blocks": [
            {
                "type": "toolbar",
                "id": "tb",
                "primary": [
                    { "type": "button", "id": "b-pay", "label": "Record payment", "action": "pay_record" }
                ],
                "overflow": [
                    { "label": "Issue refund", "action": "pay_refund", "destructive": true, "confirm": { "title": "Issue refund?", "ok": "Refund" } }
                ]
            },
            {
                "type": "filter-bar",
                "id": "fb",
                "action": "filter",
                "submit": "Filter",
                "facets": [
                    { "type": "text", "name": "query", "label": "Search", "required": true },
                    { "type": "picker", "name": "status", "label": "Status", "options": ["paid", "overdue"] }
                ]
            },
            {
                "type": "description-list",
                "id": "dl",
                "items": [{ "key": "mrr", "label": "MRR", "value": "$12,000" }]
            },
            {
                "type": "table",
                "id": "t-inv",
                "columns": [
                    { "key": "invoice", "label": "Invoice" },
                    { "key": "amount", "label": "Amount" }
                ],
                "rows": []
            }
        ]
    }))
    .unwrap()
}

#[test]
fn help_documents_inventory_and_contract_flags() {
    let root = repo_root();
    let (code, stdout, _) = blocks_cmd(&root, &["--help"]);
    assert_eq!(code, 0);
    assert!(stdout.contains("blocks inventory"), "{stdout}");
    assert!(stdout.contains("--contract"), "{stdout}");
    assert!(stdout.contains("--waivers"), "{stdout}");
}

#[test]
fn blocks_inventory_is_deterministic_and_supports_out_and_dirs() {
    let dir = tmp("det");
    let screens = dir.join("screens");
    std::fs::create_dir_all(&screens).unwrap();
    let file = screens.join("billing.json");
    std::fs::write(&file, before_screen_json()).unwrap();

    let (c1, out1, err1) = blocks_cmd(&dir, &["inventory", "screens/billing.json"]);
    assert_eq!(c1, 0, "stderr={err1}");
    let (c2, out2, err2) = blocks_cmd(&dir, &["inventory", "screens"]);
    assert_eq!(c2, 0, "stderr={err2}");

    let v1: Value = serde_json::from_str(&out1).unwrap();
    let v2: Value = serde_json::from_str(&out2).unwrap();
    assert_eq!(v1["actions"], v2["actions"]);
    assert_eq!(v1["fields"], v2["fields"]);
    assert_eq!(v1["data"], v2["data"]);

    let out_file = dir.join("before.inventory.json");
    let (c3, _, err3) = blocks_cmd(
        &dir,
        &["inventory", "screens/billing.json", "--out", out_file.to_str().unwrap()],
    );
    assert_eq!(c3, 0, "stderr={err3}");
    assert_eq!(std::fs::read_to_string(&out_file).unwrap(), out1);
}

#[test]
fn blocks_check_contract_passes_on_relocated_refactor_and_fails_on_loss() {
    let dir = tmp("parity");
    std::fs::write(dir.join("before.json"), before_screen_json()).unwrap();
    std::fs::write(dir.join("after.json"), refactored_screen_json()).unwrap();

    let (c_inv, _, err_inv) = blocks_cmd(&dir, &["inventory", "before.json", "--out", "before.inventory.json"]);
    assert_eq!(c_inv, 0, "stderr={err_inv}");

    let (c_ok, out_ok, err_ok) = blocks_cmd(
        &dir,
        &["check", "--contract", "before.inventory.json", "after.json", "--json"],
    );
    assert_eq!(c_ok, 0, "stdout={out_ok}\nstderr={err_ok}");
    let report: Value = serde_json::from_str(&out_ok).unwrap();
    assert_eq!(report["pass"], true);
    assert!(report["relocated"].as_array().unwrap().len() >= 2, "{report}");

    let (c_sarif, out_sarif, err_sarif) = blocks_cmd(
        &dir,
        &[
            "check",
            "--contract",
            "before.inventory.json",
            "after.json",
            "--format",
            "sarif",
        ],
    );
    assert_eq!(c_sarif, 0, "stderr={err_sarif}");
    let sarif: Value = serde_json::from_str(&out_sarif).unwrap();
    assert_eq!(sarif["version"], "2.1.0");

    let broken = serde_json::to_string_pretty(&json!({
        "type": "screen",
        "id": "billing",
        "blocks": [
            { "type": "button", "id": "b-refund", "label": "Issue refund", "action": "pay_refund", "tone": "danger" }
        ]
    }))
    .unwrap();
    std::fs::write(dir.join("broken.json"), broken).unwrap();
    let (c_bad, out_bad, err_bad) = blocks_cmd(
        &dir,
        &["check", "--contract", "before.inventory.json", "broken.json", "--json"],
    );
    assert_eq!(c_bad, 1, "stdout={out_bad}\nstderr={err_bad}");
    let bad: Value = serde_json::from_str(&out_bad).unwrap();
    assert_eq!(bad["pass"], false);
    let rules: Vec<&str> = bad["findings"]
        .as_array()
        .unwrap()
        .iter()
        .map(|f| f["rule"].as_str().unwrap())
        .collect();
    assert!(rules.contains(&"contract/missing-action"), "{rules:?}");
    assert!(rules.contains(&"contract/missing-field"), "{rules:?}");
    assert!(rules.contains(&"contract/missing-data"), "{rules:?}");
    assert!(rules.contains(&"contract/lost-confirm"), "{rules:?}");
}

fn write_waiver_fixture(dir: &std::path::Path) {
    std::fs::create_dir_all(dir.join(".blocks")).unwrap();
    std::fs::write(
        dir.join("before.json"),
        serde_json::to_string(&json!({
            "type": "screen",
            "id": "s",
            "blocks": [
                { "type": "button", "id": "b1", "label": "Save", "action": "save" },
                { "type": "button", "id": "b2", "label": "Legacy Export", "action": "legacy_export" }
            ]
        }))
        .unwrap(),
    )
    .unwrap();
    std::fs::write(
        dir.join("after.json"),
        serde_json::to_string(&json!({
            "type": "screen",
            "id": "s",
            "blocks": [{ "type": "button", "id": "b1", "label": "Save", "action": "save" }]
        }))
        .unwrap(),
    )
    .unwrap();
    let (c_inv, _, _) = blocks_cmd(dir, &["inventory", "before.json", "--out", "before.inventory.json"]);
    assert_eq!(c_inv, 0);
}

#[test]
fn blocks_check_contract_waivers_require_reason() {
    let dir = tmp("waivers");
    write_waiver_fixture(&dir);

    std::fs::write(
        dir.join(".blocks/contract-waivers.json"),
        r#"{ "waivers": [{ "rule": "contract/missing-action", "target": "legacy_export", "reason": "" }] }"#,
    )
    .unwrap();
    let (c_empty, _, err_empty) = blocks_cmd(&dir, &["check", "--contract", "before.inventory.json", "after.json"]);
    assert_eq!(c_empty, 2, "stderr={err_empty}");

    std::fs::write(
        dir.join(".blocks/contract-waivers.json"),
        r#"{ "waivers": [{ "rule": "contract/missing-action", "target": "legacy_export", "reason": "Retired per product decision" }] }"#,
    )
    .unwrap();
    let (c_ok, out_ok, err_ok) = blocks_cmd(
        &dir,
        &["check", "--contract", "before.inventory.json", "after.json", "--json"],
    );
    assert_eq!(c_ok, 0, "stdout={out_ok}\nstderr={err_ok}");
    let ok_val: Value = serde_json::from_str(&out_ok).unwrap();
    assert_eq!(ok_val["waived"].as_array().unwrap().len(), 1);
}

#[test]
fn blocks_check_contract_rejects_inline_waivers() {
    let dir = tmp("inline-waiver");
    write_waiver_fixture(&dir);
    std::fs::write(
        dir.join("inline.json"),
        serde_json::to_string(&json!({
            "type": "screen",
            "id": "s",
            "contractWaiver": "skip",
            "blocks": [{ "type": "button", "id": "b1", "label": "Save", "action": "save" }]
        }))
        .unwrap(),
    )
    .unwrap();
    let (c_inline, out_inline, _) = blocks_cmd(
        &dir,
        &["check", "--contract", "before.inventory.json", "inline.json", "--json"],
    );
    assert_eq!(c_inline, 1, "stdout={out_inline}");
    assert!(out_inline.contains("guard/no-inline-waiver"), "{out_inline}");
}

#[test]
fn contract_flag_validation_exits_2() {
    let dir = tmp("flags");
    let (c1, _, e1) = blocks_cmd(&dir, &["inventory"]);
    assert_eq!(c1, 2, "{e1}");
    let (c2, _, e2) = blocks_cmd(&dir, &["check", "--waivers", "w.json"]);
    assert_eq!(c2, 2, "{e2}");
    assert!(e2.contains("--contract"), "{e2}");
}

fn legacy_orders_html() -> &'static str {
    r#"<!doctype html>
<html>
<head><meta charset="utf-8"><title>Legacy Orders</title></head>
<body>
  <header>
    <button data-action="order_new">New order</button>
    <button data-action="order_purge" data-confirm="Purge drafts?" class="danger">Purge drafts</button>
    <a href="/docs/orders">Docs</a>
  </header>
  <section class="stats">
    <div data-stat-label="Gross revenue"><span>$48,200</span></div>
  </section>
  <form>
    <label for="q">Search</label>
    <input id="q" name="q" type="search" required />
    <label for="status">Status</label>
    <select id="status" name="status">
      <option value="open">Open</option>
      <option value="paid">Paid</option>
    </select>
  </form>
  <table>
    <thead><tr><th data-key="code">Order #</th><th data-key="customer">Customer</th></tr></thead>
    <tbody><tr><td>ORD-1</td><td>Acme</td></tr></tbody>
    <tfoot><tr><td>Grand Total</td><td>$48,200</td></tr></tfoot>
  </table>
  <details>
    <summary>Advanced</summary>
    <button data-action="order_export">Export CSV</button>
  </details>
</body>
</html>"#
}

#[test]
#[ignore = "requires Playwright WebKit; run with --ignored after `sh scripts/web-install.sh`"]
fn blocks_inventory_extracts_live_html_fixture_via_playwright() {
    let dir = tmp("html-playwright");
    let html_path = dir.join("orders.html");
    std::fs::write(&html_path, legacy_orders_html()).unwrap();

    let (c1, out1, err1) = blocks_cmd(&repo_root(), &["inventory", html_path.to_str().unwrap()]);
    assert_eq!(c1, 0, "stderr={err1}");
    let (c2, out2, err2) = blocks_cmd(&repo_root(), &["inventory", html_path.to_str().unwrap()]);
    assert_eq!(c2, 0, "stderr={err2}");
    assert_eq!(out1, out2);

    let inv: Value = serde_json::from_str(&out1).unwrap();
    let actions = inv["actions"].as_array().unwrap();
    assert!(actions.iter().any(|a| a["id"] == "order_new"), "{inv}");
    assert!(
        actions
            .iter()
            .any(|a| a["id"] == "order_purge" && a["confirm"] == true && a["destructive"] == true),
        "{inv}"
    );
    assert!(actions.iter().any(|a| a["id"] == "order_export"), "{inv}");
    assert!(actions.iter().any(|a| a["href"] == "/docs/orders"), "{inv}");
    let fields = inv["fields"].as_array().unwrap();
    assert!(
        fields.iter().any(|f| f["name"] == "q" && f["required"] == true),
        "{inv}"
    );
    assert!(fields.iter().any(|f| f["name"] == "status"), "{inv}");
    let data = inv["data"].as_array().unwrap();
    assert!(data.iter().any(|d| d["label"] == "Order #"), "{inv}");
    assert!(data.iter().any(|d| d["label"] == "Gross revenue"), "{inv}");
    assert!(data.iter().any(|d| d["label"] == "Grand Total"), "{inv}");
}
