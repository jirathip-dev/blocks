## Summary

Decision: every site page opens with one slim row: `blocks` on the left; Patterns, Gallery, Playground and Docs in the middle; GitHub and one `Look: Clean` menu (all nine looks) on the right. On a phone the row keeps only `blocks`, `Look: Clean` and a ⋯ menu that holds the links. The header scrolls away with the page, so it uses no sticky space. Deep-dive pages (Styles, Look code, Numbers, Behaviours, Islands, Streams, Layout, Examples, llms.txt) move to a Docs footer and the Docs hub. Gallery overlays stay closed until tapped. No page has a box inside a box. The home page describes Blocks as an AI-native, cross-platform framework.
Screens: Home, Gallery and Styles, each in light and dark, at 1440 and 390 (12 images).
Open questions: (1) The header is not sticky (recommended: zero sticky budget, and Look is one scroll away). Should it stay pinned instead, at ≤ 56 px? (2) Gallery overlays open over the page on tap (recommended) instead of being drawn inside a preview frame. Is that OK?

## Images

| Image | What it shows |
|---|---|
| `home-light-1440.png`, `home-dark-1440.png` | The new header: `Toolbar` with `blocks` at the start; Patterns, Gallery, Playground and Docs in the centre; GitHub and `Look: Clean` (a menu of the nine looks plus "Shared look from a link") at the end. Below it: a hero with the AI-native, cross-platform line and three actions, then three lists. "One screen, every target" covers Web (DOM + React), SwiftUI, the static page and blocks-server over SSE. "Guards an agent cannot skip" covers `blocks check`, `blocks inventory --contract`, `blocks mcp` / `scaffold` and `skill/blocks`. "Patterns" covers the Ops dashboard and the Agent console. Last is "This page, in Rust" as one code block. Nothing is nested: screen, then section, then row |
| `home-light-390.png`, `home-dark-390.png` | The phone header is one row: `blocks`, `Look: Clean` and ⋯. The five links are `low` toolbar items folded into ⋯. Row subtitles are shortened to fit one line (no ellipsis) |
| `gallery-light-1440.png`, `gallery-dark-1440.png` | Gallery is current in the header. Group chips (All 54, Content, Data, Input, Overlays, Agent) sit above the groups. Each group is one `columns` section, and each kind is a lane: header, one line of what it is, the live sample, and a link to its page. The old section → section → row + section stack is gone. The Overlays group (modal, sheet, toast) shows an Open button and one line saying what opens. No overlay is mounted in the page, so nothing `position: fixed` can escape |
| `gallery-light-390.png`, `gallery-dark-390.png` | Lanes stack in one column with the same left inset. The group chips wrap to two lines |
| `styles-light-1440.png`, `styles-dark-1440.png` | Docs is current in the header, with a trail `Docs › Styles` as the secondary nav. "The nine looks" is one list. Colour is token rows (name, role, light · dark value) under the **⚠ STAND-IN** swatch note. Radius and Surface samples follow, and the Surface card sits on the screen, not inside a section. Then "Bring your own" with the Clean style as JSON |
| `styles-light-390.png`, `styles-dark-390.png` | The same at 390, with one inset for every section and no sideways scroll. In dark mode the token rows read on the dark page. Playful is not drawn here. Its pink semicircle comes from the swatch CSS on `Choice` chips, which impl deletes (see Rules) |

Each shot is the first viewport (900 or 844 px tall). The screens in `screens/` hold the rest of each page.

## Reuse

- Header: the `toolbar` kind (`start` / `center` / `end`, `priority: "low"` folding into ⋯ on a phone, `pressed` for the current page, an item with `menu` for Look). This replaces the `nav` bar, the `looks` section of buttons and `site.css`'s look-bar rules.
- Look menu items: `Act` with `tap.sheet: "look:<name>"` (the site's existing hook) and `pressed` on the look being worn.
- Docs footer: a `nav` with `variant: "bar"` inside a `Docs` section. Secondary nav on deep pages: `nav` with `variant: "trail"`.
- Gallery: `section` with `columns: true`, whose lanes are `section`s; `choice` for the group filter.
- Home: `hero`, `list` / `row`, and a `text` code part (`.pcode`).
- Tokens: the `clean` look from `site/looks.json`. No new token, axis or CSS.

## Rules impl follows

- **Nav:** exactly 4 centre links (Patterns, Gallery, Playground, Docs) plus GitHub. Every other page is reached from the Docs hub page (`docs.html`, the same rows as the footer), the footer `nav` bar and its own trail. `LINKS` in `site/src/ui.rs` shrinks to these.
- **Look switcher:** one toolbar item labelled `Look: <current>`, with its menu built from `looks::NAMES`, so it scales with the list. The `look-<name>` buttons and their CSS go. The label follows the worn look through the same `data-look` hook the pills use today.
- **Header height:** the header is not sticky, so `render/sticky-budget` has nothing to count. If the owner picks sticky (open question 1), the toolbar row must stay ≤ 56 px at 390.
- **Gallery containment:** no gallery sample mounts a `modal`, `sheet` or `toast`. Each sample is a button that opens it on tap. Delete `site.css`'s `.b-sheet` un-fix. `render/fixed-escape` stays clean with nothing to contain.
- **No box soup:** at most screen → section → (lane section) → block. `lint/nesting` runs on every built page.
- **Insets:** every top-level section shares the screen's inset at 390 (`render/sibling-alignment`). Delete the page-level width and padding overrides in `site.css`.
- **Swatches:** a stand-in until blocks#1237. Until then, impl draws the token rows as shown here and deletes the `[data-id^=sw-]` CSS that causes the dark-on-dark ovals and the Playful glitch.
- **Text:** a `text` block's markdown does not draw markdown links or `*italic*` in the renderer (the raw brackets showed in this design's first shots). Today's site intros (styles, gallery) use them, so impl rewrites them as rows, buttons or the footer nav.
- **Row subtitles** stay short enough for one line at 390 (`render/truncated`).
- **Render gate:** `blocks-site`'s test runs `blocks check --all --render` over every built page at 1440×900 and 390×844, light and dark, and fails on any finding.
- **Content:** the counts (kinds, guards, looks) come from the generated kind list, the rule table and `NAMES`, never typed in. README.md and `llms.txt` (`site/src/llms.rs`) use the same positioning line and lists as the home page.

## Stand-ins

- **⚠ STAND-IN · swatch** (Styles, Colour): Blocks cannot draw a chip filled with an arbitrary token colour. It is drawn as token rows with hex values. Filed as blocks#1237.

## blocks check

`blocks check --all --render` from this folder (clean look's screens, guard harness at 390 and 1440):

`3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS`

While drawing, the check caught things the live site does too: box-in-box (`lint/nesting`), a hero next to a KPI strip (`layout/hero-slop`, so the home stat strip was dropped), chip walls over 10 (`chips/too-many`, which the old swatch row was), ellipsized row subtitles (`render/truncated`), and warn-toned text under 4.5:1 in Clean (`render/contrast`).

## Files

`screens/home.json`, `screens/gallery.json` and `screens/styles.json` are one Blocks screen each. `clean.css` is written from `site/looks.json`'s `clean` by `web/src/core/look.ts`'s `css()`. The shots come from the recipe in `.drover/design.md` (`web/shot/cli.ts`, WebKit), light and dark, at 1440×900 and 390×844.

## Renders

`1159-site-redesign/` at 2184206
