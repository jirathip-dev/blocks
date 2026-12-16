use std::collections::BTreeSet;

use blocks_core::Built;
use blocks_guard::guard::{self, Config, Severity};
use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::common::args::{self, number, value};
use crate::common::driver::{harness_dirs, run_node_driver, DEFAULT_MAX_ROUTES};
use crate::common::files;
use crate::common::out::{self, Format};

const DRIVER: &str = include_str!("../../../../templates/app/driver.mjs");

pub(super) const TRIGGER: &str = "--app";
pub(super) const TAKES: &[&str] = &[];
pub(super) const USAGE: &str = "blocks check --app <url> [--max-routes <n>] [--skip <pattern>]… [--shots <dir>] [--json] [--format text|json] [--no-schema] [--out <file>]";

struct Options {
    url: String,
    max_routes: u64,
    skip: Vec<String>,
    shots: Option<String>,
    schema: bool,
    format: Format,
    out: Option<String>,
}

fn parse(args: &[String]) -> Result<Options, String> {
    let mut it = args.iter().peekable();
    let mut o = Options {
        url: String::new(),
        max_routes: DEFAULT_MAX_ROUTES,
        skip: vec![],
        shots: None,
        schema: true,
        format: Format::Text,
        out: None,
    };
    while let Some(a) = it.next() {
        if o.format.flag(a, &mut it)? {
            continue;
        }
        match a.as_str() {
            "--app" => o.url = value(&mut it, a)?,
            "--max-routes" => o.max_routes = number(&mut it, a)?,
            "--skip" => o.skip.push(value(&mut it, a)?),
            "--shots" => o.shots = Some(value(&mut it, a)?),
            "--no-schema" => o.schema = false,
            "--out" => o.out = Some(value(&mut it, a)?),
            other => return Err(args::unknown(other)),
        }
    }
    if o.format == Format::Sarif {
        return Err("--app supports --format text or json, not sarif".into());
    }
    Ok(o)
}

#[derive(Serialize)]
struct DriverConfig<'a> {
    url: &'a str,
    max_routes: u64,
    skip: &'a [String],
    shots: Option<&'a str>,
    extra_dirs: Vec<String>,
}

#[derive(Deserialize)]
struct DriverOutput {
    url: String,
    viewports: Vec<ViewportReport>,
    #[serde(default)]
    screens: Vec<FetchedScreen>,
}

#[derive(Deserialize)]
struct FetchedScreen {
    url: String,
    route: String,
    viewport: String,
    body: Value,
}

#[derive(Serialize)]
struct AppReport {
    url: String,
    pass: bool,
    checked: usize,
    errors: usize,
    warnings: usize,
    viewports: Vec<ViewportReport>,
}

#[derive(Serialize, Deserialize)]
struct ViewportReport {
    name: String,
    size: String,
    routes: Vec<RouteReport>,
}

#[derive(Serialize, Deserialize)]
struct RouteReport {
    route: String,
    url: String,
    pass: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    shot: Option<String>,
    findings: Vec<AppFinding>,
}

#[derive(Serialize, Deserialize)]
struct AppFinding {
    rule: String,
    severity: String,
    viewport: String,
    route: String,
    at: String,
    message: String,
    fix: String,
}

pub(super) fn run(args: &[String]) -> Result<bool, String> {
    let opts = &parse(args)?;
    validate(opts)?;
    let config: Config = files::read(files::CONFIG)?.unwrap_or_default();
    let driver_cfg = DriverConfig {
        url: &opts.url,
        max_routes: opts.max_routes,
        skip: &opts.skip,
        shots: opts.shots.as_deref(),
        extra_dirs: harness_dirs(&config),
    };
    let raw = invoke_driver(&driver_cfg)?;
    let report = finalize(raw, &config, opts.schema);
    let body = if opts.format == Format::Json {
        out::json(&report)?
    } else {
        format_text(&report)
    };
    out::write(opts.out.as_ref(), &body)?;
    Ok(report.pass)
}

fn validate(opts: &Options) -> Result<(), String> {
    if !opts.url.starts_with("http://") && !opts.url.starts_with("https://") {
        return Err(format!("--app {}: URL must start with http:// or https://", opts.url));
    }
    if opts.max_routes == 0 {
        return Err("--max-routes must be at least 1".into());
    }
    Ok(())
}

fn invoke_driver(cfg: &DriverConfig<'_>) -> Result<DriverOutput, String> {
    run_node_driver(DRIVER, cfg, "app")
}

fn finalize(mut raw: DriverOutput, config: &Config, check_schema: bool) -> AppReport {
    if check_schema {
        attach_schema_findings(&mut raw.viewports, &raw.screens, config);
    }
    let mut checked = 0usize;
    let mut errors = 0usize;
    let mut warnings = 0usize;
    for vp in &mut raw.viewports {
        for route in &mut vp.routes {
            checked += 1;
            let mut route_errors = 0usize;
            for f in &route.findings {
                if f.severity == "error" {
                    route_errors += 1;
                    errors += 1;
                } else {
                    warnings += 1;
                }
            }
            route.pass = route_errors == 0;
        }
    }
    AppReport {
        url: raw.url,
        pass: errors == 0,
        checked,
        errors,
        warnings,
        viewports: raw.viewports,
    }
}

fn attach_schema_findings(viewports: &mut [ViewportReport], screens: &[FetchedScreen], config: &Config) {
    let kinds: Vec<&str> = config.kinds.iter().map(String::as_str).collect();
    for screen in screens {
        let built = Built::new(screen.body.clone());
        let seen = guard::lint_for(&built, &kinds, config.handlers.as_deref(), &config.placeholders);
        let findings: Vec<AppFinding> = seen
            .into_iter()
            .filter_map(|s| guard::finding(s, &screen.url))
            .map(|f| AppFinding {
                rule: f.rule,
                severity: if f.severity == Severity::Error {
                    "error".into()
                } else {
                    "warn".into()
                },
                viewport: screen.viewport.clone(),
                route: screen.route.clone(),
                at: format!("{} {}", screen.url, f.at),
                message: f.message,
                fix: f.fix,
            })
            .collect();
        if findings.is_empty() {
            continue;
        }
        if let Some(vp) = viewports.iter_mut().find(|v| v.size == screen.viewport) {
            let idx = vp.routes.iter().position(|r| r.route == screen.route).unwrap_or(0);
            if let Some(route) = vp.routes.get_mut(idx) {
                extend_unique(&mut route.findings, findings);
            }
        }
    }
}

fn extend_unique(dst: &mut Vec<AppFinding>, items: Vec<AppFinding>) {
    let mut seen: BTreeSet<(String, String, String)> = dst
        .iter()
        .map(|f| (f.rule.clone(), f.at.clone(), f.message.clone()))
        .collect();
    for item in items {
        let key = (item.rule.clone(), item.at.clone(), item.message.clone());
        if seen.insert(key) {
            dst.push(item);
        }
    }
}

fn format_text(report: &AppReport) -> String {
    let mut s = format!("app {}\n", report.url);
    for vp in &report.viewports {
        s.push_str(&format!("[{} {}]\n", vp.name, vp.size));
        for r in &vp.routes {
            let status = if r.pass { "PASS" } else { "FAIL" };
            let errs = r.findings.iter().filter(|f| f.severity == "error").count();
            let warns = r.findings.len().saturating_sub(errs);
            let counts = match (errs, warns) {
                (0, 0) => String::new(),
                (e, 0) => format!(" ({e} error{})", if e == 1 { "" } else { "s" }),
                (0, w) => format!(" ({w} warning{})", if w == 1 { "" } else { "s" }),
                (e, w) => format!(
                    " ({e} error{}, {w} warning{})",
                    if e == 1 { "" } else { "s" },
                    if w == 1 { "" } else { "s" }
                ),
            };
            s.push_str(&format!("  {status:<4}  {}{counts}\n", r.route));
            if let Some(shot) = &r.shot {
                s.push_str(&format!("        shot: {shot}\n"));
            }
            for f in &r.findings {
                s.push_str(&format!("        {:<5}  {:<22} {}\n", f.severity, f.rule, f.at));
                s.push_str(&format!(
                    "               {}\n               fix: {}\n",
                    f.message, f.fix
                ));
            }
        }
    }
    let verdict = if report.pass { "PASS" } else { "FAIL" };
    s.push_str(&format!(
        "{} route checks across {} viewports: {} errors, {} warnings. {verdict}\n",
        report.checked,
        report.viewports.len(),
        report.errors,
        report.warnings
    ));
    s
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_driver(body: Value) -> DriverOutput {
        DriverOutput {
            url: "http://127.0.0.1:41498/".into(),
            viewports: vec![ViewportReport {
                name: "desktop".into(),
                size: "1440x900".into(),
                routes: vec![RouteReport {
                    route: "#home".into(),
                    url: "http://127.0.0.1:41498/#home".into(),
                    pass: true,
                    shot: None,
                    findings: vec![],
                }],
            }],
            screens: vec![FetchedScreen {
                url: "http://127.0.0.1:41498/screens/home".into(),
                route: "#home".into(),
                viewport: "1440x900".into(),
                body,
            }],
        }
    }

    #[test]
    fn schema_validation_flags_guard_errors_on_fetched_screens() {
        let Ok(bad_screen) = serde_json::from_str::<Value>(include_str!(
            "../../../../../../fixtures/guard/bad/lint/title-long.json"
        )) else {
            return;
        };
        let cfg = Config {
            handlers: Some(vec!["*".into()]),
            ..Config::default()
        };
        let report = finalize(sample_driver(bad_screen), &cfg, true);
        assert!(!report.pass);
        assert_eq!(report.errors, 1);
        let rule = report
            .viewports
            .first()
            .and_then(|v| v.routes.first())
            .and_then(|r| r.findings.first())
            .map(|f| f.rule.as_str());
        assert_eq!(rule, Some("lint/title-long"));
        let text = format_text(&report);
        assert!(text.contains("[desktop 1440x900]"), "{text}");
        assert!(text.contains("FAIL  #home"), "{text}");
        assert!(text.contains("lint/title-long"), "{text}");
    }

    #[test]
    fn schema_validation_can_be_disabled() {
        let Ok(bad_screen) = serde_json::from_str::<Value>(include_str!(
            "../../../../../../fixtures/guard/bad/lint/title-long.json"
        )) else {
            return;
        };
        let report = finalize(sample_driver(bad_screen), &Config::default(), false);
        assert!(report.pass);
        assert_eq!(report.errors, 0);
    }
}
