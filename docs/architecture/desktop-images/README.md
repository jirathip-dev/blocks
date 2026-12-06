# desktop: decode and draw pictures (#543)

## Summary

Decision: the desktop renderer gets the image crate with only PNG, JPEG and WebP turned on. It fetches nothing itself:
the app gives it one function from a picture's address to its bytes, and the renderer runs that function and the
decoding on background threads, so the window never waits. A box of the picture's size shows while it loads, today's
label when it fails. Decoded pictures are kept per app function and address, 128 MB a window; longest unseen go first.
Slices: one PR, about 500 lines: the dependency and the picture module; the four views; the harness and samples.
Open questions: no built-in web or file reading: the app's function does both (the no-transport rule). Agreed?

## Read in this order

| File | What |
|---|---|
| `usage.md` | how the callers read: the app's kit, a view, the tests, the harness |
| `adr.md` | the question, what was found, the crates and the ways to fetch with their sizes, the decision in nine parts, consequences, the exact `Cargo.toml`, `deps.toml`, `arch.toml` and rules lines |
| `design.md` | the data shapes, which module may call which, the rules of a pass, the statechart, the tests and the commits |
| `measured.md` | every command and number, and what was not measured |

## The answer in one table

| The issue asks | Answer |
|---|---|
| the crate | `image` 0.25, `default-features = false`, `png`, `jpeg`, `webp`: one direct dependency, 15 packages in the lock, 0.74 MB in a release binary, about 30 CPU-seconds to build; `cargo deny` passes |
| loading by URL and by local path | the app's `Pictures::new(fetch)`: `fetch` gets the block's `src` as written and gives the bytes, from the web, a file or memory; a `src` is often relative to the app's server, so only the app can resolve it |
| where fetching runs | on a thread `blocks-desktop` starts per picture, at most four at once; decoding and scaling run there too. The UI thread only turns the finished pixels into a texture (3 µs measured) |
| while loading | a box in the card colour, the size of the picture box, with the picture's role and name |
| on failure | the label, alt or file name drawn today; a kit with no `Pictures` draws exactly today's |
| the cache | one store per egui `Context`, keyed by the `Pictures` (the fetch function) it came from, the `src` and one of two sizes; 128 MB of decoded pixels by default (`Pictures::budget`); the least recently drawn picture goes first, never one on screen |
| the formats | PNG, JPEG and WebP, told apart by their bytes; the first frame of an animated one; a JPEG's orientation applied |

## The numbers in one table

| | |
|---|---|
| A 2880x1800 screenshot, decoded and scaled to 2048 wide | PNG 55 to 70 ms, JPEG 60 to 80 ms, WebP 70 to 80 ms (lossless) and 140 to 155 ms (lossy): 3 to 9 frames, so never on the UI thread |
| The same picture as a texture | 10.5 MB at 2048x1280; 0.7 MB as a 512 thumbnail |
| A pass while a picture's fetch is held | 7 to 14 µs: the pass does not wait |
| A release binary (arm64, thin LTO) | 3.33 MB without; +0.74 MB with `image`; +0.51 MB with the three decoders alone; +0.98 MB with egui_extras |
| The workspace's lock | 102 packages; 117 with `image` and `flate2` held at 1.1.9 |
| `cargo deny --locked check` | passes with that hold; without it `miniz_oxide` is in twice and bans fail |

## The slices, in order, in one PR

| | Slice | Builds | Lines |
|---|---|---|---|
| I0 | this PR | this folder | 0 |
| I1 | the picture module | the dependency lines; `picture.rs` and `picture/{store,work,decode}.rs`; `Pictures`, `Kit::pictures`, `Stage::loading`; `draw/media.rs` as the first view; the fixtures; the format, fallback, cache, bound and never-blocks tests | +370 src, +170 tests |
| I2 | the other three views | `draw/images.rs`, the attachments in `draw/message.rs`, the tiles in `draw/choice.rs`; the kinds list and the right-to-left sample | +110 src, +40 tests |
| I3 | the harness and docs | `blocks-desk` waits while pictures load; a pixel test per format; `docs/desktop.md` | +20 src, +50 tests |

The line counts are estimates; nothing of the views was built.

The PR body carries a For apps line: `blocks-desktop` gains `Pictures`, `Kit::pictures` and `Stage::loading`, and
draws `images` and `media` natively.

## Revised after the owner's note (q5182)

- **The harness's sleep.** `blocks-desk` keeps its 2 ms sleep while pictures load, and the `thread::` ban now excepts
  its `stopwatch.rs` beside `picture/work.rs`. The sleep stays because egui does not always call the repaint
  callback (`measured.md`), and a loop with no sleep would spin a core for as long as a fetch takes.
- **Two fetch functions in one `Context`.** There is one store per `Context`, and its key now holds the `Pictures` a
  picture came from, beside the `src` and the size. A waiting picture carries its own function to its thread.

## Open questions

1. **Who fetches.** `blocks-desktop` opens no socket and reads no file: the app's function does (shed's is about ten
   lines around the HTTP client it already has). A built-in client would be a second dependency (22 more crates, five
   of them outside `deny.toml`'s licences), would break the README's no-transport rule, and still could not resolve a
   relative `src` or carry the app's session. Agree (recommended), or ask for a built-in client as its own issue.

Decided here, said so the owner can overrule: `media` draws its picture (a video its poster) and its caption, not its
marks or a player; `hero`, `pages` and a message's avatar stay as they are; there is no picture viewer on a tap.

Not checked: `.gatekeeper/deps.toml` has `growth = 10` and this adds 15 lock packages. An architect lane may not run
the gate, so if `core/deps` reads that as a cap, CI says so and the PR body asks for the one number.

## What was read

blocks `staging` at `0c2ac56`: `crates/blocks-desktop/src/` (`lib.rs`, `stage.rs`, `cx.rs`, `draw.rs`, `drawn.rs`,
`act.rs`, `art.rs`, `look.rs`, `island.rs`, `fallback.rs`, `draw/{images,media,message,choice,hero,pages}.rs`), its
tests; `crates/blocks-desk/` (`lib.rs`, `raster.rs`, the tests); the four kinds in `crates/blocks/src/kind/`,
`tree.rs`; the web's CSS for the four boxes; `Part/Picture.swift`; `Cargo.toml`, `deny.toml`, `.gatekeeper/deps.toml`,
`.drover/arch.toml`, `docs/deps.md`, `docs/architecture/image-choice/`; `drover hotspots blocks`.
The sources of egui 0.37.0 (`context.rs`, `widgets/image.rs`, `load/`), egui_extras 0.37.0 (`loaders/`) and `image`
0.25.10 (its manifest, `Limits`, `ImageDecoder::orientation`).
