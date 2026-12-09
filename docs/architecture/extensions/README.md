# extensions: one `Extensions` value per renderer (#794)

## Summary

Decision: no provider trait with a lifecycle. An app's or a package's kinds, islands and styles go in one plain
value, called `Extensions` on every platform, that merges with another and is handed to the renderer once. A kind or
an island named twice is refused; styles go in order. Local behaviour stays data in the screen, the look stays the app's.
Slices: four: Rust (the crate and the desktop renderer) with the package guidance and the skill page, which this
issue's impl lands; the web shell and React; SwiftUI; and at 4.0 the removal of today's calls, kept until then.
Open questions: none.

## Read in this order

| File | What |
|---|---|
| `usage.md` | how the callers read: a package and an app in Rust, on the web and in SwiftUI; what does not change |
| `adr.md` | the question, the inventory with file and line, what it shows, the four options, the decision in seven parts, the features table, the migration, consequences, slices, the `arch.toml` lines |
| `shapes.md` | the slots, the type on each platform, what is not in the bundle |
| `boundaries.md` | which module may call which and what enforces it; a bundle's statechart; one block at draw time |

## The answer in one table

| The issue asks | Answer |
|---|---|
| one registration bundle per platform | `Extensions`: a value built by chaining, merged with `and` / `extend` / `merging`, handed over once. Rust has a names half in `blocks` and a views half in `blocks-desktop`; the web has one for the HTML shell and one for React |
| a `ServiceProvider` trait (`config`, `register`, `boot`) | no: blocks has no container to call it and may not run code at a time of its own; `config` is the look, which is the app's; `register` is the value |
| all four extension kinds in it | three: kinds, islands, styles. Local behaviour has no registration on any platform today and gets none: it is data in the screen |
| the inventory | `adr.md`: 5 columns by 4 rows, each cell with file and line |
| `default-features = false` guidance | `adr.md`, "Features": blocks gets an explicit `default = []`; a package depends with `default-features = false`, keeps its own default empty and puts each renderer behind a feature. The same for npm `exports` and SwiftPM |
| no transport in `crates/blocks`, wasm budget intact | the new file has no dependency and no serde derive; S1's PR body carries `demo/client`'s wasm size before and after |
| a migration | `adr.md`, "Migration": each of today's calls is one line over the bundle through 3.x, deprecated, and goes at 4.0 |

## What is in a bundle

| Slot | A repeat | Rust core | Desktop | Web shell | React | SwiftUI |
|---|---|---|---|---|---|---|
| kinds | refused | a name | a draw function | a `Renderer` | a component | a `Draw` |
| islands | refused | none | a maker | an element class, defined by `mount` | a component | an `IslandDraw` |
| styles | the later one wins | none | a wrap per kind | stylesheets, in order | none | a `BlockStyle` per kind, a `FinishStyle` per finish |

## What was found here

- Local behaviour is registered nowhere: an `Expr` tree in the screen, three evaluators.
- `.appBlocks` replaces and `.islands` merges, so the outer of two packages' `.appBlocks` is dropped silently.
- A second view for one name silently wins on every platform.
- The desktop's `Kit` is already one bundle, but it holds the app's look, so a package cannot make one; a desktop
  app names each kind twice, for `Kit::kind` and for `check`.
- `BlocksSnapshot` copies each SwiftUI registration by hand.
- `blocks` has three features and no `default` line.

## The slices, in order

| | Slice | Counted lines | After |
|---|---|---|---|
| S0 | this folder | 0 | |
| S1 | Rust: `blocks::Extensions`, `blocks_desktop::Extensions`, `Kit::extensions`; `default = []`; `docs/consume/packages.md`; the skill page (this issue's impl) | about +90 | S0 |
| S2 | web: `extend`, `Extensions` for the shell and React, `mount` defines a bundle's islands | about +55 | S1 |
| S3 | SwiftUI: `Extensions`, `.extensions(_:)`, one environment entry for four, `Snapshot.extensions` | about +70 | S1 |
| S4 | at 4.0: today's calls are deleted | about -60 | S2, S3 |

S2 and S3 can run side by side. No hot file is touched; `adr.md` ends with the `arch.toml` lines.
