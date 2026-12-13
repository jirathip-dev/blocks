## Summary

Decision: a row's subtitle can carry `hits`, a list of character ranges in its text. Each range is drawn in the font's own semibold in the text colour, so it stands out from the grey subtitle, and the rest stays as it is today. A subtitle with hits can wrap to 2 lines before it ends in "…". Screen readers read the plain sentence and never say "bold" or "highlight". Renderers sort and merge overlapping ranges and widen them to whole letters.
Screens: Home search for "driveway quote" (name hits over message hits), the mark's cases (one or two words, part of a word, at the edges, a long snippet), and more cases (a toned subtitle, emoji, Thai and Arabic, ranges the renderer mends, no hits, read aloud). Each is drawn light at 1440 and 390.
Open questions: (1) The field is `hits`, not the issue's `marks`, because `marks` already means drawn marks on a picture. Is that OK? (2) Ranges count Unicode characters (code points), not bytes or UTF-16 units, so the three renderers agree. Can cooee's search give those, or does it need byte offsets?

## Images

The mark inside a subtitle is what this issue builds, so Blocks cannot draw it yet. In every image the marked words are Unicode bold letters typed into a plain subtitle, and a `⚠ STAND-IN` line at the top of each screen says so. Rows, layout, the cut at the line's end and spacing are the real renderer.

| Image | What it shows |
|---|---|
| `search-light-1440.png`, `search-light-390.png` | The worked case, cooee#919: Home's search for "driveway quote". Name hits come first and have no hits in their subtitle (titles are not marked). Message hits follow: the sender or thread is the title, the snippet is the subtitle with each query word marked, and the time is the value. On a phone the third row's mark is cut off at one line ("drive…"). That is why a subtitle with hits gets 2 lines (rule 4) |
| `cases-light-1440.png`, `cases-light-390.png` | 1: one mark, two marks for two query words, and part of a word ("Quot" in "Quoted"). 2: a mark at the start, at the end, and over the whole line. 3: a long snippet. The app sends a window around the first hit, starting with "…". The 2-line wrap is a stand-in here, because today's subtitle is cut at one line |
| `more-light-1440.png`, `more-light-390.png` | 4: a bad-toned subtitle. The mark is semibold in the tone's colour, not the text colour. 5: an emoji before the mark (🚗 counts as one character), plus Thai and Arabic. Unicode has no bold Thai or Arabic letters, so their marks are shown in a stand-in text block under the rows. 6: overlapping ranges drawn as one, ranges sent out of order and sorted, and a subtitle with no hits drawn exactly as today. 7: what VoiceOver says |

## Rules impl follows

- **Wire.** `Label` gets `hits: Option<Vec<[u32; 2]>>`. A subtitle uses the `Label` form of `Toned`: `subtitle: { "text": "Got the driveway quote from Somchai", "hits": [[8, 16], [17, 22]] }`. No new type, and `Toned::Text` stays plain. Each pair is `[from, to)`, half-open, in Unicode scalar values (Rust `chars()`, JS `Array.from`, Swift `unicodeScalars`). Add a For apps line to the PR, and follow docs/schema.md's rule for a new optional field.
- **Check.** `Built::check` faults these: hits on a `Label` whose `text` is not a plain string (a number, `get` or time), a range with `from >= to`, a range whose `to` is past the text's length, and `hits` on any `Label` other than a row's subtitle. That last fault keeps hits from being silently ignored on badges until something asks for them there. Renderers trust checked ranges, but still mend them: they sort, merge overlapping or touching ranges, and widen each to grapheme-cluster edges, so a mark never splits a letter, an accent or an emoji.
- **Look.** A marked run uses the look's semibold weight (600 on the web, `.semibold` in SwiftUI) in `--fg`. With a tone, it keeps the tone's colour (`--r`, `--a`) and only gains weight. Weight carries the mark on its own, so it reads without colour too. There is no background tint, no underline and no new token. The unmarked rest stays `--mute` at `--fs-meta`.
- **Wrap.** A subtitle with at least one hit can take 2 lines (a line clamp of 2), then ends in "…". A subtitle with no hits keeps today's single line. The app picks the window. If the first hit would fall past about 60 characters, it starts the snippet a few words before the hit with "…". The renderer does not move the window.
- **Accessibility.** On the web, a marked run is a `<b>` with no role and no `aria-*`. It is not a `<mark>`, because some screen readers say "highlight". The row's accessible name and `said()` (the local search's text) read the plain `text`. In SwiftUI, the bold runs are an `AttributedString` inside one `Text`, so VoiceOver reads it as one string. On the desktop (egui), bold sections of one `LayoutJob` go through bidi and words, as the arch rule requires, so Thai and Arabic shape across the mark's edges.
- **Every renderer.** The HTML renderer (`web/src/render/kind/row.ts`), the React adapter (`web/react/src/kinds/row.ts`), SwiftUI and blocks-desktop, together.
- **Out of scope.** Marking titles, values or badges. A local `filters` search marking its own hits (it could, from the same `hits` field, later).
- **Fixtures.** Add to the row's stress set: long text (a long snippet with a mid-line hit), several hits including an overlap, and an emoji or combining mark before a hit. These pin code-point counting across Rust, TS and Swift.

## Stand-ins

Each one is marked `⚠ STAND-IN` in the images.

- The marked words inside a subtitle: [blocks#931](https://github.com/jirathip-dev/blocks/issues/931), this issue. They are drawn as Unicode mathematical bold letters, which come from a fallback face, sit slightly heavier than the real semibold and stay grey (`--mute`) instead of `--fg`. Thai and Arabic have no such letters, so their marks are shown in a text block under the rows.
- The 2-line wrap of a subtitle with hits: [blocks#931](https://github.com/jirathip-dev/blocks/issues/931), this issue. Today's subtitle is cut at one line, as drawn.

No other issue was filed: this issue is the missing piece.

## blocks check

From this folder, with `.blocks/guard.json` pointing at `screens/`, run `blocks check --all --render`. The last line is `3 screens checked: 0 new errors, 0 known, 0 ignored, 2 warnings. PASS`. The two warnings are `guard/handlers-unlisted` (the mockups name no handlers) and `render/truncated` on case 3's long snippet, which is the point of that case.

While drawing, I found one problem outside this issue. A `warn`-toned row subtitle on the default theme measured 4.48:1 (`render/contrast`, at 11 px). It is not drawn here and is left to the owner.

## Files

`screens/search.json`, `screens/cases.json` and `screens/more.json` are the three screens. Each is drawn by Blocks' own renderer (`web/dist`) through the shot harness (`web/shot/cli.ts`, WebKit), light only, at 1440 × 900 and 390 × 844. The look is `clean` (`site/looks.json`), written to `clean.css` by `css()` from `web/src/core/look.ts`, not by hand. `surface: glass` (#924) has not landed, so it is not used. There is no hand-written CSS. Nothing moves, so there is no clip.

## Renders

`931-row-marks/` at 36f3adb
