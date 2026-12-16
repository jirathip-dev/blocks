use std::path::Path;

use serde_json::Value;

use super::fixtures::tree_of;
use super::model::{about, body, defs, js, Case, Def};
use super::Files;
use crate::{guard, Block, Built};

const DIR: &str = "skill/blocks";
const OK: &str = "fixtures/guard/ok";
const BAD: &str = "fixtures/guard/bad";
const FIXED: &str = "fixtures/guard/fixed";
const EVALS: &str = "fixtures/skill/evals";
const BIN: &str = "crates/blocks-cli/src/gen/skill.rs";
const TEST: &str = "crates/blocks/tests/guard/testing.rs";
const EXT: &str = "crates/blocks/tests/check/extensions.rs";
const UPGRADE: [&str; 2] = ["upgrade.md", "upgrading-blocks.md"];
const RULES_DIR: &str = "docs/guard/rules";
const TEMPLATES_DIR: &str = "docs/guard/templates";

const HEAD: &str = "docs/guard/skill/head.md";
const SECTIONS: &str = "docs/guard/skill/sections";
const BLURBS: &str = "docs/guard/examples";
const TESTING: &str = "docs/guard/skill/testing.md";
const EXTENSIONS: &str = "docs/guard/skill/extensions.md";
const LOOKS: &str = "site/looks.json";

pub(super) fn files(root: &Path, s: &Value) -> std::io::Result<Files> {
    match std::fs::remove_dir_all(root.join(DIR)) {
        Err(e) if e.kind() != std::io::ErrorKind::NotFound => return Err(e),
        _ => {}
    }
    let examples = examples(root)?;
    let rules_md = copy_dir(root, RULES_DIR, "rules")?;
    let mut tail_md = copy_dir(root, TEMPLATES_DIR, "templates")?;
    for name in UPGRADE {
        tail_md.push((
            name.into(),
            std::fs::read_to_string(root.join("docs/guard").join(name))?,
        ));
    }
    let mut out = kinds(root, s, &rules_md, &tail_md)?;
    out.push(("rules.md".into(), rules(root)?));
    out.extend(examples);
    out.push(("testing.md".into(), with_code(root, TESTING, TEST)?));
    out.push(("extensions.md".into(), with_code(root, EXTENSIONS, EXT)?));
    out.extend(rules_md);
    out.extend(tail_md);
    for name in ["evals.json", "README.md"] {
        let text = std::fs::read_to_string(root.join(EVALS).join(name))?;
        out.push((format!("evals/{name}"), text));
    }
    verify_stale(&out)?;
    let paths: String = out.iter().map(|(p, _)| format!("    {p:?},\n")).collect();
    let texts: String = out.iter().map(|(_, t)| format!("    {t:?},\n")).collect();
    let schema = serde_json::to_string(s)?;
    let looks_val: Value = serde_json::from_str(&std::fs::read_to_string(root.join(LOOKS))?)?;
    let looks = serde_json::to_string(&looks_val)?;
    let bin = format!(
        "pub(crate) static PATHS: &[&str] = &[\n{paths}];\n\n\
         pub(crate) static TEXTS: &[&str] = &[\n{texts}];\n\n\
         pub(crate) static SCHEMA: &str = {schema:?};\n\n\
         pub(crate) static LOOKS: &str = {looks:?};\n"
    );
    let mut out: Files = out.into_iter().map(|(p, t)| (format!("{DIR}/{p}"), t)).collect();
    out.push((BIN.into(), bin));
    Ok(out)
}

fn copy_dir(root: &Path, src: &str, dest: &str) -> std::io::Result<Files> {
    let mut names = vec![];
    for e in std::fs::read_dir(root.join(src))? {
        let path = e?.path();
        if path.extension().is_none_or(|x| x != "md") {
            continue;
        }
        if let Some(name) = path.file_name().and_then(|s| s.to_str()) {
            names.push((name.to_string(), path));
        }
    }
    names.sort_by(|a, b| a.0.cmp(&b.0));
    names
        .into_iter()
        .map(|(name, path)| Ok((format!("{dest}/{name}"), std::fs::read_to_string(path)?)))
        .collect()
}

fn verify_stale(out: &[(String, String)]) -> std::io::Result<()> {
    let components_md = out
        .iter()
        .find_map(|(p, t)| (p == "rules/components.md").then_some(t.as_str()))
        .unwrap_or_default();
    let stale = guard::skill::check_stale(components_md);
    if stale.is_empty() {
        return Ok(());
    }
    let lines: Vec<String> = stale
        .into_iter()
        .map(|s| format!("{}: {} ({})", s.rule, s.detail, s.at))
        .collect();
    Err(std::io::Error::other(lines.join("\n")))
}

fn blurb(text: &str) -> &str {
    text.strip_prefix("---\n")
        .and_then(|t| t.split_once("\n---\n"))
        .and_then(|(front, _)| front.lines().find_map(|l| l.strip_prefix("description: ")))
        .or_else(|| text.lines().find_map(|l| l.strip_prefix("# ")))
        .unwrap_or_default()
}

fn guides(root: &Path, rules_md: &Files, tail_md: &Files) -> std::io::Result<String> {
    let mut out = String::new();
    for (path, text) in rules_md {
        out.push_str(&format!("- [`{path}`]({path}): {}\n", blurb(text)));
    }
    for (path, text) in copy_dir(root, BLURBS, "examples")? {
        let name = path.trim_start_matches("examples/").trim_end_matches(".md");
        if !root.join(OK).join(format!("{name}.json")).is_file() {
            return Err(std::io::Error::other(format!(
                "{BLURBS}/{name}.md: a blurb with no {OK}/{name}.json"
            )));
        }
        out.push_str(&format!("- [{name}]({path}): {}\n", text.trim()));
    }
    for (path, text) in tail_md {
        out.push_str(&format!("- [`{path}`]({path}): {}\n", blurb(text)));
    }
    Ok(out)
}

fn kinds(root: &Path, s: &Value, rules_md: &Files, tail_md: &Files) -> std::io::Result<Files> {
    let all = defs(s).map_err(std::io::Error::other)?;
    let Some((_, Def::Tagged { cases, .. })) = all.iter().find(|(k, _)| *k == "Block") else {
        return Err(std::io::Error::other("no Block in the schema"));
    };
    let samples = crate::samples();
    let head = std::fs::read_to_string(root.join(HEAD))?;
    let (mut index, mut out) = (format!("{head}\n## Kinds\n\n"), vec![]);
    for (kind, case) in cases {
        let Case::Ref(n) = case else { continue };
        if guard::skill::RETIRED_KINDS.contains(kind) {
            continue;
        }
        let about = about(s, kind);
        index.push_str(&format!("- [`{kind}`](kinds/{kind}.md): {about}\n"));
        let mut page = format!(
            "# `{kind}`\n\n{about}\n\nThe Rust type `{n}`; in TS, `{}(fields: {n})` from `web/src/gen/builders.ts`.\n\n\
             ## Fields\n\n| field | type | |\n|---|---|---|\n",
            js(kind)
        );
        for p in body(&all, n) {
            let need = if p.opt { "optional" } else { "required" };
            page.push_str(&format!("| `{}` | `{}` | {need} |\n", p.name, p.ty.ts()));
        }
        if let Some((_, b)) = samples.iter().find(|(k, _)| k == kind) {
            let sample = serde_json::to_string_pretty(b)?;
            let tree = serde_json::to_string_pretty(&tree_of(b, Block::KINDS)?)?;
            page.push_str(&format!(
                "\n## A sample\n\n```json\n{sample}\n```\n\n## The tree it draws\n\n```json\n{tree}\n```\n"
            ));
        }
        out.push((format!("kinds/{kind}.md"), page));
    }
    index.push_str("\n## Guides\n\n");
    index.push_str(&guides(root, rules_md, tail_md)?);
    for (_, text) in copy_dir(root, SECTIONS, "")? {
        index.push('\n');
        index.push_str(&text);
    }
    out.insert(0, ("SKILL.md".into(), index));
    Ok(out)
}

fn rules(root: &Path) -> std::io::Result<String> {
    let mut out = format!(
        "# The guard's rules\n\nGuard version {}. A new error fails `blocks check`; a warning never fails.\n\n\
         | rule | severity | since | fires on | fix |\n|---|---|---|---|---|\n",
        guard::VERSION
    );
    let rule_code = |id: &str| {
        if id.split_once('/').is_some_and(|(dir, _)| root.join(dir).is_dir()) {
            id.to_string()
        } else {
            format!("`{id}`")
        }
    };
    for r in guard::RULES {
        let sev = if r.severity == guard::Severity::Error {
            "error"
        } else {
            "warn"
        };
        let cell = |t: &str| t.replace('|', "\\|");
        out.push_str(&format!(
            "| {} | {sev} | {} | {} | {} |\n",
            rule_code(r.id),
            r.since,
            cell(r.what),
            cell(r.fix)
        ));
    }
    let catalog = std::fs::read_to_string(root.join(BAD).join("catalog.json")).unwrap_or_default();
    out.push_str(&format!(
        "\n## Incorrect and Correct\n\nEach rule a screen can hit, as a screen that hits it and the same screen fixed. \
         A `render/` half is drawn with the app CSS or script under it; a `css/` half is an app style sheet over any screen. \
         A `catalog/` pair is held to this catalog:\n\n```json\n{}\n```\n",
        catalog.trim()
    ));
    let mut none = vec![];
    for r in guard::RULES {
        let fixed = half(root, FIXED, r.id)?;
        if fixed.is_empty() {
            none.push(rule_code(r.id));
            continue;
        }
        let bad = half(root, BAD, r.id)?;
        if bad.is_empty() {
            return Err(std::io::Error::other(format!(
                "{FIXED}/{}: a Correct with no Incorrect in {BAD}",
                r.id
            )));
        }
        out.push_str(&format!("\n### `{}`\n\nIncorrect:\n\n{bad}\nCorrect:\n\n{fixed}", r.id));
    }
    out.push_str(&format!(
        "\nNo pair: {}. Each judges a baseline, an app's answerer, the time a draw takes, the app's theme pin or its handler list, not a screen.\n",
        none.join(", ")
    ));
    Ok(out)
}

fn with_code(root: &Path, prose: &str, code: &str) -> std::io::Result<String> {
    let head = std::fs::read_to_string(root.join(prose))?;
    let code = std::fs::read_to_string(root.join(code))?;
    Ok(format!("{head}\n```rust\n{code}```\n"))
}

fn half(root: &Path, dir: &str, id: &str) -> std::io::Result<String> {
    let mut out = String::new();
    for (ext, lang) in [("json", "json"), ("css", "css"), ("js", "js")] {
        let text = match std::fs::read_to_string(root.join(dir).join(format!("{id}.{ext}"))) {
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => continue,
            t => t?,
        };
        let text = if ext == "json" {
            serde_json::to_string_pretty(&serde_json::from_str::<Value>(&text)?)?
        } else {
            text.trim().to_string()
        };
        out.push_str(&format!("```{lang}\n{text}\n```\n"));
    }
    Ok(out)
}

fn examples(root: &Path) -> std::io::Result<Files> {
    let mut names = vec![];
    for e in std::fs::read_dir(root.join(OK))? {
        let path = e?.path();
        if path.extension().is_some_and(|x| x == "json") {
            names.push(path);
        }
    }
    names.sort();
    let mut out = vec![];
    for path in names {
        let name = path.file_stem().and_then(|s| s.to_str()).unwrap_or_default();
        let screen = Built::new(serde_json::from_str(&std::fs::read_to_string(&path)?)?);
        let page = guard::example(name, &screen, &[]).map_err(|seen| {
            let found: Vec<String> = seen.iter().map(|s| format!("{} at {}", s.rule, s.at)).collect();
            std::io::Error::other(format!(
                "{OK}/{name}.json: an example with a finding: {}",
                found.join(", ")
            ))
        })?;
        out.push((format!("examples/{name}.md"), page));
    }
    Ok(out)
}
