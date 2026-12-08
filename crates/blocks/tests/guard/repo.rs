#![allow(dead_code, reason = "each test binary uses only some helpers")]

use std::path::{Path, PathBuf};

use blocks::Built;

pub fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

pub fn read(path: &Path) -> Built {
    Built::new(serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap())
}
