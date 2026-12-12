## Summary

Decision: a `screen` gets an optional `at`, a message id. On first draw the chat is already there: that message's top sits a quarter of the view below the bar (no scroll animation), its row is lit with a still tint for 2 s, then the tint fades out. Under Reduce Motion the tint is the same for 2 s, then goes at once. Scrolling away needs nothing. No `at`, or an id not in the screen, lands at the bottom as today, nothing lit, never an error.
Screens: the chat opened at a search hit, and the steps (hit, lit, faded, Reduce Motion, no `at`), each light at 1440 and 390.
Open questions: (1) `at` on `screen` (drawn here) rather than on a section: a chat is one per screen, and a screen-level id is simplest for apps. OK? (2) Lit for 2 s is fixed, not a field. OK?

## Images

| Image | What it shows |
|---|---|
| `open-at-light-390.png`, `open-at-light-1440.png` | The chat with Pip opened from the message hit "…top fade mask dissolves…". The message before it stays in view above for context, the hit's row (m418) is lit, and later messages follow. The newest one is below the fold, under the composer |
| `open-at-steps-light-390.png`, `open-at-steps-light-1440.png` | **1** the message hit in search, whose tap opens the chat with `at: "m418"`. **2** first draw: near the top, lit 0–2 s. **3** after 2 s: the tint fades, opacity only, and scrolling changes nothing. **4** Reduce Motion: the same still tint for 2 s, then off at once. **5** no `at` or an unknown id: the bottom, as today |

## Reuse

- **No new kind:** `at` is one optional field (a block id) on the existing `screen` (`kind/core/screen.rs`). It names a `message` among the screen's blocks at any depth.
- **The tint:** the look's existing selected or hover wash on a row (the same token pair rows use), at full width behind the message's avatar and body. No new colour or token.
- **Motion:** the look's existing exit duration and easing, and the existing reduced-motion switch.

## Rules impl follows

- **Landing:** on first draw only, before the first paint (no visible jump from the bottom): the target's top sits 25% of the visible height below the bar, or at the bar when the message is taller than the view. It is clamped to the end of the chat, so a target near the bottom lands as low as the chat allows.
- **Lit:** the tint covers the message's whole row for 2 s from first paint, then fades by opacity over the exit duration. Under Reduce Motion it is removed at once at 2 s. It is drawn once per open, and redraws or patches to the screen do not light it again.
- **Nothing else:** focus stays where the screen puts it. The tint is not announced and carries no role, and the message keeps its name. Scrolling or tapping does not cut it short.
- **Fallback:** no `at`, or an id that is no message in the screen, lands at the bottom as today, with no fault from `Built::check`.
- **Every renderer:** live web, React and static HTML (CSS `scroll-margin` plus one class removed after 2 s), SwiftUI (`ScrollViewReader.scrollTo(id, anchor: UnitPoint(x: 0, y: 0.25))` before appear, the tint as a row background) and desktop. A fixture `message-at` at 390 and 1440 covers a target mid-chat, a target at the end and an unknown id. Its shot pins the lit frame.

## Stand-ins

- **The lit tint and the landing:** Blocks cannot scroll a screen to a message or light one yet. That is jirathip-dev/blocks#932, this issue. The images draw the lit row as a plain card around the message, marked "⚠ STAND-IN (#932)" in its subtitle, and start the screen where it would land. The real tint has no title and no inset.
- **The composer's mic and call:** drawn as words because the line icons lack them. That is jirathip-dev/blocks#941, already filed.

## blocks check

From this folder, with the repo's CLI (`target/debug/blocks`), `web/dist` and `.blocks/guard.json` pointing at `screens/` (handlers `back`, `call`, `send`, `dictate`, `open-message`), `blocks check --all --render` ends: `2 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS`.

## Files

- **Screens:** `screens/open-at.json` and `screens/open-at-steps.json`, drawn by the shot harness (`web/shot/cli.ts`, WebKit) from `web/dist` per `.drover/design.md`.
- **Look:** `clean.css`, written from `site/looks.json`'s `clean` by `web/src/core/look.ts`'s `css()`. It is plain `clean` (#924's `surface: glass` has not landed), light only, and has no hand-written CSS.

## Renders

`932-open-at/` at 6de9d16
