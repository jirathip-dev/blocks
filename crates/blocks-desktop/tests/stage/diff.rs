use crate::support::{click, frame, json, labels, pass};
use blocks_core::tree::Drawn as Way;
use blocks_desktop::Stage;
use egui::accesskit::TreeUpdate;

#[test]
fn a_diff_draws_its_file_summary_hunk_heads_and_each_line_with_its_mark() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut v = json("blocks/diff.json");
    v["summary"] = "+1 −1".into();
    v["hunks"][0]["lines"] = serde_json::json!(["-a", "+b", " c", ""]);
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(v).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let said = labels(&update);
    assert_eq!(stage.drawn().unwrap().tree.drawn, Way::Native);
    let head = update
        .nodes
        .iter()
        .find(|(_, n)| n.role() == egui::accesskit::Role::Button && n.label() == Some("▾ src/lib.rs"))
        .and_then(|(_, n)| n.bounds())
        .expect("collapsible expanded diff header");
    let said: std::collections::BTreeSet<&str> = said.iter().map(String::as_str).collect();
    let want = ["+1 −1", "@@ -1 +1 @@", "-", "a", "+", "b", " ", "c", ""];
    assert_eq!(said, want.into_iter().collect(), "{said:?}");
    click(&ctx, &mut stage, head);
    let (shut, _) = frame(&ctx, &mut stage, vec![]);
    let closed = shut
        .nodes
        .iter()
        .find(|(_, n)| n.role() == egui::accesskit::Role::Button && n.label() == Some("▸ src/lib.rs"))
        .and_then(|(_, n)| n.bounds())
        .expect("collapsed diff header");
    assert!(!labels(&shut).iter().any(|l| l == "@@ -1 +1 @@"));
    click(&ctx, &mut stage, closed);
    let (reopened, _) = frame(&ctx, &mut stage, vec![]);
    assert!(labels(&reopened).iter().any(|l| l == "@@ -1 +1 @@"));
}

#[test]
fn a_diff_with_no_hunks_draws_only_its_file() {
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(json("stress/diff-empty.json")).unwrap()));
    let said = labels(&pass(&mut stage));
    assert_eq!(stage.drawn().unwrap().tree.drawn, Way::Native);
    assert!(!said.is_empty() && said.iter().all(|l| l == "src/lib.rs"), "{said:?}");
}

#[test]
fn a_diff_draws_its_status_counts_and_numbers_opens_a_folded_run_on_a_click_and_its_header_folds_it() {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut lines = vec!["-x".to_string(), "+y".to_string()];
    lines.extend((0..12).map(|i| format!(" k{i}")));
    let v = serde_json::json!({"type": "diff", "id": "d", "file": "b.rs", "from": "a.rs", "status": "renamed", "added": 1, "removed": 1,
        "folded": false, "hunks": [{"at": "@@ -7,13 +9,13 @@", "old": 7, "new": 9, "lines": lines}]});
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(v).unwrap()));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let said = labels(&update);
    for want in ["renamed", "+1", "−1", "7", "9", "k2"] {
        assert!(said.iter().any(|l| l.trim() == want), "{want}: {said:?}");
    }
    assert!(!said.iter().any(|l| l == "k3"), "{said:?}");
    let node = |u: &TreeUpdate, name: &str| {
        u.nodes
            .iter()
            .find(|(_, n)| n.value() == Some(name) || n.label() == Some(name))
            .and_then(|(_, n)| n.bounds())
            .unwrap_or_else(|| panic!("{name}"))
    };
    click(&ctx, &mut stage, node(&update, "6 unchanged lines"));
    let (update, _) = frame(&ctx, &mut stage, vec![]);
    let said = labels(&update);
    assert!(
        said.iter().any(|l| l == "k3") && !said.iter().any(|l| l == "6 unchanged lines"),
        "{said:?}"
    );
    click(&ctx, &mut stage, node(&update, "▾ a.rs → b.rs"));
    let update = frame(&ctx, &mut stage, vec![]).0;
    node(&update, "▸ a.rs → b.rs");
    let said = labels(&update);
    assert!(!said.iter().any(|l| l == "k0"), "{said:?}");
}

#[test]
fn review_controls_are_local_and_keep_context_in_both_columns() -> Result<(), Box<dyn std::error::Error>> {
    let ctx = egui::Context::default();
    ctx.enable_accesskit();
    let mut v = json("blocks/diff.json");
    *v.pointer_mut("/hunks/0/lines").ok_or("missing lines")? = serde_json::json!(["-a b", "-e", "+c d", " same"]);
    let mut stage = Stage::default();
    stage.set(Some(&serde_json::from_value(v)?));
    for name in ["Wrap", "Whitespace", "Split"] {
        let update = frame(&ctx, &mut stage, vec![]).0;
        let rect = update
            .nodes
            .iter()
            .find(|(_, n)| n.label() == Some(name))
            .and_then(|(_, n)| n.bounds())
            .ok_or("named control")?;
        click(&ctx, &mut stage, rect);
    }
    let update = frame(&ctx, &mut stage, vec![]).0;
    let text = labels(&update);
    let mut columns: Vec<_> = update
        .nodes
        .iter()
        .filter(|(_, n)| n.value() == Some("same") || n.label() == Some("same"))
        .filter_map(|(_, n)| n.bounds().map(|rect| rect.x0.round()))
        .collect();
    columns.sort_by(f64::total_cmp);
    columns.dedup();
    assert_eq!(columns.len(), 2, "{columns:?}");
    assert!(text.iter().any(|s| s == "a·b") && text.iter().any(|s| s == "c·d"));
    let at = |name: &str| {
        update
            .nodes
            .iter()
            .find(|(_, n)| n.value() == Some(name) || n.label() == Some(name))
            .and_then(|(_, n)| n.bounds())
            .ok_or(format!("no {name}"))
    };
    let (removed, extra, added) = (at("a·b")?, at("e")?, at("c·d")?);
    assert!((removed.y0 - added.y0).abs() < 1.0, "{removed:?} {added:?}");
    assert!(added.x0 > removed.x0 && (extra.x0 - removed.x0).abs() < 1.0 && extra.y0 > removed.y0);
    Ok(())
}
