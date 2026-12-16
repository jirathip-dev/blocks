## Summary

Revised by q6702: there is no new `device` kind. A `section` with `frame: "window"` or `frame: "phone"` draws these frames, its `header` is the title, and `first` and `anchor` are section fields. Below, "device" means such a section.

Decision: a new `device` block draws a laptop window (title bar, title, red, amber and green dots) or a phone (bezel, notch, fixed-height screen that scrolls inside) around any blocks, coloured only from the look's variables in light and dark. Two devices sit side by side in an existing `columns` section, stack at phone widths, and a `first` device leads the stack, so cooee's demo needs no app CSS.
Screens: the cooee demo (a window and a phone each holding a chat), the anatomy (parts, sizes, wire fields), and stress cases (long title, empty phone, many messages), each in Clean light and dark at 1440 and 390.
Open questions: (1) Keep `anchor: "end"` (recommended: a phone holding a chat opens at its latest message, as cooee's does) or always open at the top? (2) The phone bezel uses the text colour, so it is near-black in light and pale in dark, as on cooee's site today. Keep that (recommended), or always draw a dark bezel?

## Images

| Image | What it shows | Decision |
|---|---|---|
| `demo-light-1440.png`, `demo-dark-1440.png` | Cooee's demo (cooee#826): the Mac window holding the chat and Pip's side pane beside the iPhone holding the same chat, then the JSON the app writes. | A window and a phone, each holding blocks, sit side by side in a `columns` section. The window fills its column; the phone keeps its fixed 340 px width. |
| `demo-light-390.png`, `demo-dark-390.png` | The same at 390: the frames stack. | At phone widths they stack. The stand-in shows them in JSON order; the real kind puts the `first: true` phone on top. |
| `anatomy-light-1440.png`, `anatomy-dark-1440.png`, `anatomy-light-390.png`, `anatomy-dark-390.png` | A window holding stats (not only chats), a phone holding a chat, and lists naming each frame's parts and the five wire fields. | `device` holds any blocks. Its chrome is decoration: dots and notch are hidden from readers, and the title names the region. |
| `stress-light-1440.png`, `stress-dark-1440.png`, `stress-light-390.png`, `stress-dark-390.png` | A window with a long title, an empty phone, and a phone with 11 messages and a composer. | A long title stays on one line with an ellipsis. An empty device keeps its frame size. Past 680 px the phone scrolls inside and never grows. |

## Reuse

- Side by side and stacking: the existing `section` with `columns: true` (`web/src/css/kind/section.css`, `.cols`, which stacks under a 720 px container). It needs no new layout field. A `device` placed directly in `.cols` acts as a lane: the window fills it (`fill` 1) and the phone takes a fixed basis.
- What a device holds: any blocks. The demo uses `message`, `tool`, `list`, `row`, `text`, `composer`, `stat` and a nested `columns` section for the window's two panes.
- Colours, all existing scheme tokens: `--bg` (screen), `--card` (title bar), `--edge` (window edge), `--line` (title bar rule), `--scrim` (shadow), `--mute` (window title), `--fg` (phone bezel and notch), `--r`, `--a`, `--g` (the three dots). Sizes come from `--s2`, `--s3`, `--s4`, `--radius` and `--fs-meta`. There are no new tokens and no raw colours.

## Rules impl follows

- Wire, additive (`listed!` new kind `device`, then `just gen`): `frame: "window" | "phone"` (required), `title: string` (required, at most 60 characters, the region's accessible name), `blocks: Block[]`, `first: bool?` (comes first when its `columns` parent stacks), `anchor: "start" | "end"?` (default start; end opens the scroll at the last block). A For apps line goes in the PR.
- Window: a 40 px (2.5 × `--s4`) title bar on `--card` with a 1 px `--line` rule under it. Three 12 px (0.75 × `--s4`) dots `--s2` apart, starting `--s4` in, in `--r`, `--a`, `--g`. The title is centred in `--mute` at `--fs-meta`, one line with an ellipsis, padded clear of the dots on both sides. The body sits on `--bg`, padded `--s3`, and grows with its blocks up to 680 px, then scrolls inside. The edge is 1 px `--edge` with a corner of 1.5 × `--radius` and a shadow in `--scrim`.
- Phone: a fixed 340 × 680 px (21.25 × 42.5 `--s4`) frame that never goes wider than its column (`width: min(…, 100%)`). The bezel is a 10 px (0.625 × `--s4`) ring in `--fg` with a 48 px (3 × `--s4`) corner. The notch is a 96 × 26 px (6 × 1.625 `--s4`) pill in the bezel colour, centred 10 px from the top. Under it the title is centred and semibold. The screen on `--bg` scrolls inside.
- Accessibility: a device is a `region` named by its `title`. The dots and notch are `aria-hidden`. Its blocks keep their own roles. The guard treats a device as a new root, so nesting and depth counts restart inside it (the stand-ins had to flatten the demo to pass `lint/nesting` and `lint/depth`; a real device holding a real app screen must not).
- Ordering: a `first: true` device gets `order: -1` only while its columns stack (outside the `cols` container query). Wide order follows the JSON.
- Guard: no overflow at 390 (the phone shrinks to its column), and no clipped text (the title's ellipsis is the only truncation and keeps its full text as the name).
- Renderers: web DOM and React (`web/src/render/kind/device.ts`, `device.css`), static site (`crates/blocks/src/site/kind/device.rs`), SwiftUI (`Device.swift`) and desktop egui, with the title through bidi and words. The gallery gets a `Layout` sample: this demo's window and phone.
- Stress fixtures: a long title, an empty device, and many rows (the 11-message phone).
- Motion: none.

## Stand-ins

All marked "⚠ STAND-IN" in the images. Each is built by [blocks#1033](https://github.com/jirathip-dev/blocks/issues/1033) itself, so no other issue is filed:

- The window frame (`demo-*`, `anatomy-*`, `stress-*`): an inset `section` whose header "● ● ● title" stands in for the title bar. In the demo the window's two panes are two lanes, not one frame.
- The phone frame (all screens): an inset `section` 340 px wide whose header "▬ title" stands in for the notch. There is no bezel and no fixed 680 px height, so long content grows instead of scrolling (`stress-*`).
- Phone first at 390 (`demo-*-390.png`): the stand-in stacks in JSON order, window first.

## blocks check

`blocks check --all --render`, run from `docs/design/device` with `.blocks/guard.json` naming `screens/`, the `web/shot/cli.ts` harness and the `send` handler:

```
3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS
```

## Files

- Screens: `screens/demo.json`, `screens/anatomy.json`, `screens/stress.json`, written by `gen.mjs` (`node gen.mjs screens`).
- Look: `clean.css`, made by `web/src/core/look.ts`'s `css()` from `site/looks.json`'s `clean` (which has `surface: glass`). There is no hand-written CSS.
- Renders: 12 PNGs, `<screen>-<light|dark>-<1440|390>.png`, drawn by `web/shot/cli.ts` (WebKit on `web/dist`) at 1440 × 900 and 390 × 844. The screens set `follow: false` so each shot opens at the top. There is no clip.

## Renders

`1033-device/` at 93f3e2b
