## Summary

Decision: "working" is a state of the existing message, not a new kind. While an agent works, its message shows its usual avatar, name and role word, and its body's last line is a short muted phrase ("Reading both files"). Each new phrase slides up 0.5 em and fades in as the old one slides up and fades out, in 160 ms on one line, so the row never changes height. Screen readers hear "Scout: Writing the fix" politely once a phrase has stayed 1 s, and focus never moves. When the reply comes, the same message swaps the phrase for the reply (a fade, the reply rising into place) and the head never moves. Reduced motion fades only. SwiftUI lets the app put its own view in the avatar slot; every other renderer draws the still avatar.
Screens: the first phrase in a thread, with its variants (no avatar, a long phrase, a slow step's clock, a phrase under earlier text, the SwiftUI slot); a phrase change frame by frame; and the hand-off to the reply. Each is drawn at 1440 and 390.
Open questions: (1) Is `since` when the current phrase began (my pick: the row adds "· 42s" once one phrase passes 10 s, so a slow step never looks stuck), or the whole turn's start, as the composer's? (2) I made the phrase read out only once it has stayed 1 s, so a fast run of phrases is not read as a backlog. OK?

## Images

| Image | What it shows |
|---|---|
| `first-1440.png`, `first-390.png` | **In a thread**: Mira asks; Scout's message holds no blocks yet, only the phrase "Reading both files" in the muted ink, as the body's one line beside the avatar; the composer below still shows its own `working 14s`. One `insert` of the message with `activity` draws it. **Variants**: no `avatar` (the initial, as any message); a long phrase (built: one line, cut with …, the whole phrase as its title and what is read out); a phrase past 10 s with its own clock ("Running the tests · 42s", muted, tabular, never read out); a message that already said text and ran a tool, with the phrase as the body's last line under them; the SwiftUI slot, where the app's view (cooee's bird) stands in for the still |
| `change-1440.png`, `change-390.png` | The timing (160 ms, the look's `--enter` scaled by its motion; a 0.5 em slide; read out after 1 s settled), then frames. **1** "Reading both files" settled. **2** At 80 ms a `merge` of `activity` brings "Writing the fix": both phrases share one line, the old one 0.25 em up at 50 %, the new one 0.25 em low at 50 % (a stand-in draws them on two lines). **3** At 160 ms settled, and the live region says "Scout: Writing the fix". **4** Reduced motion: a cross-fade in place, no slide. **5** A third phrase mid-motion: the leaving one is dropped, at most two are drawn, and a phrase that lived under 1 s is never read |
| `handoff-1440.png`, `handoff-390.png` | **1** Working. **2** One `merge` on the same message id sets `activity: null` and its first `blocks` (a streaming text that the usual `append`s grow). At 80 ms the phrase fades out while the reply fades in, rising 0.25 em, in the same body slot (a stand-in draws them one under the other). **3** At 160 ms only the reply is left. The live region goes with `activity`, and the reply is not read out by this row. Reduced motion: a plain cross-fade |

## Reuse

- **No new kind.** `message` gets one optional field, `activity: {phrase, since}`. `since` is a time string, the same shape as the composer's `Working {since}`. A message with `activity` may hold `blocks` too: the phrase is drawn under them.
- **The avatar slot** is the message's own `avatar` (`avatar()` in `web/src/render/kind/message.ts`), drawn as today: the image, or the initial without one.
- **The hand-off** uses the patch ops that exist. One `merge {id, fields: {activity: null, blocks: [...]}}` on the same message does it, since a `null` field is removed by the merge. `diff` already writes a removed field as `null`, so it needs no change.
- **The SwiftUI slot** follows `AppBlocks`' own `figure` and `poster`: a new `avatar: Draw?` gets the message's JSON, so the app can draw its own view per speaker and animate it while `activity` is set. With none, the still `avatar` draws.

## What impl builds

- **Wire**: `Activity { phrase: String, since: String }` in `kind/parts.rs` beside `Working`, and `activity: Option<Activity>` on `Message`. Rerun `just gen` (schema, TS and Swift types). Add stress fixtures in `fixtures/blocks/`: a long phrase, a message with blocks and activity, and no avatar.
- **Web** (`message.ts`, `message.css` tokens only): the body's last child is a `p.mact` with `role="status"`, `aria-live="polite"` and `aria-atomic="true"`. It holds a visually hidden "Scout: " (the name), then the phrase in `--muted`, one line with `text-overflow: ellipsis` and the phrase as `title`. An optional `span.mact__t` holds the clock, `aria-hidden`, in tabular figures, shown after 10 s from `since`, using the composer's clock code. A new phrase draws as a second, `aria-hidden` span in the same grid cell. The old span goes `translateY(-0.5em)` and opacity 0, and the new one comes from `translateY(0.5em)` and opacity 0, both over `--enter` with the look's easing; the old span is removed on `transitionend`. Only `transform` and `opacity` move. Under `prefers-reduced-motion` only the opacity runs. The live text is written once the phrase has stayed 1 s. The status is first drawn empty and filled on the next frame, so the first phrase is read too. On the hand-off the `.mact` fades out while the new blocks fade in from `translateY(0.25em)`, in the same cell, then the `.mact` is removed.
- **Static site** (`crates/blocks/src/site`): the same markup, still, with no motion and no clock.
- **SwiftUI** (`BlocksUI`): the phrase is a `Text` in `.secondary` style, `.lineLimit(1)`, with a `.transition(.asymmetric(insertion: .move(edge: .bottom).combined(with: .opacity), removal: .move(edge: .top).combined(with: .opacity)))` keyed by the phrase, with durations scaled by `look.style.motion`. Use `.opacity` only under `accessibilityReduceMotion`. The read-out is `AccessibilityNotification.Announcement` at low priority, after the same 1 s. `AppBlocks(avatar:)` draws the slot; without it, the still image or initial draws.
- **Desktop** (`blocks-desktop`): the phrase goes through `bidi` and `words` like any text. The swap is an opacity and offset animation from `ctx.animate_value_with_time`, an opacity swap with reduced motion, and AccessKit's live region is polite.
- **Fixtures** (the AC): `fixtures/blocks/message-activity.json` (the first phrase); a patch fixture with the phrase `merge` and a frame shot at 80 ms; and the hand-off `merge`. Each is shot at 390 and 1440 with parity across the renderers, and a SwiftUI snapshot draws a test view in the slot.

## Stand-ins

Each one is marked "⚠ STAND-IN (#908)" in its image.

- **The activity row itself**, in every image: [blocks#908](https://github.com/jirathip-dev/blocks/issues/908), this issue. `message` has no `activity` yet, so the phrase is a muted `text` block in the message's body.
- **The mid-motion frames** (`change` 2, `handoff` 2): the two phrases (or the phrase and the reply) are drawn one under the other, where the built row draws them on one line, mid-move. A shot cannot pin a frame of a motion: [blocks#616](https://github.com/jirathip-dev/blocks/issues/616), closed as not planned, so it is not filed again.
- **The SwiftUI app view** (`first`, last variant): the web shot draws the still avatar where the app's own view goes; it is part of #908.

## blocks check

`blocks check --render --all` over `screens/` (from this folder) gives `3 screens checked: 0 new errors, 0 known, 2 ignored, 0 warnings. PASS`. The 2 ignored findings (`.blocks/ignore/first.json`) are `render/tap-target` on the composer's own [+] and [queue], which draw 28 px tall in the default look. That defect is not part of this design: [blocks#837](https://github.com/jirathip-dev/blocks/issues/837).

## Files

`screens.py` writes the three screens (`first`, `change` and `handoff`) and `screens/inline.js`. That preview-only script hands the harness, which serves no files, the two stand-in avatars inline. `render.sh` draws every image with Blocks' own shot harness (`web/shot/cli.ts`, which `blocks check --shot` runs) in the default theme, at 1440 and 390, with tall viewports so no frame is cut. There is no hand-written CSS. There is no clip, because a shot cannot play the motion (blocks#616), so the frames and the rules above spell it out.

## Renders

`908-activity/` at 65a69fb
