# backdrop: depth-layered images behind a section or hero that face the pointer, drift on scroll and land on a block (#1036)

## Summary

Decision: no new kind. `section` and `hero` each gain an optional `backdrop` field holding the items (an image or frame set, a spot wide and compact, a depth, an optional landing block); it fills that block's box behind its other children. One web module moves them (pointer, scroll, landing, blink) and owns the perch it adds to a landing target; Reduce Motion is one still with landed items already perched. `render/overlap` checks items against the holder's words and buttons.
Slices: four in one PR, about 560 lines: the crate field, landing check and static page; the web layer and its motion module; the overlap probe and its fixture; React (with the perch-survives-a-redraw test), SwiftUI's still and docs.
Open questions: none.

## Read in this order

| File | What |
|---|---|
| `usage.md` | how cooee's hero reads on it, what the page does, the tests that prove the AC |
| `adr.md` | the question, the options, the decision (revised: a field, not a kind), consequences, hot files and `arch.toml` lines (none) |
| `shapes.md` | the Rust types, the JSON, the checks, the markup, the motion maths |
| `boundaries.md` | which module calls which, the statecharts, who owns the perch, the rules each part keeps |

## The answer in one table

| The issue asks | Answer |
|---|---|
| a `scene` kind | no kind (the owner's cap stays at 50; `scene` is the lanes kind): an optional `backdrop` field on `section` and `hero` |
| items: an image or a frame set (look directions, blink) | `Frames`: a resting image, look frames by direction, a blink frame, which way the rest image faces |
| a position wide and at 390 | `at` and `compact`, each a percent of the holder's box; no `compact`: hidden when compact |
| depth drives size, blur, shadow, scroll speed | `depth` 0 to 100; size, blur and shadow in `css/backdrop.css` from `--depth`; speed in the motion maths |
| optional landing on a block, on an arc | `land: { on, x }`: a block id and where along its top edge; `Built::check` refuses an id not on the screen (`Fault::Land`) |
| face and tilt toward the pointer | the motion module, per frame: a look frame (or a mirror) and a tilt of at most 12° |
| scroll spreads them by depth | progress over the first 75 % of the holder's height; outward and up, the near ones farthest |
| landed items stay with their target | the loop appends its own `.bd-perch` to the target's element and moves the item into it; React and patches never reconcile it, the loop re-perches after a redraw |
| keep clear of words and buttons | `render/overlap`: an item over its holder's text or actionable element is an error |
| Reduce Motion: one still | the same module, once per layout: rest spots, landed items perched, no listeners, no blink |
| frame sets come from the app | the app hands image URLs; Blocks only places, picks and moves them |

## What it looks like

```
 ┌ section "hero"  backdrop: 22 items ──────────────────────────┐
 │  ·bird(far, soft)          ◄ pointer                ·bird   │   the backdrop layer fills the section's box,
 │        BIRD(near)    ┌ text "hero-copy" ─────┐   bird       │   under its blocks, takes no hits
 │  bird                │  cooee                │        BIRD  │
 │                      │  [Install] [Hear it]  │              │   no item may cover the words or buttons
 │     ·bird            └───────────────────────┘  bird        │
 └─────────────────────────────────────────────────────────────┘
          scroll ▼  items drift outward and up by depth; three arc down
 ┌ card "mac" ───────────────────┐   ┌ card "phone" ─┐
 │ BIRD           BIRD           │   │     BIRD      │  perched: in the loop's .bd-perch, at x % of the top edge
```

## The slices, in order, in one PR

| | Slice | Builds | Lines, about |
|---|---|---|---|
| B0 | this PR | this folder | 0 |
| B1 | the crate | `kind/backdrop.rs` (types, fit), the field on `Section` and `Hero`, `built/land.rs` + `Fault::Land`, the static layer in `site/backdrop.rs` called by `site/kind/{section,hero}.rs`, samples and stress rows, `just gen` | +160 |
| B2 | the web | `core/backdrop.ts` (pure maths), `render/backdrop.ts` (the layer, called by `render/kind/{section,hero}.ts`), `backdrop.ts` (the live loop), `css/backdrop.css`; the still test, the frame budget test | +250 |
| B3 | the check | `web/shot/probe/overlap.ts` grows the item case; `guard/rules/overlap.rs`'s words; a failing fixture | +40 |
| B4 | React, SwiftUI, docs | `react/src/backdrop.ts` used by `react/src/kinds/{section,hero}.ts`, the perch-survives-a-redraw test; `BlocksUI/Backdrop.swift` (the still) used by `Section.swift` and `Hero.swift`; the section and hero docs | +110 |

B2 and B4 need B1; B3 needs B2's markup.

## Not in this issue

- Moods that follow app state (cooee's landed birds changing face each demo step): cooee keeps that.
- The hero filling the first screen: the app's CSS, as today.
- SwiftUI motion: SwiftUI draws the still only, and no follow-up is filed until an app needs it.
- Desktop (egui): it ignores the field; the layer is decorative.
- A backdrop on any other kind: only `section` and `hero` hold one.

## What was read

blocks `issue-1036` at `6c483b59b`: `kind/core/{section,hero,scene,island}.rs`, `kind/parts.rs` (996 lines),
`built.rs` (`Fault`, 393 lines), `site/kind/{section,hero}.rs`, `web/src/render/kind/{section,hero}.ts`,
`web/react/src/kinds/{section,hero}.ts`, `BlocksUI/Kind/{Section,Hero}.swift`, `motion.ts`, `fade.ts`,
`web/shot/probe/overlap.ts`, `.drover/arch.toml`. cooee#826's design (`826-site/`): `gen/site.js` and
`gen/src/main.rs` (the 22 perches as island props). The owner's revise (q6533) and its note (q6531).
