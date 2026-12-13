use blocks::guard::css::check_asset;

#[test]
fn flags_all_internal_blocks_classes_and_b_prefix() {
    let classes = [
        "b-card", "b-row", "row", "rw", "list", "card", "md", "mdh", "mdb", "mdf", "tabh", "sec", "sh", "sf", "st",
        "sdtb", "sd",
    ];
    for class in classes {
        let css = format!(".{class} {{ padding: 0; }}\n");
        let seen = check_asset("app.css", &css);
        assert_eq!(seen.len(), 1, "expected 1 finding for .{class}, got {seen:?}");
        assert_eq!(seen[0].rule, "css/no-restyle");
        assert_eq!(seen[0].at, format!(".{class}"));
        assert_eq!(seen[0].file.as_deref(), Some("app.css"));
        assert_eq!(seen[0].line, Some(1));
    }
}

#[test]
fn flags_hardcoded_colors_raw_radius_and_important() {
    let css = "\
.app-shell {
  color: #fff;
  background: #1e1e24;
  border-color: #1a73e8ff;
  outline-color: rgba(12, 34, 56, 0.5);
  accent-color: hsl(210, 50%, 40%);
  border-radius: 12px;
  border-top-left-radius: 0.5rem;
  display: block !important;
}
";
    let seen = check_asset("styles/app.css", css);
    assert_eq!(seen.len(), 8, "{seen:?}");
    assert!(seen.iter().all(|s| s.rule == "css/no-restyle"));
    assert!(seen.iter().any(|s| s.at == "color" && s.line == Some(2)));
    assert!(seen.iter().any(|s| s.at == "background" && s.line == Some(3)));
    assert!(seen.iter().any(|s| s.at == "border-color" && s.line == Some(4)));
    assert!(seen.iter().any(|s| s.at == "outline-color" && s.line == Some(5)));
    assert!(seen.iter().any(|s| s.at == "accent-color" && s.line == Some(6)));
    assert!(seen.iter().any(|s| s.at == "border-radius" && s.line == Some(7)));
    assert!(seen
        .iter()
        .any(|s| s.at == "border-top-left-radius" && s.line == Some(8)));
    assert!(seen.iter().any(|s| s.at == "display" && s.line == Some(9)));
}

#[test]
fn scans_nested_media_queries_and_html_inline_style_blocks_with_line_numbers() {
    let html = "\
<!doctype html>
<html>
<head>
<style>
@media (max-width: 600px) {
  .card {
    background: #ff00aa;
  }
}
</style>
</head>
</html>
";
    let seen = check_asset("web/index.html", html);
    assert_eq!(seen.len(), 2, "{seen:?}");
    assert_eq!(seen[0].at, ".card");
    assert_eq!(seen[0].line, Some(6));
    assert_eq!(seen[1].at, "background");
    assert_eq!(seen[1].line, Some(7));
    assert!(seen.iter().all(|s| s.file.as_deref() == Some("web/index.html")));
}

#[test]
fn clean_adopter_css_using_theme_tokens_passes() {
    let css = "\
/* .card { color: #ff0000; } */
:root {
  --brand: #1a73e8;
}
.app-shell,
.row-custom,
.card-wrapper {
  color: var(--fg);
  background: var(--bg);
  border: 1px solid var(--edge);
  border-radius: var(--radius);
  content: \"!important\";
  padding: 0;
}
.app-reset {
  border-radius: 0;
  background-image: url(#icon-grid);
}
";
    assert_eq!(check_asset("app.css", css), vec![]);

    let ws = ".app-shell { display: block ! important; border-radius: 8px!IMPORTANT; }\n";
    let seen = check_asset("app.css", ws);
    assert_eq!(seen.len(), 3, "{seen:?}");
    assert!(seen
        .iter()
        .any(|s| s.at == "display" && s.detail.contains("!important")));
    assert!(seen
        .iter()
        .any(|s| s.at == "border-radius" && s.detail.contains("!important")));
    assert!(seen.iter().any(|s| s.at == "border-radius" && s.detail.contains("8px")));
}
