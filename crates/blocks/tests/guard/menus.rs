use crate::repo::{read, root};
use blocks::guard::{self, Severity};

#[test]
fn the_menus_fixture_passes_menu_nested_and_every_lint_error() {
    let seen = guard::lint(&read(&root().join("fixtures/blocks/screen-menus.json")), &[]);
    let errors: Vec<&str> = seen
        .iter()
        .filter(|s| guard::rule(&s.rule).is_some_and(|r| r.severity == Severity::Error))
        .map(|s| s.rule.as_str())
        .collect();
    assert_eq!(errors, Vec::<&str>::new());
}
