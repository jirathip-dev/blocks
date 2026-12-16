use blocks_guard::guard::{self, Config, Finding, Pin, PlanTheme, Seen, Theme};
use serde_json::Value;

use blocks_core::theme::{resolve, Brand, Pinned, ThemeError, ThemeVariant};

use super::fetch::{self, Fetched};
use super::files::{self, CONFIG};
use super::sum::sha256;

const BANNER: &str = "no theme pinned: Blocks' default look";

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

    pub(crate) fn schemes(&self) -> &blocks_core::theme::PerMode<blocks_core::theme::Scheme> {
        match self {
            Self::Pinned(p) => p.1.schemes(),
            Self::Unpinned | Self::Default => blocks_core::theme::default(),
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

pub(crate) fn read(pin: &Pin, want: Option<&str>) -> Result<(Pinned, String), String> {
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

pub(crate) fn outputs(pin: &Pin, theme: &Pinned) -> Vec<(String, String)> {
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
