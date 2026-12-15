# backdrop: the data shapes

## The types (`crates/blocks/src/kind/backdrop.rs`, re-exported from `kind`)

Every number is a whole percent, 0 to 100: kinds derive `Eq`, and cooee's table is percents already.

```rust
wire! {
    /// Decorative images behind a section or hero: each at a depth, facing the pointer, drifting on scroll, some landing on a block.
    pub struct Backdrop {
        label: String,
        items: Vec<Item>,
    }
}

wire! {
    /// One image in a backdrop: its frames, where it rests wide and compact, how near it is, and where it lands.
    pub struct Item { image: Frames, at: Spot, compact: Option<Spot>, depth: u8, land: Option<Land> }
}

wire! {
    /// A point in the holder's box, in percent of its width and height: the item's centre.
    pub struct Spot { x: u8, y: u8 }
}

wire! {
    /// A block to land on, and how far along its top edge, in percent of its width.
    pub struct Land { on: String, x: u8 }
}

wire! {
    /// The images an item shows: at rest, toward each direction, and blinking. The app makes them.
    pub struct Frames { rest: String, faces: Option<Facing>, looks: Option<Vec<Look>>, blink: Option<String> }
}

wire! {
    /// The frame an item shows when the pointer is that way.
    pub struct Look { toward: Toward, src: String }
}

words!(Facing { Left, Right });
words!(Toward { Front, Left, Right, Up, Down, UpLeft, UpRight, DownLeft, DownRight });
```

The holders, one line each:

```rust
pub struct Section { /* … as today … */ backdrop: Option<Backdrop> }
pub struct Hero    { /* … as today … */ backdrop: Option<Backdrop> }
```

## The checks

| Where | Refuses | How |
|---|---|---|
| `Backdrop`'s fit, called by `Section`'s and `Hero`'s `impl Fit` | `x`, `y`, `depth` or `land.x` over 100; more than 32 items; two `looks` for one `toward`; an empty `rest`, `src` or `blink`; an empty `label` | `Fault::Shape`, the path named (`backdrop.items[3].at.x`) |
| `Section`'s fit | a backdrop on a `side`, `drawer` or `move` section | `Fault::Shape` |
| `Built::check` (`built/land.rs`) | `land.on` naming no block on the screen, the holder, or a block inside it | new `Fault::Land { item, on }`; the walk already collects every id for `Twice` |
| `render/overlap` (shot) | an item's box over its holder's text or actionable element, wide and compact, at rest | the probe |

Samples: `section`'s gains `section-backdrop` (a hero section with 22 plain shapes, three landing on cards `mac`
and `phone` in a second section); `hero`'s gains `hero-backdrop` (6 items, none landing). Stress rows for both:
`backdrop-empty` (no items: the layer draws only its label) and `backdrop-many` (32 items).

## The markup (static page and live renderer, the same)

```html
<section class="… has-bd" id="hero" data-block="section" data-id="hero">
  <div class="bd" role="img" aria-label="A flock of cooee's birds">
    <div class="bd-i" style="--x:17;--y:57;--cx:13;--cy:87;--depth:95" data-land="mac" data-land-x="16" data-faces="right">
      <img src="birds/kookaburra-tilt.png" alt="" aria-hidden="true" data-frame="rest">
      <img src="birds/kookaburra-up.png" alt="" aria-hidden="true" data-frame="up" hidden>
      <img src="birds/kookaburra-blink.png" alt="" aria-hidden="true" data-frame="blink" hidden>
    </div>
  </div>
  <h3 class="sh">…</h3> …the section's blocks…
</section>
```

- The layer is the holder's first child; the holder gets `has-bd`. A hero's is the first child of its `<header>`.
- Every frame is its own `<img>`, loaded once; a frame change flips `hidden`, never a `src`.
- A perch is the loop's alone, never in any renderer's output:
  `<div class="bd-perch" data-bd-owner="hero">` appended to the target's element, the item moved into it,
  absolutely placed at `--land-x` % of the target's top edge, its bottom on the edge.

## The CSS (`web/src/css/backdrop.css`)

| What | Rule |
|---|---|
| the layer | `.bd` is `position:absolute; inset:0; pointer-events:none; z-index:0; overflow:visible`; `.has-bd` is `position:relative`, its other children `position:relative; z-index:1` |
| rest spot | `left: calc(var(--x) * 1%)`, `top: calc(var(--y) * 1%)`, centred; under the compact container size `--cx`/`--cy`; an item with no compact spot is `display:none` there |
| size | from `--depth` between a far and a near size from style tokens; smaller under compact |
| blur | `filter: blur()` growing as `--depth` falls under 25; none above |
| shadow | `drop-shadow` growing with `--depth`, from the scheme's shadow token |
| motion | only `transform` changes per frame; `will-change: transform` on items while motion runs |
| perch | `.has-perch` (set by the loop) is `position:relative` if static; `.bd-perch` is `position:absolute; inset:0 0 auto; height:0; pointer-events:none` |

## The motion maths (`web/src/core/backdrop.ts`, pure)

```ts
export type Box = { w: number; h: number };
export type Pose = { x: number; y: number; scale: number; tilt: number; frame: string; mirror: boolean };

/// How far the page has scrolled through the first 75 % of the holder's height, 0 to 1.
export function progress(scrollTop: number, box: Box): number;

/// Where an item is and which frame it shows, for a scroll progress and a pointer (null: none), relative to its rest spot.
export function pose(item: Placed, box: Box, p: number, pointer: Point | null, perch: Point | null): Pose;
```

| Term | Value |
|---|---|
| ease | `1 − (1 − t)³` |
| drift x | `out × ease(p) × box.w × (0.12 + 0.36 × depth)`, `out` the rest spot's side, −1 to 1 from the centre |
| drift y | `− ease(p) × box.h × (0.07 + 0.63 × depth)` |
| scale | `1 + 0.35 × depth × ease(p)` |
| landing | `t = ease((p − 0.25) / 0.75)` clamped; rest → perch by `t`, lifted by `sin(πt) × 0.1 × box.h`; scale toward the perch size |
| facing | `dx, dy` pointer from the item's centre; tilt `12° × clamp(dx / (0.4 box.w))`; the look frame for the direction of `(dx, dy)` (`front` within 0.05 box.w); no frame for it: the rest frame, mirrored when `faces` is the other side |
| blink | every 3 to 7 s per item from a seeded stream (the item's index), 140 ms |

`depth` here is the wire value over 100. These are cooee's numbers made relative to the box, so the sample looks
the same at 1440 as cooee's design and scales at 390.
