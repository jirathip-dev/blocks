# terminal: what it costs on today's stream, measured (#499)

## What was run

A scratch example in the crate, not committed: `cargo run --release --offline -p blocks --example term_measure`,
exit code 0, at `0c2ac567c`. It builds a screen that holds one terminal in the shape of `shapes.md`, as an app
kind (the core kind does not exist yet), changes it 200 times, and times `Shelf::put`, `apply` on the frames it
gave, and `Built::new` over the screen's JSON, which is the start of the egui `Stage::set`. The host was
building for other lanes at the time, so read the times as upper bounds. Each number is the mean of 200.

An app kind's rows change by `merge`, so the frame column is today's cost with no new op: option 2A of `adr.md`.

| Case | Screen | One row | Frame today | `put` | `apply` | `Built::new` |
|---|---|---|---|---|---|---|
| 80 by 24, 3 runs a row, one row changes | 4.2 KB | 163 B | 4.1 KB | 0.16 ms | 0.04 ms | 0.01 ms |
| the same, every row changes | 4.2 KB | 163 B | 4.1 KB | 0.15 ms | 0.04 ms | 0.01 ms |
| 200 by 60, 20 runs a row in colour, one row changes | 44.6 KB | 736 B | 44.5 KB | 2.7 ms | 0.83 ms | 0.24 ms |
| the same, every row changes | 44.6 KB | 736 B | 44.6 KB | 3.0 ms | 0.82 ms | 0.20 ms |
| 80 by 24 with 1,000 rows of history, one row changes | 170 KB | 163 B | 4.1 KB | 8.1 ms | 1.7 ms | 0.41 ms |
| the same, every row changes | 170 KB | 163 B | 4.1 KB | 7.3 ms | 1.8 ms | 0.45 ms |
| 80 by 24 with 5,000 rows of history, every row changes | 833 KB | 163 B | 4.1 KB | 42 ms | 9.0 ms | 2.0 ms |

## What it says

1. **A row-level op is worth its rules.** Today one key typed sends every row: 4.1 KB at 80 by 24 and 44.5 KB
   at 200 by 60. With `paint` it is the row and the cursor: about 0.25 KB and 0.8 KB (the row's bytes above,
   plus the op's name, id and cursor).
2. **The stream blocks has is fast enough for a terminal alone on its screen.** At the terminal service's 20 updates a
   second, `put` takes 3 ms a second of one core at 80 by 24 and 60 ms a second at 200 by 60 in full colour.
3. **History in the block is paid on every update.** `put` costs the whole screen: 7 to 8 ms with 1,000 rows
   held, 42 ms with 5,000. At 20 updates a second, 5,000 rows is most of a core. So scrollback is not sent with
   the frame (option 3A): it is fetched in pages, held at most 2,000 rows, and an app may drop it again.
4. **An app with the source in its own process pays little.** It needs no `put`: `apply` and `Built::new`
   together are under 2.5 ms with 1,000 rows of history, and 0.05 ms with none.

## What was not measured

- The typed `Terminal` and the real `paint`: the numbers above are an app kind's, whose rows are untyped JSON.
  Typed rows are not expected to cost more.
- Drawing, in any renderer. The chat app's tab draws the terminal service's stream as spans today, one row replaced
  per changed row. The HTML gate (every frame in 16.7 ms, each patch in 4 ms on `fixtures/terminal/stream.json`) and
  the Swift gate (each frame applied in 2 ms) are where drawing is held to a number.
- The TS client's copy of the screen for each stream frame. `docs/architecture/plot/measured.md` has it at 1.1
  to 1.3 ms for a 102 KB screen of objects, so a terminal with 1,000 rows of history is near 2 ms a frame.
- Swift's `apply`. Its JSON walk took 7 to 13 ms on the plot's screen, which is why `paint` gets the typed walk.
