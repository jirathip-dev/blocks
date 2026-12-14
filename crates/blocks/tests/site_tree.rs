use blocks::site;
use blocks::Built;
use serde_json::{json, Value};

fn fixture(name: &str) -> Value {
    let path = format!("{}/../../fixtures/blocks/{name}.json", env!("CARGO_MANIFEST_DIR"));
    serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap()
}

fn html(v: Value) -> String {
    site::fragment(&Built::new(v), "/act")
}

#[test]
fn a_static_tree_folds_each_branch_in_details_and_posts_taps_and_more_with_its_node() {
    let h = html(fixture("tree"));
    assert!(h.starts_with("<div class=\"trw b b-tree\" data-block=\"tree\" data-id=\"files\" role=\"group\" aria-label=\"Repository\">"), "{h}");
    assert!(h.contains("<li class=\"tri br\" role=\"treeitem\" aria-level=\"2\" aria-posinset=\"2\" aria-setsize=\"2\" aria-label=\"blocks-desktop\" aria-selected=\"false\" aria-expanded=\"false\"><details><summary class=\"trr\">"), "{h}");
    assert!(h.contains("aria-label=\"lib.rs\""), "{h}");
    assert!(h.contains("aria-label=\"crates\" aria-selected=\"false\" aria-expanded=\"true\"><details open=\"\"><summary class=\"trr\">"), "{h}");
    assert!(h.contains("aria-label=\"tree.rs\" aria-description=\"Hierarchical explorer, new\" aria-selected=\"true\" data-action=\"open\">"), "{h}");
    assert!(
        h.contains("<button class=\"trt\" type=\"submit\" form=\"b-f1\">tree.rs</button>"),
        "{h}"
    );
    assert!(h.contains("<input type=\"hidden\" name=\"_action\" value=\"open\"><input type=\"hidden\" name=\"id\" value=\"tree-rs\">"), "{h}");
    assert!(
        h.contains("-tree-rs-menu\" popover=\"\" role=\"menu\" aria-label=\"More: tree.rs\">")
            && h.contains("-tree-rs-fold\" popover=\"\" role=\"menu\" aria-label=\"More: tree.rs\">"),
        "{h}"
    );
    assert!(h.contains("<li class=\"tri trm\" role=\"treeitem\" aria-level=\"5\" aria-posinset=\"4\" aria-setsize=\"4\" aria-label=\"Load more in kind\" data-action=\"load\">"), "{h}");
    assert!(h.contains("name=\"_action\" value=\"load\"><input type=\"hidden\" name=\"cursor\" value=\"kind-2\"><input type=\"hidden\" name=\"parent\" value=\"kind\">"), "{h}");
    assert!(h.contains("<input class=\"trq\" type=\"search\" name=\"q\" value=\"\" placeholder=\"Filter files\" aria-label=\"Filter files\">"), "{h}");
    assert!(
        h.contains("<i class=\"trd bad\" aria-hidden=\"true\"></i>")
            && h.contains("<span class=\"trs bad\">2 failing</span>"),
        "{h}"
    );
    assert!(
        h.contains("<p class=\"empty tre\" role=\"status\" hidden=\"\">No file matches</p>"),
        "{h}"
    );
}

#[test]
fn a_static_tree_filters_by_its_search_value_and_shows_its_empty_line_when_nothing_is_left() {
    let mut t = fixture("tree");
    t["search"] = json!({"placeholder": "Filter files", "value": "activity", "action": "find"});
    let h = html(t);
    assert!(
        h.contains("aria-label=\"feed.rs\"") && h.contains("aria-label=\"kind\""),
        "{h}"
    );
    assert!(
        !h.contains("aria-label=\"tree.rs\"") && !h.contains("aria-label=\"README.md\""),
        "{h}"
    );
    assert!(
        h.contains(
            "name=\"q\" value=\"activity\" placeholder=\"Filter files\" aria-label=\"Filter files\" form=\"b-f1\">"
        ),
        "{h}"
    );
    assert!(
        h.contains("<input type=\"hidden\" name=\"_action\" value=\"find\">"),
        "{h}"
    );
    t = fixture("tree");
    t["search"] = json!({"value": "nonexistent-mod"});
    let h = html(t);
    assert!(h.contains("<ul class=\"trl\" role=\"tree\" aria-label=\"Repository\" hidden=\"\"></ul><p class=\"empty tre\" role=\"status\">No file matches</p>"), "{h}");
}

#[test]
fn a_static_feed_list_writes_each_row_on_the_rail_every_detail_in_details_and_more_only_as_a_link() {
    let h = html(fixture("list-feed"));
    assert!(h.contains("<div class=\"fdl\"><div class=\"fdi working b b-row\" data-block=\"row\" data-id=\"fd-1\" data-tone=\"working\" role=\"group\" aria-label=\"Review started\">"), "{h}");
    assert!(h.contains("<div class=\"fdmt\">impl-1137 · round 2</div>"), "{h}");
    assert!(h.contains("<details open=\"\"><summary class=\"fdx\">"), "{h}");
    assert!(
        h.contains("<details><summary class=\"fdx\">") && h.contains("data-id=\"measure-note\""),
        "{h}"
    );
    assert!(h.contains("<button class=\"fdt tap\" type=\"submit\" form=\"b-f1\" data-action=\"open-commit\">Pushed 3 commits<span class=\"fdtc\" aria-hidden=\"true\">›</span></button>"), "{h}");
    assert!(h.contains("name=\"id\" value=\"fd-2\""), "{h}");
    assert!(
        h.contains("<i class=\"fdn bad ic\" role=\"img\" aria-label=\"error\"><svg"),
        "{h}"
    );
    assert!(!h.contains("Load earlier"), "{h}");
    let mut f = fixture("list-feed-stream");
    f["more"] = json!("https://example.com/older");
    let h = html(f);
    assert!(
        h.contains("<div class=\"fdw compact b b-list\" data-block=\"list\" data-id=\"feed-stream\" role=\"group\" aria-label=\"feed-stream\"><div class=\"fdl more\">"),
        "{h}"
    );
    assert!(
        h.contains(
            "<a class=\"fdmb\" href=\"https://example.com/older\" target=\"_blank\" rel=\"noopener\">Load earlier…</a>"
        ),
        "{h}"
    );
    assert!(!h.contains("fdav") && !h.contains("fdmt"), "{h}");
    let h = html(json!({"type": "list", "style": "feed", "id": "f", "rows": [], "empty": "No activity yet"}));
    assert!(
        h.contains("<p class=\"empty\">No activity yet</p>") && !h.contains("fdl"),
        "{h}"
    );
}
