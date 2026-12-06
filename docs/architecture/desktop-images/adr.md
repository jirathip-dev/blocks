# ADR: pictures in `blocks-desktop` (#543)

## Summary

Decision: the desktop renderer gets the image crate with only PNG, JPEG and WebP turned on. It fetches nothing itself:
the app gives it one function from a picture's address to its bytes, and the renderer runs that function and the
decoding on background threads, so the window never waits. A box of the picture's size shows while it loads, today's
label when it fails. Decoded pictures are kept per app function and address, 128 MB a window; longest unseen go first.
Slices: one PR, about 500 lines: the dependency and the picture module; the four views; the harness and samples.
Open questions: no built-in web or file reading: the app's function does both (the no-transport rule). Agreed?

## The question

`blocks-desktop` draws no picture. Which decoder does it take, who gets the bytes and on which thread, what is kept and
for how long, and what does the user see before a picture arrives and when it never does?

## What is there

| Where | Today in egui | The web's box |
|---|---|---|
| a message's attachment with `src` | a button with the file name | 88 tall, at most 176 wide, cropped to fill |
| `images` | the fallback row: the block's name, muted | 132 tall, as wide as the picture's shape gives |
| `media` | the fallback row: its `alt`, muted | its `width` by `height`, never wider than the room |
| a `choice` option with `src` (#471) | a button with the label, the selected one pressed | a square over the label, cropped to fill |

- **The rules that bind.** The README's non-goal: no transport, no HTTP, no sockets. `deny.toml` bans tokio, hyper and
  reqwest, allows MIT, Apache-2.0 and Unicode-3.0, and refuses a crate in two versions. `arch.toml` bans `std::net`,
  `std::fs` and the clocks in `crates/*/src`. The issue's AC: one dependency.
- **A `src` is a link, not always an address.** The fixtures hold `/media/a.png` and `media/shot.png`: relative to
  the server the screen came from. Only the app knows that server and holds its session.
- **egui 0.37 has textures and no decoder.** `Context::load_texture` takes pixels and gives a handle; dropping the
  handle frees the texture. A texture belongs to the `Context` that made it. `blocks-desk`'s rasteriser already draws
  any texture.
- **Decoding is too slow for a pass.** A 2880x1800 screenshot takes 55 to 155 ms to decode and scale
  (`measured.md`): 3 to 9 frames at 60 a second.

## The options: the crate

| | `image`, three features | the three decoders directly | egui_extras' loaders | egui_extras with `http` |
|---|---|---|---|---|
| Direct dependencies added | 1 | 3 (`png`, `zune-jpeg`, `image-webp`) | 2 (it wants `image` beside it for the formats) | 2 |
| Crates added to the build | 15 | 12 | 21 | 43 |
| A release binary, 3.33 MB without | +0.74 MB | +0.51 MB | +0.98 MB | not built |
| Build, CPU-seconds (wall, four jobs) | 31 (10 to 19 s) | 25 (12 to 13 s) | 26 (10 to 26 s) | not built |
| `cargo deny` with this repo's rules | passes, `flate2` held at 1.1.9 | the same hold | passes, the same hold | fails: five crates' licences |
| Scaling, orientation, size limits | in the crate | ours to write | none: a picture is kept at full size | none |
| Off the UI thread | ours: one thread per picture | ours | its own thread per decode and per file | its own |
| A bound on what is kept | ours | ours | none: bytes, pixels and texture stay until `forget` | none |
| A relative `src`, the app's session | the app's function | the app's function | no: it reads `file://` and `http(s)://` only | no |

- **egui_extras** costs more of everything and still leaves the two hard parts, the bound and the app's addresses, to
  us; with `http` it brings a TLS stack the rules refuse.
- **The three decoders directly** save 0.23 MB (`image` always links its colour-management crate) and cost two more
  direct dependencies against the AC, plus our own scaling, orientation and format sniffing.
- **`image`** is the one crate that meets the AC and the rules. Its three features are the three formats; `rayon` and
  every other format stay off.

## The options: who fetches

| | How it reads for an app | Why or why not |
|---|---|---|
| **A. The app's blocking function, on our threads** | `Pictures::new(\|src\| bytes)` | chosen: one function; the app resolves its own links with the client it has; the renderer owns the threading once, for every app |
| B. A built-in HTTP client and file reader | nothing to write | a second dependency and a transport (README non-goal, the `std::fs` ban); it cannot resolve `/media/a.png` or send the app's session |
| C. The app pushes bytes in (`put(src, bytes)`) | the app walks each screen for its pictures | the app repeats what the renderer already knows: which pictures are on screen now |
| D. The app's callback with a `done` to call later | `fetch(src, done)` | every app writes its own threading and wake-up; a blocking function is the smaller contract, and an async app can block on its runtime inside A |

## Decision

1. **The crate.** `image = { version = "0.25", default-features = false, features = ["png", "jpeg", "webp"] }` in
   `blocks-desktop` only. One file, `picture/decode.rs`, names it; an `arch.toml` ban keeps it there.
2. **The port.** `Pictures::new(fetch)` on the `Kit`, where `fetch: Fn(&str) -> Option<Vec<u8>> + Send + Sync`. It gets
   the `src` as written and gives the bytes or `None`. A kit without it draws today's labels and starts no thread.
3. **The threads.** One short thread per picture (`blocks-picture`), at most four at once, the rest wait in the order
   they were asked for. On it: `fetch`, decode, scale, premultiply. It sends the pixels back and asks egui for a
   repaint. The UI thread only makes the texture. A thread that cannot start, or dies, counts as a failed picture.
4. **Decoding.** The format is read from the bytes, never from the `src`'s ending. PNG, JPEG, WebP; an animated one
   gives its first frame; a JPEG's orientation is applied. A picture over 16,384 pixels on a side, or needing over
   256 MB to decode, fails. The result is scaled down, never up, to one of two sizes: a thumbnail (512 pixels on the
   long side) or full (2,048, or the `Context`'s largest texture if that is less).
5. **The cache.** One store per egui `Context`, held in the `Context`'s own memory, because a texture is only valid
   there; every `Stage` and `Kit` drawing in that `Context` shares it. Key: the `Pictures` it came from, the `src`
   and the size. Each `Pictures::new` takes a number that its clones keep, so two kits with different functions in
   one `Context` never draw each other's `/media/a.png`, and two kits with clones of one `Pictures` share it. A
   waiting picture carries its own `Pictures`' function to its thread, whichever kit's pass starts it. Bound: the
   decoded bytes (width x height x 4) of the ready pictures in the `Context`, whatever `Pictures` they came from:
   128 MB by default, set by `Pictures::budget`; with two budgets in one `Context`, the one of the first ask in the
   pass. Over it, the picture drawn longest ago goes, but never one drawn in the last pass: a screen that shows more
   than the budget keeps it all rather than flicker. "Longest ago" counts passes; no clock is read.
6. **What shows.** Waiting or loading: the picture box in the look's card colour, with the picture's role and name, so
   neither the layout nor the accessibility tree moves when it arrives. Where the wire gives no size (an attachment,
   an `images` item) the box is a square of the box's height until the picture's shape is known, as on the web.
   Failed, or no `Pictures`: the label, as today. A failed picture is forgotten once a pass no longer draws it, so
   scrolling back or opening the screen again tries again. Only a box on screen asks for its picture.
7. **The four views.** In `design.md`'s table: each view's box, its size, its crop and its fallback. `images` and
   `media` become native views; the attachment and the tile stay the buttons they are.
8. **`Stage::loading()`.** How many pictures the last pass drew as placeholders. `blocks-desk` waits on it before a
   shot (`usage.md`): a 2 ms sleep between rounds of passes, in its `stopwatch.rs`, which the `thread::` ban
   excepts beside `picture/work.rs`. An app has no need to wait.
9. **Not part of this.** `hero`, `pages` and a message's avatar (each is one call later); `media`'s marks and a video
   player (a video draws its poster, or its `alt` without one); a viewer on a tap; SVG, GIF, AVIF; a disk cache (the
   app's `fetch` may keep one).

## Consequences

- An app sees pictures only after it hands a `fetch`. shed's desktop chat needs about ten lines.
- `kinds()` gains `images` and `media`. Each test that lists the native kinds changes with it: the list in
  `tests/stage.rs`, and the right-to-left sample, which must hold every native kind, so it gains the two blocks and
  its two PNGs are drawn again. With no `Pictures` both draw text, through `bidi` like every label.
- `images` with no `Pictures` now draws each item's `alt` (else its caption, else the file name in its `src`) where it
  drew the block's name once. `media` draws its `alt` as before, and now its caption under it.
- `blocks-desktop` starts threads for the first time. They are short, named, capped at four, and hold no lock while
  they work. `fetch` must be `Send + Sync`; the rest of the `Kit` stays single-threaded.
- `blocks-desk` sleeps for the first time: 2 ms at a time, only while a picture loads, in the one file that already
  holds its clock. A run with no `Pictures` never sleeps.
- A `fetch` that never returns holds one of the four places for good. The contract says its timeout is the app's.
- An app makes one `Pictures` and clones it. A second `Pictures::new` is a second source, even around the same
  function: its pictures are fetched again, and the first one's leave the store as any unseen picture does.
- The same `src` with new bytes is not seen until its picture leaves the cache. A server that changes a picture
  changes its `src`, as for a browser's cache.
- The lock holds `flate2` at 1.1.9 until `png` moves to `miniz_oxide` 0.9: the monthly deps lane leaves that bump out
  and says why, as its role already tells it to.
- Memory: at most the budget in textures, plus what is on screen beyond it, plus four pictures in flight (a
  2880x1800 one is 21 MB of pixels before it is scaled; the peak was not measured).

## Hot files

None. `drover hotspots blocks` lists `crates/blocks/src/codegen/theme.rs` and `docs/consume.md`; this issue touches
neither. Each view is already its own file under `draw/`; `stage.rs` and `arch.toml` are `shared` with size caps and
gain a few lines each. There is nothing to convert, so no `frozen`, `collect` or `generated` line is added.

## The exact lines

`Cargo.toml`, under `[workspace.dependencies]`:

```toml
image = { version = "0.25", default-features = false, features = ["png", "jpeg", "webp"] }   # blocks-desktop only
```

`crates/blocks-desktop/Cargo.toml`, under `[dependencies]`:

```toml
image.workspace = true
```

Then the lock, once: `cargo update -p flate2 --precise 1.1.9`.

`.gatekeeper/deps.toml`, under `[cargo]`:

```toml
image = "the PNG, JPEG and WebP decoders, for pictures in blocks-desktop only; no other format and no rayon"
```

`.drover/arch.toml`: one new layer, and `"desktop-picture"` added to the `may_use` of `desktop-cx`, `desktop-draw` and
`desktop-stage`:

```toml
[[layer]]
name = "desktop-picture"
paths = ["crates/blocks-desktop/src/picture.rs", "crates/blocks-desktop/src/picture/**"]
mods = ["crate::picture"]
may_use = ["desktop-look"]

[[ban]]
pattern = "image::"
paths = ["crates/*/src/**"]
except = ["crates/blocks-desktop/src/picture/decode.rs"]
reason = "one module knows the decoder: the rest ask picture for a texture"

[[ban]]
pattern = "thread::"
paths = ["crates/*/src/**"]
except = ["crates/blocks-desktop/src/picture/work.rs", "crates/blocks-desk/src/stopwatch.rs"]
reason = "the renderer starts a thread in one module, for a picture's fetch and decode; the harness sleeps in one, while pictures load"

[[ban]]
pattern = "load_texture"
paths = ["crates/blocks-desktop/src/**"]
except = ["crates/blocks-desktop/src/picture/store.rs"]
reason = "a texture is made and counted by the picture store, which bounds them"
```

`.drover/rules.md`, the layers line, in place, so the file keeps its line count: `desktop-look <- desktop-cx` becomes
`desktop-look <- desktop-picture <- desktop-cx`.

`docs/desktop.md`: the line that lists `images` and `media` as waiting for a decoder goes; a short section says what
`usage.md`'s first part says. `docs/deps.md` needs no line: the list lives in `.gatekeeper/deps.toml`.
