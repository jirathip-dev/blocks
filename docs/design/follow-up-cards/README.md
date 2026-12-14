## Summary

Decision: add a new lightweight FollowUp suggestion strip for one-tap next prompts below an agent message or above the composer, and add a rich card layout to Choice with optional icon, subtitle, tone, and badge fields while keeping every existing Choice screen unchanged. FollowUp renders subtle bordered capsule pills capped at five items, wrapping by default or scrolling on one horizontal row on phones, and either sends the prompt immediately or fills and focuses the composer. Rich Choice cards keep all existing single-select, multi-select, recommended, free-text other, and settled behaviors, stacking in one column on phones and flowing into a responsive grid on wide screens.
Screens: a chat thread with both post-turn and above-composer FollowUp strips; a guided agent decision prompt showing single-select and multi-select Choice option cards; and the settled state, unchanged legacy Choice, and additive version-three contract table. Each drawn in Clean light and Clean dark at 1440 and 390 wide.
Open questions: (1) In card layout, should Choice keep options in author order with a Recommended badge on the recommended card (recommended, so comparison grids stay predictable), or move the recommended card first as stacked buttons do? (2) Should card layout turn on automatically whenever any option carries an icon, subtitle, or badge alongside an explicit cards layout flag (recommended, matching image tiles), or require the explicit layout flag every time?

## Images

| Image | What it shows |
|---|---|
| `chat-follow-up-light-1440.png`, `chat-follow-up-dark-1440.png`, `chat-follow-up-light-390.png`, `chat-follow-up-dark-390.png` | Agentic chat thread (`message` + `tool` + `composer` pill) demonstrating both `FollowUp` placements and modes: a post-turn wrapping strip (`mode: "send"`) right below the agent message with subtle bordered neutral pills and optional leading icons, and a single-row above-composer strip (`mode: "fill"`, `across: true`) designed to scroll horizontally on 390 px phones without pushing conversation history off-screen. Carries the pill styling, anti-slop cap (`<= 5` items, `<= 30` char labels), and send-vs-fill interaction decisions. |
| `choice-cards-light-1440.png`, `choice-cards-dark-1440.png`, `choice-cards-light-390.png`, `choice-cards-dark-390.png` | Guided agent decision screen showing rich `OptionCards` on `Choice`: top band is single-select (`recommended` + selected state + `tone` + `badge` + icon + 2-line `subtitle`) and bottom band is multi-select (`multi: true`, 2 of 3 selected). At 1440 px cards flow side by side in a responsive grid; at 390 px they stack cleanly in 1 column with generous touch targets. |
| `states-and-contract-light-1440.png`, `states-and-contract-dark-1440.png`, `states-and-contract-light-390.png`, `states-and-contract-dark-390.png` | Lifecycle and compatibility proof: a settled `Choice` collapsed to its existing single-line `Settled` summary with `Change` reopen disclosure; an unmodified legacy stacked `Choice` with `recommended` and `other` proving 100% backward compatibility; and the compact additive v3 contract and anti-slop cap matrix. |

## Reuse

- **Existing `Choice` kind (`crates/blocks/src/kind/core/choice.rs`, `ChoiceOption` in `parts.rs`):** zero new kind for `OptionCards`. Reuses `question`, `name`, `multi`, `recommended`, `selected` (`Picked`), `other`, `default`, `values`, `settled`, `action`, and `ChoiceOption.{value, label, values, confirm, tap, tone}` unchanged.
- **Existing `Label` & `Tone` parts (`crates/blocks/src/kind/parts.rs`):** `ChoiceOption.badge` reuses `Label` (same badge rendering as `Card.badge` and `Row.badge`); `FollowUpItem.tone` and `ChoiceOption.tone` reuse `Tone` and `toneVar()`.
- **Existing built-in icons (`crates/blocks/src/theme/icon.rs`):** `FollowUpItem.icon` and `ChoiceOption.icon` accept either a built-in line icon name (`svgIcon()` on web, SF Symbol in SwiftUI, stroke marks in desktop) or a single Unicode glyph — exact same convention as `Nav` links and `Act.icon`.
- **Existing `Composer` pill & draft storage (`web/src/render/kind/composer.ts`):** `FollowUp` with `mode: "fill"` writes directly into the target composer's textarea + draft key, triggers its existing `grow()` and `morph()` (`call` -> `send`), and focuses the field with caret at end.
- **Existing `Settled` wrapper (`web/src/render/settled.ts`, `SettledBlock` in SwiftUI):** `Choice` with `layout: "cards"` wraps in `settled(...)` identically to stacked and tiled `Choice`.
- **Tokens & look axes:** uses only existing scheme and style tokens (`--bg`, `--card`, `--edge`, `--line`, `--fg`, `--mute`, `--l`, `--g`, `--a`, `--r`, `--c`, `--p`, `--fs`, `--fs-meta`, `--s1`–`--s4`, `--ctl`, `--hit`, `--radius`, `--r-pill`, `--ring`, `--hover`, `--enter`, `--motion`, `--ease`, `.as-surface`, `.as-tint`). Zero new colour tokens and zero raw pixel sizes in renderers.

## Rules impl follows

### 1. Wire schema (strictly additive `SCHEMA_VERSION = 3`)

- **New core kind `FollowUp` (`crates/blocks/src/kind/core/follow_up.rs`, registered in `kind/core/mod.rs` as `"follow_up"`):**
  - `words!(FollowUpMode { Send, Fill });` (default when omitted: `Send`).
  - `wire! { pub struct FollowUpItem { label: String, prompt: Option<String>, icon: Option<String>, tone: Option<Tone>, values: Option<Fields> } }`
  - `kind! { pub struct FollowUp { id: Option<String>, label: Option<String>, action: Option<String>, mode: Option<FollowUpMode>, target: Option<String>, across: Option<bool>, items: Vec<FollowUpItem>, values: Option<Fields> } }`
  - Validation (`FollowUp::unfit`):
    - Reject `mode` != `Some(FollowUpMode::Fill)` when `action.is_none()` (a `send` strip must declare an `action`).
    - Reject any `FollowUpItem` whose trimmed `label` is empty.
    - Reject duplicate item labels within the same `FollowUp` block.
- **Additive fields on `Choice` (`crates/blocks/src/kind/core/choice.rs`) & `ChoiceOption` (`crates/blocks/src/kind/parts.rs`):**
  - `words!(ChoiceLayout { Cards });`
  - On `Choice`: add `layout: Option<ChoiceLayout>` (skipped when `None`).
  - On `ChoiceOption`: add `icon: Option<String>`, `subtitle: Option<String>`, `badge: Option<Label>` (all skipped when `None`).
  - Layout resolution (`Choice::cards(&self) -> bool`):
    1. If `self.tiled()` (`options.any(|o| o.src.is_some())`): image tiles (unchanged).
    2. Else if `self.layout == Some(ChoiceLayout::Cards) || self.options.iter().any(|o| o.icon.is_some() || o.subtitle.is_some() || o.badge.is_some())`: card layout (`OptionCards`).
    3. Else if `self.name.is_some()`: chips (unchanged).
    4. Else: stacked answer buttons (unchanged).
  - Validation (`Choice::unfit`):
    - Keep `multi` requiring `name`, and `multi` disallowing `other`/`default` (existing tests stay green).
    - Allow `ChoiceOption.tone` when `chips || cards`; keep `ChoiceOption.acts` restricted to `chips`.
    - Reject `layout: "cards"` combined with `src` (cannot be both image tiles and option cards).
- **Codegen & docs:** run `just gen` to update JSON schema, sample, TS types (`web/src/gen/types.ts`), Swift types, and `skill/blocks/rules/components.md` (source prose in `docs/guard/`). Include a `For apps:` line in the PR body noting strictly additive `follow_up`, `choice.layout`, and `ChoiceOption.{icon, subtitle, badge}`.

### 2. `FollowUp` visual, interaction & accessibility spec

- **Container:** `role="group"` with `aria-label` from `label` (or `"Suggested follow-ups"` when omitted). If `label` is set, draw a quiet eyebrow (`--fs-meta`, `--mute`, `margin-bottom: var(--s1)`). Empty `items: []` draws nothing (same as `.chips:empty`).
- **Layout:**
  - Default (`across` omitted or `false`): wrapping flex row (`display: flex; flex-wrap: wrap; gap: var(--s2)`), ideal directly below an agent `Message`.
  - `across: true`: single-row horizontal scroll (`flex-wrap: nowrap; overflow-x: auto; scroll-snap-type: x proximity; scrollbar-width: none; padding-block: var(--s1)`), ideal above `Composer` on 390 px phones so pills never squeeze the transcript. Each pill has `flex: none; scroll-snap-align: start`.
- **Pill geometry & anti-slop styling:**
  - `<button type="button" class="fu-pill">` with `min-height: var(--ctl)` on wide screens (`min-height: 44px; min-width: 44px` at `<= 599px` phone), `padding: 0 var(--s3)`, `border-radius: var(--r-pill)`, `border: 1px solid var(--edge)`, `background: var(--card)` (or `var(--bg)` on `--card` surfaces), `color: var(--fg)`, `font-size: var(--fs-meta)`, `font-weight: 500`, `gap: var(--s1)`.
  - Optional leading icon (`14 px` / `1em`, `aria-hidden="true"`, `--mute` colour, or `--t` when `tone` is set).
  - Optional `tone`: subtle `color-mix(in oklab, var(--t) 10%, var(--card))` tint and `color-mix(in oklab, var(--t) 40%, var(--edge))` border; never saturated solid rainbow fills.
  - Hover: `background: color-mix(in oklab, var(--l) var(--hover), var(--card))`, `border-color: var(--l)`. Focus: `outline: var(--ring) solid var(--l); outline-offset: var(--ring)`.
- **Actions & modes:**
  - `mode: "send"` (default): dispatches `action` on the block's `id` with `{ ...block.values, ...item.values, prompt: item.prompt ?? item.label, label: item.label, nonce }`. Shows busy indicator on the clicked pill while posting.
  - `mode: "fill"`: locates the `composer` matching `target` (or the nearest `composer` in the same screen when `target` is omitted), sets its textarea value to `item.prompt ?? item.label`, updates its draft store key, triggers `grow()` and `morph()` (`call` -> `send`), focuses the textarea with selection at the end, and scrolls it into view. If `action` is also set (or if no composer is present), dispatches `action` with `{ ...block.values, ...item.values, prompt, label, filled: true }`.
- **Keyboard & motion:**
  - Arrow keys (`ArrowRight` / `ArrowLeft`, mirrored in RTL), `Home`, and `End` move focus between pills inside the strip; `Tab` enters/exits cleanly; `Enter` / `Space` triggers the focused pill.
  - Press micro-feedback: `transform: scale(0.98)` over `calc(var(--enter) * var(--motion, 1)) var(--ease)`; disabled (`transform: none`) under `prefers-reduced-motion: reduce`.

### 3. `Choice` rich `OptionCards` visual, interaction & accessibility spec

- **Container & question heading:**
  - Wrapped in `settled(...)` just like existing `Choice`.
  - When `question` is set, draw it as a visible prompt header (`.ch-q`, `--fs` weight `600`, `--fg`, `grid-column: 1 / -1`) linked via `aria-labelledby`; otherwise use `aria-label`.
  - Container role: `role="radiogroup"` for single-select (`!multi`), `role="group"` for multi-select (`multi: true`).
- **Responsive grid:**
  - Wide (`>= 600 px`, `1440 × 900`): CSS grid `grid-template-columns: repeat(auto-fit, minmax(calc(var(--hit) * 6), 1fr))` with `gap: var(--s2)` — naturally forms 2 columns for 2 or 4 options and 3 columns for 3 or 6 options within `medium`/`wide` screens.
  - Phone (`<= 599 px`, `390 × 844`): strict 1-column stack (`grid-template-columns: 1fr; gap: var(--s2)`), every card full-width with `min-height: 44px` (typically `68–84 px` with subtitle).
- **Card anatomy (one whole `<button>` or `<a>` per option):**
  - Surface: `.oc-card.as-surface`, `padding: var(--s3)`, `border-radius: var(--radius)`, `border: 1px solid var(--edge)`, `background: var(--card)`, `text-align: start`, `display: flex; flex-direction: column; gap: var(--s1)`.
  - Header row: optional leading `icon` (`16 px`, `aria-hidden="true"`, `--t` or `--mute`), `label` (`--fs`, weight `600`, `--fg`, `flex: 1; min-width: 0`), optional `badge` (`Label` chip with its tone, or `"Recommended"` pill when `o.value === b.recommended` and no badge overrides it; if both exist, render `"Recommended"` tag beside `badge`), and trailing selection indicator (`○` / `●` for single-select, `☐` / `☑` or `✓` for multi-select, `aria-hidden="true"`).
  - Body: optional `subtitle` (`--fs-meta`, `--mute`, `line-height: 1.4`, clamped to 2 lines via `-webkit-line-clamp: 2`).
  - Tone: optional `o.tone` adds a `3 px` inline-start accent strip (`box-shadow: inset var(--mark) 0 0 var(--t)`) and tints the leading icon, never washing out text contrast.
  - States:
    - **Recommended (unselected):** subtle `border-color: color-mix(in oklab, var(--l) 45%, var(--edge))` and `"Recommended"` badge in `--l` tint.
    - **Selected (single or multi):** `border-color: var(--l)`, `box-shadow: inset 0 0 0 1px var(--l)`, soft tint `background: color-mix(in oklab, var(--l) 8%, var(--card))`, active check/radio mark in `--l`, `aria-checked="true"` (single-select `role="radio"`) or `aria-pressed="true"` (multi-select button).
    - **Settled:** collapses to the exact existing `Settled` bar (`✓ <text>` + optional `reopen` disclosure); reopening shows the option cards with the selected card highlighted.
  - `other` & `default`: render below the card grid (`grid-column: 1 / -1`), reusing existing `.other` input+send form and countdown `default` line unchanged.
- **Selection payload & keyboard:**
  - Single-select dispatches `action` with `{ ...b.values, ...o.values, [b.name ?? "choice"]: o.value }` (or runs `o.tap` when set), matching `choice.ts` 100%.
  - Multi-select toggles `o.value` in `selected` and dispatches `action` with `{ ...b.values, ...o.values, [b.name]: next }`, matching `chips.ts` 100%.
  - Keyboard: `↑`/`↓`/`←`/`→` move focus across cards (roving tabindex in single-select `radiogroup`; normal tab + arrow support in multi-select), `Enter`/`Space` selects/toggles.
  - Motion: border/tint transition `calc(var(--enter) * var(--motion, 1)) var(--ease)`, `transform: scale(0.99)` on press; no transform under `prefers-reduced-motion: reduce`.

### 4. Guard rules, cross-renderer parity & stress fixtures

- **Guard rules (`crates/blocks/src/guard/rules/`):**
  - Add `follow_up/too-many` (`Severity::Warn`): warns when a `follow_up` block has `> 5` items, with fix text ("Keep FollowUp to 3–5 concise suggestions; move larger sets to a `choice` or `picker` field.") and a failing fixture in `crates/blocks/tests/guard.rs` + `fixtures/guard/bad/` & `fixed/`.
  - Extend `lint/label-long`: check `follow_up` `items[].label` (`<= 30` chars) and `choice` card `options[].label` (`<= 30` chars) and `options[].badge.text` (`<= 20` chars).
  - Extend `lint/icon-unknown`: check `follow_up` `items[].icon` and `choice` `options[].icon`.
  - Update `chips/too-many`: skip `choice` blocks whose resolved layout is `cards` (card prompts have their own anti-slop guidance of `<= 8` options in `components.md`).
- **Renderers (all at parity):**
  - **Web DOM (`web/src/render/kind/follow_up.ts`, `choice.ts`) & React:** full interactive rendering, keyboard nav, composer fill hook, ARIA roles/names, dark & light themes.
  - **Static `site` (`crates/blocks/src/site/kind/follow_up.rs`, `choice.rs`):** renders `FollowUp` pills as `<form>` submit buttons (or `<a>` / disabled preview when `mode: "fill"` with no `action`), and `OptionCards` as styled submit/link buttons sharing the exact CSS rules with zero JS.
  - **SwiftUI (`swift/Sources/BlocksUI/Kind/FollowUp.swift`, `Choice.swift`):** `FollowUp` uses a flow layout (wrapping) or `ScrollView(.horizontal, showsIndicators: false)` when `across: true`, capsule buttons with `minHeight: 44`, `accessibilityLabel`, and composer focus/draft binding for `mode: "fill"`. `ChoiceBlock` adds the `OptionCards` branch using `LazyVGrid` (`adaptive(minimum: 220)` on wide / single column on compact width), SF Symbol lookup for `icon`, 2-line `subtitle`, `Label` badge, and `.accessibilityAddTraits(.isSelected)`.
  - **Desktop (`crates/blocks-desktop/src/draw/follow_up.rs`, `choice.rs`):** draws pills and option cards through `bidi` and `words` (never raw `ui.label`), with AccessKit roles/names and keyboard focus.
- **Fixtures:** add `fixtures/blocks/follow-up.json` and `fixtures/blocks/choice-cards.json` (plus stress fixtures: `long-text`, `empty`, `many-row` per the Kind stress table), verified across Web, SwiftUI, and desktop parity tests.

## Stand-ins

Each stand-in is visibly marked `⚠ STAND-IN` in the rendered images. Every one is built by [blocks#1146](https://github.com/jirathip-dev/blocks/issues/1146) itself, so no separate issue needs to be filed:

- **`FollowUp` pill strips (`chat-follow-up-{light,dark}-{1440,390}.png`):** Blocks does not yet have the `follow_up` core kind (`mode: "send" | "fill"`, `across: true`, built-in leading icon slot, or composer-fill binding). Drawn with bordered `choice` chips + footnote annotations to show placement, pill density, and rhythm.
- **`Choice` rich `OptionCards` grid (`choice-cards-{light,dark}-{1440,390}.png`):** Blocks does not yet have `Choice.layout: "cards"` or `ChoiceOption.{icon, subtitle, badge}`. Drawn with `section` (`columns: true`) lanes holding `card` blocks to show the 3-column 1440 px / 1-column 390 px layout, selected/recommended/multi states, and card hierarchy.
- **v3 contract & guardrails summary (`states-and-contract-{light,dark}-{1440,390}.png`):** summarizes the proposed `follow_up` and `choice` card fields and guard rules built by `#1146`.

## blocks check

Ran `blocks check --all --render` from `docs/design/follow-up-cards` against `screens/` using `blocks-cli` and `web/shot/cli.ts`:

```
3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS
```

## Files

- **Screens:** `screens/chat-follow-up.json`, `screens/choice-cards.json`, and `screens/states-and-contract.json`.
- **Look:** `clean.css` generated from `site/looks.json` (`clean`, with `surface: "glass"`) via `web/src/core/look.ts`'s `css()`. No hand-written CSS and no ad hoc tokens.
- **Renders:** 12 PNGs (`chat-follow-up-{light,dark}-{1440,390}.png`, `choice-cards-{light,dark}-{1440,390}.png`, `states-and-contract-{light,dark}-{1440,390}.png`) drawn by `web/shot/cli.ts` (Playwright WebKit on `web/dist`) at `1440 × 900` and `390 × 844` in both Clean light and Clean dark. No clip (per `.drover/design.md`, interaction and reduced-motion rules are specified in text above).

## Renders

`1146-follow-up-cards/` at b919c27
