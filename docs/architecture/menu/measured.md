# Measured

One question was worth a run before deciding: does the web gate's own browser open, place and close a `popover` by
itself, with no script of ours? `probe.mjs` is a bare page with the markup of `shapes.md` and the sizes of ADR
decision 4, driven by Playwright.

```sh
node docs/architecture/menu/probe.mjs "$PWD/web/node_modules/playwright"
```

Exit 0. Playwright 1.63.0 (the version `web/package.json` pins), WebKit 26.6, at 390 × 844 and 1440 × 900. Rects are
`x, y, width, height` in px.

| Case | 390 × 844 | 1440 × 900 | Shows |
|---|---|---|---|
| `popover`, `popovertarget`, `position-area`, `position-try-fallbacks`, `anchor-name` | all supported | all supported | the gate can draw it |
| a header button at the trailing edge, `323, 8, 59, 18` | menu `204, 30, 178, 160` | menu `1254, 30, 178, 160` | 4 px under the button; trailing edges meet at 382 and 1432 |
| a row's `⋯` inside a card with `overflow: hidden` | menu `195, 86, 178, 142` | menu `1245, 86, 178, 142` | not clipped: the card ends at y 104, the menu runs to 228 and takes the pointer there (the top layer) |
| a second menu opened while the first is open | the first closed | the first closed | one at a time, by the browser |
| Escape | closed | closed | |
| a click outside | closed | closed | |
| a chip at the bottom leading edge, `17, 825, 77, 18`, 14 options | menu `17, 305, 329, 516` | menu `17, 327, 329, 550` | opens above; lines up on the leading edge; stops at 60 % of the height and scrolls |
| a button inside an open modal `<dialog>` | menu opens, takes the pointer | the same | a menu works in a sheet or modal |
| the button's `aria-expanded` attribute | not written | not written | `wired` keeps it |
| focus after a mouse click and Escape | the page | the page | WebKit does not focus a button on a click: `wired` puts focus on the button |
| focus after Enter on the button | stays on the button | stays on the button | `wired` moves it to an entry |
| the button under an open menu | covered by the menu | covered | a tap there picks the entry, as a user would expect |

The same run on Chromium 153 places every menu the same way (the chip's menu is 354 px wide, its 352 px cap, and fits
390) and puts focus back on the button itself.

## What this settles

- Placement, the top layer, one at a time, Escape and the outside click need no code of ours on the web. `menu.css`
  holds the placement; `menu.ts` holds focus, the keys and `aria-expanded`.
- The 390 case fits with room to spare, so the phone needs no sheet.

## Not measured

- Firefox, and Safari before 26. The fallback there (the menu in the middle of the screen) is the browser's default
  for a popover and is taken from the engines' notes, not from a run.
- egui: read from egui 0.37's `containers/popup.rs` and `menu.rs`, not run. It holds one popup at a time, closes on
  Escape, closes on a click by the chosen `PopupCloseBehavior`, and moves focus with the arrows, round the ends. It
  has no Home, End or type-ahead.
- SwiftUI: `ImageRenderer` draws a `Menu`'s label and never its open list, which the system presents in a window of
  its own. The owner kept the system's menu (q5180), so SwiftUI has closed shots only.
