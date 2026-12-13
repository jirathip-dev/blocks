## Summary

Decision: `composer` gets `look: "pill"`, a glass pill holding +, the field, mic and call. Call turns into send on the first typed character and back when the field is emptied. + grows its menu out of itself and turns into ×. There is no `/` menu. Chips, queued and working stay as today, above the pill. Mic, call and send each post their own action, and every target is at least 44 px.
Screens: the pill's states (empty, typing, working), the + menu open with what each part posts, and the motion with its reduced-motion fallback, each at 1440 and 390.
Open questions: (1) The + menu is a new optional `add` field (an Act whose `menu` holds the items), because composer's `acts` maps names to action ids and cannot hold an Act with a menu. Is `add` the name you want? (2) No theme pack is pinned, so this is drawn on Blocks' default look. The glass is the theme's existing `surface: glass`; real Liquid Glass is #924.

## Images

| Image | What it shows |
|---|---|
| `pill-states-390.png`, `pill-states-1440.png` | 1: empty. Left to right: + (opens the menu), the field with its placeholder, mic (`acts.mic`) and call (`acts.call`). 2: typing. Send sits in call's place at the same size and posts the composer's `action`. Clearing the field turns it back into call. 3: working. Today's working line with stop, the queued row and the model chip sit above the pill, unchanged |
| `pill-menu-390.png`, `pill-menu-1440.png` | + is open and turned into ×. The menu's items (Photo, File, Poll) are `add.menu`, one row per Act, each posting its own action. The field keeps its text. Below them is the map of what each part posts, including the rules for leaving one out: no `acts.mic` means no mic, and no `acts.call` means send always shows. No `add` means + attaches files as today. `/` commands are off in the pill |
| `pill-motion-390.png`, `pill-motion-1440.png` | 1: call to send. One button, where call scales to 0.6 and fades out while send scales up from 0.6 and fades in. 2: + grows its menu. The menu scales from 0.4 at the + corner up to 1 and fades in, + turns 45° into ×, and closing plays it backwards. Both take one `--enter` on the look's easing and move only transform and opacity. 3: reduced motion. Call and send swap at once with no scale. The menu fades in at full size and + swaps to × |

## Reuse

- **No new kind:** `look: "pill"` is one more optional field on the existing `composer` (`kind/core/composer.rs`). `action`, `acts`, `chips`, `queued`, `values` and `working` keep their meaning.
- **Mic and call:** these are named entries in composer's `acts` (`mic`, `call`), like `queue`, `steer` and `stop` today.
- **The + menu:** this is the existing `Act` with its `menu: Act[]`, in the new optional `add` field (open question 1). Each item posts its own action and values.
- **Glass:** it comes from the theme's existing `surface` axis (`theme/axis/surface.rs`). A look with `surface: glass` gets the glass, and a look with `solid` or `dashed` gets that surface instead. No new token.
- **Motion:** it uses the look's existing `--enter` duration and easing tokens, and the existing reduced-motion switch.

## Rules impl follows

- **Shape:** one row with a full radius, 52 px tall. Its buttons are `--hit` (44 px at 390), and the field grows upward to the same max lines as today. The pill floats over the screen's bottom with the page showing through the glass. Chips, queued rows and the working line stack above it in today's order.
- **Call and send:** when the field is empty and `acts.call` exists, the last button is call. Otherwise it is send. The test is the trimmed text, so whitespace alone keeps call. Send carries `values.nonce` as today, and Enter still sends. While `working`, typing shows send, which queues or steers exactly as today's composer does.
- **Accessible names:** the button keeps one element, and its accessible name changes from "Call" to "Send". It never announces the morph. Mic is named "Dictate" and + is named "More" (or "Close" while open). Each name is in the app's words.
- **The + menu:** it opens above the pill, anchored at +. Its transform origin is the + button's centre. Escape, a tap outside or × closes it, and focus goes to the first item, then back to + on close. Picking an item posts its Act and closes the menu.
- **No / menu:** typing `/` in the pill is plain text.
- **Motion:** only `transform` and `opacity` move. With reduced motion it swaps with no movement (call and send) or fades only (the menu). The css/motion guard stays green.
- **Every renderer:** live web, static site (pill drawn closed, call or send by its `values`), SwiftUI (`.glassEffect` where `surface` is glass, the menu as a scaled overlay with the same origin) and desktop. Fixtures `composer-pill` at 390 and 1440 cover empty, typing, + menu open and working.

## Stand-ins

Each one is marked "⚠ STAND-IN" in the images.

- **The pill itself:** the glass pill with its buttons in one line, and the + menu as a floating card. Blocks cannot draw these yet, and #907 (this issue) builds them. The design draws each part as a row.
- **The mic, phone and send icons:** the built-in line icons have only `plus`, and this is filed as blocks#941. The images show the words mic, call and send.
- **The working state:** drawn as rows, because the stock composer's buttons are 28 px at 390 and fail the tap-target rule. That is blocks#933 (#837 is the wider one), and the pill's own buttons are `--hit`.
- **The mid-motion frames:** a shot cannot pin a frame of motion, so they are shown as steps. That was blocks#616, closed as not planned, so the motion is specified in text above.

## blocks check

The check ran over `screens/` from this folder, with the repo's own CLI and `web/dist` and `.blocks/guard.json` pointing at `screens/`. With `--render`, it reported `3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS`.

## Files

- **Screens:** `screens/*.json` are the three screens (`pill-states`, `pill-menu`, `pill-motion`). Blocks' own renderer drew them through `blocks check --shot` at 390 and 1440. There is no hand-written CSS.
- **Clip:** there is none, because the recipe is the default (no `.drover/design.md`). The motion is specified in text above.

## Renders

`907-composer-pill/` at 159528a
