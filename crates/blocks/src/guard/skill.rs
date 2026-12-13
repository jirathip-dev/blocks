use std::collections::BTreeSet;

use crate::guard::Seen;
use crate::{theme, Block, Field};

/// Retired kind aliases omitted from `SKILL.md` and `rules/components.md`.
pub const RETIRED_KINDS: &[&str] = &["sheet", "chips", "boxplot", "heat", "plot", "prose", "sidebar"];

const RULE_ID: &str = "skill/stale";
const COMPONENTS_FILE: &str = "skill/blocks/rules/components.md";
const SKILL_FILE: &str = "skill/blocks/SKILL.md";

/// Returns every `skill/stale` finding across `components.md`, `SKILL.md`, and the `rules/` file names.
#[must_use]
pub fn check_stale(components_md: &str, skill_md: &str, rule_files: &[&str]) -> Vec<Seen> {
    let kinds: Vec<&str> = Block::KINDS
        .iter()
        .copied()
        .filter(|k| !RETIRED_KINDS.contains(k))
        .collect();
    let axes: Vec<&str> = theme::AXES.iter().map(|a| a.name).collect();
    check_stale_for(components_md, skill_md, rule_files, &kinds, Field::TYPES, &axes)
}

/// Checks `components.md` and `SKILL.md` against explicit core kind, field kind, and theme axis lists.
#[must_use]
pub fn check_stale_for(
    components_md: &str,
    skill_md: &str,
    rule_files: &[&str],
    kinds: &[&str],
    fields: &[&str],
    axes: &[&str],
) -> Vec<Seen> {
    let mut out = vec![];
    check_section(components_md, "## Core kinds", "core kind", kinds, &mut out);
    check_section(components_md, "## Field types", "field kind", fields, &mut out);
    check_section(components_md, "## Theme axes", "theme axis", axes, &mut out);
    check_index(skill_md, rule_files, &mut out);
    out
}

fn check_section(md: &str, heading: &str, label: &str, expected: &[&str], out: &mut Vec<Seen>) {
    let documented = section_keys(md, heading);
    for &name in expected {
        if !documented.contains(name) {
            out.push(Seen {
                rule: RULE_ID.into(),
                at: format!("{label}:{name}"),
                detail: format!("undocumented {label} `{name}`"),
                file: Some(COMPONENTS_FILE.into()),
                ..Seen::default()
            });
        }
    }
}

fn section_keys<'a>(md: &'a str, heading: &str) -> BTreeSet<&'a str> {
    let mut keys = BTreeSet::new();
    let mut in_section = false;
    for line in md.lines() {
        let trimmed = line.trim();
        if trimmed == heading {
            in_section = true;
            continue;
        }
        if in_section && trimmed.starts_with("## ") {
            break;
        }
        if in_section {
            keys.extend(first_cell_code(trimmed));
        }
    }
    keys
}

fn first_cell_code(line: &str) -> Option<&str> {
    let rest = line.strip_prefix('|')?;
    let cell = rest.split('|').next()?.trim();
    let cell = cell.strip_prefix('[').unwrap_or(cell);
    cell.strip_prefix('`')?.split('`').next().filter(|s| !s.is_empty())
}

fn check_index(skill_md: &str, rule_files: &[&str], out: &mut Vec<Seen>) {
    let mut present = BTreeSet::new();
    for &file in rule_files {
        present.insert(file);
        let needle = format!("(rules/{file})");
        if !skill_md.contains(&needle) {
            out.push(Seen {
                rule: RULE_ID.into(),
                at: format!("rules/{file}"),
                detail: format!("rule file `rules/{file}` is not indexed in SKILL.md"),
                file: Some(SKILL_FILE.into()),
                ..Seen::default()
            });
        }
    }
    for linked in linked_rules(skill_md) {
        if !present.contains(linked) {
            out.push(Seen {
                rule: RULE_ID.into(),
                at: format!("rules/{linked}"),
                detail: format!("SKILL.md links missing rule file `rules/{linked}`"),
                file: Some(SKILL_FILE.into()),
                ..Seen::default()
            });
        }
    }
}

fn linked_rules(skill_md: &str) -> BTreeSet<&str> {
    let mut out = BTreeSet::new();
    let mut rest = skill_md;
    while let Some((_, tail)) = rest.split_once("(rules/") {
        let Some((file, after)) = tail.split_once(')') else {
            break;
        };
        if !file.is_empty() {
            out.insert(file);
        }
        rest = after;
    }
    out
}
