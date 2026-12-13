use blocks::site;
use blocks::Built;

#[test]
fn a_diff_writes_its_summary_and_lines_its_header_alone_with_no_hunks_and_its_fallback_with_no_hunks_list() {
    let w = |v: serde_json::Value| site::fragment(&Built::new(v), "/act");
    let full = w(
        serde_json::json!({"type": "diff", "file": "a<b", "summary": "+1", "hunks": [{"at": "@@", "lines": [" c", "\\ x", ""]}]}),
    );
    assert!(full.contains("<details class=\"dfd\" open=\"\"><summary class=\"dfh\"><span class=\"dff\">a&#60;b</span><span class=\"dfs\">+1</span></summary><div class=\"dfb\"><div class=\"dfk\">@@</div><div class=\"dfl ctx\"><i class=\"dfm\"> </i>c</div><div class=\"dfl ctx\"><i class=\"dfm\">\\</i> x</div><div class=\"dfl ctx\"><i class=\"dfm\"> </i></div></div></details>"), "{full}");
    assert!(full.contains("aria-label=\"a&#60;b\""), "{full}");
    let bare = w(serde_json::json!({"type": "diff", "file": "gone.rs", "hunks": []}));
    assert!(
        bare.ends_with("<span class=\"dff\">gone.rs</span></div></div>"),
        "{bare}"
    );
    let odd = w(serde_json::json!({"type": "diff", "file": "a", "fallback": {"title": "Change"}}));
    assert!(
        odd.contains("data-fallback") && odd.contains("Change") && !odd.contains("dfh"),
        "{odd}"
    );
}

#[test]
fn a_diff_writes_its_old_path_status_counts_numbered_lines_a_folded_run_and_a_trimmed_file_as_one_row() {
    let w = |v: serde_json::Value| site::fragment(&Built::new(v), "/act");
    let mut lines = vec!["-x".to_string(), "+y".to_string()];
    lines.extend((0..12).map(|i| format!(" k{i}")));
    let full = w(
        serde_json::json!({"type": "diff", "file": "b.rs", "from": "a.rs", "status": "renamed", "added": 1, "removed": 1,
        "folded": false, "hunks": [{"at": "@@ -7,13 +9,13 @@", "old": 7, "new": 9, "lines": lines}]}),
    );
    assert!(full.contains("<details class=\"dfd\" open=\"\"><summary class=\"dfh\"><span class=\"dff\">a.rs → b.rs</span><span class=\"dft\">renamed</span><span class=\"dfc\"><i class=\"add\">+1</i><i class=\"del\">−1</i></span></summary>"), "{full}");
    assert!(full.contains("<div class=\"dfl del\"><i class=\"dfn\">7</i><i class=\"dfn\"></i><i class=\"dfm\">-</i>x</div><div class=\"dfl add\"><i class=\"dfn\"></i><i class=\"dfn\">9</i>"), "{full}");
    assert!(full.contains("<i class=\"dfn\">10</i><i class=\"dfn\">12</i><i class=\"dfm\"> </i>k2</div><details class=\"dfu\"><summary class=\"dfz\">6 unchanged lines</summary><div class=\"dfl ctx\"><i class=\"dfn\">11</i>"), "{full}");
    assert_eq!(full.matches("class=\"dfl ").count(), 14, "{full}");
    let shut =
        w(serde_json::json!({"type": "diff", "file": "a", "folded": true, "hunks": [{"at": "@@", "lines": ["+a"]}]}));
    assert!(
        shut.contains("<details class=\"dfd\"><summary class=\"dfh\">"),
        "{shut}"
    );
    let lock = w(
        serde_json::json!({"type": "diff", "file": "Cargo.lock", "trimmed": "lockfile", "added": 3, "removed": 2, "folded": false,
        "hunks": [{"at": "@@", "lines": ["+a"]}]}),
    );
    assert!(
        lock.ends_with("<div class=\"dfh\"><span class=\"dff\">Cargo.lock</span><span class=\"dft\">lockfile</span><span class=\"dfc\"><i class=\"add\">+3</i><i class=\"del\">−2</i></span></div></div>"),
        "{lock}"
    );
}
