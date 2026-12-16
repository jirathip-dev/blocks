use std::collections::{BTreeMap, BTreeSet};

use blocks_guard::guard::{self, Baseline, Finding, Held, Outcome, Scope, Seen};

use super::args::{self, number, value, Args};
use super::files::{self, Fixture};
use super::out::{self, Format};
use super::theme::{self, Worn};
use super::{draw, explore, fix, skill, stress};

pub(crate) const USAGE: &str = "blocks check [--base <ref>] [--all] [--render] [--states] [--css <path>] [--explore [--seed <n>] [--minutes <n>]] [--tighten] [--json] [--format text|json|sarif] [--out <file>]";

#[derive(Default)]
pub(crate) struct Flags {
    pub(crate) base: Option<String>,
    pub(crate) all: bool,
    pub(crate) render: bool,
    pub(crate) states: bool,
    pub(crate) css: Vec<String>,
    pub(crate) explore: bool,
    pub(crate) seed: u64,
    pub(crate) minutes: Option<u64>,
    pub(crate) tighten: bool,
    pub(crate) format: Format,
    pub(crate) out: Option<String>,
    pub(crate) stress: Option<stress::Flags>,
}

impl Flags {
    pub(crate) fn parse<'a>(
        args: &'a [String],
        mut own: impl FnMut(&'a str, &mut Args<'a>) -> Result<bool, String>,
    ) -> Result<Self, String> {
        let mut it = args.iter().peekable();
        let mut f = Flags::default();
        while let Some(a) = it.next() {
            if own(a, &mut it)? || f.format.flag(a, &mut it)? {
                continue;
            }
            match a.as_str() {
                "--base" => f.base = Some(value(&mut it, a)?),
                "--all" => f.all = true,
                "--render" => f.render = true,
                "--states" => f.states = true,
                "--css" => f.css.push(value(&mut it, a)?),
                "--explore" => f.explore = true,
                "--seed" => f.seed = number(&mut it, a)?,
                "--minutes" => f.minutes = Some(number(&mut it, a)?),
                "--tighten" => f.tighten = true,
                "--out" => f.out = Some(value(&mut it, a)?),
                other => return Err(args::unknown(other)),
            }
        }
        Ok(f)
    }
}

pub(crate) struct Evaluated {
    pub(crate) config: guard::Config,
    pub(crate) worn: Worn,
    pub(crate) screens: BTreeMap<String, Fixture>,
    pub(crate) held: Held,
    pub(crate) outcome: Outcome,
}

impl Evaluated {
    pub(crate) fn annotate(&mut self) -> Result<(), String> {
        fix::annotate_outcome(&mut self.outcome, &self.config, &self.worn, &self.screens, &self.held)
    }
}

pub(crate) fn run(f: &Flags) -> Result<bool, String> {
    let mut eval = evaluate(f)?;
    eval.annotate()?;
    out::report(&f.format, f.out.as_ref(), &eval.outcome, "")
}

pub(crate) fn retain_named(screens: &mut BTreeMap<String, Fixture>, names: &[String]) -> Result<(), String> {
    if names.is_empty() {
        return Ok(());
    }
    for n in names {
        if !screens.contains_key(n) {
            return Err(format!("--shot {n}: no such fixture"));
        }
    }
    let keep: BTreeSet<&str> = names.iter().map(String::as_str).collect();
    screens.retain(|name, _| keep.contains(name.as_str()));
    Ok(())
}

pub(crate) fn evaluate(f: &Flags) -> Result<Evaluated, String> {
    let config = files::config()?;
    let layout = files::layout(&config)?;
    let worn = theme::load(&config)?;
    let mut scope = Scope {
        rendered: f.render || f.stress.is_some(),
        states: f.states || config.states,
        ..Scope::default()
    };
    let mut screens = files::screens(&config, &mut scope.skipped)?;
    if let Some(s) = &f.stress {
        retain_named(&mut screens, &s.names)?;
    }
    let all_names: BTreeSet<String> = screens.keys().cloned().collect();
    let names: Vec<String> = all_names.iter().cloned().collect();
    let base = f.base.as_deref().map(files::merge_base).transpose()?;
    if let (Some(mb), false, false) = (&base, f.all, f.tighten) {
        let layout_path = layout.as_ref().map(|(p, _)| p.as_str());
        retain_changed(mb, &scope, &config, layout_path, &mut screens)?;
    }
    let kinds: Vec<&str> = config.kinds.iter().map(String::as_str).collect();
    let tones = worn.tones();
    let mut held = load_held(base.as_deref(), names, &screens, &kinds, &mut scope)?;
    let caps = layout.as_ref().map(|(_, c)| c.as_slice());
    let css_files = files::css_assets(&config, &f.css)?;
    let mut found: Vec<Finding> = theme::findings(&worn)?
        .into_iter()
        .chain(unlisted(&config))
        .chain(skill::findings()?)
        .chain(files::css_findings(&css_files)?)
        .chain(state_findings(&all_names, &scope)?)
        .chain(lint_screens(&config, &screens, &kinds, caps, &tones, &mut scope)?)
        .collect();
    run_dynamic_checks(f, &config, &worn, &screens, &mut scope, &mut found)?;
    let mut outcome = guard::judge(&found, &held, &scope);
    if f.tighten {
        held.baselines = tighten(&outcome, &held.baselines, &scope)?;
        outcome = guard::judge(&found, &held, &scope);
    }
    Ok(Evaluated {
        config,
        worn,
        screens,
        held,
        outcome,
    })
}

fn run_dynamic_checks(
    f: &Flags,
    config: &guard::Config,
    worn: &Worn,
    screens: &BTreeMap<String, Fixture>,
    scope: &mut Scope,
    found: &mut Vec<Finding>,
) -> Result<(), String> {
    if f.render {
        found.extend(draw::render(config, worn, screens)?);
    }
    if let Some(s) = &f.stress {
        found.extend(stress::run(config, worn, screens, s.dir.as_deref(), s.all)?);
    }
    if f.explore {
        let how = (f.seed, f.minutes, f.render);
        explore::run(config, worn, screens, how, found, &mut scope.skipped)?;
    }
    Ok(())
}

fn state_findings(all_names: &BTreeSet<String>, scope: &Scope) -> Result<Vec<Finding>, String> {
    if !scope.states {
        return Ok(vec![]);
    }
    guard::states::check_states(all_names, &scope.fixtures)
        .into_iter()
        .map(|seen| {
            let rule = seen.rule.clone();
            let file = seen.file.clone().unwrap_or_default();
            guard::finding(seen, &file).ok_or_else(|| format!("{file}: no rule {rule}"))
        })
        .collect()
}

fn lint_screens(
    config: &guard::Config,
    screens: &BTreeMap<String, Fixture>,
    kinds: &[&str],
    caps: Option<&[blocks_core::layout::Capability]>,
    tones: &[String],
    scope: &mut Scope,
) -> Result<Vec<Finding>, String> {
    let mut found = vec![];
    for (name, fx) in screens {
        scope.hatches.insert(name.clone(), guard::hatches(&fx.screen, kinds));
        for seen in guard::lint_with(
            &fx.screen,
            kinds,
            config.handlers.as_deref(),
            &config.placeholders,
            caps,
            tones,
        ) {
            let rule = seen.rule.clone();
            found.push(guard::finding(seen, &fx.path).ok_or_else(|| format!("{}: no rule {rule}", fx.path))?);
        }
    }
    Ok(found)
}

fn load_held(
    base: Option<&str>,
    names: Vec<String>,
    screens: &BTreeMap<String, Fixture>,
    kinds: &[&str],
    scope: &mut Scope,
) -> Result<Held, String> {
    let mut held = Held::default();
    for (name, fx) in screens {
        scope.fixtures.insert(name.clone(), fx.path.clone());
        held.ignores.insert(name.clone(), files::ignores(name)?);
        held.baselines.extend(files::baseline(name)?.map(|b| (name.clone(), b)));
    }
    if let Some(mb) = base {
        on_base(mb, names, screens, kinds, &mut held)?;
    }
    Ok(held)
}

fn affected_state_bases(config: &guard::Config, changed: &BTreeSet<String>) -> BTreeSet<String> {
    let mut out = BTreeSet::new();
    for dir in &config.screens {
        let dir = dir.trim_start_matches("./").trim_end_matches('/');
        for path in changed {
            let rel = path.trim_start_matches("./");
            let file = if dir.is_empty() || dir == "." {
                rel
            } else {
                let Some(rest) = rel.strip_prefix(dir).and_then(|r| r.strip_prefix('/')) else {
                    continue;
                };
                rest
            };
            if file.contains('/') {
                continue;
            }
            if let Some(base) = file.strip_suffix(".json").and_then(guard::states::base_screen_name) {
                out.insert(base.to_owned());
            }
        }
    }
    out
}

fn retain_changed(
    mb: &str,
    scope: &Scope,
    config: &guard::Config,
    layout_path: Option<&str>,
    screens: &mut BTreeMap<String, Fixture>,
) -> Result<(), String> {
    let changed = files::changed(mb)?;
    let looks = config.css.iter().chain(&config.scripts).chain(&config.inputs);
    let redraw = theme::moved(mb)?
        || layout_path.is_some_and(|p| changed.contains(p.trim_start_matches("./")))
        || (scope.rendered
            && looks.map(|p| p.trim_end_matches('/')).any(|p| {
                changed
                    .iter()
                    .any(|c| c == p || c.strip_prefix(p).is_some_and(|r| r.starts_with('/')))
            }));
    let state_bases = if scope.states {
        affected_state_bases(config, &changed)
    } else {
        BTreeSet::new()
    };
    screens.retain(|name, fx| {
        redraw
            || state_bases.contains(name)
            || [fx.path.clone(), files::baseline_path(name), files::ignore_path(name)]
                .iter()
                .any(|p| changed.contains(p))
    });
    Ok(())
}

fn on_base(
    mb: &str,
    names: Vec<String>,
    screens: &BTreeMap<String, Fixture>,
    kinds: &[&str],
    held: &mut Held,
) -> Result<(), String> {
    if files::at_base::<serde_json::Value>(mb, files::CONFIG)?.is_none() {
        return Ok(());
    }
    let mut was = BTreeMap::new();
    for name in names {
        was.extend(files::at_base(mb, &files::baseline_path(&name))?.map(|b| (name, b)));
    }
    for (name, fx) in screens {
        if let Some(v) = files::at_base::<serde_json::Value>(mb, &fx.path)? {
            held.on_base.insert(name.clone());
            held.hatched
                .insert(name.clone(), guard::hatches(&blocks_core::Built::new(v), kinds));
        }
    }
    held.base = Some(was);
    Ok(())
}

fn unlisted(config: &guard::Config) -> Option<Finding> {
    let seen = Seen {
        rule: "guard/handlers-unlisted".into(),
        at: "handlers".into(),
        file: Some(files::CONFIG.into()),
        ..Seen::default()
    };
    config
        .handlers
        .is_none()
        .then(|| guard::finding(seen, files::CONFIG))
        .flatten()
}

fn tighten(
    outcome: &Outcome,
    old: &BTreeMap<String, Baseline>,
    scope: &Scope,
) -> Result<BTreeMap<String, Baseline>, String> {
    let mut out = BTreeMap::new();
    for (name, path) in &scope.fixtures {
        let mine: Vec<Finding> = outcome
            .new
            .iter()
            .chain(&outcome.known)
            .filter(|f| f.file == *path)
            .cloned()
            .collect();
        let hatches = scope.hatches.get(name).map_or(&[][..], Vec::as_slice);
        let b = guard::tighten(old.get(name), &mine, hatches, scope.rendered, scope.states);
        let file = files::baseline_path(name);
        if b.known.is_empty() && b.hatches.is_empty() {
            files::remove(&file)?;
            continue;
        }
        std::fs::create_dir_all(".blocks/baseline").map_err(|e| format!(".blocks/baseline: {e}"))?;
        std::fs::write(&file, out::json(&b)?).map_err(|e| format!("{file}: {e}"))?;
        out.insert(name.clone(), b);
    }
    Ok(out)
}
