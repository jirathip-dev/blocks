---
description: visual craft bar covering typographic hierarchy, hairlined lists, elevation, tabular numbers, icon tiles, density, and required screen states
---

# Visual Craft & Quality Bar

Every Blocks screen is judged against two bars: zero `blocks check --render` findings and visual craft at both `1440x900` (desktop) and `390x844` (phone), in both light and dark modes.

## 1. Typographic hierarchy

- One clear title per screen (`screen.title`, <= 40 characters) — never repeat the page title inside a `hero` or `text` heading right underneath it.
- Use `section.header` to group related blocks into scannable bands; let the theme's `sections` axis (`title` vs `quiet`) control weight and scale.
- Inside a `row`, respect the three-tier hierarchy: `key` + `title` (primary), `subtitle` (secondary status or context), `meta` (at most two quiet lines), and trailing `value` (metric, timestamp, or badge).
- Keep `text` concise (`lint/text-wall` flags long prose dumps); split multi-topic explanations into structured rows, lists, or folded sections.

## 2. Grouped hairlined lists vs box soup

- Default to a single `list` of `row` items inside a `section`, separated by hairlines (`frames: fill` in the theme), rather than wrapping every item in its own bordered `card`.
- Reserve `card` for high-signal, self-contained units: approval asks, run proposals, error callouts (`tone: "bad"`), or composite blocks with their own embedded `blocks` and footer `buttons`.
- Never stack more than 3–4 standalone `card`s in a vertical list where a `list` of `row`s or a `table` would scan faster.

## 3. Surface elevation & contrast

- Rely on the theme's three surface steps — page backdrop (`--bg`), card/panel surface (`--card`), and active/selected fill (`--edge`) — plus the `surface` (`glass` / `solid` / `dashed`) and `frames` (`line` / `fill`) axes.
- Never write raw hex, `rgb()`, or `hsl()` colours in app CSS (`css/raw-colour`); semantic tones (`ok`, `warn`, `bad`, `info`, `mute`, `accent`, `working`, `needs`, `done`, `fail`, `idle`) adapt across light and dark modes and satisfy WCAG contrast (`render/contrast`).
- Verify every screen in **both** light and dark schemes so elevated surfaces, hairline dividers, and muted metadata remain distinct in both modes.

## 4. Tabular numbers

- Enable `figures: tabular` on the pinned theme whenever screens show KPIs, currency, counts, or metrics — it applies `font-variant-numeric: tabular-nums` to `stat`, `table`, `lines`, and `chart`.
- Use typed `table` columns (`number`, `money`, `date`) and `stat` (`value` + `unit`) instead of formatting numbers into `text` strings, so alignment, locale formatting, and sorting stay consistent across web, React, SwiftUI, and desktop.

## 5. Icon-tile usage

- Every sidebar `nav` link (`brand`, `groups[].links`, `footer`) must carry a built-in Blocks `icon` name or `image` (`nav/missing-icon`) so collapsed desktop rails and phone bottom tabs never degrade to single-letter initials.
- Use `row.figure` (icon, avatar, or status dot) consistently across sibling rows in a `list` — either every row in the group has a leading figure or none does, so titles align on one vertical axis.
- Use `list` with `across: true` for horizontal avatar/icon-tile strips (e.g., active teammates or quick launchers).

## 6. Density discipline

- Pick `sizes: readable` in the theme for dense desktop ergonomics paired with 44 px minimum tap targets on phones (`render/tap-target`).
- Set `screen.width` intentionally:
  - `narrow` for settings, forms, and single-column reading screens.
  - `medium` for master-detail content and threads.
  - `wide` (or default) for multi-column dashboards, boards, and wide data tables.
- Cap actions per container: at most 3 `screen.actions`, at most 3 `row.buttons`, and at most one `button` with `style: "primary"` per container (`lint/primary-twice`, `lint/actions-many`, `lint/buttons-many`).
- Keep sidebar `nav` groups to <= 12 stable routes (`nav/group-too-long`) and `choice` chip groups to <= 10 options (`chips/too-many`).
- Keep peer top-level `section` and `card` containers aligned on consistent left and right gutters within <= 2 px (`render/sibling-alignment`).
- Keep sticky or fixed top headers/navigation bars on narrow mobile viewports (`390 px`) at or below 18% of viewport height (`render/sticky-budget`).

## 7. Required screen states (`guard/state-fixtures`)

Every designed or implemented screen must handle all four states cleanly (`blocks check --states` or `"states": true` in `.blocks/guard.json` verifies `<screen>-empty.json`, `<screen>-loading.json`, `<screen>-error.json`, and `<screen>-long.json`, unless waived in `.blocks/baseline/<screen>.json` with a non-empty `reason`):

| State | Requirement | Blocks primitives to use |
|---|---|---|
| `empty` | Never render an unexplained blank list, section, or message (`lint/empty-state`). Say what belongs here and offer the next action. | `list.empty`, `table.empty`, or a `text` / `hero` block paired with a primary `button` |
| `loading` | Show active progress inline where data will appear without freezing dismissible chrome. | `message.activity`, `tool` (`state: "running"`), `composer.working`, `modal.busy`, `row.bar` |
| `error` | Surface failures with clear cause and a recovery action; never leave silent dead ends. | `card` (`tone: "bad"`), `toast` (`tone: "bad"`), field-level `error` strings, retry `button` |
| `long` | Survive long titles, unbroken code lines, dense metadata, and 50+ rows at both `390x844` and `1440x900` with zero clipping, overlap, code bleed, or sideways overflow (`render/clipped-text`, `render/code-overflow`, `render/overflow`, `render/overlap`, `render/truncated`). | Concise `title`/`label`, horizontally scrolling `.pcode > pre`, `table.phone: "grid"` or column `phone` roles, `section.drawer` for side panels, pagination (`table.more`) |
