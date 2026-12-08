# ADR: a terminal kind (#499)

## Summary

Decision: a new core kind, terminal. The block holds the screen as rows of styled text with a cursor, and it arrives
on the stream blocks already has. One new op changes only the rows that changed. What the user types goes out as one
ordinary action, in order. Scrollback stays with the source and is fetched when the reader scrolls up. A terminal with
no input action is read-only. Every renderer draws the phone's extra-keys row itself. Slices: the core on this branch;
then HTML, React, egui and SwiftUI, one issue each; then the chat app's tab; one terminal-service issue. Open
questions: (1) a design stage on the HTML issue, reused by the other three? (2) the extra keys: one fixed set?

## Note, 2026-12-07

The chat app's web client is gone (an issue in the chat app), so its web terminal tab and the web half of its keys
rows no longer apply; the chat app's terminal is its SwiftUI view only. The text below stays as the record.

## Question

What is a terminal as blocks data, so that four renderers draw the same live screen and send the same input,
with no emulator, no transport and no scrollback store in any of them?

Decided by the owner before this ADR: it is a shared core kind, not an app island; this ADR comes first, then
an issue per renderer and a chat app issue.

## What exists, read from the code

- The terminal service keeps the screen. `screen.watch` writes at most 20 updates a second: `seq`, `full`, `rows`,
  `cols`, `cursor`, a `scrollback` count and the rows that changed, each as runs of one pen (`text`, `fg`, `bg`,
  `bold`, `italic`, `underline`, `inverse`). It sends no cursor shape, no title, no cell widths, no links. Scrollback
  is `read` with `history`: plain text. Input is `terminal.input` (text), `terminal.keys` (names) and
  `terminal.resize`.
- The chat app's tab draws those runs as spans, replaces a changed row, keeps a hidden text field for typing, posts
  text and keys through one promise chain to keep their order, fits the grid to the box 300 ms after it settles,
  and fetches the whole scrollback as text behind an `earlier lines` button. Its iOS view draws text only.
- blocks streams a screen as frames of ops. A new kind and a new op keep the wire version; a client that does
  not know an op asks for the whole screen (`docs/schema/versioning.md`). `plot` (#351) is the precedent: the
  block holds the data, one op grows it, `diff` writes the op, every renderer draws once per frame in place.
- Input leaves a renderer as an `Action`: `screen`, `block`, `action`, `values`. A list's next page is a `Page`:
  an action and the app's cursor, asked for once when its last row comes into view.
- A scheme has 19 colour tokens and every theme pack sets all of them. Renderers may not write a raw colour.
- `Shelf::put` costs the whole screen each time: it serializes it, parses the old one and diffs (`measured.md`).

## Options

### 1. Where the screen comes from

| | A. In the block, on the stream blocks has | B. A side channel the block names |
|---|---|---|
| A renderer needs | nothing new: frames reach it already | a connection of its own, written four times |
| Reconnect, gaps, lost frames | the mirror's rules, tested by `just sim` | a second protocol with its own |
| The transport ban (in `rules.md`) | kept | broken, or the app hands in a hook: an island again |
| Cost on the server | a `put` per update, the whole screen each time | none in blocks |

### 2. How a changed row reaches a client

Measured on a screen that holds one terminal (`measured.md`):

| | A. `merge` of `rows`, as today | B. A new op with the changed rows |
|---|---|---|
| One key typed at 80 by 24 | 4.1 KB | about 0.25 KB |
| One row changed at 200 by 60, full colour | 44.5 KB | about 0.8 KB |
| The cursor moved | a `merge`: the block through JSON and back in Rust and Swift | a field of the same op |
| What every client must agree on | nothing | counting rows |

### 3. Scrollback

| | A. Sent with the frame | B. Fetched on scroll, held in the block | C. The source moves a window |
|---|---|---|---|
| Scrolling | local and smooth | local and smooth once fetched | a round trip per step; no momentum on a phone |
| The first frame and each reconnect | carry it all: 170 KB per 1,000 lines | carry what was fetched | the screen only |
| Each `put` while it is held | 7 to 8 ms per 1,000 lines, 20 times a second | the same, only after a reader asked | as without it |
| Two readers of one terminal | share it | share it | need a screen each |
| the terminal service today | cannot say which rows left the top | plain text by `read` | cannot serve a styled window |

### 4. How input leaves

| | A. One action, a list of events in order | B. An action per kind of event | C. A new upstream channel |
|---|---|---|---|
| `ls` then Enter arrive in order | one list | two posts that may cross | its own ordering |
| New for a renderer | nothing: `act` | nothing | a second transport, four times |
| New for an app | one `match` | five handlers | a second endpoint |

### 5. The extra keys a phone keyboard lacks

| | A. The kind's row | B. The app's blocks under it |
|---|---|---|
| Written | once per renderer | once per app, per renderer it ships |
| Sits on the on-screen keyboard, keeps the typing focus | the view owns both | a `chips` block cannot: a tap moves focus and the keyboard closes |
| A sticky `ctrl` | view state | needs a round trip to arm |
| An app's own keys | question 2 | free |

## Decision

1. **A core kind, `terminal`**, as the owner decided. It draws the grid, the keys row, the way to earlier lines
   and back, and a read-only mark. It draws no tabs, picker, close button or lock: those are the app's blocks.
2. **The screen is `rows`, top down, each a list of runs.** The grid is `cols` wide and as tall as `rows` is
   long, so no size field can disagree with the rows. A run is `text` and its pen. A row with no runs is blank.
3. **Colours are three kinds.** No colour is the terminal's own foreground or background. An index 0 to 15 is a
   scheme token through one generated table, so a terminal follows light and dark and no scheme gains a token.
   An index 16 to 255 and `[r, g, b]` are the colour itself, worked out by one shared rule. `inverse` swaps the
   two after that. Bold is weight only.
4. **The cursor, the title, read-only.** `cursor` is required: `row`, `col`, a `shape` and `hidden`. It does not
   blink. `title` is required: it is the accessible name and the fallback's line. There is no `read_only`
   flag: a terminal with no `input` action is read-only, so the flag and the action cannot disagree.
5. **The same stream** (1A). The block is the full frame; `Shelf`, `Mirror`, `Replica` and `Stage::set` keep
   their signatures. An app puts a terminal alone on its screen, so a `put` costs the terminal and no more.
6. **One new op, `paint`** (2B): a terminal's id, then any of a new `size`, the rows that changed, the cursor,
   and the rows that left the top. It counts and copies; a client works nothing out (`shapes.md`). One update
   from the source is one op. A `paint` that does not fit changes nothing and is a gap, as for any op.
7. **`diff` writes it; a core in the view's own process may write it itself.** `wire::old` turns a terminal's
   paints into one `replace`. The wire version stays 2. Every renderer draws a terminal at most once per display
   frame and only the rows that changed.
8. **Scrollback is kept by the source and fetched on scroll** (3B). `earlier` is a `Page`: the renderer sends
   its action once when the reader reaches the top of what is held. The app answers by putting those rows in
   `history`. While `history` is held, `paint` carries the rows that leave the top, so it stays joined to the
   screen. `history` holds at most 2,000 rows; the app drops from its front. Where the reader is scrolled to is
   the view's own.
9. **Input is one action** (4A): the block's `input`, with `values.events`, a list in the order it happened:
   `text`, `key` (a name or one character, with `ctrl`, `alt`, `shift`), `paste`, `resize`, `focus`, `blur`.
   One shared rule says which key press is text and which is a key. The host's own shortcuts are never sent.
10. **Order and loss.** A renderer has one input action in flight per terminal and batches what is typed
    meanwhile. A send that fails drops its batch and what waited behind it: keys typed into a dead line are
    never replayed later. What is typed is never stored, logged or kept as a draft.
11. **Selection and copy are the view's.** Nothing is sent. One shared rule says what a copy holds: the selected
    characters row by row, trailing blanks dropped, rows joined by a newline. A read-only terminal selects and
    copies too. A selected row that is painted again keeps its selection while its text is unchanged (the row's
    runs' text joined, pens ignored), so text can be copied from a busy terminal; a row whose text changed loses it.
12. **A link is data.** A run's `link` is its URL, set by the source. No renderer searches text for one. It
    opens as any blocks link does, and only a URL `Built::check` allows.
13. **At 390 the keys row is the kind's** (5A), on a device whose keyboard is on the screen: `esc`, `tab`, a
    sticky `ctrl`, the four arrows, `^C`, `paste`. A grid wider than the box scrolls sideways; a pinch changes the
    font size, which fits a new size and sends it. A read-only terminal shows no row.
14. **The grid is the source's.** A renderer never measures a character, reads an escape code, opens a
    connection or keeps a line the block does not hold. A run says its width in cells when that is not one per
    character. The rules every renderer shares are written once per language and held together by
    `fixtures/terminal/`. Two gates: HTML plays the stream fixture with every frame in 16.7 ms and each patch
    in 4 ms; Swift applies each of its frames in 2 ms.

## Consequences

- An app over the terminal service is a small adapter: one update becomes one `Paint`, one event becomes one
  terminal-service call (`shed.md`). The chat app deletes `tab.js` and its native terminal view; the terminal
  service's desktop app writes neither.
- Output that scrolls changes every row, so each update is the whole screen: about 4 KB at 80 by 24, 20 times a
  second. The terminal service does the same today. Saying "the rows moved up by n" instead would take a new op later,
  not a new field of `paint`: an old client ignores a field it does not know and would go wrong silently.
- For the same reason the rows that leave the top are in the op from the start, though the terminal service cannot
  fill them with styled rows yet.
- `Shelf::put` costs the whole screen. A terminal with 1,000 fetched lines costs 7 to 8 ms a `put`. An app
  fetches in pages, caps what it holds and may drop `history` when nobody reads it. A `put` that takes ops is a
  later issue for every streamed kind, not this one.
- A client built before `paint` asks for the whole screen on every frame and draws the fallback: the title and
  the cursor's row as text. An app ships its clients first, as for `append` and `points`.
- Two clients of one shell have two sizes. blocks only reports each client's fit and its focus; which size the
  shell takes is the app's rule. A renderer sends a size when its own fit changes, or when it gains focus and
  its fit is not the grid; never because a frame changed the grid. So two clients cannot fight in a loop.
- A program that asks for the mouse gets none: the wheel scrolls the view. A `mouse` event can be added later.
- The sixteen named colours come from nine scheme tokens, so a bright colour and its plain one are the same.
- Until the terminal service sends them: the cursor is always a visible block, the title is the terminal's name, a wide
  character can push a row out of line, fetched lines have no colour and nothing is a link.
- The chat app's `history` button (its last 20 typed lines) has no place in the kind; the shell's own history does it.

## Hot files

- **Central lists.** The lists of kinds are generated: the kind is new files (`blocks new kind terminal` writes
  five) and `just gen`. `tree.rs`'s `ROLES` and `Step`, `built.rs`'s unfit match and `draw.rs`'s list take a
  line each, all in T1.
- **Shared files, all touched in T1 only.** `web/src/patch.ts` (145 of 200 lines) gains one `case`, beside
  `points`. `swift/Sources/Blocks/Apply.swift` (283 of 290) gains one arm of two lines; the typed walk's arm is
  in `Walk.swift` and the rules in `Kind/Terminal+Rules.swift`. The `key` and `paste` steps, which a view that is
  still a fallback ignores, are new files: `web/shot/keys.ts` (`shot.ts` is at its 200-line limit, so its one
  dispatch line is edited in place), `BlocksSnapshot/Keys.swift` (`Snapshot.swift` is at 190 of 200) and a
  module of `blocks-desk`.
- **T2 to T5 then share no file.** Each adds its view file, its CSS or none, and its test file:
  `web/test/kind/terminal.test.ts` (the perf check too; `shot.test.ts` is at its limit),
  `web/react/test/terminal.test.ts`, `crates/blocks-desk/tests/terminal.rs`,
  `swift/Tests/BlocksTests/TerminalTests.swift`.
- **Generated files** are regenerated by `just gen`, never merged by hand: the schema, the TS and Swift types
  and builders, `fixtures/blocks/`, `html/`, `trees/`, `skill/`, the colour table and the stream fixture below.
- **Docs** are one file per area already: the op in `docs/schema/stream.md`, the kind in `docs/schema/blocks.md`.

## The `arch.toml` lines

T1 adds one entry to the `generated` list, beside `"fixtures/plot/stream.json"`:

```toml
    "fixtures/terminal/stream.json",
```

Nothing else changes: the new files fall under the layers, collected folders and size limits that exist. The
other files in `fixtures/terminal/` are kept by hand, like `fixtures/plot/`. This issue freezes no file.
