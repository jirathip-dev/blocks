## Summary

Decision: below 600 px the sidebar no longer draws its "≡ page" bar and drawer. It draws a floating tab bar pinned to the bottom, above the phone's home strip. The bar shows its first 5 links as icons, with the current one filled, and a sixth "More" tab opens the rest in the real bottom sheet. The page keeps one title on top, and the app shell's "menu" tab is folded into More. The bar's corner, fill, frame and shadow come only from the look's settings, so Clean gets a full pill and Default a square bar. Wider screens, the wire and the #682 nav merge do not change.
Screens: the bar (in each of the 5 looks, plus Clean dark), the More sheet (Clean light and dark, Default), and today's phone and the unchanged tablet and desktop for comparison.
Open questions: (1) The issue says items past the fifth go behind More, so a full bar is 5 links plus More, 6 tabs. iOS stops at 4 links plus More. OK to keep 6? (2) The title is "big" only where the look makes it big: 28 px in Clean, while Default, Paper and Console keep their own small screen title. Should every look get a larger title on a phone? (3) This branch predates Clean, so these are drawn from `staging`'s Blocks at f825098a2.

## Images

| Image | What it shows |
|---|---|
| `bar-clean-390.png`, `bar-clean-dark-390.png` | Clean: one 28 px "Inbox" title, no "≡ Inbox" bar under it. The bar holds Home, Inbox (current: filled, with its count 12 beside the icon, not over it), My work, Projects, Reports, then "•••" More. **Stand-in:** a card of chips (see below). Built, it is a full pill (Clean's `nested` corners) on `--card`, frameless, floating 12 px over the page's foot |
| `bar-default-390.png`, `bar-paper-390.png`, `bar-console-390.png`, `bar-playful-390.png` | The same bar in the other four looks. Corner, fill and frame come from each look's own settings: Default, Paper and Console have 0 corners, so the bar is a square floating bar with the look's 1 px frame, and Playful's corners round it. The current tab uses each look's own selected style. No look has its own code in the sidebar |
| `more-clean-390.png`, `more-clean-dark-390.png`, `more-default-390.png` | "More" tapped: the More tab is filled and the real `sheet` kind rises with the links past the fifth, in their own groups (Work: Alerts with its red 3, Team), then the footer links (Settings) under no heading. A current page that lives behind More fills the More tab and is marked in the sheet |
| `today-clean-390.png` | Before: today's phone, with the title twice ("Inbox", then "≡ Inbox"). This is what the bar replaces |
| `wide-clean-768.png`, `wide-clean-1440.png`, `wide-default-1440.png` | Tablet and desktop: unchanged. The icon rail, labels on hover or pin, exactly as today |

## Rules impl follows

- **Where.** Only the sidebar's own phone drawing (below the existing 600 px breakpoint) changes, in HTML and SwiftUI alike. The rail, pin and drawer at 600 px and wider stay as they are. There is no new field. In #682's merge, where `nav` takes `sidebar` (K4), this is the side nav's phone form. `nav` with `variant: "bar"` (a top bar) is not affected.
- **Which links.** The links are the groups' top-level links in order, then the footer links. Five or fewer: all in the bar, with no More. Six or more: the first 5, then More. Group titles are not shown in the bar. The brand is not drawn on a phone.
- **A tab.** It shows the link's `icon` or `image` (today's icon rule, initials included), with its label as the accessible name and `title`. It is at least 44 px each way and the tabs share the width equally. A badge count sits beside the icon, and a `bad` badge is the look's bad tone. The current tab (`current`, or a child of it current) gets the look's selected fill and `aria-current="page"`.
- **A parent link** (one with `children`) in the bar opens the same sheet, titled with its label and listing its children. Behind More, it shows as a group in the sheet with its children under it.
- **More** is `[•••]` labelled "More" (a `word` the theme can say), `aria-haspopup="dialog"`. It opens the existing sheet (title "More"): the leftover links by group with their titles, then the footer links. It is filled while the sheet is open or while the current link is behind it.
- **One bar.** While a sidebar bar is on screen in a mounted layout, the shell's own bottom tab strip with its "menu" tab is not drawn. Its sheet-placed screens and the "look" picker become the last group of More, so More always shows when they exist.
- **Title.** The sidebar draws nothing at the top on a phone (no `[≡]`, no page name, no drawer, no scrim). The screen's own title is the only one, at the look's phone title size.
- **Look settings, no look code.** Fill `--card`. Frame: the look's 1 px `--edge`, dropped under `frames: fill`. Corner: a new `--r-pill`, which defaults to `--radius` and is 999px under `corners: nested` (Clean already sets it). Shadow: a new `--tb-lift`, beside today's `--md-lift`/`--mk-lift`. Safe area: `bottom: max(12px, env(safe-area-inset-bottom))`. The page gets matching bottom padding so its last row is never hidden.
- **Tests.** Cut-off with 4, 5, 6 and 9 links, footer included (all, all, 5 + More, 5 + More). More opens the sheet with the leftovers in order and their groups. A current link behind More fills More. The page has one `h1` and no `[≡]` at 390. A 1440 tree is unchanged. Each look gets a 390 shot, and the guard's 44 px check runs on the bar.

## Stand-ins

Each one is marked "⚠ STAND-IN (#688)" in its image.

- **The tab bar itself**, in every `bar-*` and `more-*` image. Blocks has no phone tab bar for the sidebar yet: that is this issue, [blocks#688](https://github.com/jirathip-dev/blocks/issues/688). It is drawn as a `card` holding a `chips` row, so it wears each look's real corner, fill and selected style, but it sits in the page's flow instead of floating, and its chips are under 44 px in the looks that size them small.

The More sheet is not a stand-in. It is the real `sheet` kind.

## blocks check

`blocks check --render` over `screens/` (from this folder): `3 screens checked: 0 new errors, 0 known, 16 ignored, 0 warnings. PASS`. The ignored findings are all `render/tap-target`, each listed with its link in `.blocks/ignore/*.json`:
- 12 are the stand-in chips, the bar this issue builds.
- 2 are the sheet kind's own phone `[×]` and drag handle, an existing defect filed as blocks#745.
- 2 are the sidebar's phone `[≡]` and `[×]` (blocks#679), which this design removes.

## Files

`screens/bar.json`, `screens/more.json` and `screens/wide.json` are the three screens. `render.sh` draws every image with Blocks' own shot harness (`web/shot/cli.ts`, what `blocks check --shot` runs), wearing each look of `site/looks.json` through Blocks' own `css()` writer (`looks.ts`). There is no hand-written CSS. The bar does not move beyond the sheet's existing rise, so there is no clip.

## Renders

`688-bottom-tabs/` at d3eb022
