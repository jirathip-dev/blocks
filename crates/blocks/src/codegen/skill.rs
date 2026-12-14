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

const HEAD: &str = "---\nname: blocks\ndescription: Build a blocks screen as data: the kinds and their fields, the guard's rules, and \
example screens that pass them. Use it when writing or changing a screen.\n---\n\n# blocks\n\n\
A screen is data: a `screen` or `modal` block of typed blocks, checked, then drawn by a renderer. Start a new screen \
from a page in `examples/` (each has no guard finding), build it from the kinds below, keep it clear of the rules in \
`rules.md`, check static fixtures with `blocks check`, verify zero-loss refactors with `blocks inventory <source>` + \
`blocks check --contract <before.inventory.json>`, or crawl a live mounted app shell in WebKit (`1440×900` and \
`390×844`) with `blocks check --app <url> [--max-routes <n>] [--skip <pattern>] [--shots <dir>] [--json] [--no-schema]`. \
Setting up and reading the guard: `docs/guard.md` and `docs/guard/commands.md` in the blocks repo.\n\n\
## Kinds\n\n";

const LOOKS: &str = "site/looks.json";
const MCP: &str = r#"
## MCP server

Run `blocks mcp` (from `cargo install blocks-cli`) to expose this binary's live catalog, JSON schemas, theme axes and tokens, guard rules, screen checker and pattern search over stdio JSON-RPC 2.0 with zero network access.

Claude Code:

```sh
claude mcp add blocks -- blocks mcp
```

Cursor (`.cursor/mcp.json`) or ACP / shed:

```json
{
  "mcpServers": {
    "blocks": {
      "command": "blocks",
      "args": ["mcp"]
    }
  }
}
```

Codex (`~/.codex/config.toml`):

```toml
[mcp_servers.blocks]
command = "blocks"
args = ["mcp"]
```
"#;
const HOOK: &str = r#"
## PostToolUse hook

Wire `blocks check --hook` as a `PostToolUse` hook in agent workspaces (`.claude/settings.json`) to run fast static guard checks on every edited screen fixture (`.json`) or stylesheet (`.css` / `.html`) and emit 1-line nudges with rule doc pointers:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit",
        "hooks": [
          {
            "type": "command",
            "command": "blocks check --hook"
          }
        ]
      }
    ]
  }
}
```
"#;

pub(super) fn files(root: &Path, s: &Value) -> std::io::Result<Files> {
    match std::fs::remove_dir_all(root.join(DIR)) {
        Err(e) if e.kind() != std::io::ErrorKind::NotFound => return Err(e),
        _ => {}
    }
    let mut out = kinds(s)?;
    out.push(("rules.md".into(), rules(root)?));
    out.extend(examples(root)?);
    out.push(("testing.md".into(), testing(root)?));
    out.push(("extensions.md".into(), extensions(root)?));
    out.extend(copy_dir(root, RULES_DIR, "rules")?);
    out.extend(copy_dir(root, TEMPLATES_DIR, "templates")?);
    for name in UPGRADE {
        out.push((
            name.into(),
            std::fs::read_to_string(root.join("docs/guard").join(name))?,
        ));
    }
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
    let skill_md = out
        .iter()
        .find_map(|(p, t)| (p == "SKILL.md").then_some(t.as_str()))
        .unwrap_or_default();
    let components_md = out
        .iter()
        .find_map(|(p, t)| (p == "rules/components.md").then_some(t.as_str()))
        .unwrap_or_default();
    let rule_files: Vec<&str> = out.iter().filter_map(|(p, _)| p.strip_prefix("rules/")).collect();
    let stale = guard::skill::check_stale(components_md, skill_md, &rule_files);
    if stale.is_empty() {
        return Ok(());
    }
    let lines: Vec<String> = stale
        .into_iter()
        .map(|s| format!("{}: {} ({})", s.rule, s.detail, s.at))
        .collect();
    Err(std::io::Error::other(lines.join("\n")))
}

fn kinds(s: &Value) -> std::io::Result<Files> {
    let all = defs(s).map_err(std::io::Error::other)?;
    let Some((_, Def::Tagged { cases, .. })) = all.iter().find(|(k, _)| *k == "Block") else {
        return Err(std::io::Error::other("no Block in the schema"));
    };
    let samples = crate::samples();
    let (mut index, mut out) = (String::from(HEAD), vec![]);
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
    index.push_str(
        "\n## Guides\n\n\
         - [`rules/compose.md`](rules/compose.md): canonical full-page composition recipes for ops dashboards, master-detail splits, settings, filterable tables, and agent chat consoles\n\
         - [`rules/dense-screens.md`](rules/dense-screens.md): \"Keep 100% Data, Cut 60% Chrome\" dense-screen packing playbook (8+ actions, 10+ fields, 6+ filters, 10+ table columns, rich row details) and `blocks scaffold` starter archetypes\n\
         - [`rules/quality.md`](rules/quality.md): visual craft bar covering typographic hierarchy, hairlined lists, elevation, tabular numbers, icon tiles, density, and required screen states\n\
         - [`rules/anti-patterns.md`](rules/anti-patterns.md): concrete DO vs DON'T pairs for production failures caught by guard and review\n\
         - [`rules/components.md`](rules/components.md): complete core kind, field type, and theme axis selection matrix\n\
         - [`rules/steering.md`](rules/steering.md): 10-verb craft steering vocabulary, 8-item Cognitive Load rubric, and Surface Mode to theme preset mapping\n\
         - [`rules/design-read.md`](rules/design-read.md): 1-line 3-dial Design Read (ENERGY/RHYTHM/MOTION), Purpose Gate, and Placebo Control check\n\
         - [`rules/delivery-gate.md`](rules/delivery-gate.md): mandatory pre-review PASS/FAIL Delivery Gate checklist and `blocks check --hook` workspace setup\n\
         - [`rules/refactor-contract.md`](rules/refactor-contract.md): 2-step Zero-Loss Refactor Contract Gate (`blocks inventory` → redesign → `blocks check --contract`), waivers, and MCP tools\n\
         - [ok-ops-dashboard](examples/ok-ops-dashboard.md): full-context ops dashboard: top bar with search, kbd-hinted actions and status, KPI `stat` strip with tinted icon tiles, facet `filter` bar, connected range button group, dense pinned-column `table` with a structured empty state, and an inset side inspector
\
         - [ok-agent-console](examples/ok-agent-console.md): full-context agent console: floating chat header that follows the stream, `message` turns with a collapsible `trace` section (thought, tool, source, inline code), a `diff`, streaming prose with explicit 3-knob rhythm, and a pill `composer` with chips, attach menu and working state
\
         - [`templates/design.md`](templates/design.md): ready-to-adopt Blocks-native `design.md` workflow template for design lanes\n\
         \n## More\n\n- `rules.md`: every guard rule, what fires it and its fix\n- `examples/`: whole screens with no finding\n- `evals/`: prompts and what a screen built for each must hold\n- `testing.md`: a Rust feature test of a screen and an answer\n- `extensions.md`: an app's and its packages' own kinds in one bundle\n\
         - [`upgrade.md`](upgrade.md): each release's breaking changes, with a pattern that finds the old usage and what to write\n\
         - [`upgrading-blocks.md`](upgrading-blocks.md): move an app's pins to a new release and apply `upgrade.md`\n",
    );
    index.push_str(MCP);
    index.push_str(HOOK);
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

fn testing(root: &Path) -> std::io::Result<String> {
    let test = std::fs::read_to_string(root.join(TEST))?;
    Ok(format!(
        "# Testing a screen in Rust\n\n\
         List `blocks` under `[dev-dependencies]` with `features = [\"testing\"]`; the feature is off in \
         normal and wasm builds and adds no dependency. `tree(&screen)` reads a screen as web's `tree.ts` does: `has(id)` \
         then `kind`, `value`, `role` and `named`, and `gate(app_kinds)` fails listing every guard finding. \
         `answer(&answer)` holds an app's answer to `ops` and `toast`. Each failure names the block's id and what it found.\n\n\
         ```rust\n{test}```\n"
    ))
}

fn extensions(root: &Path) -> std::io::Result<String> {
    let test = std::fs::read_to_string(root.join(EXT))?;
    Ok(format!(
        "# Extensions: an app's and its packages' kinds in one bundle\n\n\
         An app's own kinds, and each package's, go in one `Extensions` value: `kind(name)` adds one, `and(other)` \
         merges a package's in, and `kinds()` is the list `check`, `guard::lint` and `testing`'s `gate` take. A core \
         kind's name is refused as `Refused::Core`, a kind two bundles take as `Refused::Twice`. A desktop app builds \
         `Extensions` from `blocks-desktop` the same way with each kind's view, island and wrap, hands it to \
         `Kit::extensions` and checks against `kit.names().kinds()`. A package depends on `blocks` with \
         `default-features = false` and puts each renderer behind its own feature: `docs/consume/packages.md` in the \
         blocks repo.\n\n\
         ```rust\n{test}```\n"
    ))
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
