mod app;
mod draw;
mod eval;
mod explore;
mod fetch;
mod files;
mod fix;
mod hook;
mod inventory;
mod mcp;
mod mcp_catalog;
mod mcp_guard;
mod new;
mod pin;
mod read;
mod scaffold;
mod scaffold_templates;
mod skill;
mod skill_eval;
mod stress;
mod sum;
mod theme;
mod visual;

mod gen {
    pub(crate) mod skill;
}

use std::collections::{BTreeMap, BTreeSet};
use std::io::Write as _;
use std::process::ExitCode;

use blocks::guard::{self, Baseline, Finding, Held, Outcome, Scope, Seen, Severity};

const USAGE: &str = "usage: blocks inventory <source>… [--out <file>] | blocks check [--base <ref>] [--all] [--render] [--stress [--shot [<fixture>…] | --shots <dir>]] [--states] [--css <path>] [--explore [--seed <n>] [--minutes <n>]] [--tighten] [--fix [--dry-run]] [--json] [--format text|json|sarif] [--out <file>] | blocks check --hook [<file>…] | blocks check --contract <before.inventory.json> [<screen.json|dir>…] [--waivers <file>] [--json] [--format text|json|sarif] [--out <file>] | blocks check --app <url> [--max-routes <n>] [--skip <pattern>]… [--shots <dir>] [--json] [--format text|json] [--no-schema] [--out <file>] | blocks check --visual <baseline-dir> [--app <url> [--max-routes <n>] [--skip <pattern>]… | --shot <fixture>…] [--visual-update] [--visual-threshold <pct>] [--json] [--out <file>] | blocks check --replay <steps.json> [--render] | blocks check --shot <fixture>… | blocks theme bump <commit> | blocks theme write | blocks theme gate [<dir>] | blocks skill --to <dir> | blocks scaffold --list | blocks scaffold <archetype> [--title <title>] [--out <path>] | blocks mcp | blocks new kind <name> | blocks read <catalog.json> < reply.txt | blocks prompt <catalog.json> | blocks eval <dir> --replies <dir> [--model <command> [--system <file>]] | blocks eval --skill <evals dir> --replies <dir>";

#[derive(Default, PartialEq, Eq)]
pub(crate) enum Format {
    #[default]
    Text,
    Json,
    Sarif,
}

#[derive(Default)]
struct Flags {
    base: Option<String>,
    all: bool,
    render: bool,
    stress: bool,
    stress_shot: bool,
    states: bool,
    css: Vec<String>,
    explore: bool,
    seed: u64,
    minutes: Option<u64>,
    replay: Option<String>,
    shot: Vec<String>,
    tighten: bool,
    fix: bool,
    dry_run: bool,
    format: Format,
    out: Option<String>,
    app: Option<String>,
    max_routes: Option<u64>,
    skip: Vec<String>,
    shots: Option<String>,
    no_schema: bool,
    visual: Option<String>,
    visual_update: bool,
    visual_threshold: Option<String>,
    hook: bool,
    contract: Option<String>,
    waivers: Option<String>,
    targets: Vec<String>,
    help: bool,
}

/// `blocks check` lints, draws with `--render`, checks edited files fast with `--hook`, runs Thai/mobile/dark-mode/cardinality stress with `--stress`, verifies a live mounted shell in `WebKit` with `--app <url>`, diffs 1440 and 390 light and dark PNGs against approved baselines with `--visual <dir>`, and judges the screens `.blocks/guard.json` names; `blocks skill` writes the usage skill; `blocks scaffold` lists or emits guard-verified starter screens; `blocks mcp` serves the live catalog, schemas, theme tokens, guard rules, scaffolds and checker over stdio MCP JSON-RPC; `blocks new kind` writes a kind's five files; `blocks read` reads a model's reply on stdin under a catalog; `blocks prompt` prints a catalog's system prompt; `blocks eval` scores recorded model replies, or with `--skill` recorded screens against the skill's evals; exit 0 ok, 1 a finding, 2 a broken setup.
pub fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    match run(&args) {
        Ok(true) => ExitCode::SUCCESS,
        Ok(false) => ExitCode::from(1),
        Err(e) => {
            if writeln!(std::io::stderr(), "blocks: {e}").is_err() {
                return ExitCode::from(3);
            }
            ExitCode::from(2)
        }
    }
}

fn value<'a>(it: &mut impl Iterator<Item = &'a String>, flag: &str) -> Result<String, String> {
    it.next().cloned().ok_or_else(|| format!("{flag} needs a value"))
}

fn number<'a>(it: &mut impl Iterator<Item = &'a String>, flag: &str) -> Result<u64, String> {
    let v = value(it, flag)?;
    v.parse().map_err(|_| format!("{flag} {v}: not a whole number"))
}

fn flags(args: &[String]) -> Result<Flags, String> {
    let mut it = args.iter().peekable();
    let mut f = Flags::default();
    while let Some(a) = it.next() {
        match a.as_str() {
            "--help" | "-h" => f.help = true,
            "--hook" => f.hook = true,
            "--base" => f.base = Some(value(&mut it, a)?),
            "--all" => f.all = true,
            "--render" => f.render = true,
            "--stress" => f.stress = true,
            "--states" => f.states = true,
            "--css" => f.css.push(value(&mut it, a)?),
            "--explore" => f.explore = true,
            "--seed" => f.seed = number(&mut it, a)?,
            "--minutes" => f.minutes = Some(number(&mut it, a)?),
            "--replay" => f.replay = Some(value(&mut it, a)?),
            "--shot" => {
                f.stress_shot = true;
                if it.peek().is_some_and(|next| !next.starts_with('-')) {
                    f.shot.push(value(&mut it, a)?);
                }
            }
            "--tighten" => f.tighten = true,
            "--fix" => f.fix = true,
            "--dry-run" => f.dry_run = true,
            "--out" => f.out = Some(value(&mut it, a)?),
            "--app" => f.app = Some(value(&mut it, a)?),
            "--max-routes" => f.max_routes = Some(number(&mut it, a)?),
            "--skip" => f.skip.push(value(&mut it, a)?),
            "--shots" => f.shots = Some(value(&mut it, a)?),
            "--no-schema" => f.no_schema = true,
            "--visual" => f.visual = Some(value(&mut it, a)?),
            "--visual-update" => f.visual_update = true,
            "--visual-threshold" => f.visual_threshold = Some(value(&mut it, a)?),
            "--contract" => f.contract = Some(value(&mut it, a)?),
            "--waivers" => f.waivers = Some(value(&mut it, a)?),
            "--json" => f.format = Format::Json,
            "--format" => {
                f.format = match value(&mut it, a)?.as_str() {
                    "text" => Format::Text,
                    "json" => Format::Json,
                    "sarif" => Format::Sarif,
                    other => return Err(format!("--format {other}: not text, json or sarif")),
                }
            }
            other if !other.starts_with('-') => f.targets.push(other.to_owned()),
            other => return Err(format!("{other}: unknown flag; {USAGE}")),
        }
    }
    if f.stress_shot && f.shot.is_empty() && !f.stress {
        return Err("--shot needs a value".into());
    }
    Ok(f)
}

fn run(args: &[String]) -> Result<bool, String> {
    match args.split_first() {
        Some((cmd, _)) if cmd == "--help" || cmd == "-h" => write(None, &format!("{USAGE}\n")).map(|()| true),
        Some((cmd, rest)) if cmd == "inventory" => inventory::run(rest),
        Some((cmd, rest)) if cmd == "check" => check(rest),
        Some((cmd, rest)) if cmd == "skill" => skill::run(rest),
        Some((cmd, rest)) if cmd == "scaffold" => scaffold::run(rest),
        Some((cmd, rest)) if cmd == "mcp" => mcp::run(rest),
        Some((cmd, rest)) if cmd == "theme" => theme::run(rest),
        Some((cmd, rest)) if cmd == "new" => new::run(rest),
        Some((cmd, rest)) if cmd == "read" => read::run(rest),
        Some((cmd, [flag, rest @ ..])) if cmd == "eval" && flag == "--skill" => skill_eval::run(rest),
        Some((cmd, rest)) if cmd == "eval" => eval::run(rest),
        Some((cmd, [file])) if cmd == "prompt" => prompt(file),
        _ => Err(USAGE.into()),
    }
}

fn prompt(file: &str) -> Result<bool, String> {
    let json = std::fs::read_to_string(file).map_err(|e| format!("{file}: {e}"))?;
    let catalog = blocks::catalog::Catalog::read(&json).map_err(|e| format!("{file}: {e}"))?;
    let text = blocks::model::prompt(&catalog);
    write(None, &text)?;
    writeln!(std::io::stderr(), "{} characters", text.chars().count()).map_err(|e| e.to_string())?;
    Ok(true)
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
    screens: &BTreeMap<String, files::Fixture>,
    kinds: &[&str],
    caps: Option<&[blocks::layout::Capability]>,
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

fn check_app(f: &Flags, url: String) -> Result<bool, String> {
    if f.format == Format::Sarif {
        return Err("--app supports --format text or json, not sarif".into());
    }
    let opts = app::Options {
        url,
        max_routes: f.max_routes.unwrap_or(app::DEFAULT_MAX_ROUTES),
        skip: f.skip.clone(),
        shots: f.shots.clone(),
        schema: !f.no_schema,
    };
    app::run(&opts, f.format == Format::Json, f.out.as_ref())
}

fn validate_fix_flags(f: &Flags) -> Result<(), String> {
    if f.dry_run && !f.fix {
        return Err("--dry-run requires --fix".into());
    }
    if f.dry_run && f.tighten {
        return Err("--dry-run cannot be combined with --tighten".into());
    }
    if f.fix
        && (f.app.is_some()
            || f.contract.is_some()
            || f.replay.is_some()
            || !f.shot.is_empty()
            || f.hook
            || f.visual.is_some())
    {
        return Err("--fix cannot be combined with --app, --contract, --replay, --shot, --visual or --hook".into());
    }
    Ok(())
}

fn check_hook(f: &Flags) -> Result<bool, String> {
    if f.render
        || f.stress
        || f.explore
        || f.app.is_some()
        || f.contract.is_some()
        || f.waivers.is_some()
        || f.tighten
        || f.fix
        || f.dry_run
        || f.replay.is_some()
        || !f.shot.is_empty()
        || f.shots.is_some()
        || f.max_routes.is_some()
        || !f.skip.is_empty()
        || f.no_schema
        || f.visual.is_some()
    {
        return Err("--hook runs static checks only and cannot be combined with render, stress, explore, app, contract, replay, shot, visual, fix or tighten".into());
    }
    hook::run(&f.targets)
}

fn visual_options(f: &Flags) -> Result<Option<visual::Options>, String> {
    let Some(baseline) = f.visual.clone() else {
        if f.visual_update || f.visual_threshold.is_some() {
            return Err("--visual-update and --visual-threshold require --visual <baseline-dir>".into());
        }
        return Ok(None);
    };
    if f.format == Format::Sarif {
        return Err("--visual supports --format text or json, not sarif".into());
    }
    if f.stress
        || f.explore
        || f.replay.is_some()
        || f.tighten
        || f.contract.is_some()
        || f.shots.is_some()
        || f.no_schema
    {
        return Err(
            "--visual cannot be combined with stress, explore, replay, tighten, contract, shots or no-schema".into(),
        );
    }
    let threshold = f
        .visual_threshold
        .as_deref()
        .map_or(Ok(visual::DEFAULT_THRESHOLD), visual::threshold)?;
    Ok(Some(visual::Options {
        baseline,
        update: f.visual_update,
        threshold,
        json: f.format == Format::Json,
    }))
}

fn visual_dispatch(f: &Flags) -> Option<Result<bool, String>> {
    let opts = match visual_options(f) {
        Ok(Some(o)) => o,
        Ok(None) => return None,
        Err(e) => return Some(Err(e)),
    };
    let url = f.app.clone()?;
    if !f.targets.is_empty() || !f.shot.is_empty() {
        return Some(Err("--visual with --app takes no fixtures".into()));
    }
    let live = visual::Live {
        url,
        max_routes: f.max_routes.unwrap_or(app::DEFAULT_MAX_ROUTES),
        skip: f.skip.clone(),
    };
    Some(visual::app(&live, &opts, f.out.as_ref()))
}

fn check_dispatch(f: &Flags) -> Option<Result<bool, String>> {
    if f.help {
        return Some(write(None, &format!("{USAGE}\n")).map(|()| true));
    }
    if let Err(e) = validate_fix_flags(f) {
        return Some(Err(e));
    }
    if f.hook {
        return Some(check_hook(f));
    }
    if f.app.is_some() && f.contract.is_some() {
        return Some(Err("--app and --contract cannot be combined".into()));
    }
    if let Some(res) = visual_dispatch(f) {
        return Some(res);
    }
    if let Some(url) = f.app.clone() {
        if !f.targets.is_empty() || f.waivers.is_some() {
            return Some(Err(
                "--waivers and positional targets require --contract <before.inventory.json>".into(),
            ));
        }
        return Some(check_app(f, url));
    }
    if f.max_routes.is_some() || !f.skip.is_empty() || f.no_schema || (f.shots.is_some() && !f.stress) {
        return Some(Err(
            "--max-routes, --skip, --shots and --no-schema require --app <url>".into()
        ));
    }
    if let Some(contract) = &f.contract {
        return Some(inventory::check_contract(
            contract,
            &f.targets,
            f.waivers.as_deref(),
            &f.format,
            f.out.as_ref(),
        ));
    }
    if f.waivers.is_some() {
        return Some(Err("--waivers requires --contract <before.inventory.json>".into()));
    }
    if let Some(first) = f.targets.first() {
        return Some(Err(format!("{first}: unknown flag; {USAGE}")));
    }
    None
}

fn retain_named(screens: &mut BTreeMap<String, files::Fixture>, names: &[String]) -> Result<(), String> {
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

struct Evaluated {
    config: guard::Config,
    worn: theme::Worn,
    screens: BTreeMap<String, files::Fixture>,
    held: Held,
    outcome: Outcome,
}

fn load_held(
    base: Option<&str>,
    names: Vec<String>,
    screens: &BTreeMap<String, files::Fixture>,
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

fn run_dynamic_checks(
    f: &Flags,
    config: &guard::Config,
    worn: &theme::Worn,
    screens: &BTreeMap<String, files::Fixture>,
    scope: &mut Scope,
    found: &mut Vec<Finding>,
) -> Result<(), String> {
    if f.render {
        found.extend(draw::render(config, worn, screens)?);
    }
    if f.stress {
        found.extend(stress::run(config, worn, screens, f.shots.as_deref(), f.stress_shot)?);
    }
    if f.explore {
        let how = (f.seed, f.minutes, f.render);
        explore::run(config, worn, screens, how, found, &mut scope.skipped)?;
    }
    Ok(())
}

fn evaluate_check(f: &Flags) -> Result<Evaluated, String> {
    let config = files::config()?;
    let layout = files::layout(&config)?;
    let worn = theme::load(&config)?;
    let mut scope = Scope {
        rendered: f.render || f.stress,
        states: f.states || config.states,
        ..Scope::default()
    };
    let mut screens = files::screens(&config, &mut scope.skipped)?;
    if f.stress && !f.shot.is_empty() {
        retain_named(&mut screens, &f.shot)?;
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

fn check(args: &[String]) -> Result<bool, String> {
    let f = flags(args)?;
    if let Some(res) = check_dispatch(&f) {
        return res;
    }
    if (!f.shot.is_empty() && !f.stress) || f.replay.is_some() || f.visual.is_some() {
        let config = files::config()?;
        let worn = theme::load(&config)?;
        let mut scope = Scope {
            rendered: f.render,
            states: f.states || config.states,
            ..Scope::default()
        };
        let mut screens = files::screens(&config, &mut scope.skipped)?;
        if let Some(opts) = visual_options(&f)? {
            retain_named(&mut screens, &f.shot)?;
            return visual::fixtures(&config, &worn, &screens, &opts, f.out.as_ref());
        }
        if !f.shot.is_empty() && !f.stress {
            return write(f.out.as_ref(), &draw::shots(&config, &worn, &screens, &f.shot)?).map(|()| true);
        }
        if let Some(file) = &f.replay {
            let (name, found) = explore::replay(&config, &worn, &screens, file, f.render)?;
            scope
                .fixtures
                .extend(screens.get(&name).map(|fx| (name, fx.path.clone())));
            return report(&f, &guard::judge(&found, &Held::default(), &scope), "");
        }
    }
    let mut eval = evaluate_check(&f)?;
    if f.fix {
        let fixes = fix::collect_fixes(&eval.outcome, &eval.config, &eval.worn, &eval.screens, &eval.held)?;
        let summary = fix::format_summary(&fixes, f.dry_run);
        if f.dry_run {
            fix::annotate_outcome(&mut eval.outcome, &eval.config, &eval.worn, &eval.screens, &eval.held)?;
            return report(&f, &eval.outcome, &summary);
        }
        if !fixes.is_empty() {
            fix::apply_fixes(&fixes)?;
            eval = evaluate_check(&f)?;
        }
        fix::annotate_outcome(&mut eval.outcome, &eval.config, &eval.worn, &eval.screens, &eval.held)?;
        return report(&f, &eval.outcome, &summary);
    }
    fix::annotate_outcome(&mut eval.outcome, &eval.config, &eval.worn, &eval.screens, &eval.held)?;
    report(&f, &eval.outcome, "")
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
    screens: &mut BTreeMap<String, files::Fixture>,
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
    screens: &BTreeMap<String, files::Fixture>,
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
                .insert(name.clone(), guard::hatches(&blocks::Built::new(v), kinds));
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

fn report(f: &Flags, outcome: &Outcome, prefix: &str) -> Result<bool, String> {
    let body = match f.format {
        Format::Text => format!("{prefix}{}", text(outcome)),
        Format::Json => {
            if !prefix.is_empty() {
                std::io::stderr()
                    .write_all(prefix.as_bytes())
                    .map_err(|e| format!("stderr: {e}"))?;
            }
            json(outcome)?
        }
        Format::Sarif => {
            if !prefix.is_empty() {
                std::io::stderr()
                    .write_all(prefix.as_bytes())
                    .map_err(|e| format!("stderr: {e}"))?;
            }
            json(&guard::sarif(outcome))?
        }
    };
    write(f.out.as_ref(), &body).map(|()| outcome.pass)
}

fn write(out: Option<&String>, body: &str) -> Result<(), String> {
    match out {
        Some(path) => std::fs::write(path, body).map_err(|e| format!("{path}: {e}")),
        None => std::io::stdout()
            .write_all(body.as_bytes())
            .map_err(|e| format!("stdout: {e}")),
    }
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
        std::fs::write(&file, json(&b)?).map_err(|e| format!("{file}: {e}"))?;
        out.insert(name.clone(), b);
    }
    Ok(out)
}

pub(crate) fn json<T: serde::Serialize>(v: &T) -> Result<String, String> {
    serde_json::to_string_pretty(v)
        .map(|s| s + "\n")
        .map_err(|e| e.to_string())
}

fn text(o: &Outcome) -> String {
    let mut shown: Vec<&Finding> = o.new.iter().chain(&o.warned).collect();
    shown.sort_by(|a, b| a.file.cmp(&b.file));
    let mut s = String::new();
    let mut file = "";
    for f in shown {
        if f.file != file {
            file = &f.file;
            s.push_str(&format!("{file}\n"));
        }
        let sev = if f.severity == Severity::Error { "error" } else { "warn" };
        s.push_str(&format!("  {sev:<5}  {:<24} {}\n", f.rule, f.at));
        s.push_str(&format!("         {}\n         fix: {}\n", f.message, f.fix));
        if let Some(doc) = &f.doc {
            s.push_str(&format!("         doc: {doc}\n"));
        }
        if let Some(steps) = &f.steps {
            s.push_str(&format!("         replay: blocks check --replay {steps}\n"));
        }
    }
    let verdict = if o.pass { "PASS" } else { "FAIL" };
    s.push_str(&format!(
        "{} screens checked: {} new errors, {} known, {} ignored, {} warnings. {verdict}\n",
        o.checked.len(),
        o.new.len(),
        o.known.len(),
        o.ignored.len(),
        o.warned.len()
    ));
    s
}
