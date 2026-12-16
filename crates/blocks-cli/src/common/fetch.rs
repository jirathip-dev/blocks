use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

use blocks_guard::guard::Pin;

pub(crate) struct Fetched {
    pub(crate) brand: Vec<u8>,
    pub(crate) variant: Option<Vec<u8>>,
}

fn cache() -> Result<PathBuf, String> {
    let var = |k: &str| std::env::var_os(k).filter(|v| !v.is_empty()).map(PathBuf::from);
    var("BLOCKS_CACHE")
        .or_else(|| var("XDG_CACHE_HOME").map(|d| d.join("blocks")))
        .or_else(|| var("HOME").map(|d| d.join(".cache/blocks")))
        .ok_or_else(|| "no cache folder: set BLOCKS_CACHE".to_owned())
}

fn entry(pin: &Pin) -> Result<PathBuf, String> {
    let name = match &pin.variant {
        Some(v) => format!("{}.{v}", pin.brand),
        None => pin.brand.to_string(),
    };
    Ok(cache()?.join("themes").join(pin.commit.as_str()).join(name))
}

fn files(pin: &Pin) -> Vec<(&'static str, String)> {
    let mut out = vec![("theme.json", format!("themes/{}/theme.json", pin.brand))];
    out.extend(
        pin.variant
            .iter()
            .map(|v| ("variant.json", format!("themes/{}/variants/{v}.json", pin.brand))),
    );
    out
}

pub(crate) fn held(pin: &Pin) -> Result<Option<Fetched>, String> {
    let dir = entry(pin)?;
    let mut got = vec![];
    for (name, _) in files(pin) {
        match std::fs::read(dir.join(name)) {
            Ok(b) => got.push(b),
            Err(_) => return Ok(None),
        }
    }
    let mut got = got.into_iter();
    Ok(got.next().map(|brand| Fetched {
        brand,
        variant: got.next(),
    }))
}

fn git(dir: &Path, args: &[&str]) -> Result<Vec<u8>, String> {
    let mut cmd = Command::new("git");
    cmd.arg("-C").arg(dir).args(args).stdin(Stdio::null());
    cmd.env("GIT_TERMINAL_PROMPT", "0");
    if std::env::var_os("GIT_SSH_COMMAND").is_none() {
        cmd.env("GIT_SSH_COMMAND", "ssh -o BatchMode=yes");
    }
    let out = cmd.output().map_err(|e| format!("cannot fetch: git: {e}"))?;
    if out.status.success() {
        return Ok(out.stdout);
    }
    let err = String::from_utf8_lossy(&out.stderr);
    let last = err.lines().rfind(|l| !l.trim().is_empty()).unwrap_or("git failed");
    Err(format!("cannot fetch: {}", last.trim()))
}

fn fetch_into(tmp: &Path, pin: &Pin) -> Result<Vec<Vec<u8>>, String> {
    std::fs::create_dir_all(tmp).map_err(|e| format!("{}: {e}", tmp.display()))?;
    git(tmp, &["init", "-q", "--bare"])?;
    git(tmp, &["remote", "add", "origin", pin.repo.as_str()])?;
    let commit = pin.commit.as_str();
    git(
        tmp,
        &[
            "fetch",
            "-q",
            "--depth",
            "1",
            "--no-tags",
            "--filter=blob:none",
            "origin",
            commit,
        ],
    )?;
    files(pin)
        .iter()
        .map(|(_, path)| git(tmp, &["cat-file", "blob", &format!("{commit}:{path}")]))
        .collect()
}

pub(crate) fn fetch(pin: &Pin) -> Result<Fetched, String> {
    let dir = entry(pin)?;
    let tmp = cache()?
        .join("tmp")
        .join(format!("{}-{}", pin.commit.as_str(), std::process::id()));
    let got = fetch_into(&tmp, pin);
    let cleaned = std::fs::remove_dir_all(&tmp);
    let got = got?;
    cleaned.map_err(|e| format!("{}: {e}", tmp.display()))?;
    std::fs::create_dir_all(&dir).map_err(|e| format!("{}: {e}", dir.display()))?;
    for ((name, _), bytes) in files(pin).iter().zip(&got) {
        std::fs::write(dir.join(name), bytes).map_err(|e| format!("{}: {e}", dir.display()))?;
    }
    let mut got = got.into_iter();
    Ok(Fetched {
        brand: got.next().unwrap_or_default(),
        variant: got.next(),
    })
}
