# ADR: merge the duplicate kinds (#682)

## Summary

Decision: six kinds fold into four: chart takes plot, boxplot and heat as chart types, text takes prose, nav takes
sidebar, choice takes chips. steps keeps only the stepper; images and media stay two. Old names still draw through
3.x with a blocks check warning and go in 4.0: 42 kinds become 36.
Slices: seven issues: text with the groundwork first, then plot, boxplot and heat, nav, choice, steps, then the 3.0
version; an eighth retires the old names in 4.0. Each caller repo gets one migration issue.
Open questions: (1) chart keeps two line types, accept? (2) images and media stay two, accept? (3) tag v2.3 first?

## The question

The audit found seven places where two kinds do one job. For each: which kind survives, with which fields, what
happens to the old name, and how the apps that use blocks move over, with HTML and SwiftUI drawing alike.

## What exists

Read at `staging` `cdeee0ed`.

- **Old names today.** `sheet` and `config` are second names: a second variant of `Block` holding the same type
  (`listed!` in `kind/core/modal.rs`), and a view file per renderer, most of them one line. Nothing warns about
  them.
- **Versions.** `docs/schema/versioning.md`: a renamed kind or a changed type is `SCHEMA_VERSION` + 1, and the
  server writes the form before for a client one version behind (`MediaType::write` does it for 2). Releases are
  `v2.0` to `v2.2`; `staging` is 91 commits past `v2.2` with the package version at 2.3.0, untagged.
- **Two ops name a kind.** `append` grows a `prose`, `points` grows a `plot`: Rust `apply`, `diff` and `wire::old`,
  TS `apply` and Swift `apply` each match on that kind.
- **`text` and `prose`.** `text.markdown` is drawn by a short reader of each renderer's own (bold, code, strike,
  links, fenced code): `site/md.rs`, `render/text.ts`, React's `md`, SwiftUI's inline markdown; only the desktop
  reads it with `Prose::read`. No reader from markdown to parts exists in TS or Swift. `prose` is the tree the
  server parsed, drawn alike everywhere. `lint/text-wall` already tells an author to use `prose` past 600 characters.
- **The four charts.** `plot` imports `chart`'s axis helpers; `heat` and `boxplot` carry their own. All four have a
  `title` and an `empty`. React draws all four as the fallback; the desktop draws `chart` only.
- **`nav` and `sidebar`.** `nav` is a brand and a flat list of links, 36 lines, used by this repo's site page and
  by no caller. `sidebar` has every field `nav` has and more. Both have the role `navigation`, and `lint/nav-depth`
  already treats them as one.
- **`chips` and `choice`.** Both are options with a `value` and a `label`, one marked, a tap that sends an action.
  `chips` adds `multi` and a `name` seeded into local state; `choice` adds a question, a free answer, a timed
  default, a confirm and pictures. A single `chips` pick is sent as a list by the web, React and the desktop and as
  a string by SwiftUI and the static page.
- **`images` and `media`.** `images` is a strip of `src`, optional `alt`, `caption`, that opens a viewer. `media` is
  one picture or video with a required `alt`, `width` and `height`, marks and four gestures; `hero` embeds its type.
- **`steps`.** It refuses `steps` and `bars` together, so it is two blocks under one name. `row` has `bar` since
  #611, drawn with the same meter helper on the web, React and the static page.
- **The callers** (`usage.md`, section 9). No caller uses `plot`, `boxplot`, `media` or the block `nav` in code.
  Callers use `text`, `choice`, `chips` and `images` heavily; one streams `prose`; one host screen is the one
  runtime use of `steps`' bars. A caller may draw `text`, `chips`, `choice` and `images` with renderers of its own
  that match on the `type` text.

## Options

### 1. What a merged kind looks like

| | A. One struct, every field of both optional | B. The survivor takes the old shape whole |
|---|---|---|
| A wrong state | any mix of the two halves' fields; `unfit` must name each | only where a field truly has no meaning in one form |
| An old block | needs its fields renamed or moved | is valid as it is, with a new `type` and at most one word |
| An old name in three languages | a converter each | a second name each, as `sheet` is today |
| The form before, for a 2.x client | a converter back | the `type` back |

#351 refused A for `chart` and `plot` on its wrong states. B keeps that objection answered: where the two halves'
data differ (the charts), the survivor holds each as its own type, picked by a word; where one half is a subset
(nav, choice, text), the survivor is the larger half plus what the smaller adds.

### 2. How an old name lives for one release

| | A. Converted on read | B. A second name (chosen) | C. No old names |
|---|---|---|---|
| Code | a converter in Rust, TS and Swift per pair | one `listed!` line and a one-line view per renderer | none |
| Precedent | none | `sheet`, `config` | — |
| Possible | yes | yes, given option 1B | no: callers pin releases in other repos and cannot move in this PR |

### 3. The wire version

Staying at 2 is not open: a 2.2 client given `chart` with the word `heat` reads a bar chart with no `x`; the Rust
reader refuses the whole screen and the others draw an empty chart. The rule's own table calls a renamed kind a
breaking change. So 3, once, for all six.

### 4. Pair by pair

| Pair | Options | Chosen, and why |
|---|---|---|
| `chart`, `plot` | fold the plot into the word `line`, told apart by whether `x` is names or an axis; or a word of its own | a word, `plot`. Folding gives `x` two types and a series two shapes under one word, with nothing to tell them apart in the generated TS and Swift types, and `combo`, `tap`, `selected` and `move` all name a point by its x text. One kind, one `title` and `empty`, one set of axis helpers; two words for two kinds of x axis. Question 1 |
| `chart`, `boxplot`, `heat` | as the issue says | words `box` and `heat`, each its own type |
| `text`, `prose` | `text` survives; or `prose` | `text`: 4,829 fixture blocks and every caller write it; `prose` has two callers. `parts` and `streaming` join it; `markdown` stays the short form each renderer reads |
| `nav`, `sidebar` | `nav` with a `variant`; or two kinds | merge, under `nav`. A bar is a side nav's data in another place: two refusals (`children`, `pinned` on a bar) against one fewer kind. The survivor has `sidebar`'s shape, since `sidebar` has the callers |
| `chips`, `choice` | merge; or keep both and forbid a single pick on `chips` | merge, under `choice`. Forbidding the single pick would break most `chips` in every caller and leave a kind that only does `multi`. `choice` sends the pick under `choice`; `chips` under its `name`: one rule, the pick goes under `name`, else under `choice`. Three refusals |
| `images`, `media` | `media` with `items`; or two kinds | two kinds. `media`'s marks, tools and four gestures act on exactly one picture, and its type requires the `alt`, `width` and `height` a strip's items do not have; `images`' `size` and viewer mean nothing on one picture. A merged shape needs an either-or of `src` and `items`, loses what `media`'s type requires, and breaks `hero`, which embeds `media`. No caller uses `media` yet, so a merge renames every caller's `images` for nothing. Question 2 |
| `steps` | drop `bars`; or split a `bars` kind | drop `bars`: `row`'s `bar` draws it, and `steps` then has one job and one fewer refusal |

## Decision

1. **Four survivors, in the shapes of `shapes.md`.** `chart` is one of four types told apart by its `chart` word.
   `text` gains `parts` and `streaming`. `nav` is `sidebar`'s shape plus `variant`, side by default. `choice` gains
   `name` and `multi`; its `action` becomes optional and its `selected` one value or a list.
2. **An old block is valid as it is.** `plot`, `boxplot`, `heat`, `prose`, `sidebar` and `chips` each read under
   the old `type` with no field moved. The one shape not carried is the old `nav` (`links`): it has no caller, so
   its slice rewrites this repo's own.
3. **Old names are second names through 3.x**, declared as `sheet` is, plus an `old!` line that feeds one generated
   list, `Block::OLD`. Each renderer keeps a one-line view for it. No builder writes one.
4. **`blocks check` warns**: one new rule, `lint/old-kind`, a warning that reads `Block::OLD` and names what to
   write. `steps` with `bars` is a row of the same list. A model's old name is mended, not warned about.
5. **The wire is version 3.** A client that asks for 2 gets every block under its 2.x name from `MediaType::write`
   (`shapes.md`, section 7). `append` and `points` are unchanged.
6. **In 4.0 the old names are retired**: the variants, views, fixtures and `steps`' `bars` are deleted; the names
   stay in `Block::OLD` and are refused on read with the fix text.
7. **One behaviour is made the same everywhere**: a single pick under a `name` is sent as a string, and an empty
   multi pick as an empty list. The web and React stop sending `["all"]`.
8. **`images` and `media` stay two kinds.** The kinds page gains one line: several small pictures that open a
   viewer are `images`; one picture or video at its size is `media`.
9. **No renderer gains or loses a drawing** (`boundaries.md`, section 3), and no file moves until 4.0.
10. **`text.markdown` is not touched.** Making it full markdown on every renderer needs a reader in TS and in
    Swift, about 550 lines each beside `kind/read.rs`; the issue does not ask for it.

## Consequences

- An app that changes nothing keeps drawing at 3.x and reads warnings. It has until 4.0.
- 3.0 breaks Rust callers in four places, each one line: `Choice::new` loses its `action` argument;
  `Chart::new` is `Named::new`; `Sidebar`, `Prose` and `Chips` are `Nav`, `Text` and `Choice`; the old `Nav::new`
  takes a label and groups.
- An app on the web, React or the desktop that reads a single `chips` pick as a list reads a string at 3.0. This
  is the one change an app can miss: it is in the PR's For apps line and the release notes.
- A caller with renderers of its own must teach them `choice` with a `name` before its server writes one.
- A caller's migration plan is covered: a "missing: chart" row exists as `chart`; planned chips are `choice` with
  a `name`; `media` is unchanged; a `prose` and a `nav` are `text` with parts and `nav` as a bar.
- React still draws every chart as its fallback and the desktop three of the four types: the merge moves that gap
  under one name and does not close it.
- From K1 until K7 the release pipeline's tag step fails on each merge into `main`, by design: `SCHEMA_VERSION`
  is 3 and the package version is not. A 2.x release of what `staging` holds today must be tagged before K1 merges
  (question 3).
- The cost of the old names is six `listed!` lines, their view files kept one more version (three of the six
  shrink to one line a renderer) and their kept fixtures, all deleted in K8.
- `Block::OLD` is a new registry. The repo's rule asks the owner's OK for one: approving this ADR is that OK.

## Open questions

1. **Two line types in `chart`.** `line` plots a value per named x; `plot` plots points over a numeric or time x
   and streams. They are one kind now, with one title, legend and set of axis helpers, but an author still picks
   between two words. Accept (recommended), or fold `plot` into `line`: about 150 more lines across the three
   languages, three new refusals, and `x` and a series each become one of two shapes.
2. **`images` and `media` stay two.** Accept (recommended), or merge as `media` with `items`: about 300 lines,
   three refusals, a changed `hero`, and a rename of every caller's `images`.
3. **v2.3.** `staging` is 91 commits past `v2.2`. Tag v2.3 from it before K1 merges (recommended), or let those
   commits ship first in 3.0.

## Slices

| | Issue | Blocked on | Lines, about |
|---|---|---|---|
| K1 | `text` takes `prose`; the groundwork: `old!` and `Block::OLD`, `Block::current`, the form before in `MediaType::write`, `lint/old-kind` with its fixtures and `docs/guard.md` pair, the mend, `SCHEMA_VERSION` 3 and its versioning row | — | +400 |
| K2 | `chart` takes `plot`: the `Chart` type, `Named`, `points` on either name | K1 | +250 |
| K3 | `chart` takes `boxplot` and `heat` | K2 | +120 |
| K4 | `nav` takes `sidebar`; the bar; this repo's old `nav` blocks rewritten | K1 | +250 |
| K5 | `choice` takes `chips`; the one payload rule | K1 | +250 |
| K6 | `steps`' `bars` are old; this repo's uses become rows | K1 | +60 |
| K7 | 3.0: the package version, `docs/consume.md`, the kinds page's `images` or `media` line | K1 to K6 | +20 |
| K8 | 4.0: the old names retired | a 3.x release, and each caller's migration issue closed | −1,500 |

Each of K1 to K6 changes the Rust type, the static page, the web, React, SwiftUI and the desktop in one PR, reruns
`just gen`, moves this repo's fixtures of its kind to the new name, and carries a For apps line. The line counts
are estimates from the size of each kind's view today.
Caller issues: each caller files its own migration issue from `usage.md`, section 9, with its own counts.

## Shared files

Nothing here is a hot file to convert, and no file becomes frozen or generated. What the slices share:

| File | Who edits it | Why it does not conflict |
|---|---|---|
| `crates/blocks/tests/guard.rs`, `docs/guard.md`, `crates/blocks/src/guard/mod.rs` (hot today) | K1 only | the rule reads `Block::OLD`; later slices add an `old!` line in their own kind file |
| `web/test/hooks.test.ts` (hot today: its fixture count, 76) | K1 only | K1 replaces the literal with the generated fixture list's length, so a new sample edits no test |
| `kind/core/mod.rs`, `gen/kinds.ts`, `Gen/Kinds.swift`, every fixture folder | all | generated: rerun `just gen`, never merged by hand |
| `ci/parity/known.txt` (hot today), `fixtures/stress/table.json`, `tree.rs`, `patch.rs`, `diff.rs` | K2 to K6 | each slice edits its own kinds' lines; an update round is a rerun |
| `crates/blocks/src/lib.rs` (`SCHEMA_VERSION`), `docs/schema/versioning.md` | K1 only | — |
| `Cargo.toml`, `package.json` (the version) | K7 only | — |

## The arch config (`arch.toml`)

K1 to K7 add no line: no layer, frozen file, generated file or collected folder changes.

K8 moves a plot's, a box plot's and a heat map's drawing out of the kinds folders and adds, in the same PR:

```toml
[[collect]]
dir = "web/src/render/chart"
glob = "*.ts"

[[collect]]
dir = "swift/Sources/BlocksUI/Chart"
glob = "*.swift"

[[collect]]
dir = "crates/blocks/src/site/chart"
glob = "*.rs"
```

The Rust types move to `crates/blocks/src/kind/chart/`, which the existing `crates/blocks/src/kind` `*/*.rs` line covers.
