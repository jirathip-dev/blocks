# Measured

On an Apple M6 (12 cores, arm64, macOS 27.2), rustc 1.100.1, cargo 1.99.1, a host shared with other lanes. Every
build ran at `nice -n 20` with four jobs, so wall-clock times vary and CPU-seconds are the steadier figure.

## The probe

A scratch workspace outside the repo, not kept: four binaries on `egui = "=0.37.0"` with the repo's release profile
(`lto = "thin"`, `codegen-units = 1`). Each runs one egui pass; the last three also decode the files they are given.

| Binary | Its dependencies beside egui | What it does |
|---|---|---|
| `base` | none | one pass with a label |
| `img` | `image = { version = "0.25", default-features = false, features = ["png", "jpeg", "webp"] }` | `load_from_memory`, `thumbnail(2048, 2048)`, `to_rgba8`, `ColorImage::from_rgba_unmultiplied`, `load_texture`, `ui.image` |
| `direct` | `png = "0.18"`, `zune-jpeg = "0.5"`, `image-webp = "0.2"` | decodes by the first bytes; no scaling |
| `extras` | `egui_extras = { version = "=0.37.0", default-features = false, features = ["image", "file"] }` and the same `image` line | `install_image_loaders`, then `ui.image("file://...")` |

A second binary in `img`, `flow`, decodes on a thread as `design.md` describes: `ImageReader::with_guessed_format`,
`Limits` (16,384 a side, 256 MB), `ImageDecoder::orientation`, `apply_orientation`, `thumbnail(512, 512)`, the pixels
sent over a channel, `Context::request_repaint`, then `load_texture` on the main thread.

## Size and build

`cargo build --release -j 4 -p <binary>`, after `cargo clean --release -p` of every crate the three options add, twice
each. Sizes are the unstripped binaries.

| | `base` | `img` | `direct` | `extras` |
|---|---|---|---|---|
| Binary, bytes | 3,329,440 | 4,068,656 | 3,843,216 | 4,306,864 |
| Over `base` | | +739,216 | +513,776 | +977,424 |
| Crates added (`cargo tree -e normal`, `flate2` at 1.1.9) | | 15 | 12 | 21 |
| Build of the added crates, CPU-seconds | | 31.8, 31.0 | 26.3, 24.5 | 26.9, 26.1 |
| The same, wall-clock seconds | | 19.0, 10.3 | 13.4, 12.2 | 25.8, 9.9 |

The three builds differ by less than the host's noise. `img` also links the scaling the other two do not call.
With `features = ["image", "file", "http"]` egui_extras adds 43 crates (`ehttp`, `ureq`, `rustls`, `ring`,
`webpki-roots` among them); it was resolved, not built.

## The rules, on a copy of this workspace

`git archive HEAD` of the manifests, the lock, `deny.toml` and `crates/` into scratch, the two `Cargo.toml` lines of
`adr.md` added there; the worktree itself was not touched.

| Step | Result |
|---|---|
| `cargo tree -e normal -d` | `miniz_oxide` 0.8.9 (from `png` 0.18.1) and 0.9.1 (from `flate2` 1.1.11) |
| `cargo deny --locked check` | `advisories ok, bans FAILED, licenses ok, sources ok`: the duplicate |
| `cargo update -p flate2 --precise 1.1.9` | `miniz_oxide` 0.9.1 and `zlib-rs` leave the lock |
| `cargo deny --locked check` again | `advisories ok, bans ok, licenses ok, sources ok` |
| The lock | 102 packages before, 117 after |
| The same `deny.toml` on the probe with egui_extras' `http` | `licenses FAILED`: five crates rejected |

## Decoding

A synthetic 2880x1800 screenshot (rows of text-like marks on a light ground, one gradient patch), written as PNG, JPEG
and lossless WebP by `image`, as lossy WebP by `cwebp -q 80` and as JPEG again by `sips`. `img` on each, four runs,
milliseconds:

| File | Bytes | Decode | Scale to 2048x1280 | Premultiply | Together |
|---|---|---|---|---|---|
| PNG | 2,961,410 | 13 to 15 | 40 to 54 | 2 to 3 | 55 to 70 |
| JPEG (`image`) | 1,553,993 | 20 to 22 | 40 to 53 | 2 | 62 to 75 |
| JPEG (`sips`) | 2,589,360 | 31 to 33 | 42 to 47 | 2 | 75 to 82 |
| WebP, lossless | 1,483,790 | 16 to 24 | 46 to 57 | 2 to 3 | 70 to 82 |
| WebP, lossy | 1,020,632 | 95 to 111 | 38 to 52 | 2 to 3 | 140 to 155 |

An 8x8 file of each format decodes in under 20 µs. A file with a PNG signature and then text fails with a format
error; `direct` and `flow` report it as no picture.

## The flow

`flow` on the lossy WebP, the `sips` JPEG, an 8x8 PNG and the bad file:

| Step | Result |
|---|---|
| A pass while the worker's read is held back | 7 to 14 µs; no result yet |
| Read, decode and scale to 512 on the worker | 126 ms (lossy WebP), 32 ms (JPEG), 0.2 ms (8x8) |
| `load_texture` of the 512x320 result on the main thread | 3 µs |
| The next pass | one texture set in `textures_delta`; one mesh drawn with its id |
| The pass after the handle is dropped | the texture is in `textures_delta.free` |
| The bad file | no pixels; no texture |
| The repaint callback after the worker's `request_repaint` | not called when a repaint was already asked for since the last pass |

The last row is egui's own saving (`context.rs`: "only calling the callback if we need to"). A window's loop repaints
anyway; a harness must not wait on the callback, which is why `blocks-desk` polls `Stage::loading`.

## Not measured

- Linux and Windows binaries; a stripped binary.
- The texture upload on a GPU backend: egui hands the pixels to the app's backend, which is not in this workspace.
- Peak memory of a decode, and a screen of many pictures: the store and the views were not built.
- A JPEG with an orientation tag: the calls compile and run, no turned file was tried.
- `core/deps` with `growth = 10` against 15 new lock packages: an architect lane may not run the gate.
- Lossy WebP with alpha, 16-bit PNG, CMYK JPEG: `image` lists them as decoded; none was tried.
