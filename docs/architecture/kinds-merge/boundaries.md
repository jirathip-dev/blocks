# kinds merge: boundaries and state (#682)

## 1. Which module may call which

```
kind/core/<old>.rs ──▶ kind                              its `listed!` and `old!` lines, its `current`, its form before
kind/core/mod.rs (generated) ──▶ every kind file         `Block`, `Block::KINDS`, `Block::OLD`, `Block::current`
kind/core/chart.rs ──▶ plot.rs, boxplot.rs, heat.rs      `Chart` holds their types; they do not know `Chart`
built.rs ──▶ Chart::unfit, Text::unfit, Nav::unfit, Choice::unfit
patch.rs, diff.rs ──▶ kind, wire                         `append` on a text with parts or an old prose;
                                                         `points` on a chart plot or an old plot
wire.rs ──▶ kind                                         `MediaType::write` at version 2 asks each block for its form before
guard/rules/old_kind.rs ──▶ Block::OLD                   the warning; it holds no name of its own
model/mend.rs ──▶ Block::current                         a model's old name is mended to today's, silently
site/kind/<old>.rs ──▶ site/kind/<survivor>.rs           one line, as `sheet.rs` calls `modal::draw` today
site/kind/chart.rs ──▶ site/kind/{plot,boxplot,heat}.rs  by the `chart` word; `text.rs` ──▶ `prose.rs` for parts
web/src/render/kind/<old>.ts ──▶ render/kind/<survivor>.ts        one line, as `sheet.ts` today
web/src/core/apply.ts ──▶ gen/kinds.ts (the old list)    `append` and `points` find their block under either name
BlocksUI/Kind/<Old>.swift ──▶ Kind/<Survivor>.swift      a typealias, as `Config.swift` today
blocks-desktop/src/draw/<old>.rs ──▶ draw/<survivor>.rs  `DRAW = super::<survivor>::DRAW`, as `sheet.rs` today
an app ──▶ the survivors' builders                       never `Block::OLD`, never an old variant in new code
```

No layer of `arch.toml` changes: every arrow above is inside `kind`, or from a layer that may use `kind`
today (`built`, `wire`, `patch`, `diff`, `guard`, `model`, `site`).

## 2. Where the code lives, and when it moves

| | 3.x | 4.0 |
|---|---|---|
| A survivor's view | gains a branch: `chart` by its word, `text` on `parts`, `nav` by `variant`, `choice` on `name` | unchanged |
| An old name's view file | stays in the kinds folder; a plot's, a box plot's and a heat map's drawing stay in it, called by `chart` | `prose`, `sidebar` and `chips` files are deleted, what they drew already lives in the survivor; `plot`, `boxplot` and `heat` move to a `chart/` folder beside the kinds folder, since a file in the kinds folder is a kind |
| `steps`' bar | drawn as today | deleted; the shared meter helper stays with `row` |
| Each renderer's own short markdown reader for `text.markdown` | untouched | untouched |

So no file moves in 3.x, and each slice edits its own kinds' files. What they share is listed in `adr.md`, "Shared files".

## 3. What each renderer draws

No renderer gains or loses a drawing. A survivor is drawn natively wherever both halves were; where one half was a
fallback, that form of the survivor is the same fallback, and `ci/parity/known.txt` says so under the new name.

| Survivor | Static page, web, SwiftUI | React | Desktop (egui) |
|---|---|---|---|
| `chart` | all eight words | the fallback for every word, as for all four kinds today | the five named words; the fallback for `plot`, `box`, `heat` |
| `text` | all three contents | all three | all three |
| `nav` | both variants | both | both |
| `choice` | buttons, tiles, chips | all three | all three; tiles by their labels, as today |
| `steps` | the stepper | the stepper | the fallback, as today |

A drawn tree's roles and names must not change: a text with parts has the tree prose has today, a side nav and a
bar are both `navigation`, a chips row is the group of pressed buttons it is today. `blocks-shot --check` and
`blocks-snap --check` hold that on the new samples, against the old names' kept fixtures.

## 4. The life of an old name

```mermaid
stateDiagram-v2
    [*] --> Kind
    Kind --> Old: 3.0, the slice that merges it
    Old --> Gone: 4.0, the removal slice
    Gone --> [*]

    Kind: 2.x, a kind of its own
    Old: 3.x, a second name
    Gone: 4.0, a retired name
```

| | Read | Drawn | Written by the crate's builders | `blocks check` | A model's screen |
|---|---|---|---|---|---|
| Kind (2.x) | yes | by its own view | yes | quiet | kept |
| Old (3.x) | yes | by the survivor's view | no: no builder makes one | `lint/old-kind`, a warning | mended to the survivor |
| Gone (4.0) | no: refused by name, with the fix text; no app kind may take the name | — | no | the refusal, an error | mended to the survivor |

A name is never Old in one renderer and Kind in another: the slice that merges it changes all five in one PR.

## 5. Who is sent what

```mermaid
stateDiagram-v2
    [*] --> Asked: a client's Accept names its version
    Asked --> Today: 3
    Asked --> Before: 2
    Asked --> Refused: 1 or older
    Today: today's names (and any old name the app still writes)
    Before: every block under its 2.x name
    Refused: update the app
```

`MediaType::pick` already makes this choice; only `Before` gains work (`shapes.md`, section 7). A 3.x client reads
both spellings, so an app may move its server and its clients in either order.

## 6. The rules and what holds each

| Rule | Held by |
|---|---|
| An old name reads, draws as its survivor and has the survivor's tree | the old names' fixtures, kept through 3.x: the tree, HTML and Swift fixture checks at every PR head |
| `current` then the form before gives the old block back | a test over `Block::OLD` and the samples |
| A new screen in this repo uses no old name | `blocks check` on `fixtures/screens`, `site/`, `demo/` and `examples/`: `lint/old-kind` is not in their baseline |
| A 2.x client still reads a 3.0 server | the `compat` pipeline at every PR head |
| HTML and SwiftUI draw a merged kind alike | the web and Swift harness checks and the look check, on the new samples |
| No 3.0 is tagged with a merge missing | `scripts/release.sh`: K1 sets `SCHEMA_VERSION` 3 and leaves the package version at 2.3.0, so no tag is made until K7 sets 3.0.0 |
| An old name does not outlive 3.x | a test: no row of `Block::OLD` whose `gone` is at or under `SCHEMA_VERSION` is still in `Block::KINDS` |
| A retired name is never reused | the row stays in `Block::OLD` for good; reading a block of that `type` is refused with the row's fix text |
