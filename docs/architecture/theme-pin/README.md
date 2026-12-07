# theme pin: one theme format, pinned in guard.json, writing the app's tokens.css (#452)

## Summary

Decision: a theme is one file per brand in a git repo (light and dark colours, fonts, corner radius, spacing) plus
one file per variant, which names its brand and overrides part of it. An app pins repo, commit, checksum, brand and
variant in its guard file; the blocks command fetches the files with git, checks them and writes the tokens file.
Slices: three, in one PR, about 700 lines: the format and tokens writer; the pin, fetch, checksum, commands and docs;
the harnesses wearing the pinned theme and drawing the no-theme banner.
Open questions: (1) may a repo choose the default on purpose (no warning, no banner)? (2) fonts by name only: ok?

## Read in this order

| File | What |
|---|---|
| `usage.md` | how the callers read: a theme repo, an app's pin, what `blocks check` says in each state, a bump, CI, a native app |
| `adr.md` | the question, the options, the decision in ten parts, consequences, open questions, hot files, the `arch.toml` lines |
| `shapes.md` | the two theme files, the pin, the Rust types, the generated `tokens.css`, the plan, the errors and the two rules |
| `boundaries.md` | which module may call which and what enforces it; the statechart of a pin through one `blocks check` |

## The answer in one table

| The issue asks | Answer |
|---|---|
| the theme file format | `themes/<brand>/theme.json`: `format`, `label`, `colours` (the 19 tokens, light and dark), `fonts`, `radius`, `space`; any other key is refused by name |
| the variant rule | `themes/<brand>/variants/<variant>.json` names its `brand` and sets any subset; every value it leaves out is the brand's; one level, then the gate runs on the result |
| the pin shape | `"theme": { repo, commit, sha256, brand, variant, css, json }` in `.blocks/guard.json`, or the word `"default"` |
| the checksum | SHA-256 of the brand file's bytes, then the variant file's, as the commit holds them: `git show … \| shasum -a 256` gives the same |
| fetch and verify | the command runs `git fetch` of that one commit into a cache keyed by commit, hashes what it read, and refuses a mismatch with exit 2, naming the pin |
| `tokens.css` cannot drift | `blocks theme write` writes it; `blocks check` writes it again in memory and fails (`theme/stale`) when the committed file differs |
| check, render, screenshots | the command hands the harness the resolved theme in the plan; no harness reads guard.json |
| no theme pinned | the default look, the warning `theme/unpinned`, and the banner the plan carries across the top of every shot |
| homes | confirmed: the theme repo's `themes/<brand>/`, one for the chat app and one for the queue app (beside `schemes/` and `packs/`), the client app's brand in its own theme repo, `themes/<brand>/`, Openworks on the default |

## The path in one picture

```
a theme repo (shared, a brand's own)                       an app
  themes/<brand>/theme.json                                  .blocks/guard.json  "theme": { repo, commit, sha256, brand, variant, css, json }
  themes/<brand>/variants/<variant>.json                           │
        ▲                                                          ▼
        │  git fetch of one commit        blocks check ── crates/blocks-cli
        └──────────── fetch.rs ◄──────────── theme.rs ── sum.rs (SHA-256)   exit 2: cannot fetch, checksum, unknown key, gate
                      cache: <commit>/<brand>[.<variant>]      │
                                                               ▼
                                         blocks::theme   Brand + Variant ──resolve, gate──► Pinned ──► css(), json()
                                                               │
                      ┌────────────────────────────────────────┼─────────────────────────────┐
                      ▼                                        ▼                             ▼
        the app's tokens.css (and theme.json)        the plan's theme, or its banner     theme/unpinned (warn)
        compared with the committed files            blocks-shot, blocks-snap wear it    theme/stale (error)
```

## What was read and measured

- blocks `staging` at `369fe7e`: `crates/blocks/src/theme/` (scheme, style, css, gate, pack, code), `guard/shape.rs`,
  `guard/judge.rs`, `crates/blocks-cli/src/` (lib, files, draw), `web/shot/`, `web/src/core/look.ts`,
  `web/src/shell/look.ts`, `BlocksSnapshot/Plan.swift`, `arch.toml`, `.gatekeeper/deps.toml`, `docs/theme.md`,
  `docs/guard.md`, `docs/consume.md`.
- the shared theme repo's `staging` at `a5a6475`: 26 scheme files, four packs whose `theme.json` holds a label, two
  scheme names, art flags and words; no style, no fonts, no radius.
- The fetch, run on 2026-12-01 against the theme repo at that commit: `git fetch --depth 1 --filter=blob:none origin
  <commit>` took 0.84 s and left 108 KB; one `git cat-file blob <commit>:<path>` then brought the one file. Without
  the filter the same fetch took 2.2 s and 25 MB (the packs' art). A path the commit lacks fails with git's own clear
  line.
- Size caps the build must not cross: `theme/scheme.rs` 242 of 250, `theme/style.rs` 159 of 160, `web/shot/shot.ts` 199
  of 200, `BlocksUI/Look+Style.swift` 130 of 140. New code goes in new files beside them.
- The line cap: a plain count of the counted paths gives about 40,400 of 44,000.
