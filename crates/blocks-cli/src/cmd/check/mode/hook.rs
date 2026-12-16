use std::io::{Read as _, Write as _};
use std::path::{Path, PathBuf};

use blocks_core::layout::Capability;
use blocks_core::Built;
use blocks_guard::guard::{self, Baseline, Config, Finding, Ignore, Known, Severity};
use serde_json::Value;

use crate::common::{args, files};

pub(super) const TRIGGER: &str = "--hook";
pub(super) const TAKES: &[&str] = &[];
pub(super) const USAGE: &str = "blocks check --hook [<file>…]";

const EXTS: [&str; 7] = ["json", "css", "html", "rs", "ts", "tsx", "swift"];
const PATH_KEYS: [&str; 5] = ["file_path", "filePath", "path", "target_file", "TargetFile"];

struct RepoCtx {
    root: PathBuf,
    config: Config,
    caps: Option<Vec<Capability>>,
}

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    let mut given = vec![];
    for a in args.iter().filter(|a| *a != TRIGGER) {
        if a.starts_with('-') {
            return Err(args::unknown(a));
        }
        given.push(a.clone());
    }
    let explicit = !given.is_empty();
    let targets = if explicit { given } else { read_stdin_paths()? };
    let mut findings = vec![];
    let mut seen_paths = vec![];
    for raw in targets {
        if raw.trim().is_empty() || seen_paths.contains(&raw) {
            continue;
        }
        seen_paths.push(raw.clone());
        let path = Path::new(&raw);
        if !path.exists() {
            if explicit {
                return Err(format!("{raw}: not found"));
            }
            continue;
        }
        if !is_supported(path) {
            continue;
        }
        findings.extend(check_file(path, &raw)?);
    }
    if findings.is_empty() {
        return Ok(true);
    }
    let body = format_nudges(&findings);
    std::io::stdout()
        .write_all(body.as_bytes())
        .map_err(|e| format!("stdout: {e}"))?;
    Ok(false)
}

fn is_supported(path: &Path) -> bool {
    path.extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| EXTS.iter().any(|x| x.eq_ignore_ascii_case(e)))
}

fn read_stdin_paths() -> Result<Vec<String>, String> {
    let mut input = String::new();
    std::io::stdin()
        .read_to_string(&mut input)
        .map_err(|e| format!("stdin: {e}"))?;
    let trimmed = input.trim();
    if trimmed.is_empty() {
        return Ok(vec![]);
    }
    if let Ok(v) = serde_json::from_str::<Value>(trimmed) {
        let mut out = vec![];
        collect_paths(&v, &mut out);
        return Ok(out);
    }
    Ok(trimmed
        .lines()
        .map(str::trim)
        .filter(|l| !l.is_empty())
        .map(String::from)
        .collect())
}

fn collect_paths(v: &Value, out: &mut Vec<String>) {
    match v {
        Value::Object(map) => {
            for key in PATH_KEYS {
                if let Some(s) = map.get(key).and_then(Value::as_str).filter(|s| !s.trim().is_empty()) {
                    out.push(s.to_string());
                }
            }
            if let Some(files_val) = map.get("files").and_then(Value::as_array) {
                for item in files_val {
                    match item {
                        Value::String(s) if !s.trim().is_empty() => out.push(s.clone()),
                        other => collect_paths(other, out),
                    }
                }
            }
            for nested in ["tool_input", "tool_response", "edits", "input"] {
                if let Some(child) = map.get(nested) {
                    collect_paths(child, out);
                }
            }
        }
        Value::Array(items) => {
            for item in items {
                collect_paths(item, out);
            }
        }
        _ => {}
    }
}

fn find_root(path: &Path) -> PathBuf {
    let start = if path.is_dir() {
        path.to_path_buf()
    } else {
        path.parent().map_or_else(|| PathBuf::from("."), Path::to_path_buf)
    };
    let abs = std::fs::canonicalize(&start).unwrap_or(start);
    for dir in abs.ancestors() {
        if dir.join(files::CONFIG).exists() || dir.join(".blocks").is_dir() {
            return dir.to_path_buf();
        }
    }
    std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."))
}

fn load_ctx(path: &Path) -> Result<RepoCtx, String> {
    let root = find_root(path);
    let cfg_path = root.join(files::CONFIG);
    let config: Config = files::read(&cfg_path.to_string_lossy())?.unwrap_or_default();
    let layout_rel = config.layout.as_deref().unwrap_or("layout.json");
    let layout_path = root.join(layout_rel);
    let caps = match std::fs::read_to_string(&layout_path) {
        Ok(text) => Some(
            blocks_core::layout::capabilities(&text)
                .map_err(|e| format!("{}:{}:{}: {}", layout_path.display(), e.line, e.col, e.why))?,
        ),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound && config.layout.is_none() => None,
        Err(e) => return Err(format!("{}: {e}", layout_path.display())),
    };
    Ok(RepoCtx { root, config, caps })
}

fn load_waivers(root: &Path, stem: &str) -> Result<(Option<Baseline>, Vec<Ignore>), String> {
    let base_path = root.join(files::baseline_path(stem));
    let baseline = files::read(&base_path.to_string_lossy())?;
    let ig_path = root.join(files::ignore_path(stem));
    let ignores = files::read(&ig_path.to_string_lossy())?.unwrap_or_default();
    Ok((baseline, ignores))
}

fn apply_waivers(found: Vec<Finding>, baseline: Option<&Baseline>, ignores: &[Ignore]) -> Vec<Finding> {
    let known: &[Known] = baseline.map_or(&[], |b| b.known.as_slice());
    found
        .into_iter()
        .filter(|f| {
            f.severity == Severity::Error
                && !ignores.iter().any(|ig| ig.covers(f))
                && !known.iter().any(|k| k.covers(f))
        })
        .collect()
}

fn check_file(path: &Path, display: &str) -> Result<Vec<Finding>, String> {
    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .map(str::to_ascii_lowercase)
        .unwrap_or_default();
    let stem = path.file_stem().and_then(|s| s.to_str()).unwrap_or_default();
    let ctx = load_ctx(path)?;
    let (baseline, ignores) = load_waivers(&ctx.root, stem)?;
    let raw = match ext.as_str() {
        "json" => check_json(path, display, &ctx)?,
        "css" => check_css(path, display)?,
        "html" => check_html(path, display)?,
        _ => vec![],
    };
    Ok(apply_waivers(raw, baseline.as_ref(), &ignores))
}

fn check_json(path: &Path, display: &str, ctx: &RepoCtx) -> Result<Vec<Finding>, String> {
    let text = std::fs::read_to_string(path).map_err(|e| format!("{display}: {e}"))?;
    let Ok(val) = serde_json::from_str::<Value>(&text) else {
        return Ok(vec![]);
    };
    if !matches!(
        val.get("type").and_then(Value::as_str),
        Some("screen" | "modal" | "sheet")
    ) {
        return Ok(vec![]);
    }
    let screen = Built::new(val);
    let kinds: Vec<&str> = ctx.config.kinds.iter().map(String::as_str).collect();
    let seen = guard::lint_with(
        &screen,
        &kinds,
        ctx.config.handlers.as_deref(),
        &ctx.config.placeholders,
        ctx.caps.as_deref(),
        &[],
    );
    Ok(seen.into_iter().filter_map(|s| guard::finding(s, display)).collect())
}

fn check_css(path: &Path, display: &str) -> Result<Vec<Finding>, String> {
    let text = std::fs::read_to_string(path).map_err(|e| format!("{display}: {e}"))?;
    Ok(guard::lint_css(&text, Some(display))
        .into_iter()
        .chain(guard::css::check_asset(display, &text))
        .filter_map(|s| guard::finding(s, display))
        .collect())
}

fn check_html(path: &Path, display: &str) -> Result<Vec<Finding>, String> {
    let text = std::fs::read_to_string(path).map_err(|e| format!("{display}: {e}"))?;
    let lower = text.to_ascii_lowercase();
    let mut out = vec![];
    let mut cursor = 0usize;
    while let Some(rel) = lower.get(cursor..).and_then(|s| s.find("<style")) {
        let open_start = cursor + rel;
        let Some(gt_rel) = lower.get(open_start..).and_then(|s| s.find('>')) else {
            break;
        };
        let body_start = open_start + gt_rel + 1;
        let Some(end_rel) = lower.get(body_start..).and_then(|s| s.find("</style>")) else {
            break;
        };
        let body_end = body_start + end_rel;
        let line_offset = text
            .get(..body_start)
            .map_or(0, |p| p.bytes().filter(|&b| b == b'\n').count());
        let line_offset = u32::try_from(line_offset).unwrap_or(0);
        if let Some(css) = text.get(body_start..body_end) {
            for mut s in guard::lint_css(css, Some(display)) {
                s.line = Some(s.line.unwrap_or(1).saturating_add(line_offset));
                if let Some(f) = guard::finding(s, display) {
                    out.push(f);
                }
            }
        }
        cursor = body_end + "</style>".len();
    }
    out.extend(
        guard::css::check_asset(display, &text)
            .into_iter()
            .filter_map(|s| guard::finding(s, display)),
    );
    Ok(out)
}

fn format_nudges(findings: &[Finding]) -> String {
    let mut lines = Vec::with_capacity(findings.len());
    for f in findings {
        let line = f.line.unwrap_or(1);
        let doc = f.doc.as_deref().unwrap_or("skill/blocks/rules.md");
        if f.at.is_empty() {
            lines.push(format!(
                "{}:{line} [{}] {} — fix: {} ({doc})",
                f.file, f.rule, f.message, f.fix
            ));
        } else {
            lines.push(format!(
                "{}:{line} [{}] {}: {} — fix: {} ({doc})",
                f.file, f.rule, f.at, f.message, f.fix
            ));
        }
    }
    let mut out = lines.join("\n");
    out.push('\n');
    out
}
