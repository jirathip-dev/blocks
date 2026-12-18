## Summary

Decision: the hash holds the whole route, `#<node>[/<rest>][?<query>][~<detail>]`, and the shell draws only from it. On wide it draws three columns: the sidebar, the list at 352 px and the tapped row's detail filling the rest. On a phone the same hash pushes the detail over the list. The sidebar link for the route's node is marked current. Sidebar links, sheet taps and thread taps add a history entry, while chips and sorts replace the current one, so Back, Forward and reload all work. A bare node id still works. SwiftUI matches it with a three-column split view.
Screens: the split on wide, the pushed detail on a phone, and the route itself (the sidebar's current link and a table of hashes), each at 1440 and 390.
Open questions: no pack from the theme repo is pinned in Cargo.toml, package.json or Package.swift, so these are drawn on the repo's default theme. Which pack should they use, if any?

## Renders

`609-split/` at 8260a4d on the `design` branch.

## Images

| Image | What it shows |
|---|---|
| `split-wide-1440.png` | `#issues/open~issue?id=52` on wide: the issue list in `main` (the `open` chip is the route's rest) and #52's detail beside it, with `[close detail]` going back to `#issues/open`. Under the K1 mark: the real shell places the sidebar column left of these, gives the list 352 px and lets the detail fill the rest. The side section here has those widths the other way round. The row whose detail is open is marked current (stand-in) |
| `split-wide-390.png` | Not a shell state: it is how one screen stacks a side section on a phone. A phone draws `split-push` for this hash |
| `split-push-390.png` | The same hash on a phone: the detail is pushed. `‹ Issues` (or the browser's Back, or a swipe) drops `~issue?id=52` and shows the list where it was |
| `split-push-1440.png` | Only the detail, as a deep link would draw before the list loads. On wide the shell always draws `split-wide` |
| `split-hash-1440.png`, `split-hash-390.png` | The route: the sidebar (rail on wide, `[≡]` drawer on a phone) marks Issues current because its href is the route's node. The table maps each hash to what `main` shows, the detail and the current link, including no hash (`config.home`), a thread (`config.thread`) and an unknown node. The rows list what adds a history entry and what replaces one |

## Rules impl follows

- **Route.** One type, `Route { node, rest, query, detail }`, in the crate, with `parse` and `format`, mirrored in TS and Swift and checked by cross-language fixtures. It is parsed by splitting at the first `~` (detail: the sheet's path, verbatim, which may carry its own `?`), then the first `?` (query), then the first `/` (node, rest). A `~` in rest or query is written `%7E`. A hash that is only a node id parses as `{ node }`, so today's tab hashes keep working.
- **Layout.** `nav` gets a `detail` slot and reads `config.home` and `config.thread`. Its one detail node places `{ "wide": "panel", "compact": "push" }`. With no detail slot, a sheet tap opens a sheet as it does today. No hash, or a node no slot holds, draws `config.home` and replaces the hash with it.
- **Wide.** Side column (the `sidebar` kind with its rail, open and pinned states unchanged), then `main`, then the detail panel. With a detail open, the list is `22 × --s4` (352 px) and the detail fills the rest. If that would leave the detail under 352 px, it pushes as on a phone. With no detail open, `main` fills the space and there is no empty panel. Opening the detail moves focus to its heading. Close and Escape close it and return focus to the row that opened it.
- **Compact.** The sidebar is the drawer behind `[≡]`. A detail pushes over `main` with a `‹ <main's title>` back button. Back pops to the list with its scroll kept.
- **Current.** The sidebar link whose href best matches the route is current (`aria-current="page"`). Node and rest are compared, and query and detail are ignored, so `#threads/t4` marks the child "Icon review" and `#issues/open` marks Issues. In the list, the row whose sheet path equals the open detail is marked current with the sidebar's `--mark` tick.
- **History.** A sidebar link pushes `#node` with the detail closed. A `sheet` tap pushes the same route plus `~<path>`; a second tap swaps the detail and pushes again, so Back steps through details as it does on a phone. A `thread` tap pushes `#<config.thread>/<thread id>`. Chips, sorts and searches replace the entry, changing only `?query`. Closing the detail goes Back when the entry before it is this route without a detail; otherwise it replaces the entry. `hashchange` and reload read the route again, so there is no state outside the hash.
- **SwiftUI.** `NavigationSplitView` with sidebar, content and detail columns, which collapses to a stack on compact. The route is the same `Route`, held in `@SceneStorage` and set from `onOpenURL`. Back and swipe pop the detail as on the web.
- **Generic.** No app names in the kind, samples or docs. Issues, Inbox and the channels here are placeholder data.

## Stand-ins

Each is marked "⚠ STAND-IN" in its image.

- The three-column shell itself is drawn as one screen with a side section, because a shot cannot draw a layout file at a hash: blocks#676. The widths are swapped from the rule above.
- The sidebar is drawn in `split-hash` and not in `split-wide`, because a screen with a side section draws its sidebar in the page flow: blocks#677.
- The labelled sidebar on wide is drawn as the rail at this pin: blocks#640 (already filed).
- The current-row mark in the list is described rather than drawn. It is part of this issue's shell work (#609), so it is not filed separately.

## blocks check

From this folder, with `.blocks/guard.json` pointing at `screens/` (this branch's `blocks` built from `crates/blocks-cli`):

- `blocks check --all`: **3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS.**
- `blocks check --all --render`: **10 findings, all from blocks' own drawing.** 9 `render/tap-target` (chips, the button, the back button, the table's controls and the sidebar's rows are 28 px high) and 1 `render/contrast` (the warn badge at 4.48:1). The queue app's /desk design reported the same ones.

## Files

`screens/*.json` holds the three screens, drawn by Blocks' own renderer through `blocks check --shot` at 390 and 1440. `.blocks/guard.json` points the check at them. There is no hand-written CSS. Nothing here moves, so there is no clip.

## Optional web pane spacing

Set `root.config.paneSpacing` on a split nav to `compact` or `comfortable`.
Omit the key to keep the existing layout. The renderer uses the theme's
spacing scale for the list and detail gutters. Compact uses two steps
and comfortable uses four steps, dropping to two on phones. The sidebar
and the outer panel widths stay unchanged. This setting also separates
cards and list rows and tints the current detail's source row.

With pane spacing enabled, a single header action can stay beside the title on
phones when it fits. Multiple actions still take a separate line.

For a short list of immediate answers in the web renderer, set `across: true`
on a plain `choice` with no `name`. The buttons share a row and wrap when they
run out of room. An optional free-text answer keeps its own row. Picture tiles,
cards, named chips and follow-up prompts keep their own layouts.

When an inline answer group has preset options, the free-text input opens
from its placeholder label. A saved draft reopens the input automatically.
A free-text-only prompt always shows its input.

### Shared navigation behavior

Keep the renderer and theme source pinned. Choose placement independently
of the palette. Use the same layout config for each colour scheme unless the
product explicitly calls for different behavior.

```json
{"home":"inbox","desktopRail":"inset","phoneBar":"floating","navSelection":"fill","paneSpacing":"comfortable"}
```

The Rust layout reader checks these optional split nav keys. The web shell
applies them to the split root. A React host with an existing split can
import `navigationProps` from the React entry point and spread its return
value onto the split root with side and main children.

```tsx
<div className="b-split" {...navigationProps({desktopRail: "floating", phoneBar: "floating", navSelection: "fill"})}>
  <section className="b-part">{side}</section>
  <main className="b-main">{main}</main>
</div>
```

Use `flush` for an edge rail, `inset` for a separated rail and `floating`
to add elevation. Expanded panels keep their full width. Choose `docked`
for an edge-to-edge phone bar or `floating` for a raised bar with safe-area
clearance. Select `marker` for a desktop leading line or `fill` for a quiet
selected background. Omission preserves theme defaults. Use labelled tabs
with short names and retain the overflow menu.

A stable nav id keeps the user's pin across routes. Set the screen's
`pinned` default to false for a hover rail or true for a persistent sidebar.
Only the pin control writes this preference. Re-entry cancels a pending
collapse. Follow the [navigation checklist](../../guard/rules/delivery-gate.md#navigation)
before handing off.

A link matches only when all of its query pairs are present. Match the longest
path first, then the most query pairs, retaining the first tie. Ignore detail
routes. Keep web, Rust and Swift aligned with `fixtures/layouts/routes.json`.
Test both phone and desktop with the actual app theme, including a selected
thread with swipe actions and a numbered source block beside a file tree.
