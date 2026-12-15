## Summary

Decision: a hero section's `backdrop` is a field holding up to 32 images, each at a spot around the words, never over them. Depth sets the look: far ones are small and soft, near ones large, sharp and shadowed. Scrolling the first screen spreads them outward and up, the near ones fastest, while landing ones arc onto their target block and stay there. They face and tilt toward the pointer and blink now and then. With Reduce Motion they stand still, the landing ones already perched.
Screens: at rest (1440 and 390 spots, depth table, the item data), scroll and pointer (four scroll steps, facing the pointer), Reduce Motion and the checks (the still, the overlap and landing errors).
Open questions: none.

## Images

All light, clean look, by `blocks check --shot` at 1440 × 900 and 390 × 844. The backdrop layer in every picture is a ⚠ STAND-IN (below); the words, buttons and devices in it are grey placeholders.

| Image | What it shows | Decision it carries |
|---|---|---|
| `backdrop-rest-light-1440.png` | The hero section's 22 items at their `at` spots around the words (green box), and beside it the 11 with a `compact` spot at 390. Pins 2, 11 and 14 are the three that land. | Spots are percents of the holder's box; no `compact` spot means not drawn at 390; depth sets size, blur and shadow; the words' box stays clear. |
| `backdrop-rest-light-390.png` | The 390 layout of the same screen: the compact picture first. | At 390 only the compact spots show, smaller (16 to 56 px), clear of the words. |
| `backdrop-flight-light-1440.png` | What a visitor sees at scroll progress 0, 0.35, 0.7 and 1 (scrolled 0, 210, 420 and 600 px), the landing arcs dashed, then a pointer above the words with each bird turned toward it, and the frame table. | Scroll over the first 75 % of the section spreads items by depth. Landing starts at p = 0.25 and ends perched at p = 1 on `mac` (16 % and 78 %) and `phone` (50 %). Each item picks a look frame toward the pointer, or mirrors its rest frame, and tilts up to 12°. |
| `backdrop-flight-light-390.png` | The same screen at 390: the steps stacked. | The motion is the same maths at any width, relative to the box. |
| `backdrop-still-light-1440.png` | The Reduce Motion still: items at rest, the three landing ones already on `mac` and `phone`. Beside it, the `render/overlap` error for an item moved over the title, and the `Fault::Land` error for a target that is not on the screen. | Reduce Motion is one still with landed items perched. The overlap check fails an item over the holder's words or buttons. `Built::check` fails a `land.on` that names no block outside the holder. |
| `backdrop-still-light-390.png` | The same at 390. | |

## Reuse

- Holders: `section` (cooee's hero) and `hero`, each with the new optional `backdrop` field. No new kind; the count stays at 50.
- Look: size, blur and shadow from `--depth` in `css/backdrop.css`, sizes from style tokens and the shadow from the scheme's shadow token, as the ADR says. No colour of its own: the images are the app's.
- The checks: `render/overlap` (its words grow by one case) and `Built::check` (`Fault::Land`).
- On these screens: `media` with `marks` (box, pin, text, arrow) for the stand-in pictures, `table`, `alert`, `text`, `section` with `columns` and a fixed `column` width.

## Rules impl follows

- **Data**: `backdrop { label, items[≤ 32] }`. An item has `image { rest, faces?, looks?[{ toward, src }], blink? }`, `at { x, y }`, `compact? { x, y }`, `depth` and `land? { on, x }`. Every number is a whole percent from 0 to 100.
- **Rest**: each item is centred on its spot in percent of the holder's box. At 390 it uses `compact`, or is not drawn when it has none.
- **Depth**: size is 26 to 92 px at 1440 and 16 to 56 px at 390, linear in depth. Blur is none from depth 25 up and grows to 3 px at depth 0. The shadow grows with depth.
- **Scroll**: p is the progress over the first 75 % of the holder's height, eased by 1 − (1 − t)³. Drift outward is side × e × width × (0.12 + 0.36 d). The rise is e × height × (0.07 + 0.63 d). Scale is 1 + 0.35 d e, where d is depth ÷ 100.
- **Landing**: t = ease((p − 0.25) ÷ 0.75). The item goes from its drifting spot to the perch, lifted by sin(πt) × 10 % of the height. It is drawn in the layer, which does not clip. At p ≥ 1 it sits in the loop's own `.bd-perch` in the target: its bottom on the target's top edge, at `land.x` % of its width, at depth 100. Scrolling back up reverses it. While the target is gone or hidden, the item rests.
- **Pointer**: within 5 % of the width it shows `front`. Within 22.5° of straight up it shows `up`. Otherwise it shows the rest frame, mirrored when it faces away, with a tilt of 12° × dx ÷ (40 % of the width), at most 12°. With no pointer (touch) it shows the rest frame.
- **Blink**: every 3 to 7 s per item, seeded by its index, for 140 ms. Only on screen, and only in a visible tab.
- **Reduce Motion**: one layout pass, landing items perched, no listeners, no blink. The page with no script shows every item at rest, none perched.
- **Readers**: the layer is `role="img"` with the backdrop's `label`, and every frame is `alt=""` and `aria-hidden`. It takes no hits.
- **Frames**: per frame only `transform` changes and a frame's `hidden` flips. Layout is read once per layout pass, never per frame.
- **Renderers**: web and React move it; SwiftUI draws the still only; desktop ignores the field.

## Stand-ins

- ⚠ STAND-IN: the backdrop layer itself, on every screen. Blocks has no `backdrop` field yet, so each layer is one SVG picture in a `media` block, worked out from the item table above by the ADR's numbers, with placeholder bird frames for the app's own. The scroll steps are pictures at fixed progress because a shot cannot hold a frame of the motion. The field is built in blocks#1036 (this issue).

## blocks check

From this folder, `blocks check --all --render` (`.blocks/guard.json` points at `screens/`, theme `default`):

`3 screens checked: 0 new errors, 0 known, 11 ignored, 1 warnings. PASS`

The 11 waivers are in `.blocks/ignore/`, each with its reason:

- 9 × `lint/fault`, one per stand-in picture. A `data:image` src is a `Fault::Link` by design (#123), and the shot harness serves no other image. The real layer is blocks#1036.
- 2 × `render/contrast`, on the two `bad` alerts. The `bad` tone's text is 3.75:1 on the default theme whatever the screen; I filed it as blocks#1193.

The warning is `guard/handlers-unlisted`: these screens send no actions.

## Files

- `screens/backdrop-rest.json`, `screens/backdrop-flight.json`, `screens/backdrop-still.json`: the three screens.
- `make.mjs`: writes them. It holds the 22-item sample (cooee's flock cut down to plain birds, three landing on `mac` and `phone`) and the ADR's motion maths.
- `clean.css`: the `clean` look (its `surface: glass` style), written by the recipe's render step.
- Drawn by Blocks' renderer (`web/dist`) through the shot harness; no hand-written CSS. There is no clip because the recipe has none: the motion is in the steps and the rules above.

## Renders

`1036-backdrop/` at 9283657
