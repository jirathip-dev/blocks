# ADR: backdrop, depth-layered images behind a section or hero that face the pointer, drift on scroll and land on a block (#1036)

## Summary

Decision: no new kind. `section` and `hero` each gain an optional `backdrop` field holding the items (an image or frame set, a spot wide and compact, a depth, an optional landing block); it fills that block's box behind its other children. One web module moves them (pointer, scroll, landing, blink) and owns the perch it adds to a landing target; Reduce Motion is one still with landed items already perched. `render/overlap` checks items against the holder's words and buttons.
Slices: four in one PR, about 560 lines: the crate field, landing check and static page; the web layer and its motion module; the overlap probe and its fixture; React (with the perch-survives-a-redraw test), SwiftUI's still and docs.
Open questions: none.

Status: proposed, revision 2. Round 1 proposed a `backdrop` kind; the owner revised it (q6533, note q6531): the
kind cap stays at 50 and no kind is added where an existing one does the job. The motion module, perches, the
Reduce Motion still, `Fault::Land` and the `render/overlap` case are kept as round 1 designed them.

## Question

How does an app put an ambient layer of images behind a block, as data, so that the images face the pointer,
spread by depth on scroll, land on another block and stay with it, keep clear of the words, and stand still under
Reduce Motion, with no app JS, at 60 fps, and with no new kind?

## Where it stands (`6c483b59b`)

- **Cooee's flock is an `island`.** `cooee-flock` reads 22 birds from props and its `site.js` moves them: about
  120 of its 280 lines. Its maths reads layout every frame.
- **Cooee's hero is a `section`** of three blocks (copy, sub-line, devices further down); other apps open with `hero`.
- **Motion in the web is CSS plus small modules** (`motion.ts`, `fade.ts`), each checking
  `prefers-reduced-motion`. `css/motion` allows only `transform` and `opacity` to animate.
- **Frame budgets are tested** by `shot()` timings: `longest_frame_ms ≤ 16.7` and `frames_over_budget = 0` on CI.
- **Size limits**: `built.rs` 393 of 400 lines; `kind/parts.rs` 996 of 1000.

## Options

### Where the layer lives

| | Option | For | Against |
|---|---|---|---|
| A | A new kind, a child of the block it sits behind (round 1) | any block can have one | a 51st kind, past the owner's cap; revised |
| B | An optional `backdrop` field on `section` and `hero` | no kind; the holder is the box it fills; covers cooee (a section) and plain heroes | two holders' renderers call the layer |
| C | The field on every container (`card`, `row`, ...) | most general | nobody asks; each one is a renderer change and a test |
| D | Keep the island | no schema change | not data: no check, no still, no guard; every app copies JS |

### How it moves (kept from round 1)

| | Option | For | Against |
|---|---|---|---|
| 1 | One JS module: pure maths + a loop that reads layout only on resize | pointer, arcs to another block and frame picks need JS anyway; testable maths | JS on the main thread |
| 2 | CSS scroll-driven drift, JS for the rest | drift off the main thread | two mechanisms for one pose; CSS cannot read the arc's end, another block's box |
| 3 | A canvas or WebGL layer | fastest with hundreds | images lose `aria-hidden`, the still, the overlap probe; 22 to 32 images do not need it |

### How a landed item stays with its target

| | Option | For | Against |
|---|---|---|---|
| i | The loop appends a `.bd-perch` it owns to the target's element and moves the item into it | rides scroll, reflow and animation for free | the target's element gains a foreign child, which a redraw may drop |
| ii | Track the target's box every frame | no foreign child | a layout read per frame; jitter on scroll |
| iii | CSS anchor positioning | no JS | the anchor must come first in tree order; the targets come after the hero |

## Decision

1. **B**: `Section.backdrop` and `Hero.backdrop`, both `Option<Backdrop>`. `Backdrop` is `label` (its name for
   readers) and `items` (at most 32). Each item: `image` (`Frames`), `at`, optional `compact`, `depth`, optional
   `land`. All numbers are whole percents (shapes.md). The types live in a new `kind/backdrop.rs`, since
   `parts.rs` is at its size limit. Additive and optional: no wire version bump under `docs/schema.md`.
2. **The layer fills its holder's box, behind the holder's other children**: its first child, absolutely placed,
   no hits, `role="img"` with its label; every frame `alt=""` and `aria-hidden`. A folded-shut section draws no
   layer. A side section, a board or a drawer with a backdrop is `Fault::Shape` (the layer is for page sections).
3. **Depth drives the look in CSS** (`--depth`: size, blur under 25, shadow) **and the drift in the maths**.
4. **1, one module**: `core/backdrop.ts` is pure (progress, pose); `backdrop.ts` is the only part that reads layout,
   listens or keeps time. A frame writes `transform` and flips a frame's `hidden`; reads happen once per layout.
   Off screen or in a hidden tab: no frames, no blinks.
5. **i, perches, owned by the loop**: the loop creates `.bd-perch` in the target's element, moves the item into
   it, and removes both on stop. No renderer draws or reconciles it: the web renderer never writes it, React never
   holds it in its tree. A redraw that replaces the target's element drops the perch; the loop sees the
   target's element change (a `MutationObserver` on the screen root) and re-perches on its next layout pass. A
   React test re-renders a target while an item is perched and asserts the item is perched again within a frame
   and React threw no reconcile error.
6. **Reduce Motion is the same module's still**: one layout pass, landing items perched, nothing listens. The
   static page (no JS) shows every item at rest.
7. **`Fault::Land`** in `Built::check` refuses a `land.on` that names no block on the screen, the holder, or a
   block inside the holder. The check sits in a new `built/land.rs`; if the variant tips `built.rs` over its 400
   lines, the impl moves the `Fault` enum to `built/fault.rs` in the same PR.
8. **`render/overlap`** also flags a backdrop item over its holder's text or actionable element (a hero's
   title, subtitle and actions; a section's header and its blocks' words and buttons), at rest, at both widths.
   `what` grows "or a backdrop item and its holder's words or buttons"; the fix adds "move the item's `at` or
   `compact` clear of the words". A bad fixture fails it.
9. **SwiftUI draws the still** (rest spots, perches by anchor preferences) and files no motion follow-up until an
   app needs it. Desktop ignores the field.

## Consequences

- Cooee drops its flock element and puts the backdrop on its hero section; its demo and moods stay in `site.js`.
- `section` and `hero` grow one field each; the kind count stays at 50.
- Their samples gain a backdrop sample, and stress rows `backdrop-empty` and `backdrop-many` (32 items).
- While an item is perched the target's element holds one child no renderer knows; a redraw of the target loses
  it until the loop's next layout pass (one frame).
- The layer animates on the main thread; the frame budget test on the 22-item sample at 1440 guards it on CI.
- `render/overlap`'s words change; existing findings are unchanged.

## Hot files

None of this issue's files is on `drover hotspots blocks`. It adds files (`kind/backdrop.rs`, `built/land.rs`,
`site/backdrop.rs`, `web/src/{core/,render/,}backdrop.ts`, `css/backdrop.css`, `react/src/backdrop.ts`,
`BlocksUI/Backdrop.swift`), edits the section and hero files in each renderer and `built.rs` (already `shared`
with a size rule), and regenerates the generated files with `just gen`.

The `.drover/arch.toml` lines this PR adds: none.
