use std::collections::{BTreeMap, BTreeSet};

use blocks_guard::guard::fix::{
    fix_baseline_stale, fix_css, fix_screen, fix_theme_unpinned, fix_unused_ignore, suggest_baseline_stale,
    suggest_css_fixes, suggest_screen_fixes, suggest_theme_unpinned, suggest_unused_ignore, FileFix,
};
use blocks_guard::guard::{self, Config, Finding, FixPatch, Held, Outcome};

use super::files::{self, Fixture};
use super::theme::Worn;

fn detail_of(f: &Finding) -> Option<&str> {
    let r = guard::rule(&f.rule)?;
    f.message.strip_prefix(r.what)?.strip_prefix(": ")
}

fn css_finding_target(f: &Finding) -> Option<(&str, &str)> {
    let detail = detail_of(f)?;
    if f.rule == "css/raw-colour" {
        let (prop, val) = detail.split_once(": ")?;
        return val.starts_with('#').then_some((prop, val));
    }
    let (_, after) = detail.split_once("hardcodes hex color `")?;
    let (hex, _) = after.split_once('`')?;
    Some((f.at.as_str(), hex))
}

fn fixture_by_path(screens: &BTreeMap<String, Fixture>) -> BTreeMap<&str, &str> {
    screens
        .iter()
        .map(|(name, fx)| (fx.path.as_str(), name.as_str()))
        .collect()
}

fn waived_for(name: &str, held: &Held) -> Vec<(String, String)> {
    let mut out = vec![];
    if let Some(ignores) = held.ignores.get(name) {
        for ig in ignores {
            out.push((ig.rule.clone(), ig.at.clone()));
        }
    }
    if let Some(baseline) = held.baselines.get(name) {
        for k in &baseline.known {
            out.push((k.rule.clone(), k.at.clone()));
        }
    }
    out
}

fn active_findings(outcome: &Outcome) -> impl Iterator<Item = &Finding> {
    outcome.new.iter().chain(&outcome.warned)
}

type ScreenSuggestions = Vec<(String, String, FixPatch)>;
type CssSuggestions = Vec<(String, u32, String, FixPatch)>;

enum CachedPatch {
    Unloaded,
    Loaded(Option<FixPatch>),
}

struct Annotator<'a> {
    kinds: Vec<&'a str>,
    worn: &'a Worn,
    by_path: BTreeMap<&'a str, &'a str>,
    held: &'a Held,
    screens: BTreeMap<String, ScreenSuggestions>,
    css: BTreeMap<String, CssSuggestions>,
    config: CachedPatch,
}

impl<'a> Annotator<'a> {
    fn new(config: &'a Config, worn: &'a Worn, screens: &'a BTreeMap<String, Fixture>, held: &'a Held) -> Self {
        Self {
            kinds: config.kinds.iter().map(String::as_str).collect(),
            worn,
            by_path: fixture_by_path(screens),
            held,
            screens: BTreeMap::new(),
            css: BTreeMap::new(),
            config: CachedPatch::Unloaded,
        }
    }

    fn screen_patch(&mut self, f: &Finding) -> Result<Option<FixPatch>, String> {
        if !self.screens.contains_key(&f.file) {
            let text = std::fs::read_to_string(&f.file).map_err(|e| format!("{}: {e}", f.file))?;
            self.screens
                .insert(f.file.clone(), suggest_screen_fixes(&f.file, &text, &self.kinds));
        }
        Ok(self
            .screens
            .get(&f.file)
            .and_then(|list| list.iter().find(|(r, at, _)| r == &f.rule && at == &f.at))
            .map(|(_, _, p)| p.clone()))
    }

    fn css_patch(&mut self, f: &Finding) -> Option<FixPatch> {
        let (target_prop, target_hex) = css_finding_target(f)?;
        if !self.css.contains_key(&f.file) {
            let list = std::fs::read_to_string(&f.file).map_or_else(
                |_| vec![],
                |text| suggest_css_fixes(&f.file, &text, self.worn.schemes()),
            );
            self.css.insert(f.file.clone(), list);
        }
        self.css.get(&f.file).and_then(|list| {
            list.iter()
                .find(|(prop, line, hex, patch)| {
                    prop.eq_ignore_ascii_case(target_prop)
                        && hex == target_hex
                        && f.line.is_none_or(|fl| fl == *line || patch.line == Some(fl))
                })
                .map(|(_, _, _, p)| p.clone())
        })
    }

    fn theme_patch(&mut self) -> Result<Option<FixPatch>, String> {
        if let CachedPatch::Loaded(cached) = &self.config {
            return Ok(cached.clone());
        }
        let text = std::fs::read_to_string(files::CONFIG).map_err(|e| format!("{}: {e}", files::CONFIG))?;
        let computed = suggest_theme_unpinned(files::CONFIG, &text);
        self.config = CachedPatch::Loaded(computed.clone());
        Ok(computed)
    }

    fn held_patch(&self, f: &Finding) -> Option<FixPatch> {
        let name = *self.by_path.get(f.file.as_str())?;
        let target_rule = detail_of(f)?;
        if f.rule == "guard/baseline-stale" {
            let baseline = self.held.baselines.get(name)?;
            let bpath = files::baseline_path(name);
            let raw = std::fs::read_to_string(&bpath).ok()?;
            return suggest_baseline_stale(&bpath, &raw, baseline, target_rule, &f.at);
        }
        let ignores = self.held.ignores.get(name)?;
        let ipath = files::ignore_path(name);
        let raw = std::fs::read_to_string(&ipath).ok()?;
        suggest_unused_ignore(&ipath, &raw, ignores, target_rule, &f.at)
    }

    fn annotate(&mut self, f: &mut Finding) -> Result<(), String> {
        f.fix_patch = match f.rule.as_str() {
            "lint/primary-twice" | "lint/nesting" | "card/nested" | "lint/old-kind" => self.screen_patch(f)?,
            "css/no-restyle" | "css/raw-colour" => self.css_patch(f),
            "theme/unpinned" => self.theme_patch()?,
            "guard/baseline-stale" | "guard/unused-ignore" => self.held_patch(f),
            _ => None,
        };
        Ok(())
    }
}

pub(crate) fn annotate_outcome(
    outcome: &mut Outcome,
    config: &Config,
    worn: &Worn,
    screens: &BTreeMap<String, Fixture>,
    held: &Held,
) -> Result<(), String> {
    let mut annotator = Annotator::new(config, worn, screens, held);
    for f in outcome.new.iter_mut().chain(&mut outcome.warned) {
        annotator.annotate(f)?;
    }
    Ok(())
}

#[derive(Default)]
struct Targets {
    screens: BTreeSet<(String, String)>,
    css: BTreeSet<String>,
    stale_baselines: BTreeMap<String, Vec<(String, String)>>,
    unused_ignores: BTreeMap<String, Vec<(String, String)>>,
    theme_unpinned: bool,
}

fn collect_targets(outcome: &Outcome, by_path: &BTreeMap<&str, &str>) -> Targets {
    let mut t = Targets::default();
    for f in active_findings(outcome) {
        match f.rule.as_str() {
            "lint/primary-twice" | "lint/nesting" | "card/nested" | "lint/old-kind" => {
                if let Some(&name) = by_path.get(f.file.as_str()) {
                    t.screens.insert((name.to_owned(), f.file.clone()));
                }
            }
            "css/no-restyle" | "css/raw-colour" => {
                t.css.insert(f.file.clone());
            }
            "theme/unpinned" => {
                t.theme_unpinned = true;
            }
            "guard/baseline-stale" => {
                if let (Some(&name), Some(stale_rule)) = (by_path.get(f.file.as_str()), detail_of(f)) {
                    t.stale_baselines
                        .entry(name.to_owned())
                        .or_default()
                        .push((stale_rule.to_owned(), f.at.clone()));
                }
            }
            "guard/unused-ignore" => {
                if let (Some(&name), Some(unused_rule)) = (by_path.get(f.file.as_str()), detail_of(f)) {
                    t.unused_ignores
                        .entry(name.to_owned())
                        .or_default()
                        .push((unused_rule.to_owned(), f.at.clone()));
                }
            }
            _ => {}
        }
    }
    t
}

pub(crate) fn collect_fixes(
    outcome: &Outcome,
    config: &Config,
    worn: &Worn,
    screens: &BTreeMap<String, Fixture>,
    held: &Held,
) -> Result<Vec<FileFix>, String> {
    let kinds: Vec<&str> = config.kinds.iter().map(String::as_str).collect();
    let by_path = fixture_by_path(screens);
    let t = collect_targets(outcome, &by_path);
    let mut out = vec![];
    if t.theme_unpinned {
        let raw = std::fs::read_to_string(files::CONFIG).map_err(|e| format!("{}: {e}", files::CONFIG))?;
        if let Some(fixed) = fix_theme_unpinned(files::CONFIG, &raw) {
            out.push(fixed);
        }
    }
    for (name, path) in t.screens {
        let raw = std::fs::read_to_string(&path).map_err(|e| format!("{path}: {e}"))?;
        let waived = waived_for(&name, held);
        if let Some(fixed) = fix_screen(&path, &raw, &kinds, &waived) {
            out.push(fixed);
        }
    }
    for path in t.css {
        let Ok(raw) = std::fs::read_to_string(&path) else {
            continue;
        };
        if let Some(fixed) = fix_css(&path, &raw, worn.schemes()) {
            out.push(fixed);
        }
    }
    for (name, entries) in t.stale_baselines {
        if let Some(baseline) = held.baselines.get(&name) {
            let bpath = files::baseline_path(&name);
            let raw = std::fs::read_to_string(&bpath).map_err(|e| format!("{bpath}: {e}"))?;
            if let Some(fixed) = fix_baseline_stale(&bpath, &raw, baseline, &entries) {
                out.push(fixed);
            }
        }
    }
    for (name, entries) in t.unused_ignores {
        if let Some(ignores) = held.ignores.get(&name) {
            let ipath = files::ignore_path(&name);
            let raw = std::fs::read_to_string(&ipath).map_err(|e| format!("{ipath}: {e}"))?;
            if let Some(fixed) = fix_unused_ignore(&ipath, &raw, ignores, &entries) {
                out.push(fixed);
            }
        }
    }
    Ok(out)
}

pub(crate) fn apply_fixes(fixes: &[FileFix]) -> Result<(), String> {
    for fx in fixes {
        match &fx.after {
            Some(content) => std::fs::write(&fx.file, content).map_err(|e| format!("{}: {e}", fx.file))?,
            None => files::remove(&fx.file)?,
        }
    }
    Ok(())
}

pub(crate) fn format_summary(fixes: &[FileFix], dry_run: bool) -> String {
    let total: usize = fixes.iter().map(|f| f.records.len()).sum();
    if total == 0 {
        return String::new();
    }
    let verb = if dry_run { "would fix" } else { "fixed" };
    let mut out = String::new();
    for fx in fixes {
        for rec in &fx.records {
            out.push_str(&format!(
                "{verb} {} {}: {} -> {}\n",
                rec.rule, rec.file, rec.before, rec.after
            ));
        }
    }
    let noun = if total == 1 { "fix" } else { "fixes" };
    if dry_run {
        out.push_str(&format!("{total} {noun} available (dry run, no files written).\n"));
        for fx in fixes {
            if !fx.diff.is_empty() {
                out.push_str(&fx.diff);
            }
        }
    } else {
        out.push_str(&format!("{total} {noun} applied.\n"));
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use blocks_guard::guard::Seen;

    #[test]
    fn raw_colour_annotation_requires_exact_property_and_hex() -> Result<(), Box<dyn std::error::Error>> {
        let dir = std::env::temp_dir().join(format!("blocks-fix-raw-colour-{}", std::process::id()));
        std::fs::create_dir_all(&dir)?;
        let css_path = dir.join("app.css");
        std::fs::write(
            &css_path,
            ".x { background: #fff000; color: #fff; border-color: red; }\n",
        )?;
        let file = css_path.to_string_lossy().into_owned();
        let make = |detail: &str| {
            guard::finding(
                Seen {
                    rule: "css/raw-colour".into(),
                    at: String::new(),
                    detail: detail.into(),
                    file: Some(file.clone()),
                    line: Some(1),
                    ..Seen::default()
                },
                &file,
            )
        };
        let new: Vec<Finding> = ["background: #fff000", "color: #fff", "border-color: red"]
            .into_iter()
            .filter_map(make)
            .collect();
        assert_eq!(new.len(), 3);
        let mut outcome = Outcome {
            guard: guard::VERSION,
            pass: false,
            new,
            warned: vec![],
            known: vec![],
            ignored: vec![],
            checked: vec![],
            skipped: vec![],
        };
        let config = Config::default();
        let worn = Worn::Default;
        let screens = BTreeMap::new();
        let held = Held::default();
        annotate_outcome(&mut outcome, &config, &worn, &screens, &held)?;
        std::fs::remove_dir_all(&dir)?;

        let patches: Vec<Option<&str>> = outcome
            .new
            .iter()
            .map(|f| f.fix_patch.as_ref().map(|p| p.before.as_str()))
            .collect();
        assert_eq!(patches, vec![None, Some("#fff"), None]);
        Ok(())
    }
}
