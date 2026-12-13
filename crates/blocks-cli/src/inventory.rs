use std::path::{Path, PathBuf};

use blocks::guard::contract::{self, ContractReport, ContractWaivers, Inventory};
use blocks::guard::{self, Config, Finding, Outcome, Severity};
use blocks::Built;
use serde::Serialize;
use serde_json::Value;

use crate::{app, files, Format};

const DRIVER: &str = include_str!("../templates/inventory/driver.mjs");
const DEFAULT_WAIVERS: &str = ".blocks/contract-waivers.json";
const USAGE: &str = "usage: blocks inventory <source>… [--out <file>]";

#[derive(Serialize)]
struct DriverConfig<'a> {
    source: &'a str,
    url: String,
    extra_dirs: Vec<String>,
}

pub(crate) fn run(args: &[String]) -> Result<bool, String> {
    let (sources, out, help) = parse_inventory_args(args)?;
    if help {
        return crate::write(None, &format!("{USAGE}\n")).map(|()| true);
    }
    if sources.is_empty() {
        return Err(USAGE.into());
    }
    let config: Config = files::read(files::CONFIG)?.unwrap_or_default();
    let extra_dirs = app::harness_dirs(&config);
    let mut inv = Inventory::default();
    for src in &sources {
        inv.merge(extract_source(src, &extra_dirs)?);
    }
    inv.canonicalize();
    crate::write(out.as_ref(), &crate::json(&inv)?)?;
    Ok(true)
}

pub(crate) fn check_contract(
    contract_path: &str,
    targets: &[String],
    waivers_path: Option<&str>,
    format: &Format,
    out: Option<&String>,
) -> Result<bool, String> {
    let before_text = std::fs::read_to_string(contract_path).map_err(|e| format!("{contract_path}: {e}"))?;
    let mut before: Inventory = serde_json::from_str(&before_text).map_err(|e| format!("{contract_path}: {e}"))?;
    before.canonicalize();

    let waivers = load_waivers(waivers_path)?;
    let screens = load_target_screens(targets)?;
    let mut inline_findings = vec![];
    let mut pairs = Vec::with_capacity(screens.len());
    for (path, screen) in &screens {
        inline_findings.extend(contract::inline_waivers(screen, path));
        pairs.push((path.as_str(), screen));
    }
    let after = contract::extract_many(&pairs);
    let mut report = contract::check(&before, &after, &waivers, contract_path);
    if !inline_findings.is_empty() {
        report.findings.extend(inline_findings);
        report.pass = false;
    }

    let body = match format {
        Format::Text => format_report(&report),
        Format::Json => crate::json(&report)?,
        Format::Sarif => crate::json(&guard::sarif(&contract_outcome(&report, &screens)))?,
    };
    crate::write(out, &body)?;
    Ok(report.pass)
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

fn load_waivers(explicit: Option<&str>) -> Result<ContractWaivers, String> {
    match explicit {
        Some(path) => {
            let text = std::fs::read_to_string(path).map_err(|e| format!("{path}: {e}"))?;
            serde_json::from_str(&text).map_err(|e| format!("{path}: {e}"))
        }
        None => Ok(files::read(DEFAULT_WAIVERS)?.unwrap_or_default()),
    }
}

fn load_target_screens(targets: &[String]) -> Result<Vec<(String, Built)>, String> {
    if targets.is_empty() {
        let config = files::config()?;
        let mut skipped = vec![];
        let map = files::screens(&config, &mut skipped)?;
        return Ok(map.into_values().map(|fx| (fx.path, fx.screen)).collect());
    }
    let mut out = vec![];
    for target in targets {
        collect_json_screens(Path::new(target), &mut out, true)?;
    }
    if out.is_empty() {
        return Err("no Blocks screen JSON files found in target paths".into());
    }
    Ok(out)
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
    collect_json_screens(path, &mut screens, false)?;
    if screens.is_empty() {
        return Err(format!("{src}: no Blocks screen JSON files found"));
    }
    let refs: Vec<(&str, &Built)> = screens.iter().map(|(p, b)| (p.as_str(), b)).collect();
    Ok(contract::extract_many(&refs))
}

fn collect_json_screens(
    path: &Path,
    out: &mut Vec<(String, Built)>,
    reject_comment_waivers: bool,
) -> Result<(), String> {
    let display = path.to_string_lossy().into_owned();
    let meta = std::fs::metadata(path).map_err(|e| format!("{display}: {e}"))?;
    if meta.is_dir() {
        let mut entries: Vec<PathBuf> = std::fs::read_dir(path)
            .map_err(|e| format!("{display}: {e}"))?
            .filter_map(Result::ok)
            .map(|e| e.path())
            .filter(|p| p.extension().is_some_and(|x| x == "json"))
            .collect();
        entries.sort();
        for entry in entries {
            collect_one_json(&entry, out, reject_comment_waivers, true)?;
        }
        return Ok(());
    }
    collect_one_json(path, out, reject_comment_waivers, false)
}

fn collect_one_json(
    path: &Path,
    out: &mut Vec<(String, Built)>,
    reject_comment_waivers: bool,
    skip_non_screen: bool,
) -> Result<(), String> {
    let display = path.to_string_lossy().into_owned();
    let text = std::fs::read_to_string(path).map_err(|e| format!("{display}: {e}"))?;
    let val: Value = match serde_json::from_str(&text) {
        Ok(v) => v,
        Err(_) if reject_comment_waivers && files::has_comment_waiver(&text) => {
            return Err(format!(
                "{display}: guard/no-inline-waiver: inline waiver comment in screen JSON; record waivers only in `.blocks/contract-waivers.json` with a non-empty `reason`"
            ));
        }
        Err(e) => return Err(format!("{display}: {e}")),
    };
    let is_screen = matches!(
        val.get("type").and_then(Value::as_str),
        Some("screen" | "modal" | "sheet")
    );
    if !is_screen {
        if skip_non_screen {
            return Ok(());
        }
        return Err(format!("{display}: not a Blocks screen, modal or sheet JSON"));
    }
    out.push((display, Built::new(val)));
    Ok(())
}

fn extract_via_playwright(source: &str, url: String, extra_dirs: &[String]) -> Result<Inventory, String> {
    let cfg = DriverConfig {
        source,
        url,
        extra_dirs: extra_dirs.to_vec(),
    };
    let mut inv: Inventory = app::run_node_driver(DRIVER, &cfg, "inventory")?;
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

fn contract_outcome(report: &ContractReport, screens: &[(String, Built)]) -> Outcome {
    let (new, warned): (Vec<Finding>, Vec<Finding>) = report
        .findings
        .iter()
        .cloned()
        .partition(|f| f.severity == Severity::Error);
    Outcome {
        guard: report.guard,
        pass: report.pass,
        new,
        warned,
        known: vec![],
        ignored: vec![],
        checked: screens.iter().map(|(p, _)| p.clone()).collect(),
        skipped: vec![],
    }
}

fn format_report(report: &ContractReport) -> String {
    let mut s = String::new();
    for r in &report.relocated {
        s.push_str(&format!(
            "  relocated  {:<8} {} ({} -> {})\n",
            r.category, r.item, r.from, r.to
        ));
    }
    for w in &report.waived {
        s.push_str(&format!("  waived     {:<24} {} ({})\n", w.rule, w.target, w.reason));
    }
    for f in &report.findings {
        let sev = if f.severity == Severity::Error { "error" } else { "warn" };
        s.push_str(&format!("  {sev:<5}      {:<24} {}\n", f.rule, f.at));
        s.push_str(&format!("             {}\n             fix: {}\n", f.message, f.fix));
        if let Some(doc) = &f.doc {
            s.push_str(&format!("             doc: {doc}\n"));
        }
    }
    let verdict = if report.pass { "PASS" } else { "FAIL" };
    s.push_str(&format!(
        "contract check: {} preserved, {} relocated, {} waived, {} errors. {verdict}\n",
        report.preserved,
        report.relocated.len(),
        report.waived.len(),
        report.findings.len()
    ));
    s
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
