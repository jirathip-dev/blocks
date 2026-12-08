# kinds merge: one kind for each job (#682)

## Summary

Decision: six kinds fold into four: chart takes plot, boxplot and heat as chart types, text takes prose, nav takes
sidebar, choice takes chips. steps keeps only the stepper; images and media stay two. Old names still draw through
3.x with a blocks check warning and go in 4.0: 42 kinds become 36.
Slices: seven issues: text with the groundwork first, then plot, boxplot and heat, nav, choice, steps, then the 3.0
version; an eighth retires the old names in 4.0. Each caller repo gets one migration issue.
Open questions: (1) chart keeps two line types, accept? (2) images and media stay two, accept? (3) tag v2.3 first?

## Read in this order

| File | What |
|---|---|
| `usage.md` | each pair in an app's Rust and JSON, before and after; what a handler receives; what `blocks check` prints; what any caller changes at its 3.0 bump |
| `adr.md` | the question, what exists, the options, the decision in ten parts, consequences, the open questions, the slices, the shared files, the `arch.toml` lines |
| `shapes.md` | the four survivors' types, the old names' list, what a version-2 client is sent, the fixtures |
| `boundaries.md` | which module may call which, where code lives and when it moves, what each renderer draws, the two statecharts, the rules and what holds each |

## The answer in one table

| Pair | Survives | The old name | An old block becomes |
|---|---|---|---|
| `chart`, `plot` | `chart` | `plot`, a second name through 3.x | `chart` with `chart: "plot"`; no field moves |
| `boxplot`, `heat` | `chart` | `boxplot`, `heat`, second names | `chart` with `chart: "box"` or `"heat"`; no field moves |
| `text`, `prose` | `text` | `prose`, a second name | `text` with the same `parts` |
| `nav`, `sidebar` | `nav` | `sidebar`, a second name | `nav`; a top bar is `nav` with `variant: "bar"` |
| `chips`, `choice` | `choice` | `chips`, a second name | `choice` with the same `name`; a single `selected` is a string |
| `images`, `media` | both | — | nothing: they stay two (`adr.md`, option 4) |
| `steps`' two jobs | `steps`, the stepper | its `bars` field, read through 3.x | a `section` of rows, each with `bar` |

## The issue's AC

| AC | Answer |
|---|---|
| each pair merged, or the ADR names why it stays two | six merged; `images` and `media` stay two, with the reason |
| old names work for one release with a warning, or every caller moves in the same PR | second names through 3.x, `lint/old-kind` warns; the one exception is the old `nav` shape, which has no caller and is rewritten in its slice |
| HTML and SwiftUI draw the merged kinds alike; `blocks check` passes on all fixtures | the survivor's view draws both halves in all five renderers in one PR; this repo's screens move to the new names in the same slice; the old names' kept samples warn, and a warning never fails the check |
| one issue per pair, filed from the approved ADR | K1 to K6, with K7 for the version and K8 for the removal (`adr.md`, Slices) |

## What is not decided here

- Full markdown in `text.markdown` on every renderer: it needs a markdown reader in TS and in Swift.
- A native chart in React, or a plot, box plot and heat map on the desktop: the gaps move under `chart` unchanged.
- `sheet` and `config`: the issue says nothing to do. They could get `old!` lines later and would then warn.

## What was read

blocks `staging` at `cdeee0ed`: `kind/` (macros, parts, the thirteen kinds), `wire.rs`, `docs/schema/versioning.md`,
`scripts/release.sh`, `publish.sh`, `compat.sh`, the pipelines, `arch.toml`, the hotspots report, the
`plot`, `image-choice` and `gauge` ADRs. Two read-only sweeps gave the rest: each kind's files, tests and fixtures
in the five renderers, and a checkout of each caller repo. I checked three caller files against the sweep by
hand; the other caller counts are the sweep's, and each belongs in that caller's own migration issue. Nothing was built or measured: the merge draws nothing new.
