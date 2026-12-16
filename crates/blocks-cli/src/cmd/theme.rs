use std::path::Path;

use blocks_core::theme::{resolve, Brand, Name, Pinned, ThemeError, ThemeVariant};
use blocks_guard::guard::{Commit, Config, Pin, Theme};

use crate::common::files::{self, CONFIG};
use crate::common::out;
use crate::common::sum::sha256;
use crate::common::theme::{outputs, read};

pub(super) fn usage() -> String {
    "blocks theme bump <commit> | blocks theme write | blocks theme gate [<dir>]".into()
}

fn pin(config: &Config) -> Result<&Pin, String> {
    match &config.theme {
        Theme::Pinned(pin) => Ok(pin),
        _ => Err(format!("{CONFIG}: no theme pin")),
    }
}

fn write_outputs(pin: &Pin, theme: &Pinned) -> Result<Vec<String>, String> {
    let mut wrote = vec![];
    for (path, text) in outputs(pin, theme) {
        if let Some(dir) = Path::new(&path).parent().filter(|d| !d.as_os_str().is_empty()) {
            std::fs::create_dir_all(dir).map_err(|e| format!("{}: {e}", dir.display()))?;
        }
        std::fs::write(&path, text).map_err(|e| format!("{path}: {e}"))?;
        wrote.push(path);
    }
    Ok(wrote)
}

fn bump(commit: &str) -> Result<bool, String> {
    let config = files::config()?;
    let old = pin(&config)?;
    let new = Pin {
        commit: Commit::try_from(commit.to_owned())?,
        ..old.clone()
    };
    let (theme, got) = read(&new, None).map_err(|e| format!("{new}: {e}"))?;
    let text = std::fs::read_to_string(CONFIG).map_err(|e| format!("{CONFIG}: {e}"))?;
    let quoted = |s: &str| format!("\"{s}\"");
    let text = text
        .replacen(&quoted(old.commit.as_str()), &quoted(new.commit.as_str()), 1)
        .replacen(&quoted(old.sha256.as_str()), &quoted(&got), 1);
    std::fs::write(CONFIG, text).map_err(|e| format!("{CONFIG}: {e}"))?;
    let mut wrote = vec![CONFIG.to_owned()];
    wrote.extend(write_outputs(&new, &theme)?);
    out::write(None, &format!("{new}: sha256 {got}\nwrote {}\n", wrote.join(", ")))?;
    Ok(true)
}

fn write() -> Result<bool, String> {
    let config = files::config()?;
    let pin = pin(&config)?;
    let (theme, _) = read(pin, Some(pin.sha256.as_str())).map_err(|e| format!("{pin}: {e}"))?;
    let wrote = write_outputs(pin, &theme)?;
    out::write(None, &format!("wrote {}\n", wrote.join(", ")))?;
    Ok(true)
}

fn names(dir: &Path) -> Result<Vec<String>, String> {
    let mut out: Vec<String> = std::fs::read_dir(dir)
        .map_err(|e| format!("{}: {e}", dir.display()))?
        .filter_map(Result::ok)
        .filter_map(|e| e.file_name().into_string().ok())
        .collect();
    out.sort();
    Ok(out)
}

fn file(path: &Path) -> Result<Vec<u8>, String> {
    std::fs::read(path).map_err(|e| format!("{}: {e}", path.display()))
}

fn gate(root: &str) -> Result<bool, String> {
    let themes = Path::new(root).join("themes");
    let (mut lines, mut pass) = (String::new(), true);
    for b in names(&themes)? {
        let path = themes.join(&b).join("theme.json");
        let bytes = file(&path)?;
        let under = Name::try_from(b.clone()).map_err(|e| format!("{}: {e}", themes.display()))?;
        let brand = Brand::read(&bytes).map_err(|e| format!("{}: {e}", path.display()))?;
        let mut each = vec![(b.clone(), None, bytes.clone())];
        let vars = themes.join(&b).join("variants");
        for v in if vars.is_dir() { names(&vars)? } else { vec![] } {
            let path = vars.join(&v);
            let vb = file(&path)?;
            let read = ThemeVariant::read(&vb).map_err(|e| format!("{}: {e}", path.display()))?;
            let mut all = bytes.clone();
            all.extend(&vb);
            each.push((format!("{b}/{}", v.trim_end_matches(".json")), Some(read), all));
        }
        for (name, variant, all) in each {
            match resolve(brand.clone(), &under, variant) {
                Ok(_) => lines.push_str(&format!("ok    {name:<24} sha256 {}\n", sha256(&all))),
                Err(e @ ThemeError::Gate(_)) => {
                    pass = false;
                    lines.push_str(&format!("FAIL  {name:<24} {e}\n"));
                }
                Err(e) => return Err(format!("{name}: {e}")),
            }
        }
    }
    out::write(None, &lines)?;
    Ok(pass)
}

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    match args {
        [verb, commit] if verb == "bump" => bump(commit),
        [verb] if verb == "write" => write(),
        [verb] if verb == "gate" => gate("."),
        [verb, dir] if verb == "gate" => gate(dir),
        _ => Err(format!("usage: {}", usage())),
    }
}
