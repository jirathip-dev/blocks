# Craft Upgrades: Icon Tile, Inset Frame, Structured Empty States & Curated Style Presets (#1092)

## Summary

Decision: Wrap non-avatar row and stat icons in subtle tinted rounded-square Icon Tiles by default (with explicit opt-out and tone override), add an opt-in inset Frame container on Section, upgrade default plain-string empty-state framing alongside an additive rich empty state (icon tile, title, muted guidance, CTA), and add four curated multi-axis style presets (Slate, Editorial, Air, Compact) using only existing 12-axis tokens.
Screens: Fleet overview, Alerts & queues, and Workspace overview across four curated presets, each rendered at 1440 and 390 wide in both light and dark modes.
Open questions:
1. Should the nesting lint allow cards directly inside an inset-framed section without requiring a column lane wrapper?
2. Is naming the compact engineering preset Compact (instead of Console) approved so the legacy Console-to-Terminal alias stays unbroken?
3. Confirm adding an optional figure field on Stat tiles so Icon Tiles share one schema contract across rows, stats, and rich empty states.

## Images

### Ops dashboard — Icon Tiles & Inset Frame (`clean`, glass surface)

| Render | Size & mode | Decision shown |
| --- | --- | --- |
| `ops-dashboard-light-1440.png` | 1440×900 light | Default tinted Icon Tiles on KPI `Stat` tiles (with values staying in `--fg`) and `Row` icons across tones (`ok`, `warn`, `bad`, untoned neutral), `tile: false` bare-icon opt-out (`Log index`), circular avatar left untouched (`Ana Marlow`), opt-in inset `Frame` sections (`Active services`, `Release checks` with nested cards), and plain unframed section (`Recent activity`) below for contrast. |
| `ops-dashboard-light-390.png` | 390×844 light | Narrow viewport stacking of KPI 2×2 grid, inset `Frame` padding compression (`--s3`), icon-tiled rows, and nested card lanes without horizontal overflow. |
| `ops-dashboard-dark-1440.png` | 1440×900 dark | Dark-mode contrast of 14% oklab icon-tile fills, 22% borders, `--fk-*` / `--r` glyphs, and inset `Frame` backdrop lifting nested `--card` surfaces above `--bg`. |
| `ops-dashboard-dark-390.png` | 390×844 dark | Dark mobile parity across KPI Icon Tiles, inset `Frame` hairline boundaries, row badges, opt-out bare icon, and circular avatar. |

### Empty states — upgraded default plain string & structured `EmptyState::Rich` (`clean`, glass surface)

| Render | Size & mode | Decision shown |
| --- | --- | --- |
| `empty-states-light-1440.png` | 1440×900 light | Upgraded automatic plain-string empty framing (`Pending approvals` — centered, generous vertical padding, subtle tinted surface, hairline border), structured `EmptyState::Rich` on `List` (`Incident inbox` — 44×44 Icon Tile, semibold title, 42ch muted detail, primary CTA), and structured `EmptyState::Rich` on `Table` inside an inset `Frame` (`Scheduled deploys` — column headers preserved above elevated card empty state with plain CTA). |
| `empty-states-light-390.png` | 390×844 light | Mobile proportions for plain and rich empty states, centered 44px tap targets, and clean card framing with table toolbar suppressed when empty. |
| `empty-states-dark-1440.png` | 1440×900 dark | Dark-mode legibility of muted empty copy, 44×44 tinted Icon Tiles (`info` and `accent`), and elevated inner card inside the inset `Frame`. |
| `empty-states-dark-390.png` | 390×844 dark | Dark mobile parity across upgraded plain empty state and both rich empty states. |

### Curated style presets — 4 new multi-axis presets (`presets-showcase`)

| Render | Size & mode | Decision shown |
| --- | --- | --- |
| `preset-slate-light-1440.png` | 1440×900 light | **Slate** — crisp high-density ops dashboard (`inter`, `space: 0.65`, `radius: 0.5`, `frames: line`, `corners: nested`, cool slate surfaces, deep sky accent). |
| `preset-slate-light-390.png` | 390×844 light | Slate mobile density, tabular KPI tiles, inset service list, and upgraded empty framing. |
| `preset-slate-dark-1440.png` | 1440×900 dark | Slate dark navy-slate canvas (`#0b1120` / `#131c31`) with sky accent (`#38bdf8`) passing all contrast gates. |
| `preset-slate-dark-390.png` | 390×844 dark | Slate dark mobile layout and tap targets. |
| `preset-editorial-light-1440.png` | 1440×900 light | **Editorial** — warm publication look (`serif`, `space: 1.5`, `radius: 0.5`, `easing: calm`, `current: bar`, `frames: line`, `corners: one`, warm stone paper `#faf7f2` with plum accent `#6b2d5c`). |
| `preset-editorial-light-390.png` | 390×844 light | Editorial mobile serif hierarchy and airy vertical rhythm. |
| `preset-editorial-dark-1440.png` | 1440×900 dark | Editorial dark espresso canvas (`#171412` / `#211d1a`) with dusty rose accent (`#d992c6`). |
| `preset-editorial-dark-390.png` | 390×844 dark | Editorial dark mobile parity. |
| `preset-air-light-1440.png` | 1440×900 light | **Air** — soft pill & glass look (`inter`, `space: 1.15`, `radius: 1.5`, `easing: spring`, `surface: glass`, `buttons: pill`, `frames: fill`, `corners: nested`, airy periwinkle-indigo `#364fc7`). |
| `preset-air-light-390.png` | 390×844 light | Air mobile rounded-nested Icon Tiles, pill buttons, and soft fill frames. |
| `preset-air-dark-1440.png` | 1440×900 dark | Air dark indigo-charcoal canvas (`#11141c` / `#191e2a`) with periwinkle accent (`#8da4ff`). |
| `preset-air-dark-390.png` | 390×844 dark | Air dark mobile parity. |
| `preset-compact-light-1440.png` | 1440×900 light | **Compact** — crisp monospace console (`mono`, `space: 0.6`, `radius: 0.25`, `sections: title`, uppercase headers, `buttons: plain`, `page: dots`, `current: bar`, `frames: line`, `corners: one`, `sizes: fit`). |
| `preset-compact-light-390.png` | 390×844 light | Compact mobile monospace scan density with square-crisp 3px Icon Tiles. |
| `preset-compact-dark-1440.png` | 1440×900 dark | Compact dark graphite canvas (`#0c0e12` / `#141820`) with crisp blue accent (`#60a5fa`). |
| `preset-compact-dark-390.png` | 390×844 dark | Compact dark mobile parity. |

## Reuse

- **Kinds & parts**: Reuses `Screen`, `Stat` (`Tile`), `Section`, `List`, `Row` (`Figure`, `Badge`), `Table`, `Card`, `Choice`, `Text`, `Button`, `Action`, and `Tone` (`ok`, `warn`, `bad`, `info`, `accent`). Zero new block kinds; additive v3 (`SCHEMA_VERSION = 3`) fields and untagged unions only.
- **Tokens**: Zero new required scheme colour tokens. Every Icon Tile tint, Inset Frame backdrop, and empty-state surface derives from existing `--bg`, `--card`, `--edge`, `--line`, `--fg`, `--mute`, semantic tones (`--g`, `--a`, `--r`, `--c`, `--l`, `--p`), and foreground-safe inks (`--fk-g`, `--fk-a`, `--fk-c`, `--fk-l`, `--fk-p`, `--r`) via `color-mix(in oklab, ...)` and `light-dark(...)`.
- **Axes**: All 4 curated presets (`slate`, `editorial`, `air`, `compact`) are expressed strictly through the existing 12-axis `Style` (`format: 2`) and `Scheme` tokens—no per-preset CSS hacks. Consumer themes keep their own colours and axes automatically on a `blocks` version bump (`q6302`).

## Rules impl follows

### 1. Additive v3 schema (`SCHEMA_VERSION = 3`, zero breaking wire changes)

- **`Figure` (`crates/blocks/src/kind/parts.rs`)**:
  - Add `#[serde(default, skip_serializing_if = "Option::is_none")] pub tile: Option<FigureTile>`.
  - `#[serde(untagged)] pub enum FigureTile { Flag(bool), Tone(Tone) }` — `None` defaults to tinted tile **on** for non-avatar `Figure.icon` (`q6302`); `Some(FigureTile::Flag(false))` opts out to a bare icon; `Some(FigureTile::Flag(true))` forces tile on; `Some(FigureTile::Tone(t))` overrides the tile's tint tone independently of `Figure.state`.
  - Avatars (`Figure.avatar`) and bare status-dot/state-only figures (`icon: None`) never get wrapped in an Icon Tile.
- **`Stat` / `Tile` (`crates/blocks/src/kind/core/stat.rs`)**:
  - Add `#[serde(default, skip_serializing_if = "Option::is_none")] pub figure: Option<Figure>` on `Tile` (and single-value `Stat` if supported) so KPI stat cards render the same Icon Tile contract as `Row`.
- **`Section` (`crates/blocks/src/kind/core/section.rs`)**:
  - Add `#[serde(default, skip_serializing_if = "Option::is_none")] pub frame: Option<SectionFrame>` with `#[serde(rename_all = "kebab-case")] pub enum SectionFrame { Inset }` (omitted / `None` preserves existing flat section behaviour).
- **`EmptyState` (`crates/blocks/src/kind/core/list.rs`, `table.rs`)**:
  - Change `List.empty` and `Table.empty` from `Option<String>` to `Option<EmptyState>` where:
    - `#[serde(untagged)] pub enum EmptyState { Text(String), Rich(RichEmpty) }`
    - `pub struct RichEmpty { pub icon: Option<String>, pub tone: Option<Tone>, pub title: String, pub detail: Option<String>, pub action: Option<Button> }` (or `Action` button spec matching existing `Button` schema; `title` required non-empty).
  - Plain strings (`"empty": "No items."`) serialize and deserialize byte-for-byte identically to v3 before `#1092`.
  - Update `crates/blocks/src/guard/rules/empty_state.rs` (`lint/empty-state`) and `web/src/core/kind/list.ts` (`laneEmpty`) so both `EmptyState::Text` (non-empty trimmed) and `EmptyState::Rich` (non-empty `title`) satisfy the rule cleanly.

### 2. Tinted `Icon Tile` visual spec (default on for non-avatar `Figure.icon`)

- **Gap to close first**: `web/src/theme.ts` and `crates/blocks/src/site/kind/row.rs` currently ignore `Figure.icon` (SwiftUI `Row.swift` and desktop `art.rs` already read it). Render `Figure.icon` across all 4 renderers via the canonical icon set (`theme/icon.rs` / `web/src/icons.ts`).
- **Geometry**:
  - `Row` Icon Tile: `min(var(--ctl), calc(var(--s4) * 2 + var(--s1)))` (36×36 px at default density, scales with `space`), `16px` (`var(--s4)`) icon centered, `align-self: center`.
  - `Stat` Icon Tile: `calc(var(--s4) + var(--s3))` (28×28 px at default density), `16px` icon centered, placed above the stat value inside the tile padding.
  - `EmptyState::Rich` Icon Tile: `var(--hit)` (44×44 px), `20px` (`calc(var(--s4) + var(--s1))`) icon centered.
  - Radius: `var(--r-row, var(--radius))` for `Row` and `Stat` tiles (resolves to `0` on `corners: one` square themes like Terminal, `8px` on `Clean`, `3px` on `Compact`, `12px` on `Air`), and `var(--radius)` for the 44×44 empty-state tile.
- **Tint & contrast**:
  - Untoned (no `Figure.state` and no `tile: Tone`): backdrop `light-dark(color-mix(in oklab, var(--fg) 6%, transparent), color-mix(in oklab, var(--fg) 10%, transparent))`, border `1px solid light-dark(color-mix(in oklab, var(--fg) 9%, transparent), color-mix(in oklab, var(--fg) 14%, transparent))`, glyph `var(--mute)`.
  - Toned (`ok`→`--g`/`--fk-g`, `warn`→`--a`/`--fk-a`, `bad`→`--r`/`--r`, `info`→`--c`/`--fk-c`, `accent`→`--l`/`--fk-l`): backdrop `color-mix(in oklab, var(--tone) 14%, transparent)`, border `1px solid color-mix(in oklab, var(--tone) 22%, transparent)`, glyph `var(--fk-tone)` (or `var(--r)` for `bad`).
  - Respect `Style.fills`: `tint` uses the 14% fill + 22% border; `outline` uses `transparent` fill + `1px solid var(--tone)`; `solid` uses `var(--tone)` fill + contrasting `--bg` glyph.
- **`Stat` value contrast**: When a `Stat` tile carries a `figure` Icon Tile, keep the primary figure (`<b>`) in `var(--fg)` so the tile carries semantic colour without hurting numeric legibility. Also update `.st:is(.warn,.needs) b` in `web/src/css/kind/stat.css` from `var(--a)` to `var(--fk-a)` so toned stats pass 4.5:1 `render/contrast` on the default theme.

### 3. Opt-in Inset `Frame` (`Section.frame = "inset"`)

- **Outer container**:
  - Backdrop: `light-dark(color-mix(in oklab, var(--fg) 3.2%, var(--bg)), color-mix(in oklab, var(--card) 58%, var(--bg)))`.
  - Hairline border: `1px solid var(--edge)`.
  - Outer radius (nested-concentric): `min(calc(var(--radius) * 1.333), calc(var(--radius) + var(--s1)))` (stays `0` when `--radius: 0`, `8px` at `6px`, `16px` at `12px`, `22px` at `18px`).
  - Padding: `var(--s3) var(--s4) var(--s4)` desktop, `var(--s3)` at `<600px`. Section header sits flush inside the inset frame with `margin: 0 0 var(--s2)`.
- **Inner blocks**:
  - `List` inside an inset `Section` renders as a grouped inner surface (`background: light-dark(var(--bg), var(--card))`, `border: 1px solid var(--line)`, `border-radius: var(--radius)`) with single `1px solid var(--line)` hairline row dividers (no double outer borders on `frames: line` themes).
  - `Card` and `Table` inside an inset `Section` sit on `light-dark(var(--bg), var(--card))` with `1px solid var(--edge)` / `var(--line)` and `border-radius: var(--radius)`.
  - If Open Question 1 is approved, update `crates/blocks/src/guard/rules/nesting.rs` so `card` directly inside `section` with `frame: Some(SectionFrame::Inset)` does not trigger `lint/nesting`.

### 4. Empty states (upgraded default plain string + structured `EmptyState::Rich`)

- **Upgraded plain-string framing (`q6302`, automatic on bump)**:
  - Centered column (`display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: var(--s2)`), `min-height: calc(var(--hit) * 2.4)`, padding `calc(var(--s4) * 2) var(--s4)`, surface `light-dark(color-mix(in oklab, var(--fg) 2.5%, var(--bg)), color-mix(in oklab, var(--card) 50%, var(--bg)))`, hairline `1px solid var(--line)`, `border-radius: var(--radius)`, copy in `var(--mute)`.
  - On `Table` with 0 source rows (`rows.is_empty()`), keep column headers visible on desktop above the empty region (and suppress empty toolbar chrome when no filters/actions are shown) while rendering the full-width empty surface cleanly inside the table body.
- **Structured `EmptyState::Rich`**:
  - Same outer empty surface, stacking vertically: optional 44×44 Icon Tile (`icon`, tinted by `tone` or neutral), semibold `title` in `var(--fg)`, optional muted `detail` constrained to `max-width: 42ch`, and optional CTA `action` button (`style` defaults to `primary`, supports `plain`/`ghost`, minimum 44px touch target on mobile).

### 5. Expanded curated style presets (`site/looks.json`, `site/src/looks.rs`, `themes/`)

- Add 4 curated looks alongside `default`, `paper`, `terminal`, `playful`, `clean` (exact tokens and `Style` JSON in `presets.json`):
  1. **`slate`** (`Slate`) — high-density ops: `inter`, `space: 0.65`, `radius: 0.5`, `motion: 0.75`, `easing: standard`, `surface: solid`, `fills: tint`, `sections: quiet`, `buttons: filled`, `current: fill`, `frames: line`, `corners: nested`, `sizes: readable`.
  2. **`editorial`** (`Editorial`) — warm editorial: `serif`, `space: 1.5`, `radius: 0.5`, `motion: 1.25`, `easing: calm`, `surface: solid`, `fills: tint`, `sections: quiet`, `buttons: filled`, `current: bar`, `frames: line`, `corners: one`, `sizes: readable`.
  3. **`air`** (`Air`) — soft air & pill: `inter`, `space: 1.15`, `radius: 1.5`, `motion: 1.15`, `easing: spring`, `surface: glass`, `fills: tint`, `sections: quiet`, `buttons: pill`, `current: fill`, `frames: fill`, `corners: nested`, `sizes: readable`.
  4. **`compact`** (`Compact`) — compact engineering console (named `compact` so `web/test/shell.test.ts`'s legacy `console` → `terminal` alias remains intact): `mono`, `space: 0.6`, `radius: 0.25`, `motion: 0.5`, `easing: standard`, `surface: solid`, `fills: tint`, `sections: title`, `labels: { header: { case: "upper" } }`, `buttons: plain`, `page: dots`, `current: bar`, `frames: line`, `corners: one`, `sizes: fit`.
- **Theme gate verified**: All 8 schemes (4 presets × light & dark) in `presets.json` passed both `theme::gate` (`web/src/core/gate.ts`) and `theme::gate_series` with **0 misses**.
- **Axis fix discovered during design**: `crates/blocks/src/theme/axis/type_.rs` emits `&[]` for `TypeDesign::Mono`, relying on `site/site.css` line 2. Emit `Rule::page("font-family:var(--font-code,ui-monospace,SFMono-Regular,Menlo,monospace)")` for `TypeDesign::Mono` so standalone Web/shot apps render `compact` (and `terminal`) in monospace without `site.css`.
- Wire all 4 into `site/looks.json`, `site/src/looks.rs` (`NAMES`), `site/src/styles.rs` (`styles.html` switcher & cards), and `themes/{slate,editorial,air,compact}/theme.json`.

### 6. Renderer parity (all 4 renderers)

- **Web (DOM + React)**: Implement shared Icon Tile helper (`Figure.icon` + `Figure.tile`), `Stat` tile figure, `Section` `.inset` frame class, upgraded `.empty` + `.empty-rich` DOM & React components, and zero raw hex colours in CSS (`css/raw-colour` clean).
- **`site` HTML**: Mirror Icon Tile SVG + class, `Section` inset wrapper, and plain/rich empty-state markup in `crates/blocks/src/site/kind/{row,stat,section,list,table}.rs`.
- **SwiftUI (`BlocksUI`)**: Wrap non-avatar `Figure.icon` in rounded-square tinted tile (`RoundedRectangle(cornerRadius:)` from `corners` axis, 14% tint fill + 22% stroke), add `Section.frame == .inset` container, and render upgraded plain + rich `EmptyState` views in `List` and `Table`.
- **Desktop egui (`blocks-desktop`)**: Draw rounded-square tinted Icon Tile behind non-avatar `Figure.icon` in `Row`, `Stat`, and rich empty states; draw inset `Frame` backdrop + hairline stroke around `Section` children; draw centered plain and rich empty states. Route all rendered strings through `bidi` and `words`.
- **Verification**: Add fixtures covering Icon Tiles (toned, neutral, opt-out, avatar), Inset Frame, plain + rich empty states, and all 4 presets; verify `blocks check --all --render` passes at 390 px and 1440 px across light and dark modes.

## Stand-ins

Every stand-in is visibly marked in the renders with a `⚠ STAND-IN` footnote. All items below are implemented directly by `#1092` (no separate Blocks issues needed):

- **Tinted Icon Tiles on `Row` and `Stat`** (`ops-dashboard-*.png`, `preset-*-*.png`): previewed in `proposal.css` using CSS masks over existing `Row.figure` / `Stat` DOM because `Figure.icon` is not yet drawn in `web/src/theme.ts` and `Figure.tile` / `Stat.figure` are added by `#1092`.
- **Inset `Frame` on `Section`** (`ops-dashboard-*.png`, `empty-states-*.png`, `preset-*-*.png`): previewed in `proposal.css` targeting section IDs because `Section.frame: "inset"` is added by `#1092`.
- **Upgraded plain-string & structured `EmptyState::Rich`** (`empty-states-*.png`, `preset-*-*.png`): previewed in `proposal.css` over existing `List.empty` / `Table.empty` plus adjacent `Text` and `Button` blocks because `EmptyState::Rich` and the new `.empty` surface framing are added by `#1092`.
- **`TypeDesign::Mono` root font rule** (`preset-compact-*.png`): previewed via `:where(:root)` monospace fallback in `proposal.css` until `crates/blocks/src/theme/axis/type_.rs` emits it natively.

## blocks check

Command (run from `docs/design/craft-upgrades` with a temporary `.blocks/guard.json` per `.drover/design.md`, removed before commit):

```sh
blocks check --all --render
```

Result:

```text
3 screens checked: 0 new errors, 0 known, 0 ignored, 1 warnings. PASS
```

(The single warning is `guard/handlers-unlisted` because this design folder has no host handler registry.)

## Files

- `screens/ops-dashboard.json` — KPI `Stat` Icon Tiles, inset `Frame` service list (all tones + neutral + opt-out + avatar), inset `Frame` nested card lanes, and plain unframed section.
- `screens/empty-states.json` — upgraded plain-string `List.empty`, structured `EmptyState::Rich` on `List`, and structured `EmptyState::Rich` on `Table` inside an inset `Frame`.
- `screens/presets-showcase.json` — compact 12-axis showcase rendered in all 4 new curated presets.
- `presets.json` — machine-readable `schemes` + `style` definitions for `slate`, `editorial`, `air`, and `compact` (all 8 schemes verified against `theme::gate` and `theme::gate_series`).
- `clean.css`, `preset-{slate,editorial,air,compact}.css` — generated natively from `web/src/core/look.ts` `css()`.
- `proposal.css` — token-only preview CSS implementing `#1092`'s proposed visual rules over the base renderer.
- `render.sh` — reproduces `clean.css`, all 4 `preset-*.css` files, and all 24 PNG renders at `1440x900` and `390x844` in `light` and `dark` modes via `web/shot/cli.ts`.

## Renders

`1092-craft-upgrades/` at 62dbaa2
