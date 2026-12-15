use blocks::syntax::{code_lang, code_lines, Syntax, LANGS};
use serde_json::Value;

fn cases() -> Vec<Value> {
    let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../fixtures/syntax/cases.json");
    serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap()
}

#[test]
fn each_case_reads_into_the_fixtures_runs() {
    for c in cases() {
        let got = serde_json::to_value(code_lines(c["lang"].as_str(), c["text"].as_str().unwrap())).unwrap();
        assert_eq!(got, c["lines"], "{} {:?}", c["lang"], c["text"]);
    }
}

#[test]
fn every_language_has_a_case_and_an_unknown_one_draws_plain() {
    let named: Vec<String> = cases()
        .iter()
        .filter_map(|c| c["lang"].as_str().map(str::to_ascii_lowercase))
        .collect();
    for l in &LANGS {
        assert!(
            l.names.iter().any(|n| named.iter().any(|m| m == n)),
            "no case for {:?}",
            l.names
        );
    }
    assert!(code_lang("Rust").is_some() && code_lang(" TOML ").is_some());
    assert!(code_lang("brainfuck").is_none());
    assert_eq!(
        code_lines(Some("brainfuck"), "fn x\n1"),
        vec![vec![(None, "fn x".into())], vec![(None, "1".into())]]
    );
}

#[test]
fn each_role_wears_its_own_theme_token() {
    let shades: std::collections::BTreeSet<&str> = Syntax::ALL.iter().map(|s| s.shade()).collect();
    assert_eq!(shades.len(), Syntax::ALL.len());
    for s in shades {
        assert!(["--fk-p", "--fk-g", "--mute", "--fk-a", "--fk-c"].contains(&s), "{s}");
    }
}
