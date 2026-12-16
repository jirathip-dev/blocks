---
description: 10-verb craft steering vocabulary, 8-item Cognitive Load rubric, and Surface Mode to theme preset mapping
---

# Steering Vocabulary & Surface Modes

Use these 10 craft verbs during design and implementation iteration to steer any Blocks screen without ambiguous feedback. Each verb maps directly to Blocks primitives, the 12 theme axes (`rules/components.md`), and `style.json` tokens (`space`, `radius`, `motion`, `easing`).

---

## 10-Verb Steering Vocabulary

| Verb | Intent | Concrete Blocks actions |
|---|---|---|
| `distill` | Strip clutter, collapse redundant boxes, tighten copy | Replace stacked `card` box soup with one hairlined `list` or `table`; fold secondary bands (`section.fold`); cut redundant titles and prose walls (`lint/text-wall`, `lint/title-long`); enforce ≤ 4 primary groups per viewport. |
| `bolder` | Raise contrast, focal stat/CTA hierarchy, typographic weight | Lead with a clear focal anchor (`stat` KPI strip, `hero`, or primary `table`); raise hierarchy via `sections: title`, `buttons: filled`, `fills: solid`, `current: bar`, and semantic `tone` accents while keeping at most one `style: "primary"` CTA per container (`lint/primary-twice`). |
| `quieter` | Reduce chrome, replace borders with hairlines/whitespace, calm tones | Switch surfaces toward `frames: fill`, `surface: solid`, `fills: tint`, `sections: quiet`, and `page: plain`; drop decorative `badges` and extra dividers; mute secondary metadata into `row.subtitle` and `row.meta`. |
| `layout` | Rebalance grid rhythm, spatial grouping, responsive phone reflow | Set `screen.width` intentionally (`narrow`, `medium`, `wide`); group with `section` (`columns`, `side` + `drawer` on phones) or `layout.json` splits; configure `table.phone: "grid"` or column `phone` roles (`title`/`meta`) so `390×844` reflows cleanly without horizontal overflow. |
| `polish` | Tighten alignment, tabular figures, icon tiles, micro-spacing, empty states | Enable `figures: tabular` and typed `table` columns (`number`/`money`/`date`); align sibling `row.figure` icon tiles (all-or-none) and sidebar icons (`nav/missing-icon`); use `corners: nested`; remove duplicate modal dismiss buttons (`lint/label-twice`); write actionable `empty` copy. |
| `harden` | Stress-test states, narrow widths, long/Thai labels, and dark mode | Verify all 4 states (`empty`, `loading`, `error`, `long` via `blocks check --states` / `guard/state-fixtures`), `390×844` phone width, Thai / CJK / long labels (`render/clipped-text`, `render/overflow`, `render/truncated`), and light + dark contrast (`render/contrast`). |
| `critique` | Run the 8-item Cognitive Load & Working Memory audit | Score the screen against all 8 rubric items below (≤ 4 primary groups per viewport, scannability, Purpose Gate, zero placebo controls) before opening or approving a PR. |
| `adapt` | Verify cross-platform parity across Web DOM/React, SwiftUI, and desktop | Keep layout and visuals in pure Blocks JSON + pinned theme tokens so Web DOM, React, SwiftUI (`BlocksUI`), desktop (`blocks-desktop`), phone (`390×844`), and desktop (`1440×900`) render identically with zero CSS-only hacks (`css/no-restyle`). |
| `clarify` | Rewrite generic/AI-slop copy into direct operational language | Replace vague filler ("Manage your workflow seamlessly", placeholders, `lint/placeholder`) with terse operational wording naming the concrete object, current state, and exact verb (`Retry build`, `No invoices match`). |
| `animate` | Add restrained, purposeful transitions respecting reduced motion | Tune `motion` (`0`–`4`, `--motion`) and `easing` (`standard`, `calm`, `bouncy`, `spring`) in the theme and use native stateful transitions (`message.arriving`, `row.bar`, `tool` `state: "running"`). Always honour `prefers-reduced-motion` (degrade cleanly to `motion: 0`) and never animate static chrome. |

---

## Cognitive Load & Working Memory Rubric (8 items)

Run this audit whenever invoking `critique` or completing `rules/delivery-gate.md`:

1. **≤ 4 primary visual groups per viewport** — keep at most 4 top-level `section`, `stat`, `table`, or `card` bands visible at `1440×900`; push secondary detail into `section.fold`, a trailing `modal` (`variant: "side"`), or a child route.
2. **Single focal anchor** — establish one unmistakable primary focus (`stat` strip, primary `list`/`table`, or `hero`) and at most one `style: "primary"` CTA per container (`lint/primary-twice`).
3. **5-second scannability** — maintain a three-tier typographic hierarchy (`screen.title` ≤ 40 chars → `section.header` → `row` `key`/`title`/`subtitle`/`value`) with zero prose dumps (`lint/text-wall`).
4. **Purpose Gate passed** — every `card`, `badge`, `stat` tile, and `button` answers an active user question or decision (`rules/design-read.md`); cut anything whose removal breaks nothing.
5. **Zero placebo controls** — every interactive `button`, `toggle`, `picker`, `search`, `row.tap`, and `stat.pick` executes a real handler listed in `.blocks/guard.json` `handlers` (`lint/dead-control`); disabled controls explain why via `button.hint`.
6. **Progressive disclosure over flat sprawl** — keep sidebar `nav` groups ≤ 12 links (`nav/group-too-long`), `choice` chips ≤ 10 (`chips/too-many`), and `screen.actions` / `row.buttons` ≤ 3 (`lint/actions-many`, `lint/buttons-many`); move overflow into `menu`, searchable `picker`, or `fold`.
7. **Consistent spatial & numeric grammar** — align sibling rows on one vertical axis (consistent `row.figure`), format numbers with `figures: tabular` and typed `table` columns, and use hairlined `list`/`table` instead of nested `card` box soup (`lint/nesting`).
8. **Clear async & failure states** — every collection and workflow defines explicit `empty`, `loading`, `error`, and `long` states (`guard/state-fixtures`, `lint/empty-state`) in direct operational copy.

---

## Surface Modes & Theme Presets

Pick one Surface Mode in your 1-line Design Read (`rules/design-read.md`) and pair it with the matching Blocks theme preset:

| Surface Mode | Primary job | Recommended presets | Default dials (`E / R / M`) | Key theme axes & defaults |
|---|---|---|---|---|
| **Operate** | Daily operational queues, ops dashboards, data tables, agent consoles | `Clean`, `Compact`, `Slate`, `Terminal` | `ENERGY=2 RHYTHM=1 MOTION=1` | `figures: tabular`, `sizes: readable`, `frames: fill` (or `line` for `Terminal`), `sections: quiet`/`title`, `type: inter` or `mono`, `space: 0.5–0.75`. |
| **Read** | Long-form specs, review threads, settings, documents, audit logs | `Editorial`, `Air`, `Clean` | `ENERGY=1 RHYTHM=3 MOTION=1` | `type: serif` or `default`, `page: plain`, `surface: solid`, `sections: quiet`, `fills: tint`, `screen.width: "narrow"` or `"medium"`, `space: 1.25–2.0`. |
| **Persuade** | Onboarding, landing views, approvals, release proposals | `Air`, `Editorial`, `Clean` | `ENERGY=3 RHYTHM=2 MOTION=2` | Focal `hero` or `card`, `buttons: filled` or `pill`, `fills: tint` or `solid`, `corners: nested`, `surface: glass` or `solid`. |
| **Experience** | Interactive canvases, timelines, kanban boards, rich ambient tools | `Slate`, `Air`, `Terminal` | `ENERGY=2 RHYTHM=2 MOTION=3` | `surface: glass` or `solid`, `current: fill` or `bar`, `motion: 1.25–1.75` with `easing: spring`/`bouncy` (honouring `prefers-reduced-motion`). |

Preset shorthand:
- **`Clean`**: balanced crisp operational UI (`type: inter`, `figures: tabular`, `frames: fill`, `corners: nested`, `surface: glass`, `sections: quiet`).
- **`Slate`**: dark-first technical workspace with crisp surface steps (`--bg` / `--card` / `--edge`) and restrained cool accents.
- **`Editorial`**: reading-first serif layout (`type: serif`, `space: 1.5–2`, `surface: solid`, `buttons: plain`, `sections: quiet`).
- **`Air`**: generous breathing room, soft tinted surfaces, and calm hierarchy (`space: 1.25–1.5`, `frames: fill`, `fills: tint`, `corners: nested`).
- **`Compact`**: high-density tables and queues (`space: 0.5–0.75`, `sizes: readable`, `figures: tabular`, `frames: fill`).
- **`Terminal`**: utilitarian monospace operator console (`type: mono`, `space: 0.5`, `radius: 0`, `motion: 0`, `page: dots`, `frames: line`, `fills: outline`, `marks: text`).
