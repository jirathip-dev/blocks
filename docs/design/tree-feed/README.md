## Summary

Decision: add two distinct additive v3 core kinds rather than overloading flat lists or horizontal Gantt timelines. Tree renders recursive nodes with crisp vertical indent guide rails aligned under each parent chevron, icons or status dots, badges, selected-row highlight, optional search filtering, lazy branch loading, and full keyboard and screen-reader tree navigation. Feed renders a vertical chronological activity rail connecting tone-coloured status dots or icons, actor avatars, tabular timestamps, optional prose body, and collapsible child-block details, with a compact density for high-volume operations streams in /desk.
Amendment (owner, 2026-12-14): the feed ships as a style of `list` (`style: "feed"`, `density`, `more`), its entries `row`s carrying `time`, `actor`, `tone`, `icon`, `body`, `detail`, `detail_label` and `open`; no `feed` kind is registered. Where this README names `Feed` or `FeedItem`, read the feed-styled `list` and its rows.
Screens: the repository Tree explorer with four nesting levels, search, lazy loading, and filtered empty state; the standard-density Activity Feed showing all six status tones, dot and icon nodes, actors, and expanded versus collapsed details; and the /desk Operations screen pairing compact Fleet Tree and compact Activity Feed side by side on desktop and stacked on phone. Each screen is drawn in Clean light and dark at 1440 and 390.
Open questions: (1) Keep the vertical timeline as its own feed kind (recommended) rather than adding a vertical mode to the horizontal Gantt timeline? (2) Let Tree branches expand and collapse immediately on the client while optionally posting a toggle action when configured (recommended), rather than blocking on a server round-trip?

## Images

| Image | What it shows | Decision |
|---|---|---|
| `tree-light-1440.png`, `tree-dark-1440.png` | Repository explorer at desktop width in Clean light and dark: glass search filter pill above a four-level hierarchy (`crates` → `blocks` → `src` → `kind` → `tree.rs`), vertical 1 px guide rails dropping directly from each parent chevron, collapsed branches (`site`, `blocks-desktop`, `src/render/kind`, `swift`), selected `tree.rs` highlighted in Clean's `--edge` fill with inline `Inspect` and `⋯` actions, lazy-load `+ Load 42 more files…` trigger inside `kind`, and a second filtered tree showing the clearable query `"nonexistent-mod"` with its empty state | `tree` kind geometry, guide rails, selection, actions, lazy `more`, `search`, and `empty` |
| `tree-light-390.png`, `tree-dark-390.png` | The same Tree explorer at phone width (390 px): tighter 16 px indent step so four levels remain legible without horizontal overflow, subtitles wrapping cleanly beneath labels, inline `Inspect` folding into the trailing `⋯` menu, and 44 px minimum touch targets across rows, search, and lazy-load trigger | `tree` responsive phone layout and 44 px touch targets |
| `feed-light-1440.png`, `feed-dark-1440.png` | Issue #1137 vertical Activity Feed at desktop width in Clean light and dark (default density): a continuous 1 px `--edge` rail centred behind all six tones (`working` with outer halo, `ok`, `warn`, `bad` icon-circle variant, `info`, and hollow `mute`), actor avatars and bot icons, tabular timestamps aligned to the row end, metadata lines, body copy, tappable entry (`›`), expanded `detail` card holding child summary blocks, collapsed `Show 2 measurements` disclosure, and dashed rail tail to `Load 18 earlier events…` | `feed` default density, vertical rail, six tones, dot vs. icon nodes, actors, and collapsible `detail` |
| `feed-light-390.png`, `feed-dark-390.png` | The same vertical Activity Feed at phone width (390 px): header metadata and badges wrap cleanly beside the rail without overlap, expanded `detail` child blocks stack into one column inside `--card`, and every disclosure and tap control holds a 44 px tap height | `feed` responsive phone layout and collapsible detail stacking |
| `desk-compact-light-1440.png`, `desk-compact-dark-1440.png` | `/desk · Operations` at desktop width in Clean light and dark: two-column layout pairing a compact Fleet `tree` (repos → tone-dot lanes with selected `impl-2959` and `+ Load 6 idle lanes…`) beside a compact `feed` (`density: "compact"`, nine tight ops events on an 8 px dot rail, collapsed `Details` toggle, and one expanded single-surface error detail) | `density: "compact"` on `feed` and `tree` for `/desk` (`drover#2959`) |
| `desk-compact-light-390.png`, `desk-compact-dark-390.png` | The same `/desk · Operations` screen at phone width (390 px): the two columns stack cleanly (`Fleet` above `Activity stream`) with zero horizontal overflow and full 44 px row targets | `/desk` phone stacking for combined `tree` + `feed` |

## Reuse

- **Existing wire types (`crates/blocks/src/kind/parts.rs`):** both kinds reuse `Tone`, `Label`, `Toned`, `Shown` (so `FeedItem.time` accepts plain strings or live-updating `Time { since, until, label }`), `Act`, `Tap`, `More` (`Link` | `Page { action, cursor }`), and nested `Vec<Block>` inside `FeedItem.detail` (matching `TimeRow.detail` and `Row.peek`).
- **Existing rail & row patterns:** `Feed` extends the vertical rail pattern already proven in `row.rounds` (`web/src/css/kind/row.css` `.rds`/`.rd`) into a standalone first-class core kind; `Tree` replaces flat `Row.indent` (`in1..in3`) with true arbitrary-depth recursion while keeping Clean's `current: fill` selection treatment.
- **Built-in icons (`web/src/gen/schemes.ts`):** `TreeNode.icon` and `FeedItem.icon` / `FeedActor.icon` reuse `folder`, `gear`, `grid`, `list`, `chat`, `inbox`, `home`, `user`, `search`, and add two matching 16×16 stroke icons (`file`, `alert`) plus a chevron disclosure mark in `crates/blocks/src/theme/`.
- **Tokens & look axes:** uses only existing scheme and style tokens (`--bg`, `--card`, `--edge`, `--line`, `--fg`, `--mute`, `--l`, `--link`, `--g`, `--a`, `--fk-a`, `--r`, `--c`, `--cat-0`…`--cat-11`, `--s1`–`--s4`, `--hit`, `--ctl`, `--radius`, `--r-row`, `--r-pill`, `--ring`, `--fs`, `--fs-meta`, `--fs-input`, `--enter`, `--motion`, `--ease`, `--glass-*`). No new colour tokens or raw colours.

## Rules impl follows

### 1. Additive v3 wire schema (`SCHEMA_VERSION = 3`)

- **`crates/blocks/src/kind/core/tree.rs` (`type: "tree"`):**
  - `Tree { id?, title?, nodes: Vec<TreeNode>, search?: TreeSearch, toggle?: String, density?: TreeDensity, empty?: String }`
  - `TreeDensity`: `"default"` | `"compact"`
  - `TreeSearch { placeholder?, value?, action? }`
  - `TreeNode { id: String, label: String, subtitle?: Toned, icon?: String, badge?: Label, tone?: Tone, children?: Vec<TreeNode>, expanded?: bool, selected?: bool, tap?: Tap, actions?: Vec<Act>, more?: More }`
  - A node is a **branch** when `children.is_some() || more.is_some()`, and a **leaf** when both are `None`.
  - **`Built::check` / `Fit`:** reject duplicate `TreeNode.id` recursively within a `Tree`, reject more than 2 inline action buttons or more than 1 action menu in `TreeNode.actions`, and validate `Tap`/`Act`/`More` URLs and expressions.
- **`crates/blocks/src/kind/core/feed.rs` (`type: "feed"`):**
  - `Feed { id?, title?, items: Vec<FeedItem>, density?: FeedDensity, empty?: String, more?: More }`
  - `FeedDensity`: `"default"` | `"compact"`
  - `FeedActor { name: String, avatar?: String, icon?: String }`
  - `FeedItem { id: String, title: String, time?: Shown, meta?: String, actor?: FeedActor, tone?: Tone, icon?: String, badge?: Label, body?: String, detail?: Vec<Block>, detail_label?: String, open?: bool, tap?: Tap }`
  - **`Built::check` / `Fit`:** reject duplicate `FeedItem.id` within a `Feed`, walk every `FeedItem.detail` block for unique block IDs, unique action IDs, and schema validity (same walker as `TimeRow.detail` and `Row.peek`).

### 2. `Tree` layout, states, keyboard & ARIA

- **Indent guide rails:** every ancestor depth `d ≥ 1` draws a 1 px `var(--line)` vertical line at `calc(50% - 0.5px)` inside a `20 px` slot (`16 px` in `compact` and at `≤ 599 px`). The chevron slot shares the exact same width (`20 px` / `16 px`) flush beside the guides (zero flex gap between `.tr-guides` and `.tr-chev`) so every guide drops straight down from its parent chevron's centre. Visual indent clamps at depth 6 on narrow widths (`≤ 599 px`) so deep paths stay readable.
- **Row anatomy & density:** `min-height: var(--hit)` (`36 px` desktop, `44 px` phone; `var(--ctl)` desktop / `44 px` phone in `compact`), `border-radius: var(--r-row)`. Leading guides → chevron (rotated 90° when `expanded`, invisible spacer on leaves) → 16 px stroke icon (tinted by `tone` when set) or 8 px tone dot (when `icon` is omitted) → `label` (`500` weight on branches, `400` on leaves, `600` when selected) + muted `subtitle` (inline at `≥ 600 px`, second line below label at `≤ 599 px`) → `badge` → trailing `actions` (inline buttons fold into `⋯` menu at `≤ 599 px`).
- **Selected node:** `background: var(--edge)` (matching Clean's `current: fill`); all text, subtitle, icon, chevron, and tag foregrounds switch to `var(--fg)` so contrast holds ≥ 4.5:1 on both Clean and Default themes; guide lines inside the selected pill switch to `var(--bg)` for a quiet recessed hairline.
- **Lazy branch loading (`more`):** when an expanded branch carries `more`, render a final child `treeitem` indented at the children's level with parent guides intact, displaying `+ <label>` (default `"Load more…"`) in `var(--link)`. Activating it posts `more.action` with `{ cursor, parent: node.id }` (or navigates for `More::Link`). Expanding a collapsed branch that has `more` and no `children` yet triggers the same fetch.
- **Search & empty:** optional glass/card search pill above the tree (`min-height: var(--hit)`, `44 px` on phone, custom `×` clear button with native WebKit cancel button hidden). Typing filters locally by `label` and `subtitle` (auto-revealing ancestors of matching nodes without clobbering stored `expanded` state) and, when `search.action` is set, posts `{ q }` debounced 250 ms. Zero visible nodes shows `empty` on a `--card` `.empty` surface (`role="status"`).
- **WAI-ARIA & keyboard:** container `role="tree"` with accessible name (`title` or section header); each node `role="treeitem"` with `aria-level`, `aria-setsize`, `aria-posinset`, `aria-selected`, and `aria-expanded` on branches; children wrapper `role="group"`. Roving `tabindex` (`0` on selected or first item, `-1` on others). `ArrowDown`/`ArrowUp` move focus across visible items; `ArrowRight` expands a collapsed branch or enters an expanded branch's first child; `ArrowLeft` collapses an expanded branch or moves focus to the parent branch; `Home`/`End` jump to first/last visible item; `Enter`/`Space` runs `tap` (or toggles branch if no `tap`); printable character jumps by prefix type-ahead.

### 3. `Feed` layout, tones, density & collapsible detail

- **Vertical rail:** 2-column grid (`24 px` rail + `minmax(0, 1fr)` content, `var(--s3)` gap; `16 px` + `var(--s2)` gap in `compact`). Between entries, a 1 px `var(--edge)` rail connects node centres at `inset-inline-start: calc(50% - 0.5px)`. The rail stops cleanly at the final node unless `more` is set, in which case a 1 px dashed `var(--edge)` tail leads to the rail-end `more` control.
- **Six status tones & node shapes:**
  - `ok`: 10 px filled `var(--g)` dot (`8 px` in `compact`), `3 px var(--bg)` halo cutout.
  - `working`: 10 px filled `var(--g)` dot with `2 px var(--bg)` gap + `2 px var(--g)` outer ring (gentle opacity pulse under normal motion; steady ring under reduced motion).
  - `warn` / `needs`: filled `var(--a)` dot (badges/text use `var(--fk-a)` for ≥ 4.5:1 contrast).
  - `bad` / `fail`: filled `var(--r)` dot.
  - `info`: filled `var(--link)` dot.
  - `mute` / `idle`: hollow ring (`var(--bg)` fill, `2 px` inset `var(--mute)` stroke) so muted events remain distinct from `info` even without colour.
  - **Icon node (default density only):** when `item.icon` is set, draw a 22 px `var(--card)` circle with `1.5 px` tone-coloured border, `3 px var(--bg)` cutout, and 12 px tone-coloured stroke icon.
- **Entry anatomy:** header row holds optional `actor` (20 px avatar image, deterministic `--cat-*` initial circle with `--bg` ink, or icon badge; in `compact`, bold actor name only to preserve tight density), `title` (button/link with subtle `›` when `tap` is set), optional `badge`, and right-aligned tabular `time`. Default density shows optional `meta` line and `body` prose below; `compact` tightens row padding (`var(--s2)`), omits separate `meta` line, and clamps `body` to 2 muted lines.
- **Collapsible `detail`:** disclosure button (`aria-expanded="true|false"`, chevron rotating 90°, labelled by `detail_label` or `"Details"`, ≥ `44 px` height on phone) reveals `detail` child `Block`s inside one calm `--card` surface (`1 px var(--line)`, `var(--radius)` corners, `var(--s2) var(--s3)` padding) with no double-nested borders.

### 4. Motion, accessibility & all 4 renderers

- **Motion:** only `transform` (chevron 90° rotation) and `opacity` (optional `working` halo pulse) animate, over `calc(var(--enter) * var(--motion, 1))` with `var(--ease)`. Under `prefers-reduced-motion: reduce` / `accessibilityReduceMotion`, chevrons flip without transition and the `working` halo is steady.
- **Live web (`web/src` + React adapter):** full roving-tabindex keyboard controller, live `search` filter + debounce, local optimistic branch toggle + optional `toggle` action, `detail` disclosure, full ARIA tree and list semantics.
- **Static `site` HTML (`crates/blocks/src/site`):** renders zero-JS accessible markup using semantic `<details>`/`<summary>` for `Tree` branches and `Feed` details, native `<form>` for `search`, and links/forms for `tap` and `more`.
- **SwiftUI (`BlocksUI`):** recursive `TreeView` with indent guide `Rectangle`s (`--line`), chevron rotation, keyboard focus/arrow navigation on macOS/iPadOS, VoiceOver custom actions + expanded/level traits; `FeedView` with vertical rail overlay, tone dot/icon views, `DisclosureGroup` for `detail`, and `accessibilityReduceMotion` parity.
- **Desktop egui (`blocks-desktop`):** draws guide rails, chevrons, vertical feed rails, and tone dots via `desktop-draw`, routes every label/subtitle/body/time through `bidi` and `words`, supports keyboard arrow navigation and AccessKit `Tree` / `TreeItem` / `List` roles.
- **Samples, docs, codegen & stress fixtures:** add canonical samples in `tree.rs` and `feed.rs`, `site` kind pages, stress fixtures (`long-text`, `empty`, `many-row`, deep nesting > 6 levels) checked at 390 and 1440 (light + dark), and run `just gen` to update schema, TS, Swift, and `skill/blocks/`.

## Stand-ins

None. Per the repo's design practice (`#980`, `#981`, `#982`), no `⚠ STAND-IN` placeholder cards appear in the rendered images. Because `tree` and `feed` are the new core kinds built by [blocks#1137](https://github.com/jirathip-dev/blocks/issues/1137), the mockups draw them as they will look over valid core Blocks screens using token-only `proposal.css` (0 CSS probe findings) and `preview.js`. No other missing primitives were found, so no additional issues were filed.

## blocks check

Ran from `docs/design/tree-feed/` with `blocks check --all --render` over `screens/`:

`3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS`

In addition, `render.sh` ran `web/shot/cli.ts --plan` with `probes: true` across all 12 renders (Clean light + dark, 1440 × 900 and 390 × 844) with `clean.css`, `proposal.css`, and `preview.js` active:
- `proposal.css findings: 0` (`css/raw-colour`, `css/private-selector`, `css/motion`)
- `audit findings (all schemes/sizes, mobile tap-targets): 0` (`render/contrast`, `render/no-name`, `render/overflow`, `render/overlap`, `render/no-size`, `render/clipped-text`, and mobile `render/tap-target`)

## Files

- **Screens:** `screens/tree.json`, `screens/feed.json`, and `screens/desk-compact.json` (valid core Blocks JSON).
- **Look:** `clean.css`, generated from `site/looks.json` key `clean` (which includes `surface: "glass"`) via `web/src/core/look.ts` `css()`.
- **Preview layer:** `proposal.css` (token-only styles, 0 probe findings) and `preview.js` (renders the proposed `tree` and `feed` wire shapes over the real Blocks DOM).
- **Render script & images:** `render.sh` shoots all 12 PNGs (`{tree,feed,desk-compact}-{light,dark}-{1440,390}.png`) via `web/shot/cli.ts` (Playwright WebKit on `web/dist`). No clip (motion is specified in text above). At handoff drover moves every file except this `README.md` to `1137-tree-feed/` on the `design` branch.

## Renders

`1137-tree-feed/` at 9c3a200
