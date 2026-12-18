use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

use blocks_guard::guard::stress::{self, Mutation, TARGETS};
use blocks_guard::guard::{self, Config, Finding, PlanClock, Run, Seen, Severity};

use super::args::{self, value, Args};
use super::draw;
use super::files::Fixture;
use super::theme::Worn;

#[derive(Default)]
pub(crate) struct Flags {
    pub(crate) names: Vec<String>,
    pub(crate) all: bool,
    pub(crate) dir: Option<String>,
}

impl Flags {
    pub(crate) fn flag(&mut self, a: &str, it: &mut Args<'_>) -> Result<bool, String> {
        match a {
            "--stress" => {}
            "--shot" => {
                self.all = true;
                args::names(it, a, &mut self.names)?;
            }
            "--shots" => self.dir = Some(value(it, a)?),
            _ => return Ok(false),
        }
        Ok(true)
    }
}

const OUT: &str = "shots/stress";

struct RunMeta<'a> {
    screen: &'a str,
    fx: &'a Fixture,
    variant: String,
    slug: &'static str,
    compact: bool,
}

fn format_detail(variant: &str, detail: &str, shot: Option<&str>) -> String {
    let base = if detail.is_empty() {
        format!("[{variant}]")
    } else {
        format!("[{variant}] {detail}")
    };
    match shot {
        Some(path) => format!("{base} (shot: {path})"),
        None => base,
    }
}

fn write_variant(path: &str, value: &serde_json::Value) -> Result<(), String> {
    if let Some(dir) = Path::new(path).parent() {
        std::fs::create_dir_all(dir).map_err(|e| format!("{}: {e}", dir.display()))?;
    }
    std::fs::write(path, super::out::json(value)?).map_err(|e| format!("{path}: {e}"))
}

fn remove_dir_if_exists(path: &str) -> Result<(), String> {
    if Path::new(path).exists() {
        std::fs::remove_dir_all(path).map_err(|e| format!("{path}: {e}"))?;
    }
    Ok(())
}

struct StaticFinding<'a> {
    screen: &'a str,
    fx: &'a Fixture,
    seen: Seen,
}

struct StressPlan<'a> {
    runs: Vec<Run>,
    meta: BTreeMap<String, RunMeta<'a>>,
    static_empty: Vec<StaticFinding<'a>>,
}

impl<'a> StressPlan<'a> {
    fn push_targets(&mut self, config: &Config, screen: &'a str, fx: &'a Fixture, mutation: Mutation, file: &str) {
        let slug = mutation.slug();
        for target in TARGETS {
            let variant = target.variant_name(mutation);
            let run_name = format!("{screen}/{variant}");
            self.runs.push(Run {
                name: run_name.clone(),
                screen: file.into(),
                size: target.size.into(),
                scheme: Some(target.scheme),
                css: config.css.clone(),
                scripts: config.scripts.clone(),
                media: config.media.clone(),
                kinds: config.kinds.clone(),
                steps: vec![],
                probes: true,
                clock: PlanClock::default(),
            });
            self.meta.insert(
                run_name,
                RunMeta {
                    screen,
                    fx,
                    variant,
                    slug,
                    compact: target.width == "390",
                },
            );
        }
    }
}

fn build_plan<'a>(
    config: &Config,
    screens: &'a BTreeMap<String, Fixture>,
    variants_dir: &str,
) -> Result<StressPlan<'a>, String> {
    let kinds: Vec<&str> = config.kinds.iter().map(String::as_str).collect();
    let mut plan = StressPlan {
        runs: vec![],
        meta: BTreeMap::new(),
        static_empty: vec![],
    };
    for (name, fx) in screens {
        for item in stress::variants(&fx.screen) {
            let file = format!("{variants_dir}/{name}/{}.json", item.mutation.slug());
            write_variant(&file, item.screen.value())?;
            if item.mutation == Mutation::Scale0 {
                for seen in stress::empty_state_findings(&item.screen, &kinds) {
                    plan.static_empty.push(StaticFinding {
                        screen: name.as_str(),
                        fx,
                        seen,
                    });
                }
            }
            plan.push_targets(config, name.as_str(), fx, item.mutation, &file);
        }
    }
    Ok(plan)
}

fn desktop_tap_target(seen: &Seen, meta: &BTreeMap<String, RunMeta<'_>>) -> bool {
    seen.rule == "render/tap-target"
        && seen
            .run
            .as_deref()
            .and_then(|r| meta.get(r))
            .is_some_and(|m| !m.compact)
}

fn is_error(rule: &str) -> bool {
    guard::rule(rule).is_none_or(|r| r.severity == Severity::Error)
}

fn collect_shots(
    out: &str,
    meta: &BTreeMap<String, RunMeta<'_>>,
    failing: &BTreeSet<String>,
    save_all: bool,
) -> Result<BTreeMap<String, String>, String> {
    let mut saved = BTreeMap::new();
    let mut screens = BTreeSet::new();
    for (run_name, info) in meta {
        screens.insert(info.screen);
        let keep = save_all || failing.contains(run_name);
        let run_dir = format!("{out}/{run_name}");
        let src = format!("{run_dir}/{}.png", info.slug);
        if keep && Path::new(&src).exists() {
            let dest = format!("{out}/{}/{}.png", info.screen, info.variant);
            if let Some(parent) = Path::new(&dest).parent() {
                std::fs::create_dir_all(parent).map_err(|e| format!("{}: {e}", parent.display()))?;
            }
            std::fs::copy(&src, &dest).map_err(|e| format!("{dest}: {e}"))?;
            saved.insert(run_name.clone(), dest);
        }
        remove_dir_if_exists(&run_dir)?;
    }
    for screen in screens {
        let dir = format!("{out}/{screen}");
        let empty = std::fs::read_dir(&dir).is_ok_and(|mut it| it.next().is_none());
        if empty {
            std::fs::remove_dir(&dir).map_err(|e| format!("{dir}: {e}"))?;
        }
    }
    Ok(saved)
}

fn into_finding(seen: Seen, fixture: &str) -> Result<Finding, String> {
    let rule = seen.rule.clone();
    guard::finding(seen, fixture).ok_or_else(|| format!("the harness saw {rule}, which is no rule"))
}

pub(crate) fn run(
    config: &Config,
    worn: &Worn,
    screens: &BTreeMap<String, Fixture>,
    out_dir: Option<&str>,
    save_all_shots: bool,
) -> Result<Vec<Finding>, String> {
    if screens.is_empty() {
        return Ok(vec![]);
    }
    let out = out_dir.unwrap_or(OUT);
    let variants_dir = format!("{out}/.variants");
    let StressPlan {
        runs,
        meta,
        static_empty,
    } = build_plan(config, screens, &variants_dir)?;
    let drawn = draw::draw(config, worn, &runs, out);
    let _cleanup = remove_dir_if_exists(&variants_dir);
    let drawn: Vec<Seen> = drawn?.into_iter().filter(|s| !desktop_tap_target(s, &meta)).collect();
    let mut failing = BTreeSet::new();
    for s in &drawn {
        if s.file.is_none() && is_error(&s.rule) {
            if let Some(run_name) = &s.run {
                failing.insert(run_name.clone());
            }
        }
    }
    for item in &static_empty {
        failing.insert(format!("{}/scale-0-390-dark", item.screen));
    }
    let saved = collect_shots(out, &meta, &failing, save_all_shots)?;
    let mut found = vec![];
    for item in static_empty {
        let run_key = format!("{}/scale-0-390-dark", item.screen);
        let mut s = item.seen;
        s.detail = format_detail("scale-0", &s.detail, saved.get(&run_key).map(String::as_str));
        found.push(into_finding(s, &item.fx.path)?);
    }
    for mut s in drawn {
        if s.file.is_some() {
            found.push(into_finding(s, "")?);
            continue;
        }
        let run_name = s.run.clone().unwrap_or_default();
        let info = meta
            .get(&run_name)
            .ok_or_else(|| format!("the harness saw {} in no run of the plan", s.rule))?;
        s.detail = format_detail(&info.variant, &s.detail, saved.get(&run_name).map(String::as_str));
        found.push(into_finding(s, &info.fx.path)?);
    }
    let mut once = BTreeSet::new();
    found.retain(|f| once.insert((f.rule.clone(), f.file.clone(), f.at.clone(), f.message.clone())));
    Ok(found)
}
