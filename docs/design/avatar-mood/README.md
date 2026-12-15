## Summary

Decision: a message, and each face in an avatar stack, can have an optional mood: idle, curious, busy, happy or needs-you. The avatar moves to show it: curious tilts and holds, then looks the other way; busy pecks twice, then pauses, for as long as it stays busy; happy hops three times, once; needs-you wiggles every few seconds and wears a still amber ring; idle rests. Every timing is a whole number of the look's own beats, so the moods follow each look's speed and curve. A new mood (for example from a story step) first eases the avatar back to rest, then plays. With Reduce Motion, or a look whose motion is 0, the avatar is drawn still at rest; only the needs-you ring stays. Cooee's birds get all of this from Blocks, so they need none of their own CSS.
Screens: a flock chat with all five moods (at the moment each mood is most visible, and again with Reduce Motion), and the moods frame by frame. There is also a 12-second clip at 60 frames a second. Clean light, 1440 and 390.
Open questions: (1) Idle is drawn fully still (recommended: a long thread stays calm). Should it get a slow "breathing" loop instead? (2) A list row's single `figure.avatar` (not a stack) gets no mood in this design. Should it get one too?

## Images

| File | What it shows and the decision it carries |
|---|---|
| `moods-light-1440.png`, `moods-light-390.png` | The Flock chat. Its stack row has Pip happy, Wren curious and Scout busy, at half amplitude. Below are five messages, one for each mood, each drawn at its most visible moment: Pip idle, at rest; Wren curious, tilted −10°; Scout busy, mid-peck at +16°; Pip happy, at the top of the first hop; Nori needs-you, mid-wiggle with the amber ring. Avatars can be pictures (the birds) or initials (Scout): both move the same way. |
| `moods-still-light-1440.png`, `moods-still-light-390.png` | The same screen under Reduce Motion. No mood animation runs (the render step fails if one does): every avatar is at rest, and Nori keeps only the amber ring. This is what a look with `motion: 0` draws too. |
| `steps-light-1440.png`, `steps-light-390.png` | The moods frame by frame, cut from the clip's own frames. Each row has 8 frames with the time since the mood started. Curious, busy, happy and needs-you each show one cycle. "A change" shows Scout going from a held curious tilt to busy: it eases back to rest over 2 beats, then pecks. "Idle" shows needs-you changing to idle mid-wiggle: it eases back to rest, then stays still. |
| `clip-60fps.png` | The clip, an animated PNG: 744 ticks of exactly 1/60 s each (12.4 s), 1040 × 1200, drawn by WebKit at 2×. An animated PNG because a GIF cannot hold a 1/60 s frame. From 0 to 3.3 s every mood plays at once. Then story steps change Scout's mood in turn, with its text naming each step: curious (3.3 s), busy (4.5 s), happy (6.6 s), needs-you (7.9 s) and idle (11.5 s, mid-wiggle). Open it in a browser to see it play. |

## Reuse

- **Wire:** one new optional field, `mood`, on `message` and on `Person` (one face of a figure's `avatars` stack). It is a closed word list: `idle`, `curious`, `busy`, `happy`, `needs-you`. Leaving it unset means today's avatar, with no motion. A story step or patch changes it like any other field (`merge {mood: "busy"}`).
- **Kinds:** `message` (its `.mav` image or initial, and its `.gav` group face), the row `figure.avatars` stack (`.b-avatar`), `list`, `section`, `images`, `text` and `composer`. No new kind.
- **Tokens:** a beat is `--settle × --motion`, on the look's `--ease`. Lifts use `--rise` (a stack face uses half of it). The ring uses `--a` on a `--bg` gap. The motion gutter uses `--s2`. No new colour or size token.

## Rules impl follows

1. **Moods.** A pose is a turn about the avatar's bottom centre plus a lift; 1 beat = `--settle × --motion` (160 ms on Clean):

   | Mood | Loop | Length | Keyframes (share of length → pose) |
   |---|---|---|---|
   | idle | none | — | at rest |
   | curious | forever | 20 beats | 0 rest · 8–44 % −10°, lift −0.25 rise · 52–88 % +7°, lift −0.25 rise · 96–100 % rest |
   | busy | forever | 8 beats | 0 rest · 12.5 % +16°, drop +0.5 rise · 25 % rest · 37.5 % as 12.5 % · 50–100 % rest |
   | happy | once | 6 beats | hops to −1.5, −1 and −0.5 rise at 16.6, 50 and 83.3 %, at rest at 0, 33.3, 66.6 and 100 % |
   | needs-you | forever | 20 beats | −6°, +6°, −4°, +3° at 4, 8, 12 and 16 %; at rest from 20 % on. A still ring: 1 px `--bg` gap, then 2 px `--a` |

   Every segment runs on the look's easing, so Playful's `bouncy` overshoots on its own and Paper's `calm` is slower.
2. **One table, every renderer.** The table above lives once in the crate, as a function of the mood, the time since it started and the beat. It gives the pose. `just gen` writes the CSS keyframes from it, and a cross-language fixture of sampled poses keeps web, SwiftUI and egui in step (on the model of `fixtures/behave`).
3. **Changing the mood plays it.** Each avatar keeps the mood it last drew and when that mood started (key: screen, message id; plus the face's index in a stack), as `arriving` does today. When a new mood arrives, the avatar eases from its current pose back to rest over 2 beats, then plays the new mood from its start. A redraw with the same mood keeps the motion where it was (on web, a negative `animation-delay`), so a patch to the message's text never restarts a peck. A happy that has finished does not play again on a redraw.
4. **Reduce Motion and `motion: 0`.** The avatar is drawn at rest, with no animation, no repaint loop and no timer. The needs-you ring is not motion, so it stays. Web: `prefers-reduced-motion: reduce`, or a look with `motion: 0`, sets `animation: none`. SwiftUI: `accessibilityReduceMotion` or `motion == 0`. egui: `cx.look.still` or `motion == 0.0`. **The test (acceptance criterion 1):** each renderer draws `moods.json` with Reduce Motion on. It asserts that every mood face is at rest (no transform) and that no mood animation runs; on web, `getAnimations()` on the faces is empty, which is the same check this design's render step makes.
5. **Room to move.** Motion never changes layout. A thread that contains a mood gets a motion gutter: `.msgs` adds `--s2` padding with a matching negative margin, so the scroller no longer clips a tilt, a hop or the ring at its edge. The 390 shots show this at the screen's 8 px edge. A stack face (`.b-avatar`) moves at half the lift, so a hop stays inside its row.
6. **Read aloud.** The avatar stays `aria-hidden`. Only needs-you is spoken, as part of the message's name ("Nori, needs you"), because it asks for the owner. The other moods are decoration.
7. **Every renderer.** Web HTML (`render/kind/message.ts`, `render/stack.ts`, the kind's CSS) and React draw `data-mood` on the face and play the generated keyframes. SwiftUI (`Message.swift`, the avatar stack) uses a `TimelineView` that applies the table's pose to the avatar with `.rotationEffect(anchor: .bottom)` and `.offset(y:)`, and stops when still. egui (`draw/message.rs` and the stack) rotates and offsets the avatar's rect by the same pose, asking for repaints only while a mood moves. An app's `avatarArriving` hook is not touched: the arrival plays first, then the mood.
8. **Cooee (acceptance criterion 2).** Cooee's site sets `mood` on its bird messages and deletes its own tilt, peck and hop CSS. The birds are its avatar images, as `media/*.svg` are here.

## Stand-ins

None. Every image is drawn by Blocks' renderer (`web/dist`) in the Clean look. The motion comes from `mood.css` (look tokens only) and `mood.js` (it sets `data-mood` and seeks the animations frame by frame), both preview-only. They are the reference impl ports to each renderer. Today's schema has no `mood` field, so the screens keep it beside them in `moods.mood.json` (message id → mood; a row id → the stack's moods in order), which `mood.js` reads. In the product, the field sits on the blocks themselves.

## blocks check

Run from this folder with `.blocks/guard.json` set to `{"screens":["screens"],"harness":[["node","--no-warnings","<repo>/web/shot/cli.ts"]],"theme":"default"}`, using `target/debug/blocks check --all --render`. Last line:

`2 screens checked: 0 new errors, 0 known, 0 ignored, 1 warnings. PASS`

The one warning is `guard/handlers-unlisted`, from the harness config (no `handlers` declared). It says nothing about the screens.

## Files

- `screens/moods.json`: the Flock chat (stack row, five messages, composer). `screens/steps.json`: the frame-by-frame sheet (written by `render.mjs` from the clip's own frame times). `moods.mood.json`: the moods the screens carry.
- `mood.css`, `mood.js`: the preview motion (described under Stand-ins). `media/*.svg`: three bird avatars, standing in for cooee's.
- `clean.css`: the Clean look (`site/looks.json`, `surface: glass`), written by `css()` from `web/src/core/look.ts`.
- `render.mjs`: from `web/`, run `SCALE=2 node --no-warnings ../docs/design/avatar-mood/render.mjs` after `npm --prefix web ci` and `just gen`. It shoots the stills in Playwright's WebKit, fails if a mood still animates under Reduce Motion, steps the clip through 744 ticks of 1/60 s, writes only each tick's changed pixels into `clip-60fps.png`, and cuts `frames/*.png` for `steps.json`.
- Renders: `moods-light-{1440,390}.png`, `moods-still-light-{1440,390}.png`, `steps-light-{1440,390}.png`, `clip-60fps.png`.

## Renders

`1035-avatar-mood/` at 98d82f2
