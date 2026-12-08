use crate::repo::{read, root};
use blocks::guard;

#[test]
fn a_placeholder_finding_names_the_block_and_the_word() {
    let path = root().join("fixtures/guard/bad/lint/placeholder.json");
    let found: Vec<_> = guard::lint(&read(&path), &[])
        .into_iter()
        .map(|s| guard::finding(s, "placeholder.json").unwrap())
        .collect();
    let what = guard::rule("lint/placeholder").unwrap().what;
    let got: Vec<_> = found.iter().map(|f| (f.at.as_str(), f.message.as_str())).collect();
    assert_eq!(
        got,
        [
            ("screen#s/text#intro", format!("{what}: `ipsum`").as_str()),
            ("screen#s/text#intro", format!("{what}: `lorem`").as_str()),
        ]
    );
}
