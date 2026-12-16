use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};
use std::process::Command;

use blocks_core::layout::Capability;
use blocks_core::Built;
use blocks_guard::guard::{Baseline, Config, Ignore};
use serde::de::DeserializeOwned;
use serde_json::Value;

pub(crate) const CONFIG: &str = ".blocks/guard.json";

pub(crate) struct Fixture {
    pub(crate) path: String,
    pub(crate) screen: Built,
}

pub(crate) fn baseline_path(name: &str) -> String {
    format!(".blocks/baseline/{name}.json")
}

pub(crate) fn ignore_path(name: &str) -> String {
    format!(".blocks/ignore/{name}.json")
}

fn parse<T: DeserializeOwned>(path: &str, text: &str) -> Result<T, String> {
    serde_json::from_str(text).map_err(|e| format!("{path}: {e}"))
}

pub(crate) fn read<T: DeserializeOwned>(path: &str) -> Result<Option<T>, String> {
    match std::fs::read_to_string(path) {
        Ok(text) => parse(path, &text).map(Some),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(format!("{path}: {e}")),
    }
}

pub(crate) fn remove(path: &str) -> Result<(), String> {
    match std::fs::remove_file(path) {
        Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(format!("{path}: {e}")),
        _ => Ok(()),
    }
}

pub(crate) fn config() -> Result<Config, String> {
    read(CONFIG)?.ok_or_else(|| format!("{CONFIG}: not found"))
}

pub(crate) fn layout(config: &Config) -> Result<Option<(String, Vec<Capability>)>, String> {
    let (path, required) = match config.layout.as_deref() {
        Some(p) => (p, true),
        None => ("layout.json", false),
    };
    let text = match std::fs::read_to_string(path) {
        Ok(text) => text,
        Err(e) if !required && e.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(e) => return Err(format!("{path}: {e}")),
    };
    let caps =
        blocks_core::layout::capabilities(&text).map_err(|e| format!("{path}:{}:{}: {}", e.line, e.col, e.why))?;
    Ok(Some((path.to_owned(), caps)))
}

pub(crate) fn has_comment_waiver(text: &str) -> bool {
    let lc = text.to_ascii_lowercase();
    let has_comment = lc.contains("//") || lc.contains("/*");
    let has_directive = [
        "blocks-ignore",
        "blocks-disable",
        "blocks-waive",
        "guard-ignore",
        "guard-disable",
        "guard-waive",
        "contract-waive",
        "contract-ignore",
        "no-guard",
    ]
    .iter()
    .any(|d| lc.contains(d));
    has_comment && has_directive
}

pub(crate) fn screens(config: &Config, skipped: &mut Vec<String>) -> Result<BTreeMap<String, Fixture>, String> {
    let mut out = BTreeMap::new();
    for dir in &config.screens {
        let dir = dir.trim_end_matches('/');
        let mut names: Vec<String> = std::fs::read_dir(dir)
            .map_err(|e| format!("{dir}: {e}"))?
            .filter_map(Result::ok)
            .filter_map(|e| Some(e.file_name().into_string().ok()?.strip_suffix(".json")?.to_string()))
            .collect();
        names.sort();
        for name in names {
            let path = format!("{dir}/{name}.json");
            let text = std::fs::read_to_string(&path).map_err(|e| format!("{path}: {e}"))?;
            let value: Value = match serde_json::from_str(&text) {
                Ok(v) => v,
                Err(_) if has_comment_waiver(&text) => {
                    return Err(format!(
                        "{path}: guard/no-inline-waiver: inline waiver comment in screen JSON; record waivers only in `.blocks/baseline/{name}.json` with a non-empty `reason`"
                    ));
                }
                Err(e) => return Err(format!("{path}: {e}")),
            };
            if !matches!(
                value.get("type").and_then(Value::as_str),
                Some("screen" | "modal" | "sheet")
            ) {
                skipped.push(format!("{path}: not a screen"));
                continue;
            }
            let screen = Built::new(value);
            if let Some(was) = out.insert(
                name.clone(),
                Fixture {
                    path: path.clone(),
                    screen,
                },
            ) {
                return Err(format!("{path}: the fixture name `{name}` is also {}", was.path));
            }
        }
    }
    Ok(out)
}

fn is_style_asset(path: &Path) -> bool {
    path.extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| matches!(e.to_ascii_lowercase().as_str(), "css" | "html" | "htm"))
}

fn collect_assets(dir: &Path, out: &mut Vec<String>) -> Result<(), String> {
    let mut entries = vec![];
    for entry in std::fs::read_dir(dir).map_err(|e| format!("{}: {e}", dir.display()))? {
        let path = entry.map_err(|e| format!("{}: {e}", dir.display()))?.path();
        entries.push(path);
    }
    entries.sort();
    for path in entries {
        let name = path.file_name().and_then(|n| n.to_str()).unwrap_or_default();
        if path.is_dir() {
            if !matches!(name, "node_modules" | "target" | ".git" | "dist") {
                collect_assets(&path, out)?;
            }
        } else if is_style_asset(&path) {
            out.push(path.to_string_lossy().into_owned());
        }
    }
    Ok(())
}

pub(crate) fn css_assets(config: &Config, extra_css: &[String]) -> Result<Vec<String>, String> {
    let mut raw_assets = vec![];
    let mut seen_inputs = BTreeSet::new();
    for raw in config.css.iter().chain(extra_css) {
        if !seen_inputs.insert(raw.clone()) {
            continue;
        }
        let path = Path::new(raw);
        let meta = std::fs::metadata(path).map_err(|e| format!("{raw}: {e}"))?;
        if meta.is_dir() {
            collect_assets(path, &mut raw_assets)?;
        } else {
            raw_assets.push(raw.clone());
        }
    }
    let mut seen_assets = BTreeSet::new();
    let mut files = vec![];
    for file in raw_assets {
        let key = std::fs::canonicalize(&file).unwrap_or_else(|_| Path::new(&file).to_path_buf());
        if seen_assets.insert(key) {
            files.push(file);
        }
    }
    Ok(files)
}

pub(crate) fn css_findings(css_files: &[String]) -> Result<Vec<blocks_guard::guard::Finding>, String> {
    let mut out = vec![];
    for file in css_files {
        let text = std::fs::read_to_string(file).map_err(|e| format!("{file}: {e}"))?;
        for seen in blocks_guard::guard::css::check_asset(file, &text) {
            let rule = seen.rule.clone();
            out.push(blocks_guard::guard::finding(seen, file).ok_or_else(|| format!("{file}: no rule {rule}"))?);
        }
    }
    Ok(out)
}

pub(crate) fn ignores(name: &str) -> Result<Vec<Ignore>, String> {
    Ok(read(&ignore_path(name))?.unwrap_or_default())
}

pub(crate) fn baseline(name: &str) -> Result<Option<Baseline>, String> {
    read(&baseline_path(name))
}

fn git(args: &[&str]) -> Result<Option<String>, String> {
    let out = Command::new("git")
        .args(args)
        .output()
        .map_err(|e| format!("git: {e}"))?;
    Ok(out
        .status
        .success()
        .then(|| String::from_utf8_lossy(&out.stdout).into_owned()))
}

pub(crate) fn merge_base(base: &str) -> Result<String, String> {
    let mb = git(&["merge-base", base, "HEAD"])?.ok_or_else(|| format!("--base {base}: no merge base with HEAD"))?;
    Ok(mb.trim().to_string())
}

pub(crate) fn changed(mb: &str) -> Result<BTreeSet<String>, String> {
    let diff = git(&["diff", "--name-only", "--relative", mb])?.ok_or("git diff failed")?;
    let new = git(&["ls-files", "--others", "--exclude-standard"])?.ok_or("git ls-files failed")?;
    Ok(diff.lines().chain(new.lines()).map(String::from).collect())
}

pub(crate) fn at_base<T: DeserializeOwned>(mb: &str, path: &str) -> Result<Option<T>, String> {
    match git(&["show", &format!("{mb}:./{path}")])? {
        Some(text) => parse(&format!("{mb}:{path}"), &text).map(Some),
        None => Ok(None),
    }
}

pub(crate) fn json_screens(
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
            one_json(&entry, out, reject_comment_waivers, true)?;
        }
        return Ok(());
    }
    one_json(path, out, reject_comment_waivers, false)
}

fn one_json(
    path: &Path,
    out: &mut Vec<(String, Built)>,
    reject_comment_waivers: bool,
    skip_non_screen: bool,
) -> Result<(), String> {
    let display = path.to_string_lossy().into_owned();
    let text = std::fs::read_to_string(path).map_err(|e| format!("{display}: {e}"))?;
    let val: Value = match serde_json::from_str(&text) {
        Ok(v) => v,
        Err(_) if reject_comment_waivers && has_comment_waiver(&text) => {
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
