use std::path::Path;

use blocks::guard::{self, Commit, Config, Finding, Pin, PlanTheme, Seen, Theme};
use serde_json::Value;

use blocks::theme::{resolve, Brand, Name, Pinned, ThemeError, ThemeVariant};

use crate::fetch::{self, Fetched};
use crate::files::{self, CONFIG};
use crate::sum::sha256;

const BANNER: &str = "no theme pinned: Blocks' default look";
const USAGE: &str = "usage: blocks theme bump <commit> | blocks theme write | blocks theme gate [<dir>]";

pub(crate) enum Worn {
    Unpinned,
    Default,
    Pinned(Box<(Pin, Pinned)>),
}

impl Worn {
    pub(crate) fn plan(&self, out: &str) -> Result<(Option<PlanTheme>, Option<String>), String> {
        match self {
            Self::Unpinned => Ok((None, Some(BANNER.to_owned()))),
            Self::Default => Ok((None, None)),
            Self::Pinned(p) => {
                let (css, json) = (format!("{out}/theme.css"), format!("{out}/theme.json"));
                std::fs::write(&css, p.1.css()).map_err(|e| format!("{css}: {e}"))?;
                std::fs::write(&json, p.1.json()).map_err(|e| format!("{json}: {e}"))?;
                Ok((Some(PlanTheme { css, json }), None))
            }
        }
    }

    pub(crate) fn tones(&self) -> Vec<String> {
        match self {
            Self::Pinned(p) => p.1.tones(),
            Self::Unpinned | Self::Default => vec![],
        }
    }

    pub(crate) fn schemes(&self) -> &blocks::theme::PerMode<blocks::theme::Scheme> {
        match self {
            Self::Pinned(p) => p.1.schemes(),
            Self::Unpinned | Self::Default => blocks::theme::default(),
        }
    }
}

fn sum(f: &Fetched) -> String {
    let mut all = f.brand.clone();
    all.extend(f.variant.iter().flatten());
    sha256(&all)
}

fn resolved(pin: &Pin, f: Fetched) -> Result<Pinned, String> {
    let brand = Brand::read(&f.brand).map_err(|e| format!("themes/{}/theme.json: {e}", pin.brand))?;
    let (variant, file) = match (&pin.variant, f.variant) {
        (Some(v), Some(bytes)) => {
            let file = format!("variants/{v}.json");
            let read = ThemeVariant::read(&bytes).map_err(|e| match e {
                ThemeError::Empty => format!("{file} {e}"),
                e => format!("{file}: {e}"),
            })?;
            (Some(read), file)
        }
        _ => (None, String::new()),
    };
    resolve(brand, &pin.brand, variant).map_err(|e| match e {
        ThemeError::Brand { .. } => format!("{file} {e}"),
        e => e.to_string(),
    })
}

fn read(pin: &Pin, want: Option<&str>) -> Result<(Pinned, String), String> {
    let (mut files, fresh) = match (want, fetch::held(pin)?) {
        (Some(_), Some(f)) => (f, false),
        _ => (fetch::fetch(pin)?, true),
    };
    let mut got = sum(&files);
    if want.is_some_and(|w| w != got) && !fresh {
        files = fetch::fetch(pin)?;
        got = sum(&files);
    }
    if let Some(w) = want.filter(|w| *w != got) {
        let commit = pin.commit.as_str();
        return Err(format!(
            "sha256 is {got}, the pin says {w}; run blocks theme bump {commit}"
        ));
    }
    Ok((resolved(pin, files)?, got))
}

pub(crate) fn load(config: &Config) -> Result<Worn, String> {
    match &config.theme {
        Theme::Unpinned => Ok(Worn::Unpinned),
        Theme::Default => Ok(Worn::Default),
        Theme::Pinned(pin) => {
            let (theme, _) = read(pin, Some(pin.sha256.as_str())).map_err(|e| format!("{pin}: {e}"))?;
            Ok(Worn::Pinned(Box::new((pin.clone(), theme))))
        }
    }
}

pub(crate) fn moved(mb: &str) -> Result<bool, String> {
    let theme = |v: Option<Value>| v.and_then(|v| v.get("theme").cloned());
    Ok(theme(files::at_base(mb, CONFIG)?) != theme(files::read(CONFIG)?))
}

fn outputs(pin: &Pin, theme: &Pinned) -> Vec<(String, String)> {
    let css = pin.css.iter().map(|p| (p.clone(), theme.css()));
    css.chain(pin.json.iter().map(|p| (p.clone(), theme.json()))).collect()
}

fn found(rule: &str, file: &str, detail: &str) -> Result<Finding, String> {
    let seen = Seen {
        rule: rule.to_owned(),
        at: "theme".to_owned(),
        detail: detail.to_owned(),
        file: Some(file.to_owned()),
        ..Seen::default()
    };
    guard::finding(seen, file).ok_or_else(|| format!("no rule {rule}"))
}

pub(crate) fn findings(worn: &Worn) -> Result<Vec<Finding>, String> {
    match worn {
        Worn::Unpinned => Ok(vec![found("theme/unpinned", CONFIG, "")?]),
        Worn::Default => Ok(vec![]),
        Worn::Pinned(p) => outputs(&p.0, &p.1)
            .into_iter()
            .filter_map(|(path, want)| match std::fs::read_to_string(&path) {
                Ok(text) if text == want => None,
                Ok(_) => Some(found("theme/stale", &path, "")),
                Err(_) => Some(found("theme/stale", &path, "missing")),
            })
            .collect(),
    }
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
    crate::write(None, &format!("{new}: sha256 {got}\nwrote {}\n", wrote.join(", ")))?;
    Ok(true)
}

fn write() -> Result<bool, String> {
    let config = files::config()?;
    let pin = pin(&config)?;
    let (theme, _) = read(pin, Some(pin.sha256.as_str())).map_err(|e| format!("{pin}: {e}"))?;
    let wrote = write_outputs(pin, &theme)?;
    crate::write(None, &format!("wrote {}\n", wrote.join(", ")))?;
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
    crate::write(None, &lines)?;
    Ok(pass)
}

pub(crate) fn run(args: &[String]) -> Result<bool, String> {
    match args {
        [verb, commit] if verb == "bump" => bump(commit),
        [verb] if verb == "write" => write(),
        [verb] if verb == "gate" => gate("."),
        [verb, dir] if verb == "gate" => gate(dir),
        _ => Err(USAGE.into()),
    }
}
