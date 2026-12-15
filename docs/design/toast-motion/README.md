## Summary

Decision: a slow action shows a "working…" toast only after 400 ms and keeps it at least 600 ms, then the same toast morphs into the answer. A toast whose id is already showing updates in place with its clock restarted, and its id never queues twice. Dragging a toast down past 40 % of its height, or flicking it down, dismisses it. A shorter drag springs back. A new `spring` easing is open to any look. Only transform and opacity move.
Screens: the pending toast (fast answer, still working, the morph), the same-id update (before, after, turning bad, id gone), and swipe to dismiss (mid-drag, let go, the spring curve), each at 1440 and 390.
Open questions: (1) No pack from the theme repo is pinned in Cargo.toml, package.json or Package.swift, so these are drawn on the repo's own default theme. (2) A toast id that is still *waiting* in the queue: I replace it in its place, so the queue never holds two of one id. Is that right, or should it queue as new?

## Images

| Image | What it shows |
|---|---|
| `pending-1440.png`, `pending-390.png` | The two timing rules as tiles. 1: an answer at 320 ms shows only its own toast, and no pending toast flashes. 2: at 400 ms the pending toast enters with tone `working`, no clock, no × and no undo. 3: an answer at 700 ms holds the pending toast to 1000 ms (400 + 600), then morphs into the answer's toast, which starts its own clock (ok with undo: 8 s) |
| `update-1440.png`, `update-390.png` | 1: "sync" is showing with 1.4 s left. 2: a toast with id "sync" arrives. Its text, tone and glyph cross-fade in place, the clock restarts from the full 4 s, and the queue and "+N" are unchanged. 3: the same id turning bad loses its clock and is read out at once, like any bad toast. 4: once "sync" is gone, the same id is a new toast and queues by #135's rules |
| `swipe-1440.png`, `swipe-390.png` | 1: mid-drag, 22 px down on a 64 px toast (34 %, short of the 40 % line). 2: let go. Under 40 % and slow, it springs back. Past 40 %, or a flick down, dismisses it. 3: `easing: "spring"` plotted against `standard`, about 1.5 % overshoot |

## Rules impl follows

- **Pending.** The action path starts a 400 ms timer when an action is sent. If the answer comes first, nothing pending ever shows. Otherwise a pending toast (tone `working`, the shell's own text such as "Archiving…" or "Working…", no clock, no ×, no undo) takes the visible slot. It is a polite status and never takes focus. Once shown, it stays at least 600 ms. When the answer comes, the pending toast morphs into the answer's toast. If the answer has no toast, it fades out. A failure morphs into a bad toast. Use injected clocks, so tests pin 399/400 ms and 599/600 ms.
- **Morph.** The frame keeps one element. Its size change is a `scale()` from the old box to the new one (FLIP), with no width or height animation. The old text and glyph fade out while the new ones fade in, on the look's easing over `--enter`. With reduced motion it swaps with no movement.
- **Same id.** If an incoming toast's id equals the visible toast's id, it replaces that toast's tone, text, glyph and undo with the morph above. The clock restarts at the new tone's full time, and no queue entry is added. If its id equals a *waiting* toast's id, it replaces that entry in place (open question 2). Any other id, or no id, queues as today. Tests cover all three cases.
- **Swipe.** On touch or pointer drag (not when it starts on undo or ×), the toast follows the pointer 1:1 downward and resists upward (a third of the drag, at most 8 px). Opacity is `1 − distance ÷ height ÷ 2`, and the clock pauses while held. On release, past 40 % of its height or faster than 0.5 px/ms downward dismisses it: it slides out down and fades, then the next one shows as after ×. Otherwise it springs back on the look's easing and the clock resumes. With reduced motion it fades only. × and Escape stay. VoiceOver keeps the toast's "dismiss" close action, and swipe is never the only way out.
- **Spring.** style.json gets `easing: "spring"`, open to any look; the default stays `standard`. It is a damped spring with bounce 0.2 (damping 0.8). On the web it is CSS `linear()` sampled from that spring and played over the look's duration tokens. On SwiftUI it is `.spring(duration:, bounce: 0.2)` with the same duration. An 8 px rise overshoots by about 0.1 px. docs/theme.md documents it beside `standard`, `calm` and `bouncy`.
- **Motion guard.** Only `transform` and `opacity` are animated, with no blur and no filter. The css/motion guard stays green.
- **SwiftUI.** #443's overlay gets the same rules: `DragGesture` with the same thresholds, `.accessibilityAction(named: "dismiss")`, and the morph as `matchedGeometryEffect`/scale plus opacity.

## Stand-ins

Each one is marked "⚠ STAND-IN" in the images.

- The `working` glyph (three stepping dots, a still dot with reduced motion). A toast with tone `working` draws plain today. #444 builds it.
- The mid-morph and cross-fade frames (pending → answer, same-id), because `blocks-shot` cannot draw the toast overlay or pin a frame of its motion: blocks#616.
- The toast mid-drag (moved 22 px down at 83 % opacity), because a shot cannot hold a drag: blocks#617.

## blocks check

`blocks check` over `screens/` (run from this folder, with `.blocks/guard.json` pointing at `screens/`): `3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS` (run with `--render`).

## Files

`screens/*.json` are the three screens (`toast-pending`, `toast-update` and `toast-swipe`), drawn by Blocks' own renderer (`web/dist`) through `blocks check --shot` at 390 and 1440. `.blocks/guard.json` points the check at them. There is no hand-written CSS. Nothing in the images moves, so there is no clip: the motion rules are in the text above.

## Renders

`444-toast-motion/` at 8260a4d on the `design` branch.
