use std::path::Path;

use blocks_core::Built;
use blocks_guard::guard::contract::{self, Inventory};
use blocks_guard::guard::Config;
use serde::Serialize;

use crate::common::driver::{harness_dirs, run_node_driver};
use crate::common::{files, out};

const DRIVER: &str = include_str!("../../templates/inventory/driver.mjs");
const USAGE: &str = "usage: blocks inventory <source>… [--out <file>]";

pub(super) fn usage() -> String {
    USAGE.trim_start_matches("usage: ").into()
}

#[derive(Serialize)]
struct DriverConfig<'a> {
    source: &'a str,
    url: String,
    extra_dirs: Vec<String>,
}

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    let (sources, out, help) = parse_inventory_args(args)?;
    if help {
        return out::write(None, &format!("{USAGE}\n")).map(|()| true);
    }
    if sources.is_empty() {
        return Err(USAGE.into());
    }
    let config: Config = files::read(files::CONFIG)?.unwrap_or_default();
    let extra_dirs = harness_dirs(&config);
    let mut inv = Inventory::default();
    for src in &sources {
        inv.merge(extract_source(src, &extra_dirs)?);
    }
    inv.canonicalize();
    out::write(out.as_ref(), &out::json(&inv)?)?;
    Ok(true)
}

fn parse_inventory_args(args: &[String]) -> Result<(Vec<String>, Option<String>, bool), String> {
    let mut it = args.iter();
    let mut sources = vec![];
    let mut out = None;
    let mut help = false;
    while let Some(arg) = it.next() {
        match arg.as_str() {
            "--help" | "-h" => help = true,
            "--out" => {
                let v = it.next().cloned().ok_or_else(|| "--out needs a value".to_owned())?;
                out = Some(v);
            }
            flag if flag.starts_with('-') => return Err(format!("{flag}: unknown flag; {USAGE}")),
            src => sources.push(src.to_owned()),
        }
    }
    Ok((sources, out, help))
}

fn extract_source(src: &str, extra_dirs: &[String]) -> Result<Inventory, String> {
    if is_url(src) {
        return extract_via_playwright(src, src.to_owned(), extra_dirs);
    }
    let path = Path::new(src);
    let meta = std::fs::metadata(path).map_err(|e| format!("{src}: {e}"))?;
    if meta.is_file() && is_html(path) {
        let abs = std::fs::canonicalize(path).map_err(|e| format!("{src}: {e}"))?;
        let url = path_to_file_url(&abs);
        return extract_via_playwright(src, url, extra_dirs);
    }
    let mut screens = vec![];
    files::json_screens(path, &mut screens, false)?;
    if screens.is_empty() {
        return Err(format!("{src}: no Blocks screen JSON files found"));
    }
    let refs: Vec<(&str, &Built)> = screens.iter().map(|(p, b)| (p.as_str(), b)).collect();
    Ok(contract::extract_many(&refs))
}

fn extract_via_playwright(source: &str, url: String, extra_dirs: &[String]) -> Result<Inventory, String> {
    let cfg = DriverConfig {
        source,
        url,
        extra_dirs: extra_dirs.to_vec(),
    };
    let mut inv: Inventory = run_node_driver(DRIVER, &cfg, "inventory")?;
    inv.canonicalize();
    Ok(inv)
}

fn is_url(src: &str) -> bool {
    src.starts_with("http://") || src.starts_with("https://") || src.starts_with("file://")
}

fn is_html(path: &Path) -> bool {
    path.extension()
        .and_then(std::ffi::OsStr::to_str)
        .is_some_and(|e| e.eq_ignore_ascii_case("html") || e.eq_ignore_ascii_case("htm"))
}

fn path_to_file_url(path: &Path) -> String {
    let raw = path.to_string_lossy();
    let mut encoded = String::with_capacity(raw.len());
    for b in raw.bytes() {
        if b.is_ascii_alphanumeric() || matches!(b, b'/' | b'-' | b'_' | b'.' | b'~' | b':') {
            encoded.push(char::from(b));
        } else {
            encoded.push_str(&format!("%{b:02X}"));
        }
    }
    if encoded.starts_with('/') {
        format!("file://{encoded}")
    } else {
        format!("file:///{encoded}")
    }
}

#[cfg(test)]
mod tests {
    use super::path_to_file_url;
    use std::path::Path;

    #[test]
    fn path_to_file_url_percent_encodes_non_ascii_and_reserved_bytes() {
        assert_eq!(
            path_to_file_url(Path::new("/tmp/café/orders #1?a=50%.html")),
            "file:///tmp/caf%C3%A9/orders%20%231%3Fa%3D50%25.html"
        );
        assert_eq!(
            path_to_file_url(Path::new("/tmp/ไทย/index.html")),
            "file:///tmp/%E0%B9%84%E0%B8%97%E0%B8%A2/index.html"
        );
    }
}
