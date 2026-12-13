use blocks::guard::lint;
use blocks::guard::skill::{check_stale, check_stale_for};
use blocks::{Block, Built, Tone};
use serde_json::Value;

use crate::repo::root;

fn skill_inputs() -> (String, String, Vec<String>) {
    let dir = root().join("skill/blocks");
    let skill_md = std::fs::read_to_string(dir.join("SKILL.md")).unwrap();
    let components_md = std::fs::read_to_string(dir.join("rules/components.md")).unwrap();
    let mut rules: Vec<String> = std::fs::read_dir(dir.join("rules"))
        .unwrap()
        .map(|e| e.unwrap().path())
        .filter(|p| p.extension().is_some_and(|x| x == "md"))
        .map(|p| p.file_name().unwrap().to_string_lossy().into_owned())
        .collect();
    rules.sort();
    (components_md, skill_md, rules)
}

fn json_fences(markdown: &str, only_after_do: bool) -> Vec<String> {
    let mut out = Vec::new();
    let mut in_do = !only_after_do;
    let mut in_json = false;
    let mut buf = String::new();
    for line in markdown.lines() {
        let trimmed = line.trim();
        if !in_json {
            if only_after_do {
                if trimmed.starts_with("**DO**") {
                    in_do = true;
                } else if trimmed.starts_with("**DON'T**") || trimmed.starts_with("## ") || trimmed == "---" {
                    in_do = false;
                }
            }
            if in_do && trimmed == "```json" {
                in_json = true;
                buf.clear();
            }
        } else if trimmed == "```" {
            out.push(std::mem::take(&mut buf));
            in_json = false;
        } else {
            buf.push_str(line);
            buf.push('\n');
        }
    }
    assert!(!in_json, "unclosed json code fence");
    out
}

fn find_dropped_key(orig: &Value, round: &Value, path: &str) -> Option<String> {
    match (orig, round) {
        (Value::Object(a), Value::Object(b)) => {
            for (k, v) in a {
                let next = format!("{path}.{k}");
                let Some(rv) = b.get(k) else {
                    return Some(next);
                };
                if let Some(miss) = find_dropped_key(v, rv, &next) {
                    return Some(miss);
                }
            }
            None
        }
        (Value::Array(a), Value::Array(b)) => {
            if a.len() != b.len() {
                return Some(format!("{path} (len {} != {})", a.len(), b.len()));
            }
            for (i, (av, bv)) in a.iter().zip(b.iter()).enumerate() {
                let next = format!("{path}[{i}]");
                if let Some(miss) = find_dropped_key(av, bv, &next) {
                    return Some(miss);
                }
            }
            None
        }
        _ => None,
    }
}

fn find_unknown_tone(v: &Value, path: &str) -> Option<String> {
    match v {
        Value::Object(map) => {
            if let Some(Value::String(s)) = map.get("tone") {
                let parsed: Tone = serde_json::from_value(Value::String(s.clone())).unwrap();
                if matches!(parsed, Tone::Other(_)) {
                    return Some(format!("{path}.tone={s:?}"));
                }
            }
            for (k, child) in map {
                if let Some(bad) = find_unknown_tone(child, &format!("{path}.{k}")) {
                    return Some(bad);
                }
            }
            None
        }
        Value::Array(items) => items
            .iter()
            .enumerate()
            .find_map(|(i, child)| find_unknown_tone(child, &format!("{path}[{i}]"))),
        _ => None,
    }
}

fn assert_valid_example(source: &str, index: usize, raw: &str, require_screen: bool) {
    let val: Value = serde_json::from_str(raw).unwrap_or_else(|e| panic!("{source} #{index} invalid JSON: {e}"));
    let is_screen = val.get("type").and_then(Value::as_str) == Some("screen");
    if require_screen {
        assert!(is_screen, "{source} #{index} must be a screen block");
    }
    let to_lint = if is_screen {
        val.clone()
    } else {
        serde_json::json!({
            "type": "screen",
            "id": "doc-example",
            "title": "Example",
            "blocks": [val.clone()],
        })
    };
    let seen = lint(&Built::new(to_lint), &[]);
    assert!(seen.is_empty(), "{source} #{index} failed guard::lint: {seen:?}");
    let block: Block = serde_json::from_value(val.clone())
        .unwrap_or_else(|e| panic!("{source} #{index} failed Block deserialize: {e}"));
    let round = serde_json::to_value(&block).unwrap();
    assert_eq!(
        find_dropped_key(&val, &round, "$"),
        None,
        "{source} #{index} contains unknown wire field dropped on round-trip"
    );
    assert_eq!(
        find_unknown_tone(&val, "$"),
        None,
        "{source} #{index} contains unknown Tone value"
    );
}

#[test]
fn generated_skill_docs_cover_every_kind_field_axis_and_rule_index() {
    let (components_md, skill_md, rules) = skill_inputs();
    let refs: Vec<&str> = rules.iter().map(String::as_str).collect();
    assert_eq!(check_stale(&components_md, &skill_md, &refs), []);
    for expected in [
        "anti-patterns.md",
        "components.md",
        "compose.md",
        "delivery-gate.md",
        "dense-screens.md",
        "design-read.md",
        "quality.md",
        "steering.md",
    ] {
        assert!(rules.iter().any(|r| r == expected), "missing rule file {expected}");
    }
    assert!(root().join("skill/blocks/templates/design.md").is_file());
    assert!(skill_md.contains("(templates/design.md)"));
    assert!(skill_md.contains("blocks check --hook") && skill_md.contains("PostToolUse"));
}

#[test]
fn generated_steering_design_read_and_delivery_gate_cover_required_contracts() {
    let dir = root().join("skill/blocks");
    let steering = std::fs::read_to_string(dir.join("rules/steering.md")).unwrap();
    for verb in [
        "`distill`",
        "`bolder`",
        "`quieter`",
        "`layout`",
        "`polish`",
        "`harden`",
        "`critique`",
        "`adapt`",
        "`clarify`",
        "`animate`",
    ] {
        assert!(steering.contains(verb), "steering.md missing verb {verb}");
    }
    for mode in ["Operate", "Read", "Persuade", "Experience"] {
        assert!(steering.contains(mode), "steering.md missing surface mode {mode}");
    }
    for preset in ["Clean", "Slate", "Editorial", "Air", "Compact", "Terminal"] {
        assert!(steering.contains(preset), "steering.md missing preset {preset}");
    }

    let design_read = std::fs::read_to_string(dir.join("rules/design-read.md")).unwrap();
    for token in ["ENERGY", "RHYTHM", "MOTION", "Purpose Gate", "Placebo Control"] {
        assert!(design_read.contains(token), "design-read.md missing {token}");
    }

    let delivery = std::fs::read_to_string(dir.join("rules/delivery-gate.md")).unwrap();
    for token in [
        "blocks check --render",
        "1440",
        "390",
        "empty",
        "loading",
        "error",
        "long",
        "blocks check --hook",
        "PostToolUse",
    ] {
        assert!(delivery.contains(token), "delivery-gate.md missing {token}");
    }

    let template = std::fs::read_to_string(dir.join("templates/design.md")).unwrap();
    for token in [
        "Design Read",
        "ENERGY",
        "RHYTHM",
        "MOTION",
        "Cognitive Load",
        "Delivery Gate",
        "blocks check --hook",
    ] {
        assert!(template.contains(token), "templates/design.md missing {token}");
    }
}

#[test]
fn generated_dense_screens_covers_required_contracts() {
    let dense = std::fs::read_to_string(root().join("skill/blocks/rules/dense-screens.md")).unwrap();
    for token in [
        "Keep 100% Data, Cut 60% Chrome",
        "Toolbar",
        "DescriptionList",
        "FilterBar",
        "HoverCard",
        "columns",
        "blocks scaffold",
        "ops-dashboard",
        "dense-table-crud",
        "master-detail",
        "settings-form",
        "approval-detail",
        "agent-chat",
    ] {
        assert!(dense.contains(token), "dense-screens.md missing {token}");
    }
}

#[test]
fn skill_rule_json_examples_pass_guard_lint_and_schema_round_trip() {
    let dir = root().join("skill/blocks/rules");
    let compose = std::fs::read_to_string(dir.join("compose.md")).unwrap();
    let compose_blocks = json_fences(&compose, false);
    assert_eq!(compose_blocks.len(), 5, "expected 5 compose recipes");
    for (i, raw) in compose_blocks.iter().enumerate() {
        assert_valid_example("compose.md", i + 1, raw, true);
    }

    let dense = std::fs::read_to_string(dir.join("dense-screens.md")).unwrap();
    let dense_blocks = json_fences(&dense, false);
    assert_eq!(dense_blocks.len(), 5, "expected 5 dense-screen packing recipes");
    for (i, raw) in dense_blocks.iter().enumerate() {
        assert_valid_example("dense-screens.md", i + 1, raw, true);
    }

    let anti = std::fs::read_to_string(dir.join("anti-patterns.md")).unwrap();
    let do_blocks = json_fences(&anti, true);
    assert_eq!(do_blocks.len(), 5, "expected 5 DO JSON blocks in anti-patterns.md");
    for (i, raw) in do_blocks.iter().enumerate() {
        assert_valid_example("anti-patterns.md DO", i + 1, raw, false);
    }
}

#[test]
fn skill_stale_fails_on_undocumented_core_kind_field_or_theme_axis() {
    let (components_md, skill_md, rules) = skill_inputs();
    let refs: Vec<&str> = rules.iter().map(String::as_str).collect();

    let drop_row = |needle: &str| -> String {
        components_md
            .lines()
            .filter(|l| !l.starts_with(needle))
            .collect::<Vec<_>>()
            .join("\n")
    };

    let no_stat = drop_row("| `stat` |");
    let found = check_stale(&no_stat, &skill_md, &refs);
    assert_eq!(found.len(), 1, "{found:?}");
    assert_eq!(found[0].rule, "skill/stale");
    assert!(found[0].detail.contains("stat"), "{found:?}");

    let no_slider = drop_row("| `slider` |");
    let found = check_stale(&no_slider, &skill_md, &refs);
    assert_eq!(found.len(), 1, "{found:?}");
    assert_eq!(found[0].rule, "skill/stale");
    assert!(found[0].detail.contains("slider"), "{found:?}");

    let no_surface = drop_row("| `surface` |");
    let found = check_stale(&no_surface, &skill_md, &refs);
    assert_eq!(found.len(), 1, "{found:?}");
    assert_eq!(found[0].rule, "skill/stale");
    assert!(found[0].detail.contains("surface"), "{found:?}");

    let extra = check_stale_for(
        &components_md,
        &skill_md,
        &refs,
        &["screen", "phantom_kind"],
        &["text", "phantom_field"],
        &["type", "phantom_axis"],
    );
    let details: Vec<&str> = extra.iter().map(|s| s.detail.as_str()).collect();
    assert_eq!(extra.len(), 3, "{details:?}");
    assert!(details.iter().any(|d| d.contains("phantom_kind")), "{details:?}");
    assert!(details.iter().any(|d| d.contains("phantom_field")), "{details:?}");
    assert!(details.iter().any(|d| d.contains("phantom_axis")), "{details:?}");
}

#[test]
fn skill_stale_fails_when_skill_index_and_rules_directory_drift() {
    let (components_md, skill_md, rules) = skill_inputs();
    let mut with_extra = rules.clone();
    with_extra.push("orphan.md".into());
    let extra_refs: Vec<&str> = with_extra.iter().map(String::as_str).collect();
    let unindexed = check_stale(&components_md, &skill_md, &extra_refs);
    assert_eq!(unindexed.len(), 1, "{unindexed:?}");
    assert_eq!(unindexed[0].rule, "skill/stale");
    assert!(unindexed[0].detail.contains("rules/orphan.md"), "{unindexed:?}");

    let refs: Vec<&str> = rules.iter().map(String::as_str).collect();
    let dangling_index = format!("{skill_md}\n- [`rules/ghost.md`](rules/ghost.md): missing\n");
    let dangling = check_stale(&components_md, &dangling_index, &refs);
    assert_eq!(dangling.len(), 1, "{dangling:?}");
    assert_eq!(dangling[0].rule, "skill/stale");
    assert!(dangling[0].detail.contains("rules/ghost.md"), "{dangling:?}");
}
