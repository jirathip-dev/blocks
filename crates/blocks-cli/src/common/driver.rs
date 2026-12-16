use std::collections::BTreeSet;
use std::io::Write as _;
use std::path::Path;
use std::process::{Command, Stdio};

use blocks_guard::guard::Config;
use serde::de::DeserializeOwned;
use serde::Serialize;

pub(crate) const DEFAULT_MAX_ROUTES: u64 = 30;
const PLAYWRIGHT_LOADER: &str = include_str!("../../templates/playwright.mjs");
const PLAYWRIGHT_IMPORT: &str = "import { loadPlaywright } from \"../playwright.mjs\";";

pub(crate) fn harness_dirs(config: &Config) -> Vec<String> {
    let mut dirs = BTreeSet::new();
    for cmd in &config.harness {
        for arg in cmd {
            let p = Path::new(arg);
            if p.exists() {
                if let Some(parent) = p.parent().filter(|d| !d.as_os_str().is_empty()) {
                    dirs.insert(parent.to_string_lossy().into_owned());
                }
            }
        }
    }
    dirs.into_iter().collect()
}

pub(crate) fn run_node_driver<C: Serialize, O: DeserializeOwned>(
    driver: &str,
    cfg: &C,
    label: &str,
) -> Result<O, String> {
    let payload = serde_json::to_string(cfg).map_err(|e| e.to_string())?;
    let loader = PLAYWRIGHT_LOADER.replacen("export function loadPlaywright", "function loadPlaywright", 1);
    let source = driver.replacen(PLAYWRIGHT_IMPORT, &loader, 1);
    let mut child = Command::new("node")
        .args(["--no-warnings", "--input-type=module", "-", &payload])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("node: {e}"))?;
    if let Some(mut stdin) = child.stdin.take() {
        stdin
            .write_all(source.as_bytes())
            .map_err(|e| format!("node stdin: {e}"))?;
    }
    let out = child.wait_with_output().map_err(|e| format!("node: {e}"))?;
    if !out.status.success() {
        let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
        let detail = if err.is_empty() {
            format!("node exited with {}", out.status)
        } else {
            err
        };
        return Err(detail);
    }
    let stdout = String::from_utf8_lossy(&out.stdout);
    serde_json::from_str(&stdout).map_err(|e| format!("{label} driver output: {e}"))
}
