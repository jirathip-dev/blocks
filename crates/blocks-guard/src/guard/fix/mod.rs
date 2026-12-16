mod css;
mod diff;
mod json_span;
mod screen;

use std::collections::BTreeMap;

use crate::guard::{Baseline, FixPatch, Ignore};
use blocks_core::theme::{PerMode, Scheme};

pub use diff::{deletion_diff, unified_diff};

/// One applied or planned fix step for concise summary reporting.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct FixRecord {
    pub rule: String,
    pub file: String,
    pub at: String,
    pub before: String,
    pub after: String,
    pub line: Option<u32>,
}

/// The complete deterministic before-and-after result for one file; `after` is `None` when an empty baseline or ignore file is removed.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct FileFix {
    pub file: String,
    pub before: String,
    pub after: Option<String>,
    pub diff: String,
    pub records: Vec<FixRecord>,
}

/// Computes all safe deterministic auto-fixes for a screen JSON file, skipping any `(rule, at)` patterns in `waived`.
#[must_use]
pub fn fix_screen(file: &str, text: &str, app: &[&str], waived: &[(String, String)]) -> Option<FileFix> {
    screen::fix_screen_text(file, text, app, waived)
}

/// Computes per-finding structured `FixPatch` suggestions `(rule, at, patch)` for a screen JSON file.
#[must_use]
pub fn suggest_screen_fixes(file: &str, text: &str, app: &[&str]) -> Vec<(String, String, FixPatch)> {
    screen::suggest_screen_patches(file, text, app)
}

/// Replaces hardcoded hex colors in an adopter CSS or HTML `<style>` asset with matching Blocks theme CSS variables.
#[must_use]
pub fn fix_css(file: &str, text: &str, schemes: &PerMode<Scheme>) -> Option<FileFix> {
    css::fix_css_asset(file, text, schemes)
}

/// Computes per-finding structured `FixPatch` suggestions `(property, line, raw_hex, patch)` for a CSS or HTML `<style>` asset.
#[must_use]
pub fn suggest_css_fixes(file: &str, text: &str, schemes: &PerMode<Scheme>) -> Vec<(String, u32, String, FixPatch)> {
    css::suggest_css_patches(file, text, schemes)
}

/// Pins `"theme": "default"` in `.blocks/guard.json` when no `"theme"` field is set.
#[must_use]
pub fn fix_theme_unpinned(file: &str, text: &str) -> Option<FileFix> {
    let val: serde_json::Value = serde_json::from_str(text).ok()?;
    let obj = val.as_object()?;
    if obj.contains_key("theme") {
        return None;
    }
    let root = json_span::parse(text)?;
    let edit = json_span::insert_field(text, &root, None, "theme", "\"default\"")?;
    let line = json_span::line_of(text, edit.start);
    let after = json_span::apply_edits(text, &[edit])?;
    if after == text || serde_json::from_str::<serde_json::Value>(&after).is_err() {
        return None;
    }
    let diff = unified_diff(file, text, &after);
    Some(FileFix {
        file: file.to_owned(),
        before: text.to_owned(),
        after: Some(after),
        diff,
        records: vec![FixRecord {
            rule: "theme/unpinned".to_owned(),
            file: file.to_owned(),
            at: "theme".to_owned(),
            before: "(unpinned)".to_owned(),
            after: "\"theme\": \"default\"".to_owned(),
            line: Some(line),
        }],
    })
}

/// Builds a structured `FixPatch` for `theme/unpinned` on `.blocks/guard.json`.
#[must_use]
pub fn suggest_theme_unpinned(file: &str, text: &str) -> Option<FixPatch> {
    let fixed = fix_theme_unpinned(file, text)?;
    let line = fixed.records.first().and_then(|r| r.line);
    Some(FixPatch {
        file: file.to_owned(),
        summary: "pin `\"theme\": \"default\"` in guard config".to_owned(),
        before: "(unpinned)".to_owned(),
        after: "\"theme\": \"default\"".to_owned(),
        line,
        pointer: Some("/theme".to_owned()),
        diff: Some(fixed.diff),
    })
}

fn prune_entries<T: Clone>(
    items: &[T],
    targets: &[(String, String)],
    rule_id: &str,
    file: &str,
    key_of: impl Fn(&T) -> (&str, &str),
) -> (Vec<T>, Vec<FixRecord>) {
    let mut budget: BTreeMap<(&str, &str), usize> = BTreeMap::new();
    for (r, at) in targets {
        *budget.entry((r.as_str(), at.as_str())).or_default() += 1;
    }
    let mut drop_flags = vec![false; items.len()];
    for (idx, item) in items.iter().enumerate().rev() {
        let key = key_of(item);
        if let Some(count) = budget.get_mut(&key).filter(|c| **c > 0) {
            *count -= 1;
            if let Some(slot) = drop_flags.get_mut(idx) {
                *slot = true;
            }
        }
    }
    let mut kept = Vec::with_capacity(items.len());
    let mut records = vec![];
    for (item, dropped) in items.iter().zip(drop_flags) {
        if dropped {
            let (r, at) = key_of(item);
            records.push(FixRecord {
                rule: rule_id.to_owned(),
                file: file.to_owned(),
                at: at.to_owned(),
                before: format!("{r} @ {at}"),
                after: "(pruned)".to_owned(),
                line: None,
            });
        } else {
            kept.push(item.clone());
        }
    }
    (kept, records)
}

fn finish_pruned_file<T: serde::Serialize>(
    file: &str,
    before_text: &str,
    empty: bool,
    next: &T,
    records: Vec<FixRecord>,
) -> Option<FileFix> {
    if records.is_empty() {
        return None;
    }
    if empty {
        return Some(FileFix {
            file: file.to_owned(),
            before: before_text.to_owned(),
            after: None,
            diff: deletion_diff(file, before_text),
            records,
        });
    }
    let after = serde_json::to_string_pretty(next).ok().map(|s| s + "\n")?;
    let diff = unified_diff(file, before_text, &after);
    Some(FileFix {
        file: file.to_owned(),
        before: before_text.to_owned(),
        after: Some(after),
        diff,
        records,
    })
}

/// Prunes stale `(rule, at)` entries from a baseline; returns `after: None` when the baseline becomes empty and should be deleted.
#[must_use]
pub fn fix_baseline_stale(
    file: &str,
    before_text: &str,
    baseline: &Baseline,
    stale: &[(String, String)],
) -> Option<FileFix> {
    if stale.is_empty() {
        return None;
    }
    let (known, records) = prune_entries(&baseline.known, stale, "guard/baseline-stale", file, |k| {
        (k.rule.as_str(), k.at.as_str())
    });
    let next = Baseline {
        guard: baseline.guard,
        known,
        hatches: baseline.hatches.clone(),
    };
    let empty = next.known.is_empty() && next.hatches.is_empty();
    finish_pruned_file(file, before_text, empty, &next, records)
}

/// Builds a structured `FixPatch` for one `guard/baseline-stale` entry.
#[must_use]
pub fn suggest_baseline_stale(
    file: &str,
    before_text: &str,
    baseline: &Baseline,
    stale_rule: &str,
    stale_at: &str,
) -> Option<FixPatch> {
    let fixed = fix_baseline_stale(
        file,
        before_text,
        baseline,
        &[(stale_rule.to_owned(), stale_at.to_owned())],
    )?;
    Some(FixPatch {
        file: file.to_owned(),
        summary: format!("prune stale baseline entry `{stale_rule}` at `{stale_at}`"),
        before: format!("{stale_rule} @ {stale_at}"),
        after: if fixed.after.is_none() {
            "(remove empty baseline file)".to_owned()
        } else {
            "(pruned)".to_owned()
        },
        line: None,
        pointer: Some("/known".to_owned()),
        diff: Some(fixed.diff),
    })
}

/// Prunes unused `(rule, at)` entries from an ignore list; returns `after: None` when the list becomes empty and should be deleted.
#[must_use]
pub fn fix_unused_ignore(
    file: &str,
    before_text: &str,
    ignores: &[Ignore],
    unused: &[(String, String)],
) -> Option<FileFix> {
    if unused.is_empty() {
        return None;
    }
    let (next, records) = prune_entries(ignores, unused, "guard/unused-ignore", file, |ig| {
        (ig.rule.as_str(), ig.at.as_str())
    });
    finish_pruned_file(file, before_text, next.is_empty(), &next, records)
}

/// Builds a structured `FixPatch` for one `guard/unused-ignore` entry.
#[must_use]
pub fn suggest_unused_ignore(
    file: &str,
    before_text: &str,
    ignores: &[Ignore],
    unused_rule: &str,
    unused_at: &str,
) -> Option<FixPatch> {
    let fixed = fix_unused_ignore(
        file,
        before_text,
        ignores,
        &[(unused_rule.to_owned(), unused_at.to_owned())],
    )?;
    Some(FixPatch {
        file: file.to_owned(),
        summary: format!("prune unused ignore entry `{unused_rule}` at `{unused_at}`"),
        before: format!("{unused_rule} @ {unused_at}"),
        after: if fixed.after.is_none() {
            "(remove empty ignore file)".to_owned()
        } else {
            "(pruned)".to_owned()
        },
        line: None,
        pointer: Some("/".to_owned()),
        diff: Some(fixed.diff),
    })
}
