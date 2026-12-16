use std::collections::BTreeSet;

use crate::guard::Seen;
use blocks_core::{theme, Block, Field};

/// Retired kind aliases omitted from `SKILL.md` and `rules/components.md`.
pub const RETIRED_KINDS: &[&str] = &["sheet", "chips", "boxplot", "heat", "plot", "prose", "sidebar"];

const RULE_ID: &str = "skill/stale";
const COMPONENTS_FILE: &str = "skill/blocks/rules/components.md";

/// Returns every `skill/stale` finding in `components.md`.
#[must_use]
pub fn check_stale(components_md: &str) -> Vec<Seen> {
    let kinds: Vec<&str> = Block::KINDS
        .iter()
        .copied()
        .filter(|k| !RETIRED_KINDS.contains(k))
        .collect();
    let axes: Vec<&str> = theme::AXES.iter().map(|a| a.name).collect();
    check_stale_for(components_md, &kinds, Field::TYPES, &axes)
}

/// Checks `components.md` against explicit core kind, field kind, and theme axis lists.
#[must_use]
pub fn check_stale_for(components_md: &str, kinds: &[&str], fields: &[&str], axes: &[&str]) -> Vec<Seen> {
    let mut out = vec![];
    check_section(components_md, "## Core kinds", "core kind", kinds, &mut out);
    check_section(components_md, "## Field types", "field kind", fields, &mut out);
    check_section(components_md, "## Theme axes", "theme axis", axes, &mut out);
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
