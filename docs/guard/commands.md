# The guard: the commands

| Command | Does |
|---|---|
| `blocks check` | every fixture; exit 1 on an error no ignore or baseline covers |
| `blocks check --base origin/staging` | only the fixtures the branch changed (the fixture, its ignore or its baseline, committed or not); baselines held against the merge base |
| `blocks check --all --base <ref>` | every fixture, still held against base |
| `blocks check --render` | also draw each fixture in scope at 390x844 in one harness run and judge what its probes saw (`render/`, `css/`) |
| `blocks check --explore [--seed <n>] [--minutes <n>]` | also walk each fixture from the seed: up to 30 taps on a button or a `tap`, or texts typed into a form, each action asked of `answer`; a failing walk is shrunk to its shortest steps on the model (40 tries) and written as `shots/explore/<fixture>/<walk>.steps.json`. `--minutes` starts new rounds of walks until it is spent, never cutting one; with `--render` each walk is replayed in the harness, probed after each step and its sent actions held to the screen's (`explore/sent-differs`) |
| `blocks check --replay <steps.json> [--render]` | that fixture's steps again, with their recorded answers and no answerer; exit 1 when they still fail |
| `blocks check --tighten` | rewrite `.blocks/baseline/`: drop what is fixed, then judge again; with `--render` the drawn rules too |
| `blocks check --app <url> [--max-routes <n>] [--skip <pattern>]… [--shots <dir>] [--json] [--no-schema]` | crawl a live mounted Blocks shell in Playwright WebKit at desktop (`1440×900`) and phone (`390×844`), walking nav links, tabs and reachable `tap.sheet` / `tap.open` targets; fails on `pageerror`/`console.error`, `4xx`/`5xx` fetches, blank/collapsed `.b-main`, empty `.b-detail`, collapsed `dialog.md[open] .mdb` (`<= 40px`), unwired `Composer`/`UploadField`/`Import` upload buttons, duplicate `.sd` chrome, and `blocks check` guard errors on fetched screen JSON payloads (unless `--no-schema`) |
| `blocks inventory <source>… [--out <file>]` | extract a deterministic, sorted capability & data manifest (`actions`, `fields`, `data`, `views`) from Blocks `Screen`/`Modal` JSON file(s)/dirs or a live HTML file/URL via Playwright WebKit |
| `blocks check --contract <before.inventory.json> [<screen.json\|dir>…] [--waivers <file>] [--json\|--format text\|json\|sarif]` | verify zero silent capability or data loss after refactoring against `<before.inventory.json>`; passes items relocated into progressive-disclosure containers (`Toolbar` overflow, split `Button` menus, `FilterBar` facets, `DescriptionList`, `Section.fold`, `Tabs`, `HoverCard`, `Modal`/`Sheet`), fails on `contract/missing-action`, `contract/missing-field`, `contract/missing-data`, `contract/lost-confirm`, or unreasoned/inline waivers |
| `blocks check --shot <fixture>` | draw it at 390 and 1440 into `shots/<width>/<fixture>/`, with no probe and no verdict; repeatable |
| `blocks theme bump <commit>` / `blocks theme write` / `blocks theme gate [<dir>]` | move the theme pin and write its outputs; write the outputs again; in a theme repo, gate every brand and variant (`docs/theme.md`) |
| `blocks skill --to <dir>` | write the usage skill of this pin (`skill/blocks/` in the blocks repo) into `<dir>`, plus a page per `examples` fixture; exit 1 when one has a finding |
| `blocks setup --json` | at a repo's root, one JSON line per piece of Blocks setup the repo lacks (see [Setup gaps](#setup-gaps)); read-only, no network |
| `blocks scaffold --list` / `blocks scaffold <archetype> [--title <title>] [--out <path>]` | list or emit one of the 6 guard-verified starter `Screen` JSON archetypes (`ops-dashboard`, `dense-table-crud`, `master-detail`, `settings-form`, `approval-detail`, `agent-chat`) |
| `--format text\|json\|sarif`, `--out <file>` | the report: text (default), one `Outcome` as JSON, or SARIF 2.1.0; to stdout unless `--out` |

Exit 0 clean, 1 a new error, 2 a broken setup (no config, a file that does not parse, an unknown flag, an ignore
with no reason).

## Setup gaps

`blocks setup --json` is drover's gap scan for Blocks: it reads the repo at the working directory, never the network,
and prints one line per gap, always exit 0:

```json
{"gap": "<short id>", "what": "<one line>", "fix": "<what to add or run>", "scope": "repo" | "tool"}
```

- `scope = "repo"`: the repo can turn it on now. `guard-config` (no or an unreadable `.blocks/guard.json`),
  `theme-pin` (the guard file pins no `theme`), `guard-recipe` (no `guard` recipe in the justfile for drover's UI
  check), `component-library` (no manifest or lockfile depends on blocks).
- `scope = "tool"`: Blocks lacks what the repo needs: `no-recipe-<language>` for a repo whose only manifests are a
  language Blocks has no recipe for (Rust, npm and Swift have one).

A repo that uses Blocks (a `.blocks/` folder or a blocks dependency) with nothing missing, or one that does not use
Blocks at all, prints nothing.

## What it checks

Every rule's full row, what it fires on and its fix, is in [the rule table](../../skill/blocks/rules.md), which
`blocks skill` writes into the usage skill.

A screen holds to screen → section → row, one overlay deep. Three rules hold the shape: `lint/depth` (blocks nested
too deep), `lint/nesting` (a card or section inside another, or a wrapper with no effect) and `lint/overlay-stack`
(an overlay opened over another).

The navigation, menu, chips, shell and old-name rules are `lint/nav-depth` (a 3rd navigation level),
`nav/missing-icon` (a sidebar nav link with no icon or image), `nav/group-too-long` (more than 12 direct links in one
nav group), `chips/too-many` (more than 10 options in a chips block), `shell/side-chrome` (unrelated content blocks
beside a sidebar nav on the same screen), `lint/menu-nested` (a menu entry with a menu of its own) and `lint/old-kind`
(a block under a kind's older name, a warning).

### Optional agent integration scan

Run `blocks setup --json --agent` to include consumer declarations in the offline scan.
A consumer adds a short Blocks skill adapter (a SKILL.md in its own repo's .agents/skills/blocks folder) pointing at its locked
`blocks skill --to <scratch-dir>` and declares the following in an `agent.json` file in its `.blocks/` folder.

```json
{"skill":"pinned","tools":"mcp-or-cli","contract":"required"}
```

This reports declared support only. At lane startup discover the live tools with MCP
tools/list or fall back to the same pinned CLI. Require the migration inventory and
contract in CI. Setup never starts servers or executes repository commands.

Use `blocks version` to compare the installed CLI with the consumer's exact
lock, including SwiftPM's `Package.resolved`. A generated skill or an adapter
containing `blocks skill --to` supplies the entry point. A declaration alone
cannot establish that the server is running or that the CLI version matches.
For SwiftUI, verify the native renderer with its own light and dark snapshots,
Dynamic Type and keyboard or VoiceOver checks. A browser pass covers web only.
