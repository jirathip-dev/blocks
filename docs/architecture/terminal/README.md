# terminal: a live terminal in every renderer (#499)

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

## Read in this order

| File | What |
|---|---|
| `usage.md` | how the callers read: an app over shed, the frames it sends, the action it gets, an egui app, a view's author, a stage test |
| `adr.md` | the question, what exists, five options, the decision in fourteen parts, consequences, hot files, the `arch.toml` lines |
| `shapes.md` | the kind, the op and its rules, what `diff` writes, the events, the shared rules, the fixtures |
| `boundaries.md` | which module gains what, what stays in the view, three statecharts, how it reads at 390 |
| `shed.md` | how the terminal service's screen stream maps to it today, and the one terminal-service issue |
| `measured.md` | what a terminal costs on today's stream, measured |

## The kind at a glance

| The issue asks for | It is | Changes by |
|---|---|---|
| rows of styled runs | `rows`: one entry per row of the grid, each a list of runs: `text`, `fg`, `bg`, `bold`, `italic`, `underline`, `inverse` | the new `paint` |
| the cursor: position, shape, visible | `cursor`: `row`, `col`, `shape` (block, bar, underline), `hidden` | `paint` |
| the size in cells | `cols`, and the number of `rows` | `paint` with a `size` |
| a title | `title`, required: the accessible name and the fallback's line | `merge` |
| a `read_only` flag | no flag: a terminal with no `input` action takes no typing and says read-only | `merge` |
| a full frame and row updates | the block is the full frame; `paint` replaces the rows that changed | `diff` writes it |
| scrollback | `history`, the rows above the screen that were fetched, and `earlier`, the action that fetches more | `paint` keeps it joined; `merge` adds a page |
| text, keys, paste, resize, focus out | one action, the block's `input`, with `values.events`: a list in the order it happened | |
| scroll requests | the `earlier` action with its cursor, as a list's next page | |
| links in output | a run's `link`, set by the source | `paint` |

## The slices, in order

| | Slice | Builds | Needs a design | After |
|---|---|---|---|---|
| T0 | #499, this PR's first commit | this folder | | |
| T1 | #499, on this branch once approved | the kind, `paint` in `wire`, `patch`, `diff` and `wire::old`; the shared rules in Rust, TS and Swift; the `key` and `paste` harness steps; `fixtures/terminal/`; the two samples; `docs/schema/`; fallback views from `blocks new kind terminal` | no | |
| T2 | HTML, a new issue | `render/kind/terminal.ts` (draw, `sync`, typing, the keys row), its CSS, the static writer, the perf check, the shots | yes (question 1) | T1 |
| T3 | React, a new issue | `web/react/src/kinds/terminal.ts` on the same TS rules | T2's | T1 |
| T4 | egui, a new issue | `draw/terminal.rs`: the grid, keys from egui, selection by cells; the terminal service's desktop app uses it | T2's | T1 |
| T5 | SwiftUI, a new issue | `Kind/Terminal.swift`, the typed `paint` walk's gate, the keys row | T2's | T1 |
| T6 | the chat app, a chat app issue | its Terminal tab and its iOS view become a screen with one `terminal`; `tab.js` and the native view go | | T2, T5 |
| T7 | the terminal service, an issue there | what `shed.md` lists; none of it blocks T1 to T6 | | |

T2 to T5 touch no file in common: T1 lands every shared line (`shapes.md`, `adr.md` hot files).

## What the design stage draws

At 1,440 and 390, light and dark, on the default look, as HTML mockups:

- the coloured frame of `shapes.md`: the sixteen named colours, bold, italic, underline, inverse, a link, the cursor
- the cursor's three shapes, focused and not, and the hidden cursor
- the read-only terminal: where it says so, and that it shows no keys row
- at 390: the keys row and its pressed and armed states, a grid wider than the screen, the on-screen keyboard open
- scrolled up: the `earlier lines` row while it loads and when it fails, and the way back to the latest line
- a selection, and the blank terminal
- which scheme token each of the sixteen named colours takes (`shapes.md` has the starting table)

## Open questions

1. **A design stage.** The look has real choices: the sixteen colours on a light scheme, the cursor, the keys row.
   Queue the HTML issue (T2) with a design stage and let T3 to T5 build to its shots (recommended), or let each
   renderer issue copy the chat app's tab as it looks today?
2. **The extra keys.** The row is the kind's, so the chat app's two rows (web and iOS) become one: `esc`, `tab`, a
   sticky `ctrl`, the four arrows, `^C` and `paste`. One fixed set for every app (recommended: nothing to configure,
   and the same on every renderer), or a `keys` list the app sets, with this set as its default?

## Where each ask of the issue is answered

| The issue asks | Where |
|---|---|
| shape: runs, cursor, size, title, read-only | `shapes.md`, The kind; `adr.md` decisions 2 to 4 |
| stream: a full frame and row updates, which channel | `adr.md` options 1 and 2, decisions 5 to 7; `measured.md` |
| scrollback: kept by the source, fetched, or sent | `adr.md` option 3, decision 8 |
| input events out | `shapes.md`, The events; `adr.md` option 4, decisions 9 and 10; `boundaries.md`, statechart 2 |
| selection and copy, links | `adr.md` decisions 11 and 12; `boundaries.md`, What stays in the view |
| how it reads at 390, whose keys row | `adr.md` option 5, decision 13; `boundaries.md`, At 390 |
| how the terminal service's stream maps, what it must change | `shed.md` |
| the fixture, the shots, the events a stage test sends | `shapes.md`, The fixtures; `usage.md` part 6 |

## What was read

- blocks at `0c2ac567c`: `kind/` (macros, `plot`, `island`, `run`, `parts`), `wire.rs`, `patch.rs`, `diff.rs`,
  `shelf.rs`, `mirror.rs`, `tree.rs`, `gesture.rs`, `theme/scheme.rs`; `web/src/patch.ts`, `render/ctx.ts`,
  `render/more.ts`, `render/kind/plot.ts`, `shell/mount.ts`; `blocks-desktop`'s `stage.rs`, `act.rs`, `island.rs`,
  `draw/composer.rs`; `blocks-cli`'s `new.rs`; `docs/schema/`, `docs/headless.md`, `docs/desktop.md`,
  `arch.toml`; `docs/architecture/plot/` for the precedent of a streamed kind with its own op.
- the chat app at `09a5d373e`: its terminal crate's `tab.js` and `lib.rs`; the `Terminal.swift` files of its core
  module and its SwiftUI module.
- the terminal service at `b10f48da`: its protocol crate's `screen.rs` and `terminal.rs`, its server crate's
  `screen.rs`, its core crate's `keys.rs` and `screen/`.
