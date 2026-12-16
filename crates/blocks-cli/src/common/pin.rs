use std::fmt;
use std::path::{Path, PathBuf};

use serde_json::Value;

const CLI: &str = env!("CARGO_PKG_VERSION");
const NPM: &str = "@jirathip-dev/blocks";
const SKIP: &[&str] = &["node_modules", "target"];

#[derive(Clone, PartialEq, Eq)]
enum Pin {
    Version(String),
    Sha(String),
}

impl fmt::Display for Pin {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Pin::Version(v) => write!(f, "{v}"),
            Pin::Sha(sha) => write!(f, "at {sha}"),
        }
    }
}

#[derive(PartialEq, Eq)]
struct Found {
    pin: Pin,
    file: String,
}

pub(crate) enum AppPins {
    None,
    Agree,
    Disagree(String),
}

pub(crate) fn warning() -> Option<String> {
    match app_pins().into_iter().map(|f| f.pin).find(|p| *p != Pin::Version(CLI.into()))? {
        Pin::Version(v) => Some(format!(
            "blocks skill: the app pins blocks {v} but this CLI is {CLI}, so the skill may not match; install the matching CLI: cargo install blocks-cli --version {v} --locked"
        )),
        Pin::Sha(sha) => Some(format!(
            "blocks skill: the app pins blocks at {sha}, unresolved: this CLI ({CLI}) cannot tell its version; install the CLI at that pin: cargo install blocks-cli --git {} --rev {sha} --locked",
            env!("CARGO_PKG_REPOSITORY")
        )),
    }
}

pub(crate) fn app() -> AppPins {
    let found = app_pins();
    let Some(first) = found.first() else {
        return AppPins::None;
    };
    if found.iter().all(|f| f.pin == first.pin) {
        return AppPins::Agree;
    }
    let list: Vec<String> = found.iter().map(|f| format!("{} in {}", f.pin, f.file)).collect();
    AppPins::Disagree(list.join(", "))
}

fn app_pins() -> Vec<Found> {
    let mut files = vec![];
    walk(Path::new(""), &mut files);
    files.sort_by_key(|p| (p.components().count(), p.clone()));
    let text = |p: &Path| std::fs::read_to_string(p).ok();
    let json = |p: &Path| text(p).and_then(|t| serde_json::from_str::<Value>(&t).ok());
    let mut npm = found(&files, "package-lock.json", |p| json(p).map(|v| npm_lock(&v)));
    npm.extend(found(&files, "pnpm-lock.yaml", |p| text(p).map(|t| pnpm(&t))));
    npm.extend(found(&files, "yarn.lock", |p| text(p).map(|t| yarn(&t))));
    if npm.is_empty() {
        npm = found(&files, "package.json", |p| {
            json(p).and_then(|v| npm_spec(&v)).map(|p| vec![p])
        });
    }
    let mut all = found(&files, "Cargo.lock", |p| {
        text(p).map(|t| cargo(&t, p.parent() == Some(Path::new(""))))
    });
    all.extend(npm);
    all.extend(found(&files, "Package.resolved", |p| {
        json(p).and_then(|v| swift(&v)).map(|p| vec![p])
    }));
    let mut unique: Vec<Found> = vec![];
    for f in all {
        if !unique.contains(&f) {
            unique.push(f);
        }
    }
    unique
}

fn found(files: &[PathBuf], name: &str, parse: impl Fn(&Path) -> Option<Vec<Pin>>) -> Vec<Found> {
    files
        .iter()
        .filter(|p| p.file_name().is_some_and(|n| n == name))
        .flat_map(|path| {
            parse(path).unwrap_or_default().into_iter().map(|pin| Found {
                pin,
                file: path.display().to_string(),
            })
        })
        .collect()
}

fn walk(dir: &Path, files: &mut Vec<PathBuf>) {
    let at = if dir.as_os_str().is_empty() {
        Path::new(".")
    } else {
        dir
    };
    let Ok(entries) = std::fs::read_dir(at) else {
        return;
    };
    for entry in entries.flatten() {
        let name = entry.file_name();
        let path = dir.join(&name);
        let Ok(kind) = entry.file_type() else {
            continue;
        };
        if kind.is_file() {
            files.push(path);
        } else if kind.is_dir() {
            let name = name.to_string_lossy();
            if !name.starts_with('.') && !SKIP.contains(&name.as_ref()) {
                walk(&path, files);
            }
        }
    }
}

fn cargo(lock: &str, root: bool) -> Vec<Pin> {
    lock.split("[[package]]")
        .filter_map(|p| {
            let field = |k: &str| {
                p.lines()
                    .find_map(|l| l.strip_prefix(k)?.strip_prefix(" = \"")?.strip_suffix('"'))
            };
            let name = field("name")?;
            let named = name == "blocks" || name.starts_with("blocks-");
            let ours = named && (field("source").is_some() || (root && name == "blocks"));
            ours.then(|| field("version").map(|v| Pin::Version(v.into())))?
        })
        .collect()
}

fn npm_lock(lock: &Value) -> Vec<Pin> {
    let suffix = format!("node_modules/{NPM}");
    lock.get("packages")
        .and_then(Value::as_object)
        .into_iter()
        .flatten()
        .filter(|(key, _)| key.ends_with(&suffix))
        .filter_map(|(_, p)| Some(Pin::Version(p.get("version")?.as_str()?.into())))
        .collect()
}

fn pnpm(lock: &str) -> Vec<Pin> {
    let keys = [format!("'{NPM}':"), format!("\"{NPM}\":"), format!("{NPM}:")];
    let indent = |l: &str| l.len() - l.trim_start().len();
    let lines: Vec<&str> = lock.lines().collect();
    lines
        .iter()
        .enumerate()
        .filter_map(|(i, line)| {
            let rest = keys
                .iter()
                .find_map(|k| line.trim_start().strip_prefix(k.as_str()))?
                .trim();
            if !rest.is_empty() {
                return npm_pin(rest);
            }
            let version = lines
                .iter()
                .skip(i + 1)
                .take_while(|l| indent(l) > indent(line))
                .find_map(|l| l.trim_start().strip_prefix("version:"))?;
            npm_pin(version.trim())
        })
        .collect()
}

fn yarn(lock: &str) -> Vec<Pin> {
    let mut pins = vec![];
    let mut ours = false;
    for line in lock.lines() {
        if !line.starts_with(' ') {
            ours = line
                .split(',')
                .any(|d| d.trim().trim_matches('"').starts_with(&format!("{NPM}@")));
        } else if let Some(v) = line.trim_start().strip_prefix("version").filter(|_| ours) {
            pins.extend(npm_pin(v.trim_start_matches(':').trim()));
            ours = false;
        }
    }
    pins
}

fn npm_spec(package: &Value) -> Option<Pin> {
    let spec = ["dependencies", "devDependencies"]
        .iter()
        .find_map(|d| package.get(d)?.get(NPM)?.as_str())?;
    npm_pin(spec)
}

fn npm_pin(spec: &str) -> Option<Pin> {
    let spec = spec.trim_matches(['"', '\'']);
    let spec = spec.split_once('(').map_or(spec, |(v, _)| v);
    if let Some((_, sha)) = spec.split_once('#') {
        return Some(Pin::Sha(sha.into()));
    }
    let v = spec.trim_start_matches(['^', '~', '=', 'v']);
    let plain = v.split('.').count() >= 3 && v.starts_with(|c: char| c.is_ascii_digit());
    plain.then(|| Pin::Version(v.into()))
}

fn swift(resolved: &Value) -> Option<Pin> {
    let state = resolved
        .get("pins")?
        .as_array()?
        .iter()
        .find(|p| p.get("identity").and_then(Value::as_str) == Some("blocks"))?
        .get("state")?;
    let field = |k: &str| state.get(k).and_then(Value::as_str).map(String::from);
    field("version")
        .map(Pin::Version)
        .or_else(|| field("revision").map(Pin::Sha))
}
