# terminal: the data shapes (#499)

Written as the Rust the crate will hold; `just gen` derives the schema, the TS and the Swift from it. The
macros are the crate's own: `wire!` and `kind!` skip an absent optional field, `words!` keeps an unknown word.

## 1. The kind

```rust
listed! { 41: Terminal(Terminal) = "terminal" }

words!(CursorShape { Block, Bar, Underline });

/// A colour: a palette index (0 to 15 the named colours, up to 255 the xterm palette) or `[r, g, b]`.
#[serde(untagged)]
pub enum TermColour {
    Index(u8),
    Rgb([u8; 3]),
}

wire! {
    /// Cells of one row that share a pen; `cells` is their width when it is not one per character.
    pub struct TermRun {
        text: String,
        fg: Option<TermColour>,
        bg: Option<TermColour>,
        bold: Option<bool>,
        italic: Option<bool>,
        underline: Option<bool>,
        inverse: Option<bool>,
        cells: Option<u16>,
        link: Option<String>,
    }
}

wire! {
    /// One row of the grid, left to right; no runs is a blank row.
    pub struct TermRow {
        runs: Vec<TermRun>,
    }
}

wire! {
    /// Where the cursor is, from 0, how it is drawn, and whether it is.
    pub struct TermCursor {
        row: u16,
        col: u16,
        shape: Option<CursorShape>,
        hidden: Option<bool>,
    }
}

kind! {
    /// A live terminal: a grid of styled rows its source keeps, a cursor, and what is typed sent as one action.
    pub struct Terminal {
        id: Option<String>,
        title: String,
        cols: u16,
        rows: Vec<TermRow>,
        cursor: TermCursor,
        input: Option<String>,
        history: Option<Vec<TermRow>>,
        earlier: Option<Page>,
    }
}
```

| Field | Means | Absent |
|---|---|---|
| `title` | the accessible name, the fallback's title | required |
| `cols`, `rows` | the grid: `cols` wide, one entry per row, top down | required; `Terminal::blank(title, cols, rows)` makes blank rows |
| `cursor` | its cell, its shape, `hidden` | required; `shape` absent is a block |
| `input` | the action that carries what is typed | read-only: nothing typed is sent, no keys row, it says read-only |
| `history` | rows above the screen, oldest first, drawn above it in the same scroller | none held |
| `earlier` | a `Page` (the crate's): the action and the app's cursor for the rows above `history` | the source holds no more |

`Terminal::unfit` refuses, and `Built::check` reports: `cols` or the number of rows outside 1 to 500; a cursor
outside the grid; `history` over `Terminal::HISTORY` (2,000 rows); a `link` that is no link `Built::check` allows.
A row wider than `cols` is not refused: a renderer clips it at the grid's edge.

`Terminal::fallback`: the title, and as subtitle the text of the cursor's row, or of the last row that is not blank.

The accessible role is `log`, the name is `title` (`tree.rs`'s `ROLES`).

## 2. The op

```rust
wire! {
    /// The grid's size in cells.
    pub struct TermSize {
        cols: u16,
        rows: u16,
    }
}

wire! {
    /// A row of the grid by its index, with its new runs.
    pub struct PaintRow {
        at: u16,
        runs: Vec<TermRun>,
    }
}

wire! {
    /// What changed in a terminal: rows that left the top, a new size, changed rows and the cursor.
    pub struct Paint {
        id: String,
        drop: Option<usize>,
        scrolled: Vec<TermRow>,
        size: Option<TermSize>,
        rows: Vec<PaintRow>,
        cursor: Option<TermCursor>,
    }
}

pub enum Op {
    // …
    Paint(Paint),
}
```

`Terminal::paint(&mut self, p: &Paint) -> Result<(), String>` is the one rule, used by `apply`, by the TS and
Swift ports, and by an app's adapter on its own block. In this order:

1. **History.** Drop `drop` rows from the front of `history`, then add `scrolled` at its end.
2. **Size.** With `size`: `cols` becomes its `cols`, and `rows` becomes that many blank rows.
3. **Rows.** Each entry replaces row `at`.
4. **Cursor.** With `cursor`: it replaces the cursor.

It does not fit, and then changes nothing: the id is no terminal; `drop` is over the rows held; `history`
would pass 2,000; a `size` outside 1 to 500; an `at` at or past the number of rows; a cursor outside the grid.
An empty `scrolled` or `rows` is left out on the wire, as `append`'s `parts` is.

A keystroke's frame:

```json
{ "k": "/terminal/owner-1", "from": 88, "rev": 89, "ops": [
  { "op": "paint", "id": "term",
    "rows": [{ "at": 3, "runs": [{ "text": "~/blocks ", "fg": 4, "bold": true }, { "text": "$ ls" }] }],
    "cursor": { "row": 3, "col": 13 } }
] }
```

## 3. What `diff` writes

For a terminal that is in both screens under one id:

| Changed | `diff` writes |
|---|---|
| `title`, `input`, `earlier` | a `merge`, before the `paint` |
| `history`, and the old one less a front is the start of the new one | `drop` (the smallest that fits) and `scrolled` |
| `history` any other way (a fetched page put in front, dropped whole) | a `merge` of `history` |
| `cols`, or the number of rows | `size`, and every row that is not blank |
| rows, same size | each row whose runs differ |
| `cursor` | `cursor` |

One `paint` at most per terminal per frame. `diff` checks the ops rebuild the new screen, as for every op.
`wire::old` turns a frame's paints on one terminal into one `replace` of it.

## 4. The events

```rust
wire! {
    /// A key that is no text: a name of `TermKey::NAMED` or one character, with the modifiers held.
    pub struct TermKey {
        key: String,
        ctrl: Option<bool>,
        alt: Option<bool>,
        shift: Option<bool>,
    }
}

/// One thing done in a terminal; its `input` action carries them in order as `values.events`.
#[serde(tag = "on", rename_all = "lowercase")]
pub enum TermEvent {
    Text { text: String },
    Key(TermKey),
    Paste { text: String },
    Resize { cols: u16, rows: u16 },
    Focus,
    Blur,
}
```

`TermKey::NAMED`: `enter`, `tab`, `esc`, `backspace`, `delete`, `insert`, `up`, `down`, `left`, `right`, `home`,
`end`, `page-up`, `page-down`, `f1` to `f12`.

The action a renderer sends after `ls`, Enter, Ctrl-C:

```json
{ "screen": "terminal/owner-1", "block": "term", "action": "type", "values": { "events": [
  { "on": "text", "text": "ls" },
  { "on": "key", "key": "enter" },
  { "on": "key", "key": "c", "ctrl": true }
] } }
```

The `earlier` action is a list's: `{ "action": "earlier", "block": "term", "values": { "cursor": "1200" } }`.

## 5. The rules every renderer shares

Each is a pure function with its cases in `fixtures/terminal/`, run in each language that has it.

| Rule | Says | Rust | TS | Swift |
|---|---|---|---|---|
| `paint` | part 2 | yes | yes | yes |
| `colour(c)` | a token's name for 0 to 15, else `[r, g, b]`: 16 to 231 the cube with levels 0, 95, 135, 175, 215, 255; 232 to 255 the greys `8 + 10 n` | yes, and the generated table | generated table | generated table |
| `fit(width, height, cell_w, cell_h)` | `cols` and `rows`: each floored, held to 1 to 500 | yes | yes | yes |
| `typed(key, mods, text)` | the event a key press is, or none (below) | yes (egui) | yes | yes |
| `batch(events)` | neighbours joined: `text` with `text`; of `resize`s the last | yes | yes | yes |
| `outbox` | statechart 2 of `boundaries.md`: events and answers in, actions out | no: the egui stage has no answers | yes | yes |
| `copied(rows, from, to)` | the characters from one place to another: row by row, trailing blanks dropped, joined by a newline | yes | yes | yes |
| `column(run)` | a run's width: `cells`, else its number of Unicode scalars | yes | yes | yes |

What a key press is:

| Pressed | Event |
|---|---|
| a character, with no `ctrl` or `alt` (Shift is in the character) | `text` |
| a committed composition (an IME, dictation, autocorrect) | `text` |
| a name of `TermKey::NAMED`, with any of `ctrl`, `alt`, `shift` | `key` |
| `ctrl` with a character | `key`, the character in lower case |
| `alt` with a character | the same; but on an Apple keyboard Option types its own character, as `text` |
| the platform's paste (its shortcut, its menu, the keys row's `paste`) | `paste`, the clipboard's text as it is |
| the platform's copy with a selection; Cmd, Win or Meta with anything | none: the host's own |

The named colours, as the starting table (`Terminal::TOKENS`; the design may change which token, in this one place):

| Index | 0 | 1, 9 | 2, 10 | 3, 11 | 4, 12 | 5, 13 | 6, 14 | 7, 15 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| Token | `--bg` | `--r` | `--g` | `--a` | `--link` | `--p` | `--c` | `--fg` | `--mute` |

No `fg` is `--fg`; no `bg` is the terminal's surface, `--bg`.

## 6. The fixtures

**The two samples** (`sample()` in the kind's file; `just gen` writes `fixtures/blocks/`, the trees and the HTML):

| | `terminal` | `terminal-watch` |
|---|---|---|
| Is | the owner's shell: 60 by 16, `input: "type"` | an agent's terminal: 48 by 12, no `input`, 8 rows of `history`, an `earlier` |
| Rows | a prompt; a listing in the eight named colours and their bright eight; a bold, an italic, an underlined and an inverse run; a row of the 256 palette and one of `[r, g, b]`; a row with wide characters between two box edges, with `cells`; a run with a `link` | a build's log in two colours |
| Cursor | a block at the end of the prompt | `hidden` |

**The stress rows** (`fixtures/stress/table.json`): `long` on `title`; `empty` on `rows` (a blank grid); `many`
on `history` (2,000 rows).

**By hand, in `fixtures/terminal/`**: `paint-rows`, `paint-size`, `paint-cursor`, `paint-scrolled`, and the ones
that do not fit, `paint-drop-over`, `paint-history-over`, `paint-at-over`, `paint-cursor-out`, `paint-no-terminal`;
`colour.json`, `fit.json`, `typed.json`, `batch.json`, `outbox.json`, `copied.json`.

**Generated**: `fixtures/terminal/stream.json`, a 10 s session as frames at 20 a second on an 80 by 24 grid: a
line typed, output that scrolls with `scrolled` rows, a resize, a full-screen program. Three languages apply it
and end on the crate's screen; HTML's perf check and the showcase play it.

**Shots**: both samples at 390 and 1,440, light and dark, by each renderer's harness.

**The harness steps** (`tree.rs`'s `Step`, new in T1): `key` (`id`, `key`, `ctrl`, `alt`, `shift`, and `via`:
`keyboard`, or `row` for the keys row's button of that name) and `paste` (`id`, `text`). `type`, `scroll`,
`frame`, `refuse`, `clock` and `shot` exist. `usage.md` part 6 has the script and the `sent` it expects.
