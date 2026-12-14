## Summary

Decision: all three inline clarity primitives land as strictly additive v3 options on existing kinds with zero breaking wire changes. Buttons, actions, menus, and prose spans gain optional keycap hints drawn as crisp theme-styled keycaps on desktop and hidden on buttons and inputs at phone or touch sizes while remaining in prose. Text, search, and secret fields gain optional leading and trailing adornments (short text, a built-in line icon, or a keycap hint) inside one unified bordered input frame with a shared focus ring. Adjacent buttons and row or card actions gain optional connected group styling with shared outer corners following the theme corners axis, 1 px inner dividers, lifted hover and focus rings, a clear pressed state, and single-button split menus.
Screens: keyboard shortcut hints across top-bar actions, cards, rows, menus, and prose; unified input groups across text, search, secret, locked, changed, and error fields; and connected button groups covering view switchers, range selectors, a split primary menu button, and row action strips. Each screen is drawn light at 1440 and 390.
Open questions: (1) For a split button (primary action plus dropdown menu), should it be one button carrying both an action (or tap) and a menu so it automatically satisfies the single-primary-button guard rule, or two separate joined buttons? I recommend one button carrying both an action and a menu. (2) Keycap hints are visual and accessibility metadata only and never auto-bind global keyboard listeners that could hijack typing; apps keep explicit shortcut bindings. Is that right?

## Images

Each screen is drawn light at 1440 × 900 and 390 × 844 through the shot harness wearing the `clean` look (`surface: glass`). The three primitives themselves are what #1091 builds, so each screen marks them `⚠ STAND-IN` using existing Blocks primitives while preserving exact surrounding layout, spacing, typography, and breakpoints.

| Image | What it shows and which decision it carries |
|---|---|
| `kbd-light-1440.png`, `kbd-light-390.png` | `screens/kbd.json` — Keycap hints (`kbd`) on top-bar actions (`Search ⌘ K`), card buttons (primary `Deploy ⌘ ↩`, plain `Save draft ⌘ S`, disabled `Publish ⇧ ⌘ P` with tooltip hint), card and row menus (`Rollback ⌘ ⌫`, `Copy SHA ⇧ ⌘ C`), row actions (`Approve A`, `Diff D`, `Run ⌘ ↩`, `Stop Esc`, multi-key `Ctrl ⇧ P`), and inline prose (`Span.kbd`). Carries the rule that button/act/menu keycaps hide at ≤599 px or coarse pointer while prose keycaps stay visible at 390 px. |
| `input-groups-light-1440.png`, `input-groups-light-390.png` | `screens/input-groups.json` — Inline field `prefix` and `suffix` adornments on `TextField` (`https://`, `$` + `/mo`, `kg`, `folder` icon + `.git`, trailing `⌘ K`), `SearchField` (leading `search` icon + trailing `⌘ K` that hides while typing), `SecretField` (`sk-` leading prefix coexisting with trailing `Show` and `Copy`), locked `TextField` (`https://` coexisting with trailing `Copy`), and stress states (`changed` amber border, `error` border, and long prefix capped at 35 % width at 390 px). |
| `button-groups-light-1440.png`, `button-groups-light-390.png` | `screens/button-groups.json` — Connected button groups in card headers (`Split | Preview | Code` and `Day | Week | Month` with `pressed: true` active state), a split primary button (`Merge PR ⌘ ↩ | ▾` with dropdown strategies), and joined `Row.buttons` (`Approve | Changes | Comment`, plus `Prev | Today | Next` with a disabled middle button). Carries shared outer corners, 1 px inner dividers, focus-ring z-ordering, and 390 px ≥44 px tap target rules. |

## Reuse

- **Keycap hints (`kbd`)**: additive optional `kbd: Option<Vec<String>>` on existing `Button` (`kind/core/button.rs`), `Act` (`kind/parts.rs` — automatically covering `Screen.actions`, `Screen.footer`, `Row.button`, `Row.buttons`, `Row.menu`, `Card.menu`, `Act.menu`, `Section.bar`, `Form.beside`, and `ChoiceOption.acts`), and `Span` (`kind/core/prose.rs`). Reuses `web/src/core/keys.ts` (`apple()`) for `"mod"` platform resolution. Uses existing `--card`, `--edge`, `--fg`, `--mute`, `--bg`, `--l`, `--r`, `--fs-meta`, `--r-row`, `--radius`, `--s1`, and `--ring` tokens — zero new colour tokens.
- **Field adornments (`prefix` / `suffix`)**: additive optional `prefix: Option<Affix>` and `suffix: Option<Affix>` on existing `TextField`, `SearchField`, and `SecretField` (`kind/field/text.rs`, `search.rs`, `secret.rs`). Reuses existing unified input wrappers `.fed` (`web/src/css/kind/form.css`, used by locked `TextField` and `SecretField`) and `.sb` (`web/src/css/kind/field-search.css`, used by `SearchField`), plus built-in 16 × 16 line icons (`theme/icon.rs`) and the new `kbd` keycap component. Distinct from `#1079`'s label `badge`.
- **Connected button groups**: additive optional `buttons_joined: Option<bool>` on `Card` (`kind/core/card.rs`) and `Row` (`kind/core/row.rs`), plus additive optional `group: Option<String>`, `pressed: Option<bool>`, `icon: Option<String>`, and `menu: Option<Vec<Act>>` on `Button` (`kind/core/button.rs`), and `pressed: Option<bool>` on `Act` (`kind/parts.rs`). Reuses existing `corners` (`--r-row`, `--r-pill`, `--radius`), `buttons` (`plain`, `filled`, `pill`), and `surface` theme axes, plus the existing popover menu infrastructure (`web/src/render/menu.ts`). Distinct from `PickerField` (`look: "segmented"`), which is a form radio input rather than an action/command bar.
- **Line icon**: adds `chevron-down` (`chevron.down` SF Symbol, `[[2.75, 5.75], [8.0, 11.0], [13.25, 5.75]]`) to `theme/icon.rs` beside existing `chevron-left` for split-button and dropdown triggers.

## Rules impl follows

### 1. Schema (`SCHEMA_VERSION = 3`, strictly additive)

- **`kbd` on `Button`, `Act`, and `Span`**: `kbd: Option<Vec<String>>` (`skip_serializing_if = "Option::is_none"`). Each element is one keycap (e.g. `["⌘", "K"]`, `["⇧", "↩"]`, `["Esc"]`, `["mod", "K"]`).
- **`Span.kbd` backward compatibility**: when `Span.kbd` is present and non-empty, renderers draw the keycaps from `kbd` and do not duplicate `span.text` visually before them; `span.text` acts as fallback text for older v3 clients and as an explicit accessible label when non-empty (e.g. `{ "text": "⌘K", "kbd": ["⌘", "K"] }` or `{ "text": "", "kbd": ["Esc"] }`).
- **`Affix` on `TextField`, `SearchField`, `SecretField`**: `prefix: Option<Affix>` and `suffix: Option<Affix>`, where `Affix` is `#[serde(untagged)] enum Affix { Text(String), Part(AffixPart) }` and `AffixPart` has `text: Option<String>`, `icon: Option<String>`, `kbd: Option<Vec<String>>`.
- **Connected button groups**:
  - `Card.buttons_joined: Option<bool>` joins `Card.buttons` (whether in header or footer) into one connected `role="group"`.
  - `Row.buttons_joined: Option<bool>` joins `Row.buttons` (up to 3 acts) into one connected `role="group"`.
  - `Button.group: Option<String>` wraps consecutive sibling `Button` blocks sharing the same non-empty `group` name inside any container (`Section`, `Card`, `Screen`, `Modal`) into one connected `role="group"` with `aria-label` set to the group name.
  - `Button.pressed: Option<bool>` and `Act.pressed: Option<bool>` render active/toggled styling and set `aria-pressed="true"` or `"false"`.
  - `Button.icon: Option<String>` draws a built-in line icon (or glyph) in the button.
  - `Button.menu: Option<Vec<Act>>`: alone (no `action`/`tap`), draws a dropdown menu button; paired with `action` or `tap`, draws a connected split button (`[main label + kbd | chevron-down]`) sharing one outer radius and style, without violating `lint/primary-twice`.
- **`Built::check` faults**:
  - `kbd`: empty array, blank/whitespace-only key entry, or more than 4 keys in one chord.
  - `AffixPart`: setting zero fields, setting more than one of `text`/`icon`/`kbd`, or setting an empty string / invalid `kbd`.
  - `TextField`: `prefix` or `suffix` set alongside `code` or `lines`; `prefix` set alongside `currency` (`suffix` may coexist with `currency`, e.g. `$` `2,500` `/mo`).
  - `Card` / `Row`: `buttons_joined: true` with fewer than 2 buttons is allowed as a no-op (renders a normal single button) rather than faulting dynamic screens.

### 2. Visual tokens, layout & states

- **Keycap badges (`<kbd>`)**:
  - Typography: `var(--fs-meta)` (≥11 px, 12 px on `clean` desktop), weight 500, `line-height: 1`, `font-variant-numeric: tabular-nums`, monospace fallback stack (`var(--font-code, ui-monospace, SFMono-Regular, Menlo, monospace)`).
  - Sizing & spacing: `min-width: 18px`, `height: 18px`, `padding: 0 var(--s1)`, `gap: var(--ring)` (2 px) between adjacent keys in a chord, `margin-inline-start: var(--s2)` from button label (in menus, `margin-inline-start: auto` right-aligned).
  - Surface & border (zero raw colours): default uses `color-mix(in oklab, var(--fg) 6%, transparent)` (or `var(--card)` on `--bg`), `1px solid var(--edge)`, `box-shadow: inset 0 -1px 0 var(--edge)`, ink `var(--mute)` (≥4.5:1 contrast on `--bg` and `--card`). Inside a filled `primary` button, uses `color: var(--bg)`, `background: color-mix(in oklab, var(--bg) 16%, transparent)`, `border-color: color-mix(in oklab, var(--bg) 32%, transparent)`. Inside a `destructive`/`bad` button, uses `color: var(--r)` and `color-mix(in oklab, var(--r) 35%, transparent)` border. Radius: `min(var(--r-row, var(--radius)), 5px)` (square `0` when `radius: 0`).
  - Platform modifier: `"mod"` resolves to `"⌘"` on Apple platforms (`Mac|iPhone|iPad`, macOS/iOS SwiftUI, macOS egui) and `"Ctrl"` elsewhere; explicit symbols render verbatim.
  - Responsive hiding: on `Button`, `Act`, menus, and field `prefix`/`suffix` `kbd`, keycaps hide under `@media (max-width: 599px), (hover: none) and (pointer: coarse)` (and compact iOS without hardware keyboard). On `Span.kbd` inside prose, keycaps remain visible at all widths so sentences never lose words.
- **Unified input groups (`.fed` / `.sb`)**:
  - Single outer border `1px solid var(--edge)`, background `var(--card)`, radius `var(--r-row, var(--radius))`, `min-height: var(--ctl)` (30 px desktop, 44 px at ≤599 px). Inner `<input>` is borderless (`border: 0; background: none; outline: 0; flex: 1 1 0; min-width: 6ch`).
  - Focus ring: `:focus-within` puts `outline: var(--ring) solid var(--l); outline-offset: var(--ring)` around the entire `.fed` / `.sb` frame.
  - Error & changed states: `.fd.err` and `.fd.chg:not(.err)` apply `--r` / `--a` border styling to the whole `.fed` / `.sb` wrapper rather than the inner `<input>`.
  - Adornments (`.fda`): sit inline on the text baseline (`display: inline-flex; align-items: center; color: var(--mute); font-size: var(--fs); white-space: nowrap; user-select: none; pointer-events: none`), padded `var(--s2)` from the outer edge. Icons draw at 16 × 16 (`b-ic`, `1.5` stroke in `var(--mute)`). Clicking an adornment focuses the `<input>`.
  - Coexistence: order inside `.fed` is `[prefix] [input] [suffix] [Show] [Copy]`. Order inside `.sb` is `[prefix] [input] [hit count .sbn] [Clear .sbx] [suffix]`; a `kbd` suffix on `SearchField` hides whenever the input has a non-empty value so `.sbn` and `.sbx` stay unobstructed.
  - 390 px overflow guard: text adornments cap at `max-width: 35%; overflow: hidden; text-overflow: ellipsis` so a long prefix never crushes the `<input>` below `6ch` or overflows 390 px.
- **Connected button groups (`.b-btng`)**:
  - Layout: `display: inline-flex; align-items: stretch; max-width: 100%`. Each child button has `border: 1px solid var(--edge); border-radius: 0; margin-inline-start: -1px` (first child `margin-inline-start: 0`), yielding crisp single 1 px inner dividers without double 2 px seams.
  - Outer corners: follow the active theme's `corners` and `buttons` axes — `var(--r-row, var(--radius))` (or `var(--r-pill, 999px)` under `buttons: "pill"`, `0` when `radius: 0`) on the first child's inline-start corners and last child's inline-end corners; inner corners stay `0`.
  - Split primary button divider: between two primary-filled segments (`[Merge PR | ▾]`), the 1 px inner divider uses `color-mix(in oklab, var(--bg) 28%, transparent)` so it reads cleanly against `var(--l)`.
  - Pressed/active state: `button[aria-pressed="true"]` wears filled active styling (`background: var(--edge); color: var(--fg); font-weight: 600` on neutral groups, or `var(--l)` / `var(--bg)` on `style: "primary"`), with clear contrast in both light and dark schemes.
  - Hover & focus z-ordering: hovered (`:hover`) raises `z-index: 1` (border darkens to `var(--mute)`), active/pressed raises `z-index: 1`, and keyboard-focused (`:focus-visible`) raises `z-index: 2` so its `2px` `--ring` outline (`outline: var(--ring) solid var(--l); outline-offset: var(--ring)`) is never clipped by adjacent buttons.
  - Disabled buttons inside a group stay at `opacity: 0.6`, `cursor: not-allowed`, and never lift z-index on hover while keeping adjacent 1 px dividers crisp.
  - 390 px phone rule: every button keeps `min-height: 44px` (`--ctl` at ≤599 px) and `min-width: 44px` for icon-only split triggers (`chevron-down`). Groups with short labels stay joined on one line; if a group exceeds 390 px width, buttons wrap cleanly with `flex-wrap: wrap` and restore individual radii/gap (or scroll horizontally inside a `max-width: 100%` strip without page overflow — wrapping with restored corners avoids horizontal scroll traps on phones).

### 3. Accessibility & Motion

- **`kbd`**: on `Button`, `Act`, and input adornments, `<kbd>` elements carry `aria-hidden="true"` and the host control sets `aria-keyshortcuts` (standardized ARIA format, e.g. `Meta+K`, `Shift+Enter`, `Escape`). On `Span.kbd`, semantic `<kbd>` stays in the accessibility tree; when `span.text` is empty, an `aria-label` expands symbols (`⌘` → `Command`, `⇧` → `Shift`, `⌥` → `Option`, `⌃` → `Control`, `↩` → `Return`, `⌫` → `Delete`, `Esc` → `Escape`).
- **Input groups**: text `prefix`/`suffix` carry generated IDs linked to `<input aria-describedby="...">` so screen readers announce units (`$`, `/mo`, `kg`). Icon adornments are `aria-hidden="true"`.
- **Connected button groups**: container carries `role="group"` (with `aria-label` from `Button.group`, or contextual label on card/row strips). Toggle buttons carry `aria-pressed`. Split button's trailing trigger carries `aria-haspopup="menu"`, `aria-expanded`, and `aria-label="More <label>"`.
- **Motion**: none required beyond existing button/focus transitions; reduced motion (`prefers-reduced-motion: reduce`) stays instant.

### 4. Renderer parity (all 4 renderers)

- **Web DOM (`web/src`) & React (`web/react`)**: share identical CSS classes (`.b-kbds`, `.b-kbd`, `.fed`, `.sb`, `.fda`, `.b-btng`) and `web/src/core/keys.ts` modifier resolution; React maps the same props cleanly with no duplicate styling logic.
- **`site` HTML (`crates/blocks/src/site/`)**: emits identical semantic markup (`<kbd>`, `.fed`/`.sb` with `.fda`, `<div class="b-btng" role="group">`, `aria-keyshortcuts`, `aria-describedby`, `aria-pressed`) using the same stylesheet.
- **SwiftUI (`swift/Sources/BlocksUI`)**:
  - `kbd`: compact bordered capsule/rounded keycap `HStack` using theme tokens, hidden on compact iOS when no hardware keyboard is attached (shown on macOS and iPadOS/regular width); `Span.kbd` rendered inline via `Text` / styled badge run.
  - Input groups: single bordered `HStack` wrapping leading adornment, `TextField`/`SecureField`, trailing adornment, and existing reveal/copy buttons, with a unified focus ring via `@FocusState` on the container.
  - Connected button groups: `HStack(spacing: 0)` clipped to a single `RoundedRectangle(cornerRadius:)` matching the theme `corners` axis, separated by 1 px `Divider()` strokes, with pressed fill and macOS/iPadOS focus ring elevation; split buttons pair `Button` + `Menu` inside the same joined container.
- **Desktop egui (`crates/blocks-desktop`)**:
  - All keycap text, adornment text, and button labels routed strictly through `desktop-bidi` and `desktop-words` (never raw `ui.label` / `TextEdit::`).
  - Keycaps painted with theme `--card` / `--edge` / `--mute` tokens and rounded rect from theme radius.
  - Input groups painted as one unified frame rect around `[prefix] [text edit] [suffix]` with shared focus border.
  - Connected button groups painted with per-corner `CornerRadius` (`nw`/`sw` on first, `ne`/`se` on last, `0` inner), crisp 1 px `--edge` vertical strokes, and focus rect painted in a second pass over neighbors so it is never clipped.
- **Fixtures**: add coverage in `fixtures/blocks/` for `kbd` (buttons, acts, menus, prose, long chord), input groups (`TextField`, `SearchField`, `SecretField`, locked, error, changed, long prefix), and connected button groups (`Card.buttons_joined`, `Row.buttons_joined`, `Button.group`, `pressed`, split button, disabled item) checked by `blocks check --render` at 390 px and 1440 px.

## Stand-ins

Each stand-in is visibly marked `⚠ STAND-IN` in the images. Every missing piece is what #1091 itself builds, so no separate issues were filed:

- **Keycap badges (`<kbd>`) on `Button`, `Act`, menus, and `Span`**: drawn as bracketed label text (`[⌘ K]`, `[Esc]`) or inline `code` spans in `screens/kbd.json` — built by [blocks#1091](https://github.com/jirathip-dev/blocks/issues/1091).
- **Inline field `prefix` and `suffix` adornments inside `.fed` / `.sb`**: drawn as compact `info` badges beside labels (plus existing `currency: "$"` on `Monthly cap`) with footnotes explaining placement in `screens/input-groups.json` — built by [blocks#1091](https://github.com/jirathip-dev/blocks/issues/1091).
- **Connected button groups, `pressed` styling, and split primary button (`Button.menu` + `chevron-down` icon)**: drawn as adjacent separate buttons (using `●` + `primary` to indicate active selection, and a separate `▾ Options` button + row menu to stand in for the split menu) in `screens/button-groups.json` — built by [blocks#1091](https://github.com/jirathip-dev/blocks/issues/1091).

## blocks check

Run from `docs/design/inline-craft/` with temporary `.blocks/guard.json` (`"screens":["screens"]`, `"theme":"default"`, shot harness `web/shot/cli.ts`), `blocks check --all --render` exited 0 with:

`3 screens checked: 0 new errors, 0 known, 0 ignored, 1 warnings. PASS`

The single warning is `guard/handlers-unlisted` because a design folder declares no backend handler list. Temporary `.blocks/guard.json` was removed before commit so no local home path is committed.

## Files

- **Screens**: `screens/kbd.json`, `screens/input-groups.json`, and `screens/button-groups.json`.
- **Look**: `clean.css`, generated from `site/looks.json` (`clean`, which already carries `surface: glass`) by `css()` in `web/src/core/look.ts`, not hand-written.
- **Renders**: `kbd-light-1440.png`, `kbd-light-390.png`, `input-groups-light-1440.png`, `input-groups-light-390.png`, `button-groups-light-1440.png`, and `button-groups-light-390.png`, drawn by Blocks' own renderer (`web/dist`) through `web/shot/cli.ts` (WebKit), light scheme, at 1440 × 900 and 390 × 844. No hand-written HTML or CSS; nothing moves so there is no clip.

## Renders

`1091-inline-craft/` at cc0f248
