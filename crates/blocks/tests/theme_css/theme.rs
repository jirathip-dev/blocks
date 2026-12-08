#![allow(dead_code, reason = "each test binary uses only some helpers")]

use std::path::{Path, PathBuf};

use blocks::theme::{css, default, Style};

pub fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

pub fn fixture(name: &str) -> Style {
    serde_json::from_str(&std::fs::read_to_string(root().join("fixtures/styles").join(name)).unwrap()).unwrap()
}

pub fn style_of(head: &str) -> Style {
    let rest = r#""surface": "glass", "fills": "tint", "marks": "symbols", "sections": "title", "labels": {}"#;
    serde_json::from_str(&format!("{{{head}, {rest}}}")).unwrap()
}

pub fn with(axis: &str, value: serde_json::Value) -> Style {
    let mut v = serde_json::to_value(style_of(r#""format": 1, "type": "mono", "radius": 0"#)).unwrap();
    v[axis] = value;
    serde_json::from_value(v).unwrap()
}

pub fn walk<T: Copy>(all: &[T], style: impl Fn(T) -> Style, rule: impl Fn(T) -> String) {
    let base = css(default(), &style(all[0]));
    for v in all {
        let got = css(default(), &style(*v));
        let want = rule(*v);
        assert!(got.contains(&want), "{want}: {got}");
        assert_eq!(
            got.replacen(&want, "", 1),
            base.replacen(&rule(all[0]), "", 1),
            "{want}"
        );
    }
}
