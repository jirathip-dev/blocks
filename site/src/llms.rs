use std::fs;
use std::path::Path;

use blocks_core::Block;
use serde_json::Value;

use crate::kinds::{about, samples};
use crate::looks::NAMES;
use crate::pages::POSITIONING;
use crate::play;
use crate::ui::REPO;
use crate::BASE;

/// The field table of a kind's skill page, which `just gen` writes from the schema.
pub fn fields(root: &Path, kind: &str) -> Result<String, String> {
    let file = format!("skill/blocks/kinds/{kind}.md");
    let page = match fs::read_to_string(root.join(&file)) {
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
            return Ok(format!(
                "A retired name with no skill page: [upgrade.md]({REPO}/blob/main/skill/blocks/upgrade.md) says what to write."
            ))
        }
        page => page.map_err(|e| format!("{file}: {e}"))?,
    };
    let (_, rest) = page
        .split_once("## Fields\n\n")
        .ok_or_else(|| format!("{file}: no fields"))?;
    Ok(rest.split("\n## ").next().unwrap_or(rest).trim_end().to_string())
}

/// A kind page's markdown twin: its summary, its sample's Rust and JSON, and its fields.
pub fn kind(kind: &str, sample: &[Block], fields: &str) -> String {
    let rust: String = play::cuts(sample)
        .iter()
        .map(|c| {
            format!(
                "[{}:{}–{}]({})\n\n```rust\n{}\n```\n\n",
                c.file,
                c.from,
                c.to,
                play::source_url(c),
                c.code
            )
        })
        .collect();
    let json = play::json(&play::screen(kind, sample));
    format!(
        "# `{kind}`\n\n{}\n\nDrawn: {BASE}kind-{kind}.html\n\n## Rust\n\n{rust}## JSON\n\n```json\n{json}\n```\n\n## Fields\n\n{fields}\n",
        about(kind)
    )
}

fn examples(root: &Path) -> Result<String, String> {
    let dir = root.join("fixtures/guard/ok");
    let mut names: Vec<String> = fs::read_dir(&dir)
        .map_err(|e| format!("{}: {e}", dir.display()))?
        .filter_map(|f| f.ok()?.file_name().into_string().ok())
        .filter_map(|f| f.strip_suffix(".json").map(String::from))
        .collect();
    names.sort();
    let mut out = String::new();
    for name in names {
        let text = fs::read_to_string(dir.join(format!("{name}.json"))).map_err(|e| format!("{name}: {e}"))?;
        let screen: Value = serde_json::from_str(&text).map_err(|e| format!("{name}: {e}"))?;
        let field = |k: &str| screen.get(k).and_then(Value::as_str).unwrap_or_default().to_string();
        out.push_str(&format!(
            "- [{name}]({REPO}/blob/main/skill/blocks/examples/{name}.md): a {} titled \"{}\" with no guard finding\n",
            field("type"),
            field("title")
        ));
    }
    Ok(out)
}

/// The guard's rule count, read from the rule table `just gen` writes to the skill.
pub fn rules(root: &Path) -> Result<usize, String> {
    let file = "skill/blocks/rules.md";
    let page = fs::read_to_string(root.join(file)).map_err(|e| format!("{file}: {e}"))?;
    Ok(page.lines().filter(|l| l.starts_with("| `")).count())
}

/// The site's `llms.txt`: what blocks is, then the skill, each kind's markdown, the theme and guard docs and the examples.
pub fn index(root: &Path) -> Result<String, String> {
    let kinds: String = samples()
        .iter()
        .map(|(k, _)| format!("- [{k}]({BASE}kind-{k}.md): {}\n", about(k)))
        .collect();
    Ok(format!(
        "# blocks\n\n> {POSITIONING}\n\n\
         An app builds a screen from typed blocks (rows, stats, forms, prose) in Rust; blocks-server sends it once over SSE, then only what changed. \
         Each renderer draws the same tree, and every block carries a fallback for a renderer that lacks its kind. \
         {n} core kinds, {looks} site looks and {rules} guard rules.\n\n\
         ## Tools\n\n\
         - `blocks check` (`--render`, `--hook`, `--visual`, `--fix`, `--stress`): the guard over an app's screens\n\
         - `blocks inventory` and `blocks check --contract`: the zero-loss refactor gate\n\
         - `blocks mcp` and `blocks scaffold`: the catalog, the checker and starter screens for an agent\n\n\
         ## Docs\n\n\
         - [Skill]({REPO}/blob/main/skill/blocks/SKILL.md): build a screen as data: the kinds and their fields, the guard's rules and examples\n\
         - [Theme]({REPO}/blob/main/docs/theme.md): the colour tokens, the gate and the built-in default look\n\
         - [Guard]({REPO}/blob/main/docs/guard.md): `blocks check`, the lint over an app's screens, its rules and baselines\n\n\
         ## Kinds\n\n{kinds}\n## Examples\n\n{}",
        examples(root)?,
        n = Block::KINDS.len(),
        looks = NAMES.len(),
        rules = rules(root)?,
    ))
}
