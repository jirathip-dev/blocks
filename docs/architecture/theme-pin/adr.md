# ADR: pinned app themes (#452)

## Summary

Decision: a theme is one file per brand in a git repo (light and dark colours, fonts, corner radius, spacing) plus
one file per variant, which names its brand and overrides part of it. An app pins repo, commit, checksum, brand and
variant in its guard file; the blocks command fetches the files with git, checks them and writes the tokens file.
Slices: three, in one PR, about 700 lines: the format and tokens writer; the pin, fetch, checksum, commands and docs;
the harnesses wearing the pinned theme and drawing the no-theme banner.
Open questions: (1) may a repo choose the default on purpose (no warning, no banner)? (2) fonts by name only: ok?

## The question

An app has no defined way to give Blocks its look. With none given, Blocks draws its neutral default and says
nothing, so a mockup comes out in the wrong look unnoticed. The app's real stylesheet cannot be fed in, because the
harness does not follow its `@import`s. And each app keeps a hand-written copy of its colours beside Blocks' names,
which can drift. What is the one theme format, how does a variant inherit, how is a theme pinned, and how does the
pinned theme reach `check`, the renderers and the app's own CSS?

## What exists

- A scheme: a label, a mode and the 19 colour tokens (`theme::Scheme`); two make a pair. `theme::gate` holds each to
  its contrast floors.
- A style file (`theme::Style`): `type`, `space`, `radius`, and nine more keys that restyle parts (`motion`, `easing`,
  `surface`, `fills`, `buttons`, `marks`, `sections`, `labels`, `format`).
- The shared theme repo: scheme files and packs. A pack's `theme.json` names two schemes and holds art flags and
  words; it sets no fonts, radius or spacing. An app's server compiles the theme repo in as a crate.
- `.blocks/guard.json`: the app's one Blocks config, unknown keys refused. `blocks check` already runs git.
- The harnesses paint the default pair under the app's `css` files; nothing tells them the app's look.

## Options

**How the pinned theme reaches the command**

| Option | For | Against |
|---|---|---|
| A. `git fetch` of the pinned commit into a cache | the commit is the one source: nothing in the app can differ from it; the same pin shape Blocks itself has; no new dependency, the command already runs git | a cold cache needs the network, and a private theme repo needs a read credential in CI |
| B. a copy of the theme committed in the app, checksum over the copy | `check` never needs the network | the copy and its checksum can be edited together and still pass: a second source of truth, which is the drift the issue removes |
| C. the theme as a package per ecosystem (crate, npm, SwiftPM), as the theme repo is today | each package manager verifies it | three pins per app that must agree; a non-Rust theme repo cannot publish all three; the mockup harness still has no pin to read |

**The file layout**

| Option | For | Against |
|---|---|---|
| one file per brand with its variants inside | one file to hash | every app's variant PR edits the same file; a variant does not name its brand |
| a brand file and one file per variant | no file shared between variants; the variant names its brand, as the issue words it | the checksum covers two files |

**The checksum**

| Option | For | Against |
|---|---|---|
| git's tree id of the brand folder | no hashing code | SHA-1, and it only repeats what the commit already fixes |
| SHA-256 of the resolved theme | one value for brand and variant | it changes when a blocks upgrade changes how the resolved form is written |
| SHA-256 of the two files' bytes | independent of the blocks version; anyone checks it with `git show` and `shasum` | needs SHA-256 in the command |

SHA-256 itself: the `sha2` crate is a new direct dependency, an owner call; about 70 lines of our own, tested against
the published vectors and `shasum`, is not. It guards integrity, not a secret, so a plain implementation is enough.

## Decision

A, a file per variant, SHA-256 of the files' bytes, written in the command. In ten parts.

1. **The brand file** is `themes/<brand>/theme.json` in any git repo: `format` (1), `label`, `colours` (`light` and
   `dark`, each all 19 tokens, the same keys as a scheme file's `tokens`), `fonts` (`type`: `default`, `mono` or
   `serif`, as style.json's `type`; optional `text` and `code` family names), `radius` and `space` (style.json's, 0
   to 4). All required but the two family names. Any other key is refused, and the error names it.
2. **A theme sets nothing else.** Every other style value (`motion`, `easing`, `surface`, `fills`, `buttons`, `marks`,
   `sections`, `labels`) is the default look's: each axis's first value, scale 1, no labels. The style file, look
   codes and the named schemes an app offers its user stay as they are.
3. **A variant** is `themes/<brand>/variants/<variant>.json`: `format`, `brand` (must be the folder it sits under),
   and any subset of `label`, `colours` (any tokens of either mode), `fonts` (any of its three keys), `radius`,
   `space`. A value it leaves out is the brand's. One level: a variant never names a variant. A variant that sets
   nothing is refused. The gate runs on the result, both modes, with tint fills.
4. **Names**: a brand and a variant are `[a-z0-9][a-z0-9-]{0,31}` and never `default`, the rule a scheme name has.
   The layout is fixed, so a pin needs no path.
5. **The pin** is the `theme` key of `.blocks/guard.json`: `repo` (starts `https://`, `ssh://`, `git@` or
   `file://`), `commit` (40 hex), `sha256` (64 hex), `brand`, optional `variant`, and the outputs `css` and `json`
   (each an optional path). One guard file is one pin; an app folder with its own guard file has its own.
6. **The checksum** is SHA-256 over the brand file's bytes followed by the variant file's when one is pinned, as the
   commit holds them. `git show <commit>:themes/<b>/theme.json <commit>:themes/<b>/variants/<v>.json | shasum -a 256`
   prints it.
7. **Fetch and verify**: on a cache miss the command makes a bare repo in a temp folder with `repo` as its `origin`,
   runs `git fetch --depth 1 --no-tags --filter=blob:none origin <commit>` with prompts off, reads the one or two
   files with `git cat-file blob` (git brings each as it is asked for), and keeps them under the cache at
   `themes/<commit>/<brand>[.<variant>]/`. On every load it hashes the bytes it holds. A cached entry that does not
   match is dropped and fetched once more; a fetched one that does not match is exit 2 with the pin, both hashes and
   the bump command. The key is the commit, never the checksum, so a wrong `commit` or a wrong `sha256` fails on
   every machine alike.
8. **Generated files**: `Pinned::css()` writes `tokens.css` (only what a theme sets: the 19 colours for each mode,
   `--space`, `--radius`, the font stacks; one declaration a line; the device's mode by default, `data-mode` on the
   root to force one). `Pinned::json()` writes the resolved theme for Swift and Rust. `blocks check` writes both
   again in memory and reports `theme/stale` (error) for an output that differs or is missing.
9. **check, render, screenshots**: `blocks check` loads the theme first, whatever its flags. The plan gains `theme`
   (two files the command writes beside it: the CSS and the JSON) and `banner`. A harness wears the plan's theme in
   place of the default pair, under the app's `css`. With `--base` and `--render`, a pin that differs from the base's
   draws every fixture, as a changed `css` file does.
10. **No pin**: the default look; `theme/unpinned` (warn) on `.blocks/guard.json`, whose text starts "no theme
    pinned"; and the plan's `banner` set to `no theme pinned: Blocks' default look`. A harness draws a banner as one
    strip on the top edge of every shot, `--bg` text on `--fg`, outside the screen's root: in no tree, taking no tap,
    seen by no probe. The command writes the words; a harness only draws them. `"theme": "default"` is the default
    look chosen on purpose: no warning, no banner (open question 1).

The commands: `blocks theme bump <commit>` (fetch, read, gate, then set `commit` and `sha256` in the guard file's
text, changing no other byte, and write the outputs), `blocks theme write` (the outputs again), `blocks theme gate
[<dir>]` (in a theme repo: every brand and variant against the format and the gate, with each checksum). All three
are idempotent. A first pin is the object written by hand with 64 zeros for `sha256`, then a bump.

## Slices

One PR on this branch, in this order; each leaves the tree green.

| Slice | What | Counted lines |
|---|---|---|
| T1 library | `theme/brand.rs` (the two files, strict read, inheritance, gate) and `theme/pinned.rs` (`Pinned`, `css()`, `json()`, `read`); `fixtures/theme-repo/` with a brand, a variant, the goldens `just gen` writes and one bad file per refusal; `tests/theme_brand.rs`; the six code-font declarations in four files of `web/src/css/kind/` read `--font-code` | about 260 |
| T2 command | `Config.theme` and `Pin`; `sum.rs`, `fetch.rs`, `theme.rs` in blocks-cli; the rules `theme/unpinned` and `theme/stale` with their bad fixtures, guard version 6; tests that build a git repo in a temp folder and drive the `blocks` binary through every row of `usage.md` section 3; `docs/theme.md` (format, variants, pinning, the bump flow) and the `theme` key in `docs/guard.md`; `"theme": "default"` in this repo's own guard file | about 330 |
| T3 harnesses | the plan's `theme` and `banner`; `web/shot/worn.ts` and `BlocksSnapshot` wear and draw them; `Look(pinned:)` in a new BlocksUI file, a named family in its font helper | about 110 |

Then, outside this issue and filed per repo as the issue says: the theme repo's `themes/<brand>/` for the chat app and
the queue app, with `blocks theme gate` in its CI; the client app's own theme repo; each app's pin and the end of its
hand-written look file.

## Consequences

- The command now reaches the network, through git, on a cold cache. The library stays pure: no transport, no
  process, no file. README's "No transport" non-goal gains the clause "the command fetches a pinned theme with git".
- A private theme repo needs a read credential in CI and in lanes. Without one the app's `blocks check` is exit 2.
- A theme that fails the gate cannot be pinned, and a blocks upgrade that tightens the gate can refuse a pin that
  passed before: the theme repo fixes it and the app bumps. That is the gate doing its job for every app at once.
- A pinned look is the default look in everything a theme may not set. An app that wants filled buttons or its own
  label case keeps handing a style to the renderers as today; that is not part of the pin.
- An app's user-picked named schemes stay the app's: the pin is the brand's one look, which the web shell lists as
  "the app's own".
- The theme repo gains a third folder. A brand's colours may repeat two of its scheme files; the theme repo's own test
  can hold them equal. Blocks reads only the brand file. The theme repo's crate still serves packs and schemes to
  servers; an app that moves its brand colours to the pin stops reading them from the crate, so the two pins cannot
  disagree about them.
- The desktop renderer takes no plan and no named family today: it keeps drawing the type design.
- The PR changes the look's inputs, so its body carries a `For apps:` line.

## Open questions

1. **The default on purpose.** The issue says Openworks stays on the default, and that no pin means a warning and a
   banner. Read together that leaves Openworks, and this repo's own fixtures, with a banner on every shot for good.
   I recommend `"theme": "default"` as a third state: chosen, silent. Without it, drop that one variant of
   `guard::Theme` and nothing else moves.
2. **Fonts by name.** A theme names up to two families and the app ships the font files (its own `@font-face` or
   bundle); a renderer falls back to the type's system stack. The alternative, font files in the theme repo, means
   Blocks fetches, checksums and serves binaries on three platforms. I recommend names only.

## Hot files

No hot file is converted here. The build is laid out so it shares none:

- New rules are two files in `crates/blocks/src/guard/rules/`; new tests one file under the `theme_*.rs` glob (the
  frozen `tests/theme.rs` gains nothing); new docs go in `docs/theme.md` and `docs/guard.md`, each its area's file.
- Four files sit at their size caps (`theme/scheme.rs`, `theme/style.rs`, `web/shot/shot.ts`,
  `BlocksUI/Look+Style.swift`): the new code is in new files, and `shot.ts` changes lines without adding one.
- In a theme repo a variant is its own file, so two apps' variant PRs never meet.
- In an adopting app `tokens.css` becomes a generated file. Its adoption issue adds to that app's
  `arch.toml`: `generated = ["<its css path>", "<its json path>"]`, regenerated by `blocks theme write`
  inside its `generate` command, never hand-merged.

## The `arch.toml` lines

In the same PR, in this repo:

```toml
# generated: add
    "fixtures/theme-repo/gen/*",

# [[layer]] guard: the pin's brand and variant are theme names
may_use = ["expr", "kind", "built", "behave", "tree", "wire", "patch", "catalog", "theme"]

# [[layer]] cli: the command resolves a theme and writes its files
may_use = ["guard", "kind", "built", "tree", "wire", "catalog", "model", "theme"]

[[ban]]
pattern = "\"fetch\""
paths = ["crates/blocks-cli/src/**"]
except = ["crates/blocks-cli/src/fetch.rs"]
reason = "one module reaches a theme's repo: the rest ask fetch for the pinned files"

[[ban]]
pattern = "guard.json"
paths = ["web/shot/**", "swift/Sources/BlocksSnapshot/**", "swift/Sources/blocks-snap/**"]
reason = "a harness wears the theme its plan carries: only the command reads the pin"
```

`arch.toml` holds its own size at a baseline, as #399 did: `arch-baseline.txt` moves from 713 to 723.
The rules file (`rules.md`) is full at 30 lines, so it gains none: the two bans and the two layers are the enforcement.
