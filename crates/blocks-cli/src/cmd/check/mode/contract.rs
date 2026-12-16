use std::path::Path;

use blocks_core::Built;
use blocks_guard::guard::contract::{self, ContractReport, ContractWaivers, Inventory};
use blocks_guard::guard::{self, Finding, Outcome, Severity};

use crate::common::args::{self, value};
use crate::common::files;
use crate::common::out::{self, Format};

const DEFAULT_WAIVERS: &str = ".blocks/contract-waivers.json";
pub(super) const TRIGGER: &str = "--contract";
pub(super) const TAKES: &[&str] = &[];
pub(super) const USAGE: &str = "blocks check --contract <before.inventory.json> [<screen.json|dir>…] [--waivers <file>] [--json] [--format text|json|sarif] [--out <file>]";

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    let mut it = args.iter().peekable();
    let (mut contract, mut targets, mut waivers, mut format, mut out) =
        (String::new(), vec![], None, Format::Text, None);
    while let Some(a) = it.next() {
        if format.flag(a, &mut it)? {
            continue;
        }
        match a.as_str() {
            "--contract" => contract = value(&mut it, a)?,
            "--waivers" => waivers = Some(value(&mut it, a)?),
            "--out" => out = Some(value(&mut it, a)?),
            other if other.starts_with('-') => return Err(args::unknown(other)),
            target => targets.push(target.to_owned()),
        }
    }
    check_contract(&contract, &targets, waivers.as_deref(), &format, out.as_ref())
}

fn check_contract(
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
        Format::Json => out::json(&report)?,
        Format::Sarif => out::json(&guard::sarif(&contract_outcome(&report, &screens)))?,
    };
    out::write(out, &body)?;
    Ok(report.pass)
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
        files::json_screens(Path::new(target), &mut out, true)?;
    }
    if out.is_empty() {
        return Err("no Blocks screen JSON files found in target paths".into());
    }
    Ok(out)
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
