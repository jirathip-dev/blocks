## Summary

Decision: add two new additive v3 form fields—NumberField for connected minus-input-plus numeric steppers with tabular digits, prefix or suffix units, keyboard stepping, and blur clamping, and Cascader for multi-level hierarchical picking with breadcrumb triggers, path search, desktop multi-column popovers, and phone drill-down sheets—and extend DateField with optional quick range presets and a side-by-side dual-month range calendar on wide screens that falls back to preset chips and a single-month sheet on phones.
Screens: Fleet limits (NumberField stepper states, form rows, and multi-column density), Target branch (Cascader closed triggers, 3-column desktop popover, path search filter, and phone drill-down sheet), and Run history (DateField single-day baseline, desktop preset rail with dual-month calendar, and phone preset chips with single-month sheet), each drawn in Clean light and dark at 1440 and 390.
Open questions: (1) Should disabled, read-only, and required live only on NumberField for this issue (recommended, with disabled composing with the existing enabled expression), or be lifted to all fields in a follow-up? (2) Should Cascader always emit the selected path array on the wire and let Rust callers read either the full path or the leaf value (recommended, unambiguous when sibling branches share leaf names)? (3) Should built-in DateField range presets resolve strictly against the screen locale's today date so renders stay deterministic with zero wall-clock reads (recommended)?

## Images

| Image | What it shows |
|---|---|
| `number-stepper-light-1440.png`, `number-stepper-dark-1440.png` | `NumberField` (`type: "number"`) at desktop width in Clean light and dark. Shows all 8 stepper states (changed-from-default with amber note, decimal precision `12.50 min`, prefix + suffix `$ 120.00 /d`, lower-bound `−` disabled, upper-bound `+` disabled, validation error, `read_only` selectable/inert, and `disabled` dimmed), standard settings rows, and 3-column compact form density. |
| `number-stepper-light-390.png`, `number-stepper-dark-390.png` | The same `NumberField` screen at 390 px phone width in light and dark. Confirms zero truncation on labels and notes, stacked form rows, and `≥ 44 px` touch targets for `−` / `+` stepper caps. |
| `cascader-picker-light-1440.png`, `cascader-picker-dark-1440.png` | `Cascader` (`type: "cascader"`) at desktop width in Clean light and dark. Shows closed breadcrumb triggers (`prod / blocks / staging` leaf-only and `Platform / Core UI` with `change_on_select`), top path search bar, 3-column cascading popover (`1 · Fleet` → `2 · Repo` → `3 · Branch` with disabled `archive` row and soft-fill active trail), flat breadcrumb search hits (`query: "stag"`), and the phone drill-down sheet anatomy beside it. |
| `cascader-picker-light-390.png`, `cascader-picker-dark-390.png` | The same `Cascader` screen at 390 px phone width in light and dark. Shows the full-width trigger, search input, and single-column touch-friendly rows (`≥ 44 px`) with back header and pinned primary Select action for intermediate branch picking. |
| `date-range-presets-light-1440.png`, `date-range-presets-dark-1440.png` | `DateField` range presets and dual-month calendar (`range: true`, `presets`) at desktop width in Clean light and dark. Shows the unchanged single-day baseline beside the range trigger, the desktop popover with a left preset rail (`Today`, `Last 7 days`, `Last 30 days`, `This month`, custom `Q4 Sprint`) beside side-by-side November and December 2026 grids with highlighted `[8]–[14]` span, and the phone chip + single-month sheet layout below. |
| `date-range-presets-light-390.png`, `date-range-presets-dark-390.png` | The same `DateField` screen at 390 px phone width in light and dark. Shows zero truncation on range dates, preset rows, horizontal preset chips (`Last 7 days` active), single-month calendar grid, and full-width `Done` action. |

## Reuse

- **Field base macro (`field!` in `crates/blocks/src/kind/macros.rs`):** both `NumberField` and `CascaderField` inherit `name`, `label`, `badge`, `doc`, `was`, `changed`, `default`, `error`, `open`, `enabled`, `checks`, and `divider` automatically; `DateField` keeps all existing fields (`value`, `min`, `max`, `today`, `range`) unchanged.
- **Numeric wire type (`Num` in `crates/blocks/src/kind/field/slider.rs`):** `NumberField` reuses `Num` for `value`, `min`, `max`, and `step`, and aligns right-aligned `font-variant-numeric: tabular-nums` formatting with `TextField.currency` (`web/src/css/kind/field-picker.css`).
- **Search, icons, and popover surfaces:** `Cascader` reuses `PickerField`'s `AUTO_SEARCH` threshold (`8` total options) and debounce/filter model (`web/src/core/field/match.ts`), `theme/icon.rs` built-in line icons (`search`, `chevron-left`, `folder`, `plus`, etc.), `#931` match-highlight styling, and `as-surface` / `#924` Liquid Glass popover & bottom-sheet materials (`surface: glass`, `modal` `phone: "sheet"`).
- **Date formatting & locale (`crates/blocks/src/kind/locale.rs`, `field/date.rs`):** `DateField` range presets reuse `DateField::shown`, `DateField::fits`, `DateField::ends`, `locale.today`, `locale.era` (including Buddhist Era `be`), and `locale.lang` (`en` / `th`).
- **Tokens & axes:** uses only existing colour and layout tokens (`--bg`, `--card`, `--edge`, `--line`, `--fg`, `--mute`, `--l`, `--a`, `--r`, `--fk-a`, `--ctl`, `--hit`, `--radius`, `--r-row`, `--r-pill`, `--s1`–`--s4`, `--ring`, `--fs`, `--fs-meta`, `--fs-input`, `--enter`, `--motion`, `--ease`, `--hover`, and `#924` `--glass-*`). Zero new colour tokens.

## Rules impl follows

### 1. Additive v3 schema (`SCHEMA_VERSION = 3`)

- **`NumberField` (`crates/blocks/src/kind/field/number.rs`, `Field::Number(NumberField) = "number"`):**
  - Props (in addition to `field!` base props): `value: Option<Num>`, `min: Option<Num>`, `max: Option<Num>`, `step: Option<Num>` (default `1`), `precision: Option<u8>` (`0..=6`), `prefix: Option<String>`, `suffix: Option<String>`, `placeholder: Option<String>`, `disabled: Option<bool>`, `read_only: Option<bool>`, `required: Option<bool>`.
  - `disabled` composes with `field!`'s `enabled: Option<Expr>` (disabled when `disabled == Some(true)` or `enabled` evaluates to `false`).
  - `Sends` & `reads!(NumberField: numbers)`: emits a JSON number (`Num`) or blank/null when empty and not `required`. `refuses` validates `Misfit::Required` (when `required == Some(true)` and blank), `Misfit::Number`, `Misfit::Whole` (when `precision == Some(0)`), and `Misfit::Range` (`min..=max`).
  - Localized `WORDS` (EN / TH): `("numDec", "Decrease {label}", "ลด {label}")`, `("numInc", "Increase {label}", "เพิ่ม {label}")`.
- **`CascaderField` (`crates/blocks/src/kind/field/cascader.rs`, `Field::Cascader(CascaderField) = "cascader"`):**
  - Recursive `CascaderOption`: `value: String`, `label: String`, `icon: Option<String>`, `disabled: Option<bool>`, `children: Option<Vec<CascaderOption>>`.
  - Props: `options: Vec<CascaderOption>`, `value: Option<Vec<String>>` (selected path of option `value`s), `path_separator: Option<String>` (default `" / "`), `change_on_select: Option<bool>` (default `false`), `search: Option<bool>` (default `true` when total nodes ≥ `8`, unless `search: false`), `clear: Option<bool>`, `placeholder: Option<String>`.
  - `Sends` & `reads!(CascaderField: ids => [Vec<String>], text => [String])`: emits the selected path array `Vec<String>` (`[]` when cleared); `FromField<CascaderField> for String` reads the leaf (last) segment. `refuses` verifies every segment walks a valid enabled path in `options` and ends on a leaf unless `change_on_select == Some(true)` (else `Misfit::Choice`).
  - Localized `WORDS`: `("casPick", "Select…", "เลือก…")`, `("casFind", "Type to filter paths…", "พิมพ์เพื่อกรอง…")`, `("casNone", "No matching paths", "ไม่พบรายการที่ตรงกัน")`, `("casBack", "Back", "ย้อนกลับ")`, `("casSelect", "Select {path}", "เลือก {path}")`.
- **`DateField` additive range presets (`crates/blocks/src/kind/field/date.rs`):**
  - Add `presets: Option<Vec<DatePreset>>` on `DateField`.
  - `DatePreset` (`#[serde(untagged)]`): `Token(DatePresetToken)` or `Custom { label: String, value: String }` (ISO day or ISO interval `"YYYY-MM-DD/YYYY-MM-DD"`).
  - `DatePresetToken` (kebab-case): `"today"`, `"yesterday"`, `"last-7-days"`, `"last-30-days"`, `"this-month"`, `"last-month"`, `"this-quarter"`.
  - Pure deterministic resolver `DatePreset::resolve(&self, today: &str, min: Option<&str>, max: Option<&str>) -> Option<(String, String)>` using `locale.today` (zero system-clock reads inside the crate), clamping partially overlapping intervals to `min..=max` and returning `None` (disabled in UI) when wholly outside `min..=max`.
  - Localized `WORDS`: EN + TH labels for all 7 built-in preset tokens plus `("dtPrev", "Previous month", "เดือนก่อนหน้า")`, `("dtNext", "Next month", "เดือนถัดไป")`, `("dtDone", "Done", "เสร็จสิ้น")`.

### 2. `NumberField` geometry, states & interaction

- **Connected chrome:** single rounded container (`.num`, `background: var(--card)`, `border: 1px solid var(--edge)`, `border-radius: var(--r-row)`, `min-height: var(--ctl)` = 30 px desktop / 44 px phone) holding three connected segments separated by `1px solid var(--line)`:
  - Leading `−` button (`min-width: var(--ctl)`, `min-height: var(--ctl)` — ≥ 44 × 44 px on phone).
  - Center well: optional muted `prefix` (`--mute`, `--fs-meta`), `<input type="text" inputmode="decimal|numeric" role="spinbutton">` right-aligned (`text-align: end`) with `font-variant-numeric: tabular-nums`, optional muted `suffix`.
  - Trailing `+` button (same geometry as `−`).
- **States:**
  - Focus: `:focus-within` draws `outline: var(--ring) solid var(--l); outline-offset: var(--ring)` on the connected `.num` frame; inner input has no outline or border.
  - Bounds: `−` disables (`disabled` attr, `opacity: 0.4`, `cursor: not-allowed`) when `value <= min`; `+` disables when `value >= max`.
  - Changed-from-default (`.fd.chg:not(.err)`): `border-color: var(--a)`, input text `var(--fk-a)`.
  - Error (`.fd.err`): `border-color: var(--r)`, `aria-invalid="true"`.
  - `read_only`: full contrast text, selectable/copyable, `aria-readonly="true"`, `−`/`+` buttons disabled or omitted; never dims like `disabled`.
  - `disabled`: whole `.num` frame at `opacity: 0.6`, `cursor: not-allowed`, inputs and buttons disabled.
  - `required`: `aria-required="true"` and subtle required mark beside label.
- **Keyboard & clamping:** `ArrowUp`/`ArrowDown` steps by `step` (default `1`), `Shift+ArrowUp`/`Shift+ArrowDown` steps by `10 × step`, `Home`/`End` jump to `min`/`max` when set. Typing intermediate strings (`""`, `"-"`, `"0."`) is never interrupted mid-keystroke; `blur` and `Enter` parse, clamp into `[min, max]`, round/format to `precision` decimal places, and emit the clamped number (reverting non-numeric garbage to the last valid value).
- **Layout:** `flex: 2` in standard `.fd` rows; full-width stacked below label in `form.columns`; compact (`flex: none`) in `form.inline`.

### 3. `Cascader` geometry, states & interaction

- **Closed trigger:** sibling-consistent with `PickerField` (`role="combobox"`, `aria-haspopup="listbox"`, `aria-expanded`), displaying the selected path with `path_separator` (default `" / "`): ancestor segments in `--mute`, final selected segment in `--fg` medium weight, start-truncating (`… / blocks / staging`) if narrower than the trigger, plus optional `clear` `✕` button (≥ 44 × 44 px on phone) and downward chevron.
- **Desktop popover (`≥ 640 px`):** anchored floating panel (`as-surface`, Liquid Glass under `surface: glass`, `border-radius: var(--radius)`), flipping above trigger if near bottom edge.
  - Optional top search input (`search`). When empty: horizontal flex row of level columns (`min-width: 168px`, `max-width: 240px`, `max-height: 260px`, vertical `1px solid var(--line)` dividers). Active ancestors use `current: fill` highlight with trailing `›`; selected leaf shows `✓` in `--l`; disabled options sit at `opacity: 0.45` with `aria-disabled="true"` and cannot expand.
  - When search query is non-empty: columns collapse into a single flat scrollable list of full breadcrumb paths with matched substrings highlighted (`--l` / medium weight); zero hits show the localized empty line.
  - Keyboard: `ArrowDown`/`ArrowUp` move within active column or search list, `ArrowRight` opens child column, `ArrowLeft` returns to parent column, `Enter`/`Space` commits leaf (or intermediate branch when `change_on_select: true`, else drills in), `Escape` closes and restores focus to trigger.
- **Phone sheet (`< 640 px`):** bottom sheet (`max-height: 70dvh`, drag handle) with:
  - Header: field title + `Close` at root; leading `‹ <parent>` back button (≥ 44 × 44 px) + current branch title + `Close` at depth ≥ 1, plus clickable breadcrumb strip right beneath header.
  - Optional pinned search input below header.
  - Single-column list of `≥ 44 px` rows (`--ctl` / `--hit`). Drilling in slides horizontally via `transform` over `calc(var(--enter) * var(--motion, 1))` with `var(--ease)` (opacity dissolve only under `prefers-reduced-motion: reduce`).
  - When `change_on_select: true`, a pinned primary footer button (`Select <current path>`) commits the intermediate branch on touch.

### 4. `DateField` range presets & dual-month calendar

- **Single-day unchanged:** `DateField` without `range: true` keeps its existing single-day rendering untouched.
- **Unified range trigger (`range: true`):** single button (`role="button"`, `aria-haspopup="dialog"`, `aria-expanded`) showing leading calendar icon, formatted interval in `tabular-nums` (`8 Dec 2026 – 14 Dec 2026`, or Buddhist Era when `era: "be"`), optional active preset tag when the current value matches a preset, and trailing chevron. Eliminates the narrow 2-box truncation on 390 px phones.
- **Desktop popover (`≥ 640 px`):** anchored floating dialog (`role="dialog"`, `as-surface`, Liquid Glass under `surface: glass`):
  - **Preset rail (left, when `presets` non-empty):** `160 px` wide, right `1px solid var(--line)` divider, vertical list of preset buttons (`min-height: var(--ctl)`, active preset highlighted with `color-mix(in oklab, var(--l) 14%, transparent)` and `color: var(--l)`). Out-of-bounds presets are disabled (`opacity: 0.45`).
  - **Dual-month calendar (right):** two consecutive months side by side (`gap: var(--s4)`), shared `<` / `>` month-step controls (`aria-label` from `dtPrev`/`dtNext`), 7-column localized weekday headers, `32 × 32 px` tabular-num day cells.
  - **Span highlight:** start & end caps wear `background: var(--l); color: var(--bg); font-weight: 600; border-radius: var(--r-row)`; in-between span days wear continuous `background: color-mix(in oklab, var(--l) 14%, transparent); color: var(--fg); border-radius: 0`; hover preview while choosing end date wears `8%` `--l` tint; `locale.today` wears a subtle `1px solid var(--l)` ring when unselected; days outside `min..=max` are disabled (`opacity: 0.35`).
  - **Footer:** live interval readout (`8 Dec 2026 – 14 Dec 2026 · 7 days`) + `Clear` button; clicking a preset or completing the 2nd date click commits immediately.
- **Phone sheet (`< 640 px`):** bottom sheet with horizontally scrollable pill preset chips (`--r-pill`, `min-height: 44px`), single-month calendar with `44 × 44 px` month arrows and full-width `≥ 44 × 40 px` touch day cells, and a bottom bar with `Clear` and primary filled `Done` button.
- **Motion:** popover/sheet reveal and month transitions animate `transform` and `opacity` only; `prefers-reduced-motion: reduce` uses opacity dissolve only.

### 5. Parity across all 4 renderers, fixtures & docs

- **Web (DOM + React, `web/src`):** `render/field/number.ts`, `render/field/cascader.ts`, extended `render/field/date.ts`, pure state helpers in `core/field/{number,cascader,date}.ts`, CSS in `css/kind/field-{number,cascader,date}.css` (token-only, zero raw colours/sizes). React adapter inherits via the field view registry and generated `web/src/gen/types.ts`.
- **Static `site` HTML (`crates/blocks/src/site/field/`):** `number.rs` renders `.num` wrapper around native `<input type="number" min max step value>` with prefix/suffix spans; `cascader.rs` renders `<select>` with flattened `path_separator` breadcrumb `<option>`s (respecting `disabled` and `change_on_select`); `date.rs` renders range inputs plus static preset chips/links when `presets` is set — all functional with zero JS.
- **SwiftUI (`swift/Sources/BlocksUI/Field/`):** `NumberField.swift` (connected `HStack` with `.monospacedDigit()`, min/max disabling, `accessibilityAdjustableAction`, `read_only`/`disabled`/`required`), `CascaderField.swift` (`.popover` multi-column `HStack` + search on regular width; `.sheet` `NavigationStack` drill-down + breadcrumb + search on compact width), and extended `DateField.swift` (`.popover` preset rail + dual-month grid on regular width; `.sheet` horizontal preset chips + single-month grid + Done bar on compact width).
- **Desktop egui (`crates/blocks-desktop/src/draw/form/`):** connected stepper frame, floating `Area` multi-column cascader (collapsing to drill-down below `640 px`), and floating `Area` preset rail + dual-month calendar (collapsing to chips + single-month below `640 px`), using `Look` palette/radius tokens and routing **all** text through `bidi` and `words`.
- **Verification & codegen:** canonical samples, stress fixtures (long-text, empty, many-row) for `number`, `cascader`, and `date` range presets, `just gen` (JSON schema, TS/Swift bindings, `site` docs, `skill/blocks/`), and `blocks check --render` passing at 390 and 1440 in light and dark.

## Stand-ins

Every `⚠ STAND-IN` mark in the rendered images represents a new primitive built by [blocks#1140](https://github.com/jirathip-dev/blocks/issues/1140) itself; no separate issues are required.

- **Connected `NumberField` stepper chrome (`number-stepper`):** drawn using a `card` state matrix and existing `TextField` (`keyboard: "number"`, `currency`) rows. Built by [blocks#1140](https://github.com/jirathip-dev/blocks/issues/1140).
- **`Cascader` breadcrumb trigger, multi-column cascading popover, path search filter, and phone drill-down sheet (`cascader-picker`):** drawn using existing `PickerField`, `SearchField`, multi-column `section` lanes, `list`/`row`, and `button`. Built by [blocks#1140](https://github.com/jirathip-dev/blocks/issues/1140).
- **`DateField` unified range trigger, preset rail, dual-month calendar grid, and phone preset chips + single-month sheet (`date-range-presets`):** drawn using existing `DateField`, multi-column `section` lanes, `list`/`row`, monospace calendar text blocks, `choice` chips, and `button`. Built by [blocks#1140](https://github.com/jirathip-dev/blocks/issues/1140).

## blocks check

Ran `blocks check --all --render` from `docs/design/field-controls/` against `screens/` with `.blocks/guard.json` (`theme: "default"` and `web/shot/cli.ts`), ending with:

`3 screens checked: 0 new errors, 0 known, 0 ignored, 1 warnings. PASS`

The single warning is `guard/handlers-unlisted` because a design folder declares no host handler list. All 3 screens pass with 0 errors and 0 screen warnings.

## Files

- **Screens:** `screens/number-stepper.json`, `screens/cascader-picker.json`, and `screens/date-range-presets.json`.
- **Look:** `clean.css`, generated directly from `site/looks.json` (`clean`, which already carries `surface: "glass"`) via `web/src/core/look.ts` `css()` with zero hand-written CSS.
- **Renders:** 12 PNGs drawn via `web/shot/cli.ts` (Playwright WebKit on `web/dist`), in both `light` and `dark` schemes at `1440x900` and `390x844`, following `.drover/design.md`. No clip (motion is specified as states and text above).

## Renders

`1140-field-controls/` at d54231d
