use std::collections::BTreeMap;
use std::path::Path;

use blocks::guard::{Config, PlanClock, PlanScheme, Run};
use serde::{Deserialize, Serialize};

use super::draw;
use crate::files::{self, Fixture};
use crate::theme::Worn;

const DRIVER: &str = include_str!("../templates/visual/driver.mjs");
const OUT: &str = "shots/visual";
pub(crate) const DEFAULT_THRESHOLD: f64 = 0.5;

pub(crate) struct Options {
    pub(crate) baseline: String,
    pub(crate) update: bool,
    pub(crate) threshold: f64,
    pub(crate) json: bool,
}

pub(crate) struct Live {
    pub(crate) url: String,
    pub(crate) max_routes: u64,
    pub(crate) skip: Vec<String>,
}

#[derive(Serialize)]
struct Drawn {
    name: String,
    actual: String,
}

#[derive(Serialize)]
struct DriverConfig<'a> {
    baseline: &'a str,
    out: &'a str,
    update: bool,
    threshold: f64,
    shots: Vec<Drawn>,
    url: Option<&'a str>,
    max_routes: u64,
    skip: &'a [String],
    extra_dirs: Vec<String>,
}

#[derive(Deserialize)]
struct DriverOutput {
    results: Vec<Shot>,
}

#[derive(Serialize, Deserialize)]
struct Shot {
    name: String,
    actual: String,
    baseline: String,
    #[serde(default)]
    pass: bool,
    #[serde(default)]
    missing: bool,
    #[serde(default)]
    updated: bool,
    diff_pct: Option<f64>,
    diff: Option<String>,
}

#[derive(Serialize)]
struct Report {
    baseline: String,
    threshold: f64,
    pass: bool,
    checked: usize,
    failed: usize,
    screens: Vec<Shot>,
}

pub(crate) fn threshold(raw: &str) -> Result<f64, String> {
    raw.parse::<f64>()
        .ok()
        .filter(|t| (0.0..=100.0).contains(t))
        .ok_or_else(|| format!("--visual-threshold {raw}: not a percentage from 0 to 100"))
}

fn fresh_out() -> Result<(), String> {
    if Path::new(OUT).exists() {
        std::fs::remove_dir_all(OUT).map_err(|e| format!("{OUT}: {e}"))?;
    }
    Ok(())
}

pub(crate) fn fixtures(
    config: &Config,
    worn: &Worn,
    screens: &BTreeMap<String, Fixture>,
    opts: &Options,
    out: Option<&String>,
) -> Result<bool, String> {
    let mut runs = vec![];
    let mut drawn = vec![];
    for (name, fx) in screens {
        let stem = Path::new(&fx.path)
            .file_stem()
            .map_or_else(|| name.clone(), |s| s.to_string_lossy().into_owned());
        for size in [draw::DESK, draw::PHONE] {
            for (scheme, mode) in [(PlanScheme::Light, "light"), (PlanScheme::Dark, "dark")] {
                let run = format!("{name}-{size}-{mode}");
                drawn.push(Drawn {
                    actual: format!("{OUT}/actual/{run}/{stem}.png"),
                    name: run.clone(),
                });
                runs.push(Run {
                    name: run,
                    screen: fx.path.clone(),
                    size: size.into(),
                    scheme: Some(scheme),
                    css: config.css.clone(),
                    scripts: config.scripts.clone(),
                    kinds: config.kinds.clone(),
                    steps: vec![],
                    probes: false,
                    clock: PlanClock::default(),
                });
            }
        }
    }
    fresh_out()?;
    draw::draw(config, worn, &runs, &format!("{OUT}/actual"))?;
    judge(opts, drawn, None, out)
}

pub(crate) fn app(live: &Live, opts: &Options, out: Option<&String>) -> Result<bool, String> {
    if !live.url.starts_with("http://") && !live.url.starts_with("https://") {
        return Err(format!("--app {}: URL must start with http:// or https://", live.url));
    }
    if live.max_routes == 0 {
        return Err("--max-routes must be at least 1".into());
    }
    fresh_out()?;
    judge(opts, vec![], Some(live), out)
}

fn judge(opts: &Options, shots: Vec<Drawn>, live: Option<&Live>, out: Option<&String>) -> Result<bool, String> {
    let config: Config = files::read(files::CONFIG)?.unwrap_or_default();
    let cfg = DriverConfig {
        baseline: &opts.baseline,
        out: OUT,
        update: opts.update,
        threshold: opts.threshold,
        shots,
        url: live.map(|l| l.url.as_str()),
        max_routes: live.map_or(0, |l| l.max_routes),
        skip: live.map_or(&[][..], |l| l.skip.as_slice()),
        extra_dirs: crate::app::harness_dirs(&config),
    };
    let raw: DriverOutput = crate::app::run_node_driver(DRIVER, &cfg, "visual")?;
    let mut screens = raw.results;
    for s in &mut screens {
        s.pass = s.updated || (!s.missing && s.diff_pct.is_some_and(|p| p <= opts.threshold));
    }
    let failed = screens.iter().filter(|s| !s.pass).count();
    let report = Report {
        baseline: opts.baseline.clone(),
        threshold: opts.threshold,
        pass: failed == 0,
        checked: screens.len(),
        failed,
        screens,
    };
    let body = if opts.json {
        crate::json(&report)?
    } else {
        text(&report)
    };
    crate::write(out, &body)?;
    Ok(report.pass)
}

fn text(r: &Report) -> String {
    let mut s = format!("visual {} (threshold {}%)\n", r.baseline, r.threshold);
    for shot in &r.screens {
        let line = match (shot.updated, shot.missing, shot.diff_pct, &shot.diff) {
            (true, ..) => format!("  WROTE {}  {}\n", shot.name, shot.baseline),
            (_, true, ..) => format!("  FAIL  {}  missing baseline {}\n", shot.name, shot.baseline),
            (_, _, Some(p), Some(diff)) => format!("  FAIL  {}  {p:.4}%  diff: {diff}\n", shot.name),
            (_, _, p, _) => format!("  PASS  {}  {:.4}%\n", shot.name, p.unwrap_or_default()),
        };
        s.push_str(&line);
    }
    let verdict = if r.pass { "PASS" } else { "FAIL" };
    s.push_str(&format!("{} screens: {} failed. {verdict}\n", r.checked, r.failed));
    s
}
