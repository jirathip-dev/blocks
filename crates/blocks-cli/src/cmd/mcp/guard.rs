use std::collections::BTreeMap;

use blocks_core::layout::{self, Contract};
use blocks_core::theme::{self, LookCode, PerMode, Scheme, Style};
use blocks_core::Built;
use blocks_guard::guard::contract::{self, ContractWaivers, Inventory, RelocatedItem, WaivedItem};
use blocks_guard::guard::{self, Finding, Rule, Severity};
use serde::Serialize;
use serde_json::{Map, Value};

use crate::common::files;
use crate::gen::skill as gen;

#[derive(Serialize)]
struct RuleSummary {
    id: &'static str,
    category: &'static str,
    severity: &'static str,
    since: u16,
    rationale: &'static str,
    fix: &'static str,
    skill_ref: String,
}

#[derive(Serialize)]
struct ListRulesOut {
    guard_version: u16,
    count: usize,
    rules: Vec<RuleSummary>,
}

#[derive(Serialize)]
struct RuleDetail {
    id: &'static str,
    category: &'static str,
    severity: &'static str,
    since: u16,
    rationale: &'static str,
    fix: &'static str,
    skill_ref: String,
    resource_uri: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    examples: Option<String>,
}

#[derive(Serialize)]
struct CheckFinding {
    rule: String,
    severity: &'static str,
    at: String,
    message: String,
    fix: String,
    skill_ref: String,
    resource_uri: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    fix_patch: Option<guard::FixPatch>,
}

#[derive(Serialize)]
struct LayoutErrorOut {
    line: usize,
    col: usize,
    why: String,
}

#[derive(Serialize)]
struct LayoutCheckOut {
    valid: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<LayoutErrorOut>,
}

#[derive(Serialize)]
struct LookCheckOut {
    valid: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    resolved: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<String>,
}

#[derive(Serialize)]
struct CheckScreenOut {
    pass: bool,
    guard_version: u16,
    errors: usize,
    warnings: usize,
    findings: Vec<CheckFinding>,
    #[serde(skip_serializing_if = "Option::is_none")]
    layout: Option<LayoutCheckOut>,
    #[serde(skip_serializing_if = "Option::is_none")]
    look: Option<LookCheckOut>,
}

#[derive(Serialize)]
struct PatternHit {
    title: String,
    kind: &'static str,
    path: String,
    resource_uri: String,
    score: usize,
    excerpt: String,
}

#[derive(Serialize)]
struct SearchPatternsOut {
    query: String,
    scope: String,
    count: usize,
    hits: Vec<PatternHit>,
}

pub(crate) fn list_rules(args: &Map<String, Value>) -> Result<Value, String> {
    let prefix = args
        .get("category")
        .or_else(|| args.get("prefix"))
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty());
    let severity = args
        .get("severity")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty());
    let rules: Vec<RuleSummary> = guard::RULES
        .iter()
        .copied()
        .filter(|r| {
            prefix.is_none_or(|p| rule_category(r.id).eq_ignore_ascii_case(p))
                && severity.is_none_or(|s| severity_str(r.severity).eq_ignore_ascii_case(s))
        })
        .map(rule_summary)
        .collect();
    serde_json::to_value(ListRulesOut {
        guard_version: guard::VERSION,
        count: rules.len(),
        rules,
    })
    .map_err(|e| e.to_string())
}

pub(crate) fn get_rule(args: &Map<String, Value>) -> Result<Value, String> {
    let id = args
        .get("id")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| "missing required argument `id`".to_owned())?;
    let Some(rule) = guard::rule(id) else {
        let hints: Vec<&str> = guard::RULES
            .iter()
            .copied()
            .map(|r| r.id)
            .filter(|rid| rid.contains(id))
            .take(5)
            .collect();
        if hints.is_empty() {
            return Err(format!("unknown rule `{id}`; call `list_rules` for valid rule IDs"));
        }
        return Err(format!("unknown rule `{id}`; did you mean: {}?", hints.join(", ")));
    };
    let examples = rule_example_section(rule.id);
    serde_json::to_value(RuleDetail {
        id: rule.id,
        category: rule_category(rule.id),
        severity: severity_str(rule.severity),
        since: rule.since,
        rationale: rule.what,
        fix: rule.fix,
        skill_ref: format!("skill/blocks/rules.md#{}", rule.id),
        resource_uri: "blocks://skill/rules.md",
        examples,
    })
    .map_err(|e| e.to_string())
}

pub(crate) fn check_screen(args: &Map<String, Value>) -> Result<Value, String> {
    let screen_val = parse_json_arg(args, "screen")?
        .ok_or_else(|| "missing required argument `screen` (Blocks Screen JSON)".to_owned())?;
    let app_kinds = string_list(args, "app_kinds");
    let handlers = args
        .get("handlers")
        .filter(|v| !v.is_null())
        .map(|_| string_list(args, "handlers"));
    let placeholders = string_list(args, "placeholders");
    let kind_refs: Vec<&str> = app_kinds.iter().map(String::as_str).collect();

    let built = Built::new(screen_val);
    let pretty = serde_json::to_string_pretty(built.value())
        .map(|s| s + "\n")
        .unwrap_or_default();
    let patches = guard::fix::suggest_screen_fixes("screen.json", &pretty, &kind_refs);
    let seen = guard::lint_for(&built, &kind_refs, handlers.as_deref(), &placeholders);
    let mut findings = Vec::with_capacity(seen.len());
    let mut errors = 0usize;
    let mut warnings = 0usize;
    for s in seen {
        let rule_id = s.rule.clone();
        let f = guard::finding(s, "screen.json").ok_or_else(|| format!("unknown rule `{rule_id}`"))?;
        if f.severity == Severity::Error {
            errors += 1;
        } else {
            warnings += 1;
        }
        let skill_ref = format!("skill/blocks/rules.md#{}", f.rule);
        let fix_patch = patches
            .iter()
            .find(|(r, at, _)| r == &f.rule && at == &f.at)
            .map(|(_, _, p)| p.clone());
        findings.push(CheckFinding {
            rule: f.rule,
            severity: severity_str(f.severity),
            at: f.at,
            message: f.message,
            fix: f.fix,
            skill_ref,
            resource_uri: "blocks://skill/rules.md",
            fix_patch,
        });
    }

    let layout = check_layout_arg(args)?;
    let look = check_look_arg(args)?;
    let layout_ok = layout.as_ref().is_none_or(|l| l.valid);
    let look_ok = look.as_ref().is_none_or(|l| l.valid);
    let pass = errors == 0 && layout_ok && look_ok;

    serde_json::to_value(CheckScreenOut {
        pass,
        guard_version: guard::VERSION,
        errors,
        warnings,
        findings,
        layout,
        look,
    })
    .map_err(|e| e.to_string())
}

const VALID_SCOPES: [&str; 5] = ["all", "rules", "examples", "kinds", "evals"];

pub(crate) fn search_patterns(args: &Map<String, Value>) -> Result<Value, String> {
    let query = args
        .get("query")
        .and_then(Value::as_str)
        .map(str::trim)
        .ok_or_else(|| "missing required argument `query`".to_owned())?;
    let scope = args
        .get("scope")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("all");
    if !VALID_SCOPES.contains(&scope) {
        return Err(format!(
            "unknown scope `{scope}`; expected one of: {}",
            VALID_SCOPES.join(", ")
        ));
    }
    let limit = args
        .get("limit")
        .and_then(Value::as_u64)
        .and_then(|n| usize::try_from(n).ok())
        .unwrap_or(10)
        .clamp(1, 50);

    let terms: Vec<String> = query
        .split_whitespace()
        .map(str::to_ascii_lowercase)
        .filter(|t| !t.is_empty() && t != "*")
        .collect();
    let phrase = query.to_ascii_lowercase();
    let entries = collect_entries(scope);
    let mut hits = Vec::new();
    for entry in entries {
        let rank = score_entry(&entry, &terms, &phrase);
        if rank == 0 && !terms.is_empty() {
            continue;
        }
        let excerpt = build_excerpt(&entry.body, &terms);
        hits.push(PatternHit {
            title: entry.title,
            kind: entry.kind,
            path: entry.path,
            resource_uri: entry.resource_uri,
            score: if terms.is_empty() { 1 } else { rank },
            excerpt,
        });
    }
    hits.sort_by(|a, b| b.score.cmp(&a.score).then_with(|| a.path.cmp(&b.path)));
    hits.truncate(limit);

    serde_json::to_value(SearchPatternsOut {
        query: query.to_owned(),
        scope: scope.to_owned(),
        count: hits.len(),
        hits,
    })
    .map_err(|e| e.to_string())
}

struct Entry {
    title: String,
    kind: &'static str,
    path: String,
    resource_uri: String,
    body: String,
}

fn skill_entry(kind: &'static str, path: &str, text: &str) -> Entry {
    Entry {
        title: path.to_owned(),
        kind,
        path: format!("skill/blocks/{path}"),
        resource_uri: format!("blocks://skill/{path}"),
        body: text.to_owned(),
    }
}

fn collect_entries(scope: &str) -> Vec<Entry> {
    let mut entries = Vec::new();
    let include_rules = matches!(scope, "all" | "rules");
    let include_examples = matches!(scope, "all" | "examples");
    let include_kinds = matches!(scope, "all" | "kinds");
    let include_evals = matches!(scope, "all" | "evals");

    if include_rules {
        collect_rule_entries(&mut entries);
    }
    for (path, text) in gen::PATHS.iter().zip(gen::TEXTS) {
        if path.starts_with("examples/") && include_examples {
            entries.push(skill_entry("example", path, text));
        } else if path.starts_with("kinds/") && include_kinds {
            entries.push(skill_entry("kind", path, text));
        } else if path.starts_with("evals/") && include_evals {
            entries.push(skill_entry("eval", path, text));
        }
    }
    entries
}

fn collect_rule_entries(entries: &mut Vec<Entry>) {
    for r in guard::RULES {
        let example = rule_example_section(r.id);
        let kind = if example.is_some() { "anti-pattern" } else { "rule" };
        let mut body = format!(
            "{} ({})\nfires on: {}\nfix: {}",
            r.id,
            severity_str(r.severity),
            r.what,
            r.fix
        );
        if let Some(ex) = example {
            body.push_str("\n\n");
            body.push_str(&ex);
        }
        entries.push(Entry {
            title: r.id.to_owned(),
            kind,
            path: format!("skill/blocks/rules.md#{}", r.id),
            resource_uri: "blocks://skill/rules.md".to_owned(),
            body,
        });
    }
}

fn score_entry(entry: &Entry, terms: &[String], phrase: &str) -> usize {
    if terms.is_empty() {
        return 1;
    }
    let title_lc = entry.title.to_ascii_lowercase();
    let body_lc = entry.body.to_ascii_lowercase();
    let mut score = 0usize;
    let mut matched_terms = 0usize;
    for term in terms {
        let title_hits = title_lc.matches(term.as_str()).count();
        let body_hits = body_lc.matches(term.as_str()).count();
        if title_hits > 0 || body_hits > 0 {
            matched_terms += 1;
            score += title_hits * 10 + body_hits.min(10);
        }
    }
    if matched_terms == terms.len() && terms.len() > 1 {
        score += 15;
    }
    if !phrase.is_empty() && (title_lc.contains(phrase) || body_lc.contains(phrase)) {
        score += 12;
    }
    score
}

fn build_excerpt(body: &str, terms: &[String]) -> String {
    let lines: Vec<&str> = body.lines().collect();
    let hit_line = terms
        .iter()
        .find_map(|term| {
            lines
                .iter()
                .position(|l| l.to_ascii_lowercase().contains(term.as_str()))
        })
        .unwrap_or(0);
    let start = hit_line.saturating_sub(2);
    let end = (start + 12).min(lines.len());
    let snippet: String = lines.get(start..end).unwrap_or_default().join("\n");
    truncate_chars(&snippet, 480)
}

fn truncate_chars(s: &str, max_chars: usize) -> String {
    if s.chars().count() <= max_chars {
        return s.to_owned();
    }
    let mut out: String = s.chars().take(max_chars).collect();
    out.push_str("...");
    out
}

fn rule_summary(r: &'static Rule) -> RuleSummary {
    RuleSummary {
        id: r.id,
        category: rule_category(r.id),
        severity: severity_str(r.severity),
        since: r.since,
        rationale: r.what,
        fix: r.fix,
        skill_ref: format!("skill/blocks/rules.md#{}", r.id),
    }
}

fn rule_category(id: &'static str) -> &'static str {
    id.split('/').next().filter(|s| !s.is_empty()).unwrap_or("other")
}

fn severity_str(s: Severity) -> &'static str {
    match s {
        Severity::Error => "error",
        Severity::Warn => "warn",
    }
}

fn rule_example_section(id: &str) -> Option<String> {
    let (_, rules_md) = gen::PATHS.iter().zip(gen::TEXTS).find(|(p, _)| **p == "rules.md")?;
    let heading = format!("\n### `{id}`\n");
    let (_, after) = rules_md.split_once(&heading)?;
    let before_next = after.split_once("\n### `").map_or(after, |(before, _)| before);
    let section = before_next
        .split_once("\nNo pair:")
        .map_or(before_next, |(before, _)| before);
    let trimmed = section.trim();
    (!trimmed.is_empty()).then(|| trimmed.to_owned())
}

fn parse_json_arg(args: &Map<String, Value>, key: &str) -> Result<Option<Value>, String> {
    match args.get(key) {
        None | Some(Value::Null) => Ok(None),
        Some(Value::String(s)) => serde_json::from_str(s)
            .map(Some)
            .map_err(|e| format!("`{key}` is not valid JSON: {e}")),
        Some(v) => Ok(Some(v.clone())),
    }
}

fn string_list(args: &Map<String, Value>, key: &str) -> Vec<String> {
    args.get(key)
        .and_then(Value::as_array)
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
        .map(str::to_owned)
        .collect()
}

fn check_layout_arg(args: &Map<String, Value>) -> Result<Option<LayoutCheckOut>, String> {
    let text = match args.get("layout") {
        None | Some(Value::Null) => return Ok(None),
        Some(Value::String(s)) => s.clone(),
        Some(v) => serde_json::to_string_pretty(v).map_err(|e| e.to_string())?,
    };
    let contract = Contract {
        components: &[],
        locked: &[],
    };
    match layout::check(&text, &contract) {
        Ok(_) => Ok(Some(LayoutCheckOut {
            valid: true,
            error: None,
        })),
        Err(broken) => Ok(Some(LayoutCheckOut {
            valid: false,
            error: Some(LayoutErrorOut {
                line: broken.line,
                col: broken.col,
                why: broken.why,
            }),
        })),
    }
}

fn check_look_arg(args: &Map<String, Value>) -> Result<Option<LookCheckOut>, String> {
    let Some(raw) = args.get("look").filter(|v| !v.is_null()) else {
        return Ok(None);
    };
    if let Some(s) = raw.as_str() {
        let trimmed = s.trim();
        if trimmed.is_empty() {
            return Ok(None);
        }
        let looks: BTreeMap<String, Value> =
            serde_json::from_str(gen::LOOKS).map_err(|e| format!("embedded looks: {e}"))?;
        if looks.contains_key(trimmed) {
            return Ok(Some(LookCheckOut {
                valid: true,
                resolved: Some(format!("curated:{trimmed}")),
                error: None,
            }));
        }
        if let Ok(code) = trimmed.parse::<LookCode>() {
            return Ok(Some(LookCheckOut {
                valid: true,
                resolved: Some(format!("code:{code}")),
                error: None,
            }));
        }
        if let Ok(val) = serde_json::from_str::<Value>(trimmed) {
            return Ok(Some(validate_look_value(&val)));
        }
        return Ok(Some(LookCheckOut {
            valid: false,
            resolved: None,
            error: Some(format!(
                "unknown look `{trimmed}`; pass a curated look name, a LookCode, or a Style/Look JSON object"
            )),
        }));
    }
    Ok(Some(validate_look_value(raw)))
}

fn validate_look_value(val: &Value) -> LookCheckOut {
    if let Some(style_val) = val.get("style") {
        let style: Style = match serde_json::from_value(style_val.clone()) {
            Ok(s) => s,
            Err(e) => {
                return LookCheckOut {
                    valid: false,
                    resolved: None,
                    error: Some(format!("invalid style: {e}")),
                };
            }
        };
        if let Err(err) = val.get("schemes").map_or(Ok(()), |s| check_schemes(s, style.fills)) {
            return LookCheckOut {
                valid: false,
                resolved: None,
                error: Some(err),
            };
        }
        return LookCheckOut {
            valid: true,
            resolved: Some("inline-look".to_owned()),
            error: None,
        };
    }
    match serde_json::from_value::<Style>(val.clone()) {
        Ok(_) => LookCheckOut {
            valid: true,
            resolved: Some("inline-style".to_owned()),
            error: None,
        },
        Err(e) => LookCheckOut {
            valid: false,
            resolved: None,
            error: Some(format!("invalid style: {e}")),
        },
    }
}

#[derive(Serialize)]
struct CheckContractOut {
    pass: bool,
    guard_version: u16,
    errors: usize,
    warnings: usize,
    preserved: usize,
    relocated: Vec<RelocatedItem>,
    waived: Vec<WaivedItem>,
    findings: Vec<CheckFinding>,
}

pub(crate) fn inventory_screen(args: &Map<String, Value>) -> Result<Value, String> {
    let raw = parse_json_arg(args, "screen")?.ok_or_else(|| "missing required argument `screen`".to_owned())?;
    let source = args
        .get("source")
        .and_then(Value::as_str)
        .filter(|s| !s.trim().is_empty())
        .unwrap_or("screen.json");
    let screens: Vec<Built> = split_screens(raw)?.into_iter().map(Built::new).collect();
    let pairs: Vec<(&str, &Built)> = screens.iter().map(|b| (source, b)).collect();
    let inv = contract::extract_many(&pairs);
    serde_json::to_value(inv).map_err(|e| e.to_string())
}

pub(crate) fn check_contract(args: &Map<String, Value>) -> Result<Value, String> {
    let before_val = parse_json_arg(args, "before")?.ok_or_else(|| "missing required argument `before`".to_owned())?;
    let mut before: Inventory =
        serde_json::from_value(before_val).map_err(|e| format!("invalid `before` inventory: {e}"))?;
    before.canonicalize();

    let raw_screen_text = args.get("screen").and_then(Value::as_str);
    let screen_val = match parse_json_arg(args, "screen") {
        Ok(Some(v)) => v,
        Ok(None) => return Err("missing required argument `screen`".to_owned()),
        Err(_) if raw_screen_text.is_some_and(files::has_comment_waiver) => {
            return comment_waiver_contract_out();
        }
        Err(e) => return Err(e),
    };
    let screens: Vec<Built> = split_screens(screen_val)?.into_iter().map(Built::new).collect();
    let waivers = match parse_json_arg(args, "waivers")? {
        Some(v) => serde_json::from_value::<ContractWaivers>(v).map_err(|e| format!("invalid `waivers`: {e}"))?,
        None => ContractWaivers::default(),
    };

    let pairs: Vec<(&str, &Built)> = screens.iter().map(|b| ("screen.json", b)).collect();
    let after = contract::extract_many(&pairs);
    let mut report = contract::check(&before, &after, &waivers, "screen.json");
    for built in &screens {
        report.findings.extend(contract::inline_waivers(built, "screen.json"));
    }
    let (findings, errors, warnings) = format_findings(report.findings);
    serde_json::to_value(CheckContractOut {
        pass: errors == 0,
        guard_version: guard::VERSION,
        errors,
        warnings,
        preserved: report.preserved,
        relocated: report.relocated,
        waived: report.waived,
        findings,
    })
    .map_err(|e| e.to_string())
}

fn comment_waiver_contract_out() -> Result<Value, String> {
    let seen = guard::Seen {
        rule: "guard/no-inline-waiver".to_owned(),
        at: "screen.json".to_owned(),
        detail: "inline waiver comment in `screen.json`".to_owned(),
        ..guard::Seen::default()
    };
    let raw: Vec<Finding> = guard::finding(seen, "screen.json").into_iter().collect();
    let (findings, errors, warnings) = format_findings(raw);
    serde_json::to_value(CheckContractOut {
        pass: false,
        guard_version: guard::VERSION,
        errors,
        warnings,
        preserved: 0,
        relocated: vec![],
        waived: vec![],
        findings,
    })
    .map_err(|e| e.to_string())
}

fn is_screen_root(val: &Value) -> bool {
    matches!(
        val.as_object().and_then(|o| o.get("type")).and_then(Value::as_str),
        Some("screen" | "modal" | "sheet")
    )
}

fn split_screens(raw: Value) -> Result<Vec<Value>, String> {
    match raw {
        Value::Array(items) if !items.is_empty() => {
            if items.iter().all(is_screen_root) {
                Ok(items)
            } else {
                Err("each entry in `screen` array must be a `screen`, `modal`, or `sheet` JSON object".to_owned())
            }
        }
        Value::Array(_) => Err("`screen` array must not be empty".to_owned()),
        Value::Object(_) if is_screen_root(&raw) => Ok(vec![raw]),
        _ => Err("`screen` must be a `screen`, `modal`, or `sheet` JSON object or non-empty array of them".to_owned()),
    }
}

fn format_findings(items: Vec<Finding>) -> (Vec<CheckFinding>, usize, usize) {
    let mut out = Vec::with_capacity(items.len());
    let mut errors = 0usize;
    let mut warnings = 0usize;
    for f in items {
        if f.severity == Severity::Error {
            errors += 1;
        } else {
            warnings += 1;
        }
        let skill_ref = f.doc.unwrap_or_else(|| format!("skill/blocks/rules.md#{}", f.rule));
        out.push(CheckFinding {
            rule: f.rule,
            severity: severity_str(f.severity),
            at: f.at,
            message: f.message,
            fix: f.fix,
            skill_ref,
            resource_uri: "blocks://skill/rules.md",
            fix_patch: f.fix_patch,
        });
    }
    (out, errors, warnings)
}

fn check_schemes(val: &Value, fills: theme::Fills) -> Result<(), String> {
    let schemes: PerMode<Scheme> = serde_json::from_value(val.clone()).map_err(|e| format!("invalid schemes: {e}"))?;
    let mut misses = Vec::new();
    for (mode, scheme) in [("light", &schemes.light), ("dark", &schemes.dark)] {
        for miss in theme::gate(scheme, fills) {
            misses.push(format!("{mode}: {} is {:.2}, under {}", miss.what, miss.got, miss.min));
        }
    }
    if misses.is_empty() {
        Ok(())
    } else {
        Err(format!("contrast gate failed: {}", misses.join("; ")))
    }
}
