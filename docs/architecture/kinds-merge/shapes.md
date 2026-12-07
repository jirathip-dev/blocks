# kinds merge: the shapes (#682)

Types are sketches of `crates/blocks/src/kind/core/`; `just gen` writes the schema, the TS and the Swift from them.
One rule shapes every merge: **an old block, with only its `type` changed and at most one word added, is a valid
block of the kind that takes it.** So an old name needs no converter in any language: it is a second name.

## 1. `chart`

```rust
/// A chart: series over named x values, a line plot over numbers, a box plot or a heat map.
pub enum Chart {              // on the wire: one object, told apart by its `chart` word
    Plot(Plot),               // "plot"
    Box(Boxplot),             // "box"
    Heat(Heat),               // "heat"
    Named(Named),             // "bar" | "stacked" | "line" | "combo" | "donut"
}

kind! { pub struct Named { /* today's Chart, field for field: id, title, chart: ChartKind, x, series, era,
                              format, currency, lang, selected, empty, tap, move */ } }
// Plot, Boxplot, Heat: today's structs, field for field.
impl From<Named> for Chart {}  impl From<Plot> for Chart {}  impl From<Boxplot> for Chart {}  impl From<Heat> for Chart {}
```

- A misfit names its field in its own type: `chart: "plot"` with no `series` says so, never "no `x`".
- A `chart` word no client knows reads as `Named` and draws as a bar chart when it fits, as today.
- `Chart` gives the block's `id`, `more`, `unfit` and `fallback` from the type inside; the `kinds!` macro asks it
  through `Fit` instead of reading fields.
- `points` grows a chart whose word is `plot`. `diff` writes it for that pair, as it does for two plots today.

## 2. `text`

```rust
kind! {
    /// Text: short markdown, a tree of parts, or a plain styled line.
    pub struct Text {
        id: Option<String>,
        markdown: Option<String>,        // unchanged
        parts: Option<Vec<Part>>,        // new: prose's tree, drawn as prose draws it today
        streaming: Option<bool>,         // new: prose's; only with parts
        text: Option<String>,            // unchanged, with size, weight, font, tone, center, top
        style: Option<TextStyle>, until: Option<String>, size: Option<Number>, weight: Option<String>,
        font: Option<String>, tone: Option<Tone>, center: Option<bool>, top: Option<Number>,
    }
}
impl Text { pub fn read(markdown: &str) -> Vec<Part>; }   // was Prose::read
```

- `Part`, `Span` and `CellAlign` are unchanged.
- Unfit: more than one of `markdown`, `parts` and `text`; `streaming` without `parts`.
- `append` grows a text that has `parts`. On a text without them it is the shape error it is today on a non-prose.

## 3. `nav`

```rust
words!(NavVariant { Side, Bar });

wire! { pub struct NavBadge { count: u64, tone: Option<Tone> } }                          // was SideBadge
wire! { pub struct NavLink  { label: String, href: String, icon: Option<String>, image: Option<String>,
                              current: Option<bool>, badge: Option<NavBadge> } }            // was SideLink
wire! { pub struct NavItem  { label: String, href: Option<String>, icon: Option<String>, image: Option<String>,
                              current: Option<bool>, badge: Option<NavBadge>, open: Option<bool>,
                              children: Option<Vec<NavLink>> } }                            // was SideItem
wire! { pub struct NavGroup { title: Option<String>, links: Vec<NavItem> } }               // was SideGroup

kind! {
    /// Navigation: a side nav (an icon rail, a drawer on a phone), or with `variant` "bar" one row of links.
    pub struct Nav {
        id: Option<String>,
        label: String,
        brand: Option<NavLink>,
        groups: Vec<NavGroup>,
        footer: Option<Vec<NavLink>>,
        empty: Option<String>,
        pinned: Option<bool>,
        variant: Option<NavVariant>,
    }
}
```

- This is today's `Sidebar` plus `variant`. The default is the side nav, so an old `sidebar` block needs no word.
- A bar draws the brand, every group's links in order (icon, label, badge, current) and the footer's links at its
  end. A group's title names the group to assistive technology and is not drawn.
- Unfit: a bar with `children` on an item, or with `pinned`.
- Today's `nav` shape (`links`, no `label`) is not read at 3.0: no caller writes it (`usage.md`, section 9), and the
  slice rewrites this repo's own.

## 4. `choice`

```rust
/// What is picked: one value, or several under `multi`.
#[serde(untagged)]
pub enum Picked { One(String), Many(Vec<String>) }

kind! {
    /// Options to pick from: buttons that send an answer, a grid of pictures, or chips kept under a name.
    pub struct Choice {
        id: Option<String>,
        options: Vec<ChoiceOption>,
        action: Option<String>,          // was required
        name: Option<String>,            // new: chips'; the state key and the key the pick is sent under
        multi: Option<bool>,             // new: chips'
        selected: Option<Picked>,        // was a string; chips' was a list
        question: Option<String>, recommended: Option<String>, other: Option<Other>,
        default: Option<ChoiceDefault>, values: Option<Fields>,
    }
}
```

- `ChoiceOption` is unchanged; `ChipOption` (`value`, `label`) is its subset and goes.
- How it is drawn has no field: an option with a picture makes tiles; else a `name` makes chips; else buttons.
- A pick sends `action` with the block's `values`, the option's `values` and the pick under `name`, else under
  `choice`: a string, or a list under `multi`. With a `name` the pick is also put in local state under it, where
  `show` and `enabled` read it, as chips' is today. With no `action` nothing is sent.
- A list of one in `selected` without `multi` reads as that one, so an old single-pick `chips` block fits.
- Unfit: neither `action` nor `name`; `multi` without `name`; `multi` with `other` or `default`.

## 5. `steps`

Unchanged at 3.0; `bars` is old and warned about. At 4.0:

```rust
kind! {
    /// A stepper of named steps with its current one; `style` "dots" draws a compact track of dots.
    pub struct Steps { id, title, steps: Vec<Stage>, current, done, style, fallback }     // no bars
}
```

`Bar` stays: it is `row`'s `bar`. A bar's `label`, `sub` and percent become its row's `title`, `subtitle` and `value`.

## 6. The old names

```rust
/// A name or a field that still reads and draws, and what to write instead.
pub struct Old { pub was: &'static str, pub field: Option<&'static str>, pub write: &'static str, pub gone: u8 }

impl Block {
    /// The old names, from each kind file's `old!` line.
    pub const OLD: &[Old];
    /// The block under today's names: an old one as the kind that took it; any other as it is.
    pub fn current(self) -> Block;
}
```

| `was` | `field` | Held as | `current` gives | `write` (the warning's fix) |
|---|---|---|---|---|
| `plot` | | `Block::Plot(Box<Plot>)` | `Chart::Plot` | `chart` with `chart: "plot"` |
| `boxplot` | | `Block::Boxplot(Box<Boxplot>)` | `Chart::Box` | `chart` with `chart: "box"` |
| `heat` | | `Block::Heat(Box<Heat>)` | `Chart::Heat` | `chart` with `chart: "heat"` |
| `prose` | | `Block::Prose(Box<Text>)` | `Block::Text` | `text` with the same `parts` |
| `sidebar` | | `Block::Sidebar(Box<Nav>)` | `Block::Nav` | `nav` |
| `chips` | | `Block::Chips(Box<Choice>)` | `Block::Choice` | `choice` with its `name` |
| `steps` | `bars` | `Block::Steps` | a `section` of rows, each with its `bar` | a row with `bar` for each |

Each is declared where `sheet` and `config` are today, in its kind's file, with one more line:

```rust
listed! { 39: #[doc = "The chart kind's plot under its older name: write `chart` with `chart: \"plot\"`."] Plot(Plot) = "plot" }
old! { "plot" => "`chart` with `chart: \"plot\"`", gone: 4 }
```

`old!` expands to nothing; `just gen` reads it as it reads `listed!` and writes `Block::OLD` into
`kind/core/mod.rs`, and the same list into `web/src/gen/kinds.ts` and `Gen/Kinds.swift`.

At 4.0 the `listed!` line and the views go and the `old!` line stays: the name is retired. A block of a retired
`type` is refused on read with the row's `write` text, in place of being kept as an app's kind, and an app cannot
register a kind under it.

## 7. The form before, for a client at version 2

`MediaType::write` already writes the form before (an answer's toast). At version 2 it also rewrites each block,
in a screen and in the `screen`, `replace` and `insert` ops that carry one:

| A 3.0 block | A version-2 client gets |
|---|---|
| `chart` with word `plot`, `box` or `heat` | `plot`, `boxplot` or `heat`, without the word |
| `text` with `parts` | `prose` with its `id`, `parts` and `streaming` |
| `nav`, side | `sidebar`, without `variant` |
| `nav`, bar | today's `nav`: the brand's label and page, every link's label, page and `current` in one list |
| `choice` with a `name` | `chips`: `name`, `multi`, `action`, `selected` as a list, each option's `value` and `label` |
| a row with `bar` | as it is: an older client ignores `bar` and draws the row |
| `append`, `points` | as they are: they name an id, and the block under it is written the old way |

`current` then the form before gives back each old sample; a test holds that for every row of `Block::OLD`.

## 8. The wire version

`SCHEMA_VERSION` is 3. `docs/schema/versioning.md` gains the row: "3: six kinds are written under four names
(`chart`, `text`, `nav`, `choice`); one version behind gets each under its old name".
The version cases in `fixtures/protocol` (`version-before`, `version-app`, `version-server`) move up one version;
`compat` runs the last 2.x release on them at every PR head, which is where K1 proves what a 2.x client gets.

## 9. Fixtures

| | 3.x | 4.0 |
|---|---|---|
| The old names' samples, trees, HTML and stress rows | stay as they are: they are the proof an old name draws | deleted |
| New samples | `chart-plot`, `chart-box`, `chart-heat`, `text-parts`, `nav-bar`, `choice-chips`, `choice-multi`; `nav` is the side sample | stay |
| Stress rows | `chart`'s rows cover each word; `text`'s cover `parts`; `nav`'s and `choice`'s cover both forms | the old names' rows go |
| `fixtures/guard/bad/lint/old-kind.json`, `fixed/…` | one block of each old name, and the same screen in today's names | stays while `OLD` has a row |
