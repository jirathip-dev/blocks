# Shapes, boundaries, states

## The data shapes

Public, from `blocks_desktop`:

```rust
/// Where a kit's pictures come from, and how many decoded bytes a context keeps.
#[derive(Clone)]
pub struct Pictures {
    fetch: Fetch,
    source: Source,
    budget: usize,
}

impl Pictures {
    /// Pictures fetched by `fetch`, which may block: it runs off the UI thread and gets a block's `src` as written.
    pub fn new(fetch: impl Fn(&str) -> Option<Vec<u8>> + Send + Sync + 'static) -> Self;
    /// The same pictures with at most `bytes` of them kept decoded; 128 MB when not set.
    #[must_use]
    pub fn budget(self, bytes: usize) -> Self;
}

impl Kit {
    /// The kit with `pictures`; without them every picture draws its label.
    #[must_use]
    pub fn pictures(self, pictures: Pictures) -> Self;
}

impl Stage {
    /// How many pictures the last pass drew as placeholders.
    pub fn loading(&self) -> usize;
}
```

Inside the crate (`Kit`, `Ground` and `Cx` each gain `pictures: Option<Pictures>` or a borrow of it):

```rust
type Fetch = Arc<dyn Fn(&str) -> Option<Vec<u8>> + Send + Sync>;

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
struct Source(u64);

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub(crate) enum Fit {
    Thumb,
    Full,
}

pub(crate) enum Crop {
    Cover,
    Contain,
}

pub(crate) enum Size {
    Exact(Vec2),
    Tall { height: f32, most: f32 },
}

pub(crate) struct Frame {
    pub(crate) size: Size,
    pub(crate) fit: Fit,
    pub(crate) crop: Crop,
}

pub(crate) enum Have {
    Ready(SizedTexture),
    Loading,
    Missing,
}

#[derive(Clone, PartialEq, Eq, PartialOrd, Ord)]
struct Key {
    source: Source,
    src: String,
    fit: Fit,
}

struct Job {
    key: Key,
    fetch: Fetch,
}

enum Entry {
    Queued,
    Loading,
    Ready(TextureHandle),
    Failed,
}

struct Slot {
    entry: Entry,
    seen: u64,
}

struct Store {
    slots: BTreeMap<Key, Slot>,
    queue: VecDeque<Job>,
    done: (Sender<Landed>, Receiver<Landed>),
    pass: u64,
    bytes: usize,
}

struct Landed {
    key: Key,
    pixels: Option<ColorImage>,
}
```

`Fit::Thumb` is 512 pixels on the long side, `Fit::Full` 2,048 or the `Context`'s `max_texture_side` if that is less.
`Size::Tall` is a box of a fixed height whose width comes from the picture's shape, at most `most`, and equals the
height until the shape is known. `seen` is `Context::cumulative_pass_nr` at the last ask. `Missing` has no payload:
nothing in the crate reads a reason, the app's `fetch` logs its own.

`Source` is which `Pictures` a picture came from: `Pictures::new` takes the next number of one counter in
`picture.rs` (a `static AtomicU64`), and `clone` and `budget` keep it. It is a number and not the function's address,
because an address is used again once a `Pictures` is dropped, while its pictures may still be in the store. A `Job`
holds the function of the `Pictures` that asked, so a queued picture is never fetched by another kit's function.

## The four boxes

`TAP` is the look's 44.

| Where | `Frame` | Role and name | Drawn when `Missing` |
|---|---|---|---|
| attachment with `src` | `Tall { height: 2 * TAP, most: 4 * TAP }`, `Thumb`, `Cover` | today's button, named by the file name | today's file-name button |
| choice tile | `Exact` square of `2 * TAP`, `Thumb`, `Cover`, over the label | today's button, named by the label, selected as today | today's label button, for that option alone |
| `images` item | `Tall { height: 3 * TAP, most: the room }`, `Thumb`, `Contain`; items wrap | image, its `alt`, else its caption, else the file name in `src` | that name, muted |
| `media` | `Exact`: `width` by `height`, scaled down to the room; `Full`, `Contain`; `caption` under it | image, its `alt` | its `alt`, muted |

A `media` with `video` asks for its `poster`; without one it is `Missing`. Corners and the placeholder's colour come
from the look's tokens: no raw colour or size in a view.

## Module boundaries

| Module | Layer | Holds | May call | Never |
|---|---|---|---|---|
| `picture.rs` | `desktop-picture` | `Pictures`, `Fit`, `Crop`, `Size`, `Frame`, `Have`; `have`, `boxed`, `button`, `waiting`, `loading` | `look`, egui, `picture/store` | `cx`, a kind's file, `image`, a thread |
| `picture/store.rs` | `desktop-picture` | `Store`, `Key`, `Entry`: the states, the budget, the one `load_texture` | egui, `picture/work` | `image`, `fetch` on the UI thread |
| `picture/work.rs` | `desktop-picture` | the one `thread::Builder`; a guard that reports a dead worker | `picture/decode`, the kit's `fetch` | egui but `Context::request_repaint`, the store |
| `picture/decode.rs` | `desktop-picture` | `fn decode(bytes: &[u8], side: u32) -> Option<ColorImage>`: sniff, limits, orientation, scale, premultiply | `image`, `egui::ColorImage` | a thread, the store |
| `cx.rs` | `desktop-cx` | `Cx::picture`, `Cx::have`: the kit's `Pictures` handed to `picture` | `picture` | |
| `draw/{images,media,message,choice}.rs` | `desktop-draw` | each view's `Frame` and its fallback | `cx`, `picture`, `bidi`, `act`, `look` | another kind's file, `image`, a thread |
| `stage.rs`, `lib.rs` | `desktop-stage` | `Kit::pictures`, `Stage::loading`, `pub use picture::Pictures` | `picture` | |
| `blocks-desk` | `desk` | the wait before a shot; its one sleep, in `stopwatch.rs` beside its clock | `Stage::loading` | `picture`'s insides, a thread of its own |

Enforced by `arch.toml`: the `desktop-picture` layer under `desktop-cx`, and three bans (`image::` outside
`decode.rs`; `thread::` outside `work.rs` and `blocks-desk`'s `stopwatch.rs`; `load_texture` outside `store.rs`).
The lines are at the end of `adr.md`.

There is one store per `Context`, whatever the number of kits, stages and `Pictures` drawing in it. It is found
through the `Context` (`ctx.data_mut`, one temp value under a fixed id, an `Arc<Mutex<Store>>`), so a texture can
never be drawn in a `Context` that did not make it. Only the UI thread locks it; a worker holds a `Sender`, a
`Context` clone and its job's `fetch`, nothing else.

## A pass

The first ask of a pass (the store sees a new pass number) first turns the store:

1. Take every `Landed`: its slot becomes `Ready` (the texture is made, its bytes counted) or `Failed`.
2. Forget each `Queued` and `Failed` slot not asked for in the last pass.
3. While the bytes are over the budget of the `Pictures` whose ask turns the store: drop the `Ready` slot with the
   oldest `seen`, among those not asked for in the last pass, of any `Source`; with none left, stop.
4. Start jobs in the order asked, each with its own `fetch`, while fewer than four slots are `Loading`.

Then, for each picture box: with no `Pictures` or an empty `src` the answer is `Missing` at once. Otherwise the view
reads the slot (which does not count as an ask), sizes and reserves the box, and only if the box is visible asks: the
slot's `seen` is set and an absent slot becomes `Queued`, with a `Job` holding the asking `Pictures`' `fetch`.
`Stage::show` ends by reading how many slots asked for in this pass are `Queued` or `Loading`.

## The states of one picture

One slot: one `src` at one `Fit`, from one `Pictures`, in one `Context`.

```mermaid
stateDiagram-v2
    [*] --> Queued: its box is on screen and the kit has Pictures
    Queued --> Loading: fewer than four are loading
    Queued --> [*]: a pass went by without its box
    Loading --> Ready: fetched, decoded, scaled
    Loading --> Failed: no bytes, not a picture, over the limits, the worker died
    Ready --> [*]: over the budget, drawn longest ago, not in the last pass
    Failed --> [*]: a pass went by without its box
```

| State | The user sees |
|---|---|
| no slot, with no `Pictures` in the kit | the label, as today |
| `Queued`, `Loading` | the placeholder: the box in the card colour, with the picture's role and name |
| `Ready` | the picture in the same box |
| `Failed` | the label, as today |

A `Loading` slot whose box leaves the screen still finishes and becomes `Ready`: the work is done, the budget decides.

## The tests, by acceptance criterion

Fixtures in `crates/blocks-desktop/tests/pictures/`: `red.png`, `red.jpg`, `red.webp` (8x8, one colour) and `bad.png`
(a PNG signature, then text). All through `Stage` or `Desk` with a `fetch` the test owns.

| AC | Test |
|---|---|
| decodes each format | for each of the three files: a `media` screen settles with one texture of the file's size made; shot by `Desk`, the pixel at the middle of its rect is the file's red (the JPEG within a tolerance) |
| draws in the four places | one screen with an attachment, an `images`, a `media` and a tiled `choice` on the same file: four boxes with its pixels; the tree is `tree::expect`'s with `images` and `media` native |
| a URL and a local path | a `fetch` that serves `https://example.test/a.png` from memory and anything else with `std::fs::read`; both draw |
| never blocks; the placeholder's size | `usage.md`'s gate test: the pass returns while `fetch` is held, `loading()` is 1, the box's rect is the same after |
| the fallback | `bad.png`, and a `fetch` giving `None`: the `alt`, the file name and the label are in the accessibility tree as today, `loading()` is 0, no texture was made |
| no `Pictures` | every `fixtures/blocks` file draws with `loading() == 0` and no thread (the existing fixture tests, unchanged) |
| the cache | two blocks with one `src`, ten passes, a second `Stage` in the same `Context` with a clone of the kit: `fetch` ran once |
| the cache, two functions | one `Context`, two kits whose `Pictures` differ, one screen with `a.png`: the first `fetch` gives the file, the second `None`; the first kit's pass draws the picture, the second's the label, and each `fetch` ran once |
| the bound | a budget of one picture: screen A, then screen B; A's texture is in a pass's `textures_delta.free`, and A again runs `fetch` a second time; two pictures on one screen over the budget both stay |
| a failed one is tried again | `fetch` gives `None` once, then the file: gone from the screen for a pass and back, it draws |
| one dependency | `core/deps` and `cargo deny --locked check` in CI |

## The commits, in order

1. The dependency lines and the lock with `flate2` held; the `picture` module; `Pictures`, `Kit::pictures`,
   `Stage::loading`; the `arch.toml` lines; the fixtures; `draw/media.rs` native as the first view. The format,
   fallback, cache, bound, retry and never-blocks tests pass on a `media` screen.
2. `draw/images.rs` native; the kinds list, the right-to-left sample and its PNGs.
3. The attachment in `draw/message.rs`, the tile in `draw/choice.rs`: the four-places test passes.
4. `blocks-desk`'s wait, with its sleep in `stopwatch.rs`, and its pixel test per format; `docs/desktop.md`.
