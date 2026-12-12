## Summary

Decision: avatar stacks (up to 3 overlapped faces, or 2 plus "+N") and a sideways top row of 56 px faces, both built on existing parts, as approved in #911; a light one-time "arriving" fade from an empty slot to the face, which an app such as Cooee can replace with its own animation (the egg); a long-press peek on a row or top-row face that lifts recent messages above the row's own menu over a blurred screen.
Screens: home (top row, chat list with 2, 3 and 6 stacks), the same home with Nori arriving and with the peek open from a row and from a top-row face, and a group chat with the stack in its title bar and Nori's first message arriving. Clean light, 1440 and 390. Drawn as they will look: no stand-in cards.
Open questions: (1) Rows with a stack start their title wherever the stack ends (shots show this), rather than in a fixed column. OK? (2) Is a per-renderer hook the right place for Cooee's egg animation (recommended), rather than a shared animation in Blocks?

## Images

Every image is a real Blocks screen (`screens/*.json`) drawn by Blocks' shot harness in the Clean look. Rows, lists, sections, messages, the composer, the title bar and the row's `menu` are today's renderer. The parts this wave adds (face stacks, the `across` tile row, the arriving slot, the peek layer) are drawn on top of those blocks by `preview.js` and `preview.css`, which use only the look's tokens and Blocks' own classes (the peek's menu is the row's real `menu` popover). They are the reference impl ports into each renderer.

| Image | What it shows | Decision |
|---|---|---|
| `home-light-1440.png`, `home-light-390.png` | Home: the top row (Nori, Ana with an unread dot, Design crit's 3-stack, Ben, Chai with a dot, Launch team's `A·B·+4`, …) scrolling sideways, the next tile cut at 390; the Recent list with 1-face rows, the 3-stack (Design crit), the 6-stack `A·B·+4` (Launch team) and the 2-stack (Lunch plans) at 36 px | #911 stack and `list.across` |
| `home-arriving-start-light-*.png` | Nori just added: the top-row tile and the Nori row show the empty slot (name already there) | #914 start |
| `home-arriving-mid-light-*.png` | Half-way: Nori's face fading in (opacity 0.5, scale 0.96) over the slot; other faces still | #914 transition (the fallback fade; Cooee's egg fills the same slot) |
| `chat-light-1440.png`, `chat-light-390.png` | Group chat "Launch team": the 6-person stack `A·B·+4` at 28 px in the title bar before the title (`screen.figure`); Nori's first message with the face settled | #911 header stack, #914 settled |
| `chat-arriving-mid-light-*.png` | The same chat mid-arrival: Nori's message avatar fading in over its slot | #914 on `message.avatar` |
| `peek-row-light-1440.png`, `peek-row-light-390.png` | Long-press on the Design crit row: the screen blurs, the preview (row's stack, title, time, then its last three real messages) lifts above the row's real menu (mark unread, pin, new section, share as template, rename, more, a rule, hide in red) | #946 `row.peek` from a row |
| `peek-avatar-light-1440.png`, `peek-avatar-light-390.png` | The same peek from Ana's top-row face, which has no `⋯` button | #946 from a top-row face |

## Reuse

- **Avatar stack (`#911`, carried forward from `aaefc95`):** no new kind. Adds `Face { name, image?, arriving? }` and extends existing `Figure` (`crates/blocks/src/kind/parts.rs`) with `avatars: Vec<Face>`, `limit: Option<u8>` (default 3, min 2) and `count: Option<u32>`. `row.figure`, `glance` (head, sides, rows) and `GlanceRow` inherit it directly. `Screen` and `Card` each gain optional `figure: Option<Figure>` drawn before the title (`Card.figure` is distinct from `#986`'s trailing `Card.avatars` assignee initials). Today's single `Figure.avatar` folds into a one-face `avatars` list via `old!`.
- **Top row (`#911`, carried forward from `aaefc95`):** no new kind. Adds `across: Option<bool>` on existing `List` (`crates/blocks/src/kind/core/list.rs`), because a `Row` already carries `figure`, `title`, `badge`, `tap`, `menu` and (now) `peek`.
- **Arriving state (`#914`):** no new kind and no egg-specific wire fields. Adds `arriving: Option<bool>` on `Face` (covering `Figure.avatars` in headers, rows, glances, stacks and top row) and on `Message` (`crates/blocks/src/kind/core/message.rs`, covering `message.avatar`). Never named `hatch` (`Hatch` is already the guard's escape hatch). Reuses `--line`, `--edge`, `--enter`, `--ease`, and the existing reduced-motion media query.
- **Long-press peek (`#946`):** no new kind. Adds `peek: Option<Vec<Block>>` on existing `Row` (`crates/blocks/src/kind/core/row.rs`), paired with existing `row.menu: Option<Vec<Act>>`, `row.tap: Option<Tap>`, `row.figure`, `row.title` and `row.value`. Because top-row avatars are `Row`s inside `List { across: true }`, both chat rows and top-row avatars get peek from one field. Reuses `web/src/menu.ts` (`wired()`), `.mnu` / `.mnr` menu styles, `--card`, `--scrim`, `--radius`, `--md-lift`, `--hit`, `--enter` and `--ease`.

## Rules impl follows

### Avatar stack & top row (`#911` — unchanged from approved `aaefc95`)
- **What shows:** with people ≤ `limit` (default 3, min 2), every face draws. Past `limit`, `limit − 1` faces draw plus a `"+N"` circle where `N = (count ?? faces.len()) − (limit − 1)`. With 6 people and limit 3: Ana, Ben, `"+4"`.
- **Faces:** `image` (linkable URL) clipped to a circle; if absent or load fails, first letter via `message`'s `initial()` on neutral fill (`--line` / `--fg`). `"+N"` uses the same neutral fill with `--fg` text, `--fs-meta` and tabular figures.
- **Rows with a stack:** a row whose figure is a stack is at least 44 px tall (36 px faces + `--s1` above and below), and the title starts after the stack's own width (no reserved slot).
- **Sizes, overlap & rings:** three style tokens on the existing scale (no raw sizes in renderers): 28 px in headers (`screen.figure`, `card.figure`), 36 px in rows (`row.figure`), 56 px in top row (`list.across`). Overlap is 1/4 (`step = size × 3/4`), later faces on top so `"+N"` is never covered. 2 px (`--ring`) surface ring (`--card` in cards/rows, `--bg` in screen header). Mirrors in RTL.
- **Screen readers:** one `role="img"` element for the whole stack named “Ana and Ben”, “Ana, Ben and Chai” or “Ana, Ben and 4 more” from theme words (`and`, `and {n} more`) in `en` and `th`; inner faces are `aria-hidden="true"`. Stack is not itself interactive; the row's tap is the control.
- **Top row (`list.across`):** horizontal scrolling row at every width (never wraps), snap points on tiles, hidden scrollbar on touch, each tile a keyboard tab stop that scrolls into view on focus. Each row draws as a 72 px wide tile: 56 px figure (a single 56 px face, or a group's stack at the 28 px header size centred in the 56 px box, so 3 faces fit in 70 px), centred single-line ellipsised `title` below in `--fs-meta`, `badge` as an unread dot at the face's top-end corner (or count pill when length > 1). Whole tile is a button ≥ 72×88 px (≥ 44 px target) named e.g. “Ana, 2 unread”, posting `row.tap`. Subtitle, value, swipe and trailing button are omitted (guard warns if set or if `figure` is missing); inline trailing `⋯` is omitted, while `menu` and `peek` open on long-press / context menu (`#946`). Press motion scales to 0.96 and dims (120 ms, transform + opacity; reduced motion dims only).

### Avatar arriving state (`#914` — per 2026-12-10 owner amendment)
- **Play-once semantics:** each renderer tracks played arrivals in memory keyed by `(screen, block_id, face_key)` (matching `message.ts`'s `doing` map for `activity`). On `false/absent → true`, arrival plays once and marks the key `done`. Unrelated redraws or patches never replay it (pinned by a unit/harness test). Clearing `arriving` (`false`/absent) deletes the key so a future `true` plays again.
- **Blocks built-in fallback (all 4 renderers):** no egg-crack animation in Blocks. When no app hook handles the slot, the avatar box (`size × size` circle) starts as an empty slot (`--card` fill, 1 px `--edge` inner ring, no letter) and cross-fades to the settled avatar (`opacity: 0 → 1`, `scale(0.92 → 1)` over `calc(var(--enter) * var(--motion, 1))` on `var(--ease)`, transform + opacity only). Under `prefers-reduced-motion: reduce`, plain `opacity: 0 → 1` fade with no scale.
- **In a stack:** only faces with `arriving: true` transition inside their own circle slot; sibling faces stay still and keep their overlap and 2 px surface ring.
- **App hook / island seam (where Cooee owns its egg-crack animation):**
  - **Live web:** avatar wrapper carries public hooks `.b-avatar` and `data-arriving="playing" | "done"`. Optional `Ctx.avatarArriving(face, size, settledEl, { reducedMotion, done }) => HTMLElement | null` (or a registered island custom element) mounts into the exact `size × size` slot and calls `done()` when finished; returning `null` or omitting it uses the built-in plain fade.
  - **Static site:** renders the settled avatar with `data-arriving="true"` so no-JS shows the face immediately and live adoption upgrades cleanly with no flash.
  - **SwiftUI (`BlocksUI`):** environment modifier `.avatarArriving { face, size, content, reducedMotion in ... }` (same pattern as `.blockStyle` and `.finishStyle`), defaulting to a plain opacity fade (`withAnimation` / `.opacity`).
  - **Desktop (`blocks-desktop`):** optional arrival paint callback on `Stage`; defaults to a plain opacity fade in `desktop-draw`.
- **Accessibility:** the avatar/stack keeps its real accessible name from the first frame; decorative arrival visuals are `aria-hidden="true"`.

### Long-press peek (`#946`)
- **Structure & validation:** `row.peek` is `Option<Vec<Block>>`. `Built::check` walks `peek` children for unique block ids, unique action ids, linkable URLs and schema validity, just like `card.blocks` and `round.blocks`.
- **Triggers:**
  - **Touch:** long-press `400 ms` with `< 10 px` movement (cancels if user scrolls or swipes; suppresses native callout/selection).
  - **Pointer / keyboard:** right-click (`contextmenu`), pointer hold (`400 ms`), or `ContextMenu` / `Shift+F10` on a focused row or top-row tile.
  - Works identically on a vertical `list` `row` (which keeps its trailing `⋯` button) and on a `list.across` top-row tile (which has no trailing `⋯`). A row with `peek` and no `menu` opens the preview card alone; a row with `menu` and no `peek` keeps today's menu popover unchanged.
- **Overlay layout & tokens:**
  - Backdrop: full-viewport inert scrim (`--scrim`) with `backdrop-filter: blur(var(--blur-peek))` (new style token `--blur-peek: 12px`, `0px` fallback where unsupported).
  - Preview card: `--card` surface, `--md-lift` shadow, `calc(var(--radius) * 1.5)` corners (falling back to `--radius` when 0), width `min(100% - 32px, 380px)` (358 px on 390 phone, capped at 380 px on 1440 desktop). Header shows the row's `figure` (28 px) + `title` + muted `value`, separated by 1 px `--line`; body renders `row.peek` blocks clipped at `min(44dvh, 320px)`. The entire preview card is one button/link (accessible name `Open <title>`) that runs `row.tap` and closes the overlay.
  - Menu card: sits `--s2` (8 px) below the preview card, aligned to the preview's leading edge at `min(100% - 32px, 260px)` wide (or anchored within viewport margins at 1440), using existing `.mnu` styling, 44 px min-height items, `.mnr` separator before destructive (`tone: "bad"`) items, and `web/src/menu.ts` arrow-key navigation.
  - Dismiss: tap outside scrim, press `Escape`, pick a menu item, or tap the preview card; focus returns to the originating row or top-row tile.
- **Motion:**
  - Normal: scrim/blur fades in over `--enter`; preview card springs out from the held element's bounding rect (`scale(0.86) translateY(8px) → scale(1) translateY(0)`, `opacity: 0 → 1`, `calc(240ms * var(--motion, 1))`, transform + opacity only); menu card follows `+40 ms` (`scale(0.92) translateY(-6px) → 1`, `opacity: 0 → 1`); dismiss reverses in `160 ms`.
  - Reduce Motion (`prefers-reduced-motion: reduce`): preview and menu fade in together at full size (`scale(1)`, `opacity: 0 → 1`, `--enter`), no spring or translation.
- **Every renderer:**
  - **Live web:** top-layer `popover="auto"` modal container with inert background, `kids(row.peek, c)` inside the preview button, and `menu.ts` `wired()` on the menu below.
  - **Static site:** resting HTML omits the peek overlay (row link and existing form/menu stay functional without JS); live adoption binds the peek trigger from screen JSON.
  - **SwiftUI (`BlocksUI`):** native `.contextMenu { ... } preview: { ... }` on both `Row` and `List(across: true)` tiles, delivering native spring lift, background blur, preview-tap commit action (`row.tap`), haptic feedback and Reduce Motion fade.
  - **Desktop (`blocks-desktop`):** right-click or 400 ms press opens a modal overlay layer with dimmed scrim, preview card painting `row.peek` blocks, and menu below; Escape and click-outside dismiss.

### Fixtures & parity (all 4 renderers, 390 and 1440)
- `#911`: stacks of 2, 3 and 6 (`+4`) in a screen header, card header and row figure; `list.across` top row; stress cases (long names, 1 face, `count: 240`, failed image, RTL).
- `#914`: arriving start (placeholder / app-hook slot), mid-transition, and settled avatar across `message`, stack and top row; test pinning play-once on redraw and plain fade under Reduce Motion.
- `#946`: `row.peek` open over a chat row and over a top-row avatar with full 7-item menu; tap-preview sends `row.tap`; Reduce Motion fade check.

## Stand-ins

None. Per the owner's revise note (q6131), no part is drawn as a stand-in card; the parts Blocks cannot draw yet are drawn as they will look by the preview layer described under Images.

## blocks check

From this folder, `.blocks/guard.json` pointing at `screens/` and `web/shot/cli.ts`: `blocks check --all --render`

Last line: `3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS`

The harness's own render checks (`render/tree`, `no-size`, `overflow`, `overlap`, `no-name`) also run on every drawn state with the preview layer on: all clean, except that the open peek covers the blurred list behind it (`render/overlap`), which is the overlay doing its job.

## Files

- `screens.mjs` writes `screens/home.json`, `screens/chat.json` and `screens/peek.json` (home plus the two preview bodies).
- `preview.js`, `preview.css`: the design-only drawing of the new parts, tokens only (`--line`, `--card`, `--edge`, `--bg`, `--fg`, `--mute`, `--l`, `--scrim`, `--ring`, `--radius`, `--s1`–`--s4`, `--fs-meta`, `--md-lift`); the only literal sizes are the ones this design adds as tokens (28/36/56 px faces, 72×88 px tiles, 12 px dot and blur).
- `clean.css`: written by `web/src/core/look.ts` `css()` from `site/looks.json` `clean` (#924's glass has not landed, so solid).
- `render.sh`: one plan through `web/shot/cli.ts --plan` (WebKit, `web/dist`), each state at 1440×900 and 390×844, light only. No clip: motion is specified above.
- Older renders in the same `design` folder (`stacks-home-*`, `arriving-*`, `peek-light-*`) are the rejected stand-in round; only the files named above are current.

## Renders

`981-avatar-peek/` at 3d23ef5
