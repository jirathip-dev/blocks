## Amendment (owner decision q6730)

The story is not a new core kind: it is `steps` with `style: "play"`. The fields below map as `name` → `title`,
`play: "loop"` → `repeat: true` (`once` is the default, no field), and `stories`, `captions` and `blocks` keep their
names on `steps`. A step's `set` takes the message `mood` words. Everything else here holds; "the `story` block" below
means a play `steps` block. Its role is still `region`, named by `title`.

## Summary

Decision: a new `story` block plays a short scripted demo. Each story is a list of steps, and each step shows or hides blocks by id (anywhere on the screen) and can set a mood. The block draws its story chips and a Pause button above the stage, a "Step 3 of 5" line that screen readers hear, the stage, and the captions below it, with the current caption lit. New blocks rise in with the look's entrance motion. With Reduce Motion, or with no JS, it shows the first story's last step and taps still step.
Screens: the trip story at its last step (the static and Reduce Motion frame), dinners at step 2 and gift at step 3, each at 1440 and 390, light.
Open questions: cooee's page puts the chips under the devices. I put them above, so you meet the choice before the demo and keyboard order matches reading order. Above (recommended), or under as cooee has it?

## Images

| Image | What it shows | Decision it carries |
|---|---|---|
| `trip-step5-light-1440.png`, `trip-step5-light-390.png` | Trip, step 5 of 5: every trip block is shown, the first chip is on and the fourth caption ("Works while you're away") is lit. | What a static render (no JS) and Reduce Motion show: the first story's last step. Captions light by step, and steps 4 and 5 share caption 4. |
| `dinner-step2-light-1440.png`, `dinner-step2-light-390.png` | Dinners, step 2: only the ask and Basil's "Yes chef! On it." are shown. The Mac side shows just "Runs on", the second chip is on and caption 2 ("Alive") is lit. Basil's mood is "needs you". | Mid-play: a step's blocks are the sum of its steps so far, every other id named in the story is hidden, and the step sets a mood on its target. |
| `gift-step3-light-1440.png`, `gift-step3-light-390.png` | Gift, step 3: "Rosie remembers" has joined the Mac side and Rosie's recall has joined the iPhone. The third chip is on, caption 3 is lit and Rosie's mood is "thinking". | One step can show blocks in two places at once (both devices), and the chips switch story. At 390 the chips stay on one line that scrolls sideways. |

## The `story` block

Fields:

- `id`, `name`: the accessible name of the whole demo ("Watch a bird at work").
- `stories`: each one has an `id`, a `label` (its chip) and `steps`. Each step has a `label` (read out, "the bird reacts"),
  `show` and `hide` (lists of block ids), an optional `set` (`[{ "target": id, "mood": … }]`: only the fields a kind
  declares as story state, and at first that is just a message's `mood` from #1035) and an optional `hold` in ms
  (default 2000).
- `captions`: each has a `title`, a `subtitle` and a `step` (its place in the step list, counted from 1).
- `play`: `once` (the default: play each story once, then rest on the last story's last step) or `loop` (go round
  again, as cooee's page does).
- `blocks`: the stage. Ids in `show`, `hide` and `set` may also name blocks outside the stage (e.g. inside a `device`).

Cooee's demo, as data: three stories (`trip`, `dinner`, `gift`), five steps each ("you ask", "the bird reacts", "it
remembers you", "you're away, it works", "while you were away", with holds 1800/2000/2600/3400/4600), and four captions
on steps 1–4. A step's ids are cooee's own: `trip-2-nod`, `trip-3-mem` and so on. No app JS or CSS is needed: confetti
and the "See the raw steps" fold stay out of this block (see Rules 7).

## Reuse

- Chips: the `choice` chips view (`across: true`), used as a radio group named "Story", with arrow keys and a check on
  the current one.
- Captions: the `choice` cards view, with the current caption drawn as the selected card. Here each caption is a
  button with `aria-current="step"` on the lit one, not a radio.
- Pause: a plain `button` ("Pause", which becomes "Play").
- Step line: a `text` line; it is the polite live region.
- Stage: any blocks. The stand-in devices are inset `columns` sections; the real ones will be `device` (#1033).
- Motion: the existing `--enter`, `--rise`, `--ease` and `--motion` tokens, the same ones message's `mact-in` uses.
  No new tokens, no raw sizes or colours.

## Rules impl follows

1. **State**: the blocks shown at step *n* of a story are what steps 1..*n* show minus what they hide, in order, applied
   over "every id that any step of any story names is hidden". Ids the story never names are left alone. Hidden blocks
   stay in the DOM with `hidden` (web), are not drawn (SwiftUI, desktop), and are out of the accessibility tree.
2. **Static render**: HTML with no JS, and the first paint everywhere, shows the first story's last step: the first
   chip on and the last caption lit. Showing the whole result means it reads complete without motion.
3. **Captions**: the lit caption is the one with the largest `step` at or below the current step. Tapping a caption
   jumps the current story to that caption's step. Tapping a chip starts that story at step 1.
4. **Playing**: autoplay starts the first time at least half the block is on screen. It plays from step 1, waits each
   step's `hold`, then moves to the next story, and pauses while the block is off screen. Any tap, key or focus inside
   the block (a chip, a caption, Pause, the stage) stops autoplay for good. Pause toggles it. Tapping the stage
   (anywhere that is not its own control) goes to the next step, and after the last step goes back to step 1.
   Holds are reading time, so they are not scaled by `--motion`.
5. **Entrance**: blocks a step shows rise in (`opacity 0→1`, `translateY(var(--rise))→0`) over
   `calc(var(--enter) * 2 * var(--motion))` on `var(--ease)`. A block inside a block that is entering in the same step
   doesn't animate twice. Blocks a step hides go at once. Only `transform` and `opacity` move, and space is not reserved,
   so the stage grows as blocks arrive.
6. **Reduce Motion** (and look `motion: 0`): no autoplay, and the block opens on the static frame (Rule 2). Taps and
   keys still step at once, with no entrance. A test in web, SwiftUI and the desktop renderer checks both: no running
   animation after a step, and a stage tap still moves the step on.
7. **Accessibility**: the block is a `region` named by `name`. The chips are a radio group ("Story"), the captions are
   a list of buttons with `aria-current="step"`, and the Pause button says "Pause demo" or "Play demo". Each step
   change updates the polite live line "Plan our Tassie trip, step 2 of 5: the bird reacts". While autoplay runs the
   line is visible but silent (`aria-live="off"`); after any user action it is `polite`, so autoplay doesn't talk
   over the page.
8. **Checks** (`Built::check`): every id in `show`, `hide` and `set` names a block on the screen. A `set` field is one
   the target's kind declares as story state. A caption's `step` is from 1 to the shortest story's length. Story ids
   are unique. A story needs at least one step, and the block at least one story.
9. **Stress fixtures**: `story-long` (long labels and captions), `story-empty` (one story, one step, no captions) and
   `story-many` (six stories, so the chips scroll).
10. **Renderers**: web (HTML and React), SwiftUI (the chips and captions are its choice views; entrance via
    `.transition(.opacity.combined(with: .offset(y:)))` skipped under `accessibilityReduceMotion`) and desktop (static
    last step, taps step).
11. **Out of scope**: confetti, the cooee terminal behind "See the raw steps", and the screen's own bottom-follow. A
    screen holding a story should set `follow: false` (these screens do), because a screen with messages pins to its
    bottom by default.

## Stand-ins

- ⚠ The Mac window and iPhone frames are inset `columns` sections, marked in each image. The real frames come from
  jirathip-dev/blocks#1033 (`device`).
- ⚠ The bird's mood is a marked text line on the iPhone. A real avatar mood comes from jirathip-dev/blocks#1035
  (message `mood`), and a step's `set` targets that field.
- Neither is new: both pieces are already filed, so this lane filed no issues.

## blocks check

Run from `docs/design/story/` using the recipe's `.blocks/guard.json` (screens, the WebKit harness):

```sh
"$B/debug/blocks" check --all --render
```

Last line: `3 screens checked: 0 new errors, 0 known, 0 ignored, 1 warnings. PASS`. The warning is
`guard/handlers-unlisted`, because the recipe's guard lists no `handlers`.

## Files

- `screens/trip-step5.json`, `screens/dinner-step2.json`, `screens/gift-step3.json`: one Blocks screen per image. They are
  drawn with today's kinds, standing in for the `story` block's parts (chips, Pause, the step line, stage, captions).
- `gen.py`: writes the three screens from cooee's story data (`docs/design/site/gen/src/screens.rs` in cooee#826).
- `clean.css`: the `clean` look (already `surface: glass`), from `web/src/core/look.ts`'s `css()` and
  `site/looks.json`.
- Drawn with `web/shot/cli.ts` (WebKit) at 1440×900 and 390×844, light only, by the recipe's render step.

## Renders

`1034-story/` at 66db3ec
