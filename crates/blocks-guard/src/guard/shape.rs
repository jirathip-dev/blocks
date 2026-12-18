use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};

use blocks_core::tree::Step;

/// How a finding counts: an error fails when it is new, a warning is printed and never fails.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(rename_all = "lowercase")]
pub enum Severity {
    Error,
    Warn,
}

/// One row of the rule table: `<engine>/<name>`, its severity, the guard version that added it, what fires it and the fix.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Rule {
    pub id: &'static str,
    pub severity: Severity,
    pub since: u16,
    pub what: &'static str,
    pub fix: &'static str,
}

impl Rule {
    pub(crate) fn saw(&self, at: &str, detail: impl Into<String>) -> Seen {
        Seen {
            rule: self.id.into(),
            at: at.into(),
            detail: detail.into(),
            ..Seen::default()
        }
    }
}

/// What a rule or a probe measured, with no severity and no fix: only `guard::finding` makes a `Finding`.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
pub struct Seen {
    pub rule: String,
    pub at: String,
    pub detail: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub file: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub line: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub run: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub shot: Option<String>,
}

/// A structured, deterministic safe fix suggestion for a guard finding.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
pub struct FixPatch {
    pub file: String,
    pub summary: String,
    pub before: String,
    pub after: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub line: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pointer: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub diff: Option<String>,
}

/// A rule's verdict on one block of one file, carrying the rule's fix and skill doc pointer.
#[non_exhaustive]
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
pub struct Finding {
    pub rule: String,
    pub severity: Severity,
    pub file: String,
    pub at: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub line: Option<u32>,
    pub message: String,
    pub fix: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub doc: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub steps: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fix_patch: Option<FixPatch>,
}

/// Why an ignore or baseline waiver is there: an empty reason does not parse.
#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(try_from = "String", into = "String")]
pub struct Reason(String);

impl TryFrom<String> for Reason {
    type Error = &'static str;
    fn try_from(s: String) -> Result<Self, Self::Error> {
        if s.trim().is_empty() {
            Err("an ignore needs a reason")
        } else {
            Ok(Reason(s))
        }
    }
}

impl From<Reason> for String {
    fn from(r: Reason) -> String {
        r.0
    }
}

fn covers_at(pattern: &str, at: &str) -> bool {
    match pattern.strip_suffix("/*") {
        Some(p) => at.strip_prefix(p).is_some_and(|rest| rest.starts_with('/')),
        None => pattern == at,
    }
}

/// A hand-written waiver of one rule at one block, or under a prefix ending in `/*`, with its reason.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Ignore {
    pub rule: String,
    pub at: String,
    pub reason: Reason,
}

impl Ignore {
    /// Whether this ignore covers the given finding.
    #[must_use]
    pub fn covers(&self, f: &Finding) -> bool {
        self.rule == f.rule && covers_at(&self.at, &f.at)
    }
}

/// One finding a baseline holds: its rule, its block (or prefix ending in `/*`), and why it is waived.
#[derive(Clone, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Known {
    pub rule: String,
    pub at: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reason: Option<Reason>,
}

impl Known {
    /// Whether this baseline entry covers the given finding.
    #[must_use]
    pub fn covers(&self, f: &Finding) -> bool {
        self.rule == f.rule && covers_at(&self.at, &f.at)
    }

    pub(crate) fn same_key(&self, other: &Known) -> bool {
        self.rule == other.rule && self.at == other.at
    }
}

/// An escape hatch: a block the guard sees only the fallback of, an island, a web view or one of the app's own kinds.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Hatch {
    Island,
    Web,
    App,
}

impl Hatch {
    /// Its name in a baseline and a finding.
    pub fn name(self) -> &'static str {
        match self {
            Hatch::Island => "island",
            Hatch::Web => "web",
            Hatch::App => "app",
        }
    }
}

/// One escape hatch a baseline holds, by its block, with why it is there: one new since base needs the reason.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Opened {
    pub at: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reason: Option<Reason>,
}

const STRICT_BASELINE_GUARD: u16 = 18;

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct RawBaseline {
    guard: u16,
    known: Vec<Known>,
    #[serde(default)]
    hatches: BTreeMap<Hatch, Vec<Opened>>,
}

/// A fixture's known errors and escape hatches by type, written by `tighten` or by hand with a non-empty `reason`.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(try_from = "RawBaseline")]
pub struct Baseline {
    pub guard: u16,
    pub known: Vec<Known>,
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub hatches: BTreeMap<Hatch, Vec<Opened>>,
}

impl TryFrom<RawBaseline> for Baseline {
    type Error = String;

    fn try_from(raw: RawBaseline) -> Result<Self, String> {
        for k in &raw.known {
            if k.rule == "guard/no-inline-waiver" {
                return Err(format!(
                    "baseline entry `{}` at `{}` is not allowed; remove inline waivers from screen JSON",
                    k.rule, k.at
                ));
            }
            let strict_rule = super::rule(&k.rule).is_some_and(|r| r.since >= STRICT_BASELINE_GUARD);
            let needs_reason = raw.guard >= STRICT_BASELINE_GUARD || strict_rule;
            if needs_reason && k.reason.is_none() {
                return Err(format!(
                    "baseline entry `{}` at `{}` requires a non-empty `reason`",
                    k.rule, k.at
                ));
            }
        }
        Ok(Baseline {
            guard: raw.guard,
            known: raw.known,
            hatches: raw.hatches,
        })
    }
}

/// `.blocks/guard.json`: the screens, the app's kinds, its CSS and scripts, the harnesses that draw them, the inputs that redraw all, explore's answerer, the skill's examples, the host's action handlers, the app's own placeholder words and optional state-fixture enforcement.
#[derive(Clone, Debug, Default, PartialEq, Eq, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct Config {
    pub screens: Vec<String>,
    pub kinds: Vec<String>,
    pub css: Vec<String>,
    pub scripts: Vec<String>,
    pub media: Vec<String>,
    pub harness: Vec<Vec<String>>,
    pub inputs: Vec<String>,
    pub answer: Option<Vec<String>>,
    pub examples: Vec<String>,
    pub theme: super::Theme,
    pub handlers: Option<Vec<String>>,
    pub placeholders: Vec<String>,
    pub layout: Option<String>,
    pub states: bool,
}

/// What a harness draws: each run in one process, its shots under `<out>/<run>/` and every `Seen` in `<out>/seen.json`; the theme it wears in place of the default pair and a banner across the top of every shot.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
pub struct Plan {
    pub out: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub theme: Option<PlanTheme>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub banner: Option<String>,
    pub runs: Vec<Run>,
}

/// The pinned theme a plan's harness wears: its `tokens.css` and its resolved JSON, two files the command wrote.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
pub struct PlanTheme {
    pub css: String,
    pub json: String,
}

/// The fixed time a run is drawn at: `now` (ISO 8601) when the screen is drawn, then `elapsed` ms run on its clock before the first step; never the wall clock.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
pub struct PlanClock {
    pub now: String,
    #[serde(default)]
    pub elapsed: u64,
}

impl Default for PlanClock {
    fn default() -> Self {
        Self {
            now: "2026-01-01T09:00:00Z".into(),
            elapsed: 0,
        }
    }
}

/// The color scheme a harness run is drawn in: light or dark.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema))]
#[serde(rename_all = "lowercase")]
pub enum PlanScheme {
    Light,
    Dark,
}

/// One screen drawn at one size with the app's CSS, scripts and kinds at the run's fixed `clock` and optional color `scheme`; the probes run when `probes` is set.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[cfg_attr(feature = "schema", derive(schemars::JsonSchema), schemars(rename = "PlanRun"))]
pub struct Run {
    pub name: String,
    pub screen: String,
    pub size: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub scheme: Option<PlanScheme>,
    pub css: Vec<String>,
    pub scripts: Vec<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub media: Vec<String>,
    pub kinds: Vec<String>,
    pub steps: Vec<Step>,
    pub probes: bool,
    #[serde(default)]
    pub clock: PlanClock,
}

/// What an app holds against its findings, by fixture name: ignores, baselines, and in a PR base's baselines, fixtures and their escape hatches.
#[derive(Clone, Debug, Default)]
pub struct Held {
    pub ignores: BTreeMap<String, Vec<Ignore>>,
    pub baselines: BTreeMap<String, Baseline>,
    pub base: Option<BTreeMap<String, Baseline>>,
    pub on_base: BTreeSet<String>,
    pub hatched: BTreeMap<String, Vec<(Hatch, String)>>,
}

/// The fixtures judged, name to path, each one's escape hatches, what was not judged with why, whether a harness drew them, and whether state coverage was enforced.
#[derive(Clone, Debug, Default)]
pub struct Scope {
    pub fixtures: BTreeMap<String, String>,
    pub hatches: BTreeMap<String, Vec<(Hatch, String)>>,
    pub skipped: Vec<String>,
    pub rendered: bool,
    pub states: bool,
}

/// A finding an ignore covers, with the ignore's reason.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct Ignored {
    #[serde(flatten)]
    pub finding: Finding,
    pub reason: String,
}

/// One check's verdict: it passes when `new` is empty.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct Outcome {
    pub guard: u16,
    pub pass: bool,
    pub new: Vec<Finding>,
    pub warned: Vec<Finding>,
    pub known: Vec<Finding>,
    pub ignored: Vec<Ignored>,
    pub checked: Vec<String>,
    pub skipped: Vec<String>,
}

pub(super) fn doc(id: &str) -> &'static str {
    match id {
        "card/nested"
        | "chrome/over-pillified"
        | "copy/ai-slop"
        | "layout/hero-slop"
        | "nav/group-too-long"
        | "chips/too-many"
        | "chips/follow-up-many"
        | "nav/missing-icon"
        | "shell/side-chrome"
        | "lint/label-twice"
        | "lint/actions-many"
        | "guard/no-inline-waiver"
        | "render/fixed-escape" => "skill/blocks/rules/anti-patterns.md",
        "guard/state-fixtures"
        | "lint/empty-state"
        | "lint/text-wall"
        | "lint/title-long"
        | "lint/summary-long"
        | "lint/label-long"
        | "lint/label-empty"
        | "lint/primary-twice"
        | "lint/buttons-many"
        | "lint/placeholder"
        | "lint/format-mixed"
        | "lint/untitled" => "skill/blocks/rules/quality.md",
        "lint/depth"
        | "lint/nesting"
        | "lint/level-blocks"
        | "lint/overlay-stack"
        | "lint/menu-nested"
        | "lint/glance-heavy"
        | "lint/island-unsized"
        | "nav/depth" => "skill/blocks/rules/compose.md",
        _ if id.starts_with("contract/") => "skill/blocks/rules/refactor-contract.md",
        _ if id.starts_with("css/") => "skill/blocks/rules/anti-patterns.md",
        _ if id.starts_with("render/") => "skill/blocks/rules/quality.md",
        _ if id.starts_with("guard/") || id.starts_with("explore/") => "skill/blocks/rules/compose.md",
        _ => "skill/blocks/rules/components.md",
    }
}
