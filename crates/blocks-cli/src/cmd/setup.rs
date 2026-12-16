use std::path::Path;

use blocks_guard::guard::{Config, Theme};
use serde::Serialize;

use crate::common::files::{self, CONFIG};
use crate::common::out;
use crate::common::pin::{self, AppPins};

const SUPPORTED: &[&str] = &["Cargo.toml", "package.json", "Package.swift"];
const UNSUPPORTED: &[(&str, &str)] = &[
    ("go.mod", "go"),
    ("pyproject.toml", "python"),
    ("requirements.txt", "python"),
    ("setup.py", "python"),
    ("Gemfile", "ruby"),
    ("pom.xml", "jvm"),
    ("build.gradle", "jvm"),
    ("build.gradle.kts", "jvm"),
    ("composer.json", "php"),
    ("mix.exs", "elixir"),
];

#[derive(Serialize)]
#[serde(rename_all = "lowercase")]
enum Scope {
    Repo,
    Tool,
}

#[derive(Serialize)]
struct Missing {
    gap: String,
    what: String,
    fix: String,
    scope: Scope,
}

fn repo(gap: &str, what: impl Into<String>, fix: &str) -> Missing {
    Missing {
        gap: gap.into(),
        what: what.into(),
        fix: fix.into(),
        scope: Scope::Repo,
    }
}

pub(super) fn usage() -> String {
    "blocks setup --json".into()
}

fn has_guard_recipe() -> bool {
    ["justfile", "Justfile", ".justfile"].iter().any(|f| {
        std::fs::read_to_string(f).is_ok_and(|t| {
            t.lines()
                .any(|l| l.strip_prefix("guard").is_some_and(|r| r.starts_with([':', ' '])))
        })
    })
}

fn guard(gaps: &mut Vec<Missing>) {
    let config = match files::read::<Config>(CONFIG) {
        Ok(Some(config)) => config,
        Ok(None) => {
            gaps.push(repo(
                "guard-config",
                format!("no {CONFIG}: the guard has no screens to check"),
                "add .blocks/guard.json with the app's screen fixture folders (docs/guard/setup.md)",
            ));
            return;
        }
        Err(e) => {
            gaps.push(repo(
                "guard-config",
                e,
                "fix .blocks/guard.json so it parses (docs/guard/setup.md)",
            ));
            return;
        }
    };
    if matches!(config.theme, Theme::Unpinned) {
        gaps.push(repo(
            "theme-pin",
            format!("{CONFIG} pins no theme, so every shot carries a no-theme banner"),
            "pin the app's theme in .blocks/guard.json `theme`, or set it to \"default\" (docs/theme.md)",
        ));
    }
    if !has_guard_recipe() {
        gaps.push(repo(
            "guard-recipe",
            "no `guard` recipe in the justfile, so a CI or review step cannot run the guard as `just guard`",
            "add a `guard` recipe to the justfile that runs `blocks check` (docs/guard/ci.md)",
        ));
    }
}

fn gaps() -> Vec<Missing> {
    let pins = pin::app();
    if matches!(pins, AppPins::None) && !Path::new(".blocks").is_dir() {
        return vec![];
    }
    let mut gaps = vec![];
    guard(&mut gaps);
    if let AppPins::Disagree(list) = &pins {
        gaps.push(repo(
            "pin-mismatch",
            format!("the app pins blocks at more than one version: {list}"),
            "pin one blocks version in every manifest and lockfile (docs/consume.md)",
        ));
    }
    if SUPPORTED.iter().any(|f| Path::new(f).is_file()) {
        if matches!(pins, AppPins::None) {
            gaps.push(repo(
                "component-library",
                "the app's manifests do not depend on blocks, so its screens are not drawn by the component library",
                "depend on the `blocks` crate, `@jirathip-dev/blocks` on npm or the blocks Swift package (docs/consume.md)",
            ));
        }
        return gaps;
    }
    let mut langs: Vec<&str> = UNSUPPORTED
        .iter()
        .filter(|(f, _)| Path::new(f).is_file())
        .map(|&(_, lang)| lang)
        .collect();
    langs.dedup();
    gaps.extend(langs.into_iter().map(|lang| Missing {
        gap: format!("no-recipe-{lang}"),
        what: format!("blocks has no recipe to adopt the component library in a {lang} app"),
        fix: format!("blocks: add a {lang} recipe (a package, its install and its guard harness)"),
        scope: Scope::Tool,
    }));
    gaps
}

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    let [flag] = args else {
        return Err(format!("usage: {}", usage()));
    };
    if flag != "--json" {
        return Err(format!("usage: {}", usage()));
    }
    let mut text = String::new();
    for gap in gaps() {
        text.push_str(&serde_json::to_string(&gap).map_err(|e| e.to_string())?);
        text.push('\n');
    }
    out::write(None, &text)?;
    Ok(true)
}
