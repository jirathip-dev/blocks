#![allow(dead_code, reason = "each test binary uses only some helpers")]

use std::path::{Path, PathBuf};

use blocks::Built;

pub fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

pub fn read(path: &Path) -> Built {
    Built::new(serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap())
}

#[test]
fn the_crate_s_default_features_are_none_so_a_package_s_default_features_false_is_the_same_build() {
    let manifest = std::fs::read_to_string(root().join("crates/blocks/Cargo.toml")).unwrap();
    let features = manifest.split("[features]").nth(1).unwrap();
    assert_eq!(features.lines().nth(1), Some("default = []"));
}
