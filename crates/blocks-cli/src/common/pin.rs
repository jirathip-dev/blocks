use serde_json::Value;

const CLI: &str = env!("CARGO_PKG_VERSION");
const NPM: &str = "@jirathip-dev/blocks";

enum Pin {
    Version(String),
    Sha(String),
}

pub(crate) fn warning() -> Option<String> {
    match app_pin()? {
        Pin::Version(v) if v == CLI => None,
        Pin::Version(v) => Some(format!(
            "blocks skill: the app pins blocks {v} but this CLI is {CLI}, so the skill may not match; install the matching CLI: cargo install blocks-cli --version {v} --locked"
        )),
        Pin::Sha(sha) => Some(format!(
            "blocks skill: the app pins blocks at {sha}, unresolved: this CLI ({CLI}) cannot tell its version; install the CLI at that pin: cargo install blocks-cli --git {} --rev {sha} --locked",
            env!("CARGO_PKG_REPOSITORY")
        )),
    }
}

pub(crate) fn adopted() -> bool {
    app_pin().is_some()
}

fn app_pin() -> Option<Pin> {
    let read = |path: &str| std::fs::read_to_string(path).ok();
    let json = |path: &str| read(path).and_then(|t| serde_json::from_str::<Value>(&t).ok());
    read("Cargo.lock")
        .and_then(|t| cargo(&t))
        .or_else(|| json("package-lock.json").and_then(|v| npm_lock(&v)))
        .or_else(|| json("package.json").and_then(|v| npm_spec(&v)))
        .or_else(|| json("Package.resolved").and_then(|v| swift(&v)))
}

fn cargo(lock: &str) -> Option<Pin> {
    lock.split("[[package]]").find_map(|p| {
        let field = |k: &str| {
            p.lines()
                .find_map(|l| l.strip_prefix(k)?.strip_prefix(" = \"")?.strip_suffix('"'))
        };
        (field("name")? == "blocks").then(|| field("version").map(|v| Pin::Version(v.into())))?
    })
}

fn npm_lock(lock: &Value) -> Option<Pin> {
    let v = lock
        .get("packages")?
        .get(format!("node_modules/{NPM}"))?
        .get("version")?;
    Some(Pin::Version(v.as_str()?.into()))
}

fn npm_spec(package: &Value) -> Option<Pin> {
    let spec = ["dependencies", "devDependencies"]
        .iter()
        .find_map(|d| package.get(d)?.get(NPM)?.as_str())?;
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
