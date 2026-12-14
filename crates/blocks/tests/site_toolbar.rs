use blocks::site;
use blocks::Built;

fn fixture(name: &str) -> String {
    let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join(format!("../../fixtures/blocks/{name}.json"));
    let b: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    site::fragment(&Built::new(b), "/act")
}

#[test]
fn a_toolbar_is_a_named_toolbar_whose_low_items_fold_into_its_phone_overflow_menu() {
    let out = fixture("toolbar");
    assert!(
        out.contains(r#"role="toolbar""#) && out.contains(r#"aria-label="Lanes""#),
        "{out}"
    );
    assert!(
        out.contains(r#"class="tls start""#) && out.contains(r#"class="tls center""#),
        "{out}"
    );
    assert!(out.contains(r#"data-action="spawn""#), "{out}");
    assert!(out.contains(r#"aria-pressed="true""#), "{out}");
    let fold = out.split(r#"data-menu="fold""#).nth(1).unwrap_or_default();
    assert!(fold.contains("Pause all") && fold.contains("Export"), "{out}");
    let wide = out.split(r#"data-menu="more""#).nth(1).unwrap_or_default();
    let wide = wide.split(r#"data-menu="fold""#).next().unwrap_or_default();
    assert!(wide.contains("Export") && !wide.contains("Pause all"), "{out}");
}

#[test]
fn a_status_toolbar_is_a_quiet_status_strip_of_toned_values() {
    let out = fixture("toolbar-status");
    assert!(
        out.contains(r#"role="status""#) && out.contains(r#"aria-label="Fleet status""#),
        "{out}"
    );
    assert!(
        out.contains(r#"<i class="tsd ok" aria-hidden="true"></i><span class="tsl">lanes</span>"#),
        "{out}"
    );
    assert!(out.contains("10/10") && out.contains(r#"class="tsi low""#), "{out}");
}

#[test]
fn a_pairs_list_is_a_grid_of_its_columns() {
    let out = fixture("list-pairs");
    assert!(
        out.contains(r#"class="b b-list list prs""#) || out.contains("list prs"),
        "{out}"
    );
    assert!(out.contains("--cols:3"), "{out}");
    assert!(
        out.contains("Branch") && out.contains("staging") && out.contains("Copy SHA"),
        "{out}"
    );
}
