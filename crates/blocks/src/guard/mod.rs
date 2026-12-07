mod cx;
pub mod explore;
mod judge;
mod pin;
mod rules;
mod sarif;
mod shape;

pub use judge::{judge, tighten};
pub use pin::{Commit, Pin, Repo, Sum, Theme};
pub use rules::RULES;
pub use sarif::{sarif, Sarif};
pub use shape::{
    Baseline, Config, Finding, Hatch, Held, Ignore, Ignored, Known, Opened, Outcome, Plan, PlanClock, PlanTheme,
    Reason, Rule, Run, Scope, Seen, Severity,
};

use crate::built::Built;
use crate::catalog::Catalog;

/// The guard version: it moves with any new rule or tighter limit.
pub const VERSION: u16 = 14;

/// The table row of rule `id`.
pub fn rule(id: &str) -> Option<&'static Rule> {
    RULES.iter().copied().find(|r| r.id == id)
}

/// What `Built::check` and the `lint/` rules see on `screen`, given the app's own kinds.
pub fn lint(screen: &Built, app: &[&str]) -> Vec<Seen> {
    lint_for(screen, app, None, &[])
}

/// What `lint` sees on `screen`, holding each action to the host's `handlers` when it declares them and its text to the app's own `placeholders` too.
pub fn lint_for(screen: &Built, app: &[&str], handlers: Option<&[String]>, placeholders: &[String]) -> Vec<Seen> {
    let mut cx = cx::Cx::new(screen, app);
    cx.handlers = handlers;
    cx.placeholders = placeholders;
    seen(&cx)
}

/// The escape hatches on `screen`, given the app's own kinds: each island, web view and app block, by its block.
pub fn hatches(screen: &Built, app: &[&str]) -> Vec<(Hatch, String)> {
    let cx = cx::Cx::new(screen, app);
    let hatch = |kind: &str| match kind {
        "island" => Some(Hatch::Island),
        "web" => Some(Hatch::Web),
        k => app.contains(&k).then_some(Hatch::App),
    };
    cx.blocks
        .iter()
        .filter_map(|b| Some((hatch(b.kind)?, b.at.clone())))
        .collect()
}

/// What `lint` sees on `screen`, plus the `catalog/` rules; no app kinds.
pub fn lint_in(screen: &Built, catalog: &Catalog) -> Vec<Seen> {
    let mut cx = cx::Cx::new(screen, &[]);
    cx.catalog = Some(catalog);
    seen(&cx)
}

fn seen(cx: &cx::Cx) -> Vec<Seen> {
    let mut out = vec![];
    for check in rules::CHECKS {
        check(cx, &mut out);
    }
    out
}

/// The finding `seen` makes in `fixture`, with its rule's severity and fix; `None` when no rule has its id.
pub fn finding(seen: Seen, fixture: &str) -> Option<Finding> {
    let r = rule(&seen.rule)?;
    let message = match seen.detail.as_str() {
        "" => r.what.into(),
        d => format!("{}: {d}", r.what),
    };
    Some(Finding {
        rule: seen.rule,
        severity: r.severity,
        file: seen.file.unwrap_or_else(|| fixture.into()),
        at: seen.at,
        line: seen.line.or(Some(1)),
        message,
        fix: r.fix.into(),
        steps: None,
    })
}

/// The skill's page for example screen `name`, or what `lint` sees on it: an example has no finding.
pub fn example(name: &str, screen: &Built, app: &[&str]) -> Result<String, Vec<Seen>> {
    let seen = lint(screen, app);
    if !seen.is_empty() {
        return Err(seen);
    }
    let json = serde_json::to_string_pretty(screen.value()).unwrap_or_default();
    Ok(format!(
        "# Example: `{name}`\n\nA screen with no guard finding: start a new screen from it.\n\n```json\n{json}\n```\n"
    ))
}
