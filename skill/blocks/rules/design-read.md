---
description: 1-line 3-dial Design Read (ENERGY/RHYTHM/MOTION), Purpose Gate, and Placebo Control check
---

# 3-Dial Design Read & Purpose Gate

Every new screen or redesign **must** open with a 1-line **Design Read** before authoring Blocks JSON or layout changes. Setting the Surface Mode and 3 liveliness dials upfront prevents generic default screens and gives reviewers an explicit calibration target.

---

## 1. The 1-Line Design Read

Write one line at the top of the screen spec, PR description, or `docs/design/<feature>/README.md`:

```text
Design Read: Mode=<Operate|Read|Persuade|Experience> (<Preset>) | ENERGY=<1-3> RHYTHM=<1-3> MOTION=<1-3> — <focal hierarchy & user job>
```

Examples:
- `Design Read: Mode=Operate (Clean) | ENERGY=2 RHYTHM=1 MOTION=1 — KPI stat strip + hairlined queue, single Approve CTA.`
- `Design Read: Mode=Read (Editorial) | ENERGY=1 RHYTHM=3 MOTION=1 — narrow single-column spec with folded diff appendix.`
- `Design Read: Mode=Persuade (Air) | ENERGY=3 RHYTHM=2 MOTION=2 — onboarding hero with one primary Connect action and 3-step guide.`
- `Design Read: Mode=Experience (Slate) | ENERGY=2 RHYTHM=2 MOTION=3 — interactive release timeline with spring detail drawer.`

### The 3 Liveliness Dials (`1`–`3`)

| Dial | `1` (Restrained) | `2` (Balanced) | `3` (Expressive) | Blocks theme axes & fields |
|---|---|---|---|---|
| **ENERGY** *(contrast & accent intensity)* | Quiet neutral surfaces, hairline dividers, muted tones; accents reserved for errors/selection (`fills: tint`, `buttons: plain`, `sections: quiet`). | Clear primary anchor and one `style: "primary"` CTA; semantic tones (`ok`/`warn`/`bad`/`info`) carry status (`buttons: filled`, `current: bar`/`fill`). | High-contrast focal `hero`/`stat`/`card`, bold display headers, stronger tone fills (`fills: solid`, `sections: title`, `buttons: filled`/`pill`). | `fills`, `buttons`, `surface`, `sections`, `current`, `tone` |
| **RHYTHM** *(spacing density & cadence)* | Compact high-density ops layout: tight row cadence (`space: 0.5–0.75`, `sizes: readable`, `width: "wide"`), maximum data per viewport. | Balanced everyday cadence (`space: 1.0`, `frames: fill`/`line`, `width: "medium"` or default) with clear band separation. | Airy reading or onboarding cadence (`space: 1.25–2.0`, `width: "narrow"`, generous whitespace, ≤ 3 bands per viewport). | `space`, `sizes`, `frames`, `corners`, `screen.width` |
| **MOTION** *(transition expressiveness)* | Instant or near-zero transitions (`motion: 0–0.5`, `easing: standard`); best for dense consoles, terminals, and rapid triage. | Crisp functional feedback on drawers, folds, and streaming (`motion: 1.0`, `easing: standard` or `calm`). | Expressive tactile transitions on boards, timelines, and drawers (`motion: 1.25–1.75`, `easing: spring` or `bouncy`), always degrading to `motion: 0` under `prefers-reduced-motion`. | `motion`, `easing`, `message.arriving`, `tool.state`, `row.bar` |

Map your chosen **Surface Mode** (`Operate`, `Read`, `Persuade`, `Experience`) to a theme preset (`Clean`, `Slate`, `Editorial`, `Air`, `Compact`, `Terminal`) using `rules/steering.md`.

---

## 2. Purpose Gate

Before keeping any `card`, `badge`, `stat` tile, `section`, or `button` in a screen JSON, run all three checks:

1. **Decision check**: What specific user question does this block answer, or what concrete action does it trigger right now?
2. **Collapse check**: Can this information live cleanly as a `row.subtitle`, `row.meta`, `row.value`, or `table` column without adding another `card` or `section`?
3. **Deletion check**: If you delete this block or badge, what user task actually breaks?

If nothing breaks, **delete it**. Keep every viewport at **≤ 4 primary visual groups** (see the 8-item Cognitive Load rubric in `rules/steering.md`).

---

## 3. Placebo Control Check

Every interactive element and metric must do real work. Reject any screen containing placebo controls before requesting review:

- **No dead filters or inert toggles**: every `search` (`filters` or `action`), `picker`, `toggle`, `choice`, and `stat.pick` must mutate real visible state or dispatch a handled action.
- **No unwired actions**: every `button`, `row.tap`, `card.tap`, `nav` link, `swipe`, and `menu` entry must point to a real route or an action listed in `.blocks/guard.json` `handlers` (`lint/dead-control`).
- **No silent disabled controls**: any disabled `button` (`enabled: false` or expression) must carry a concise `hint` explaining why it is unavailable and what unlocks it.
- **No decorative metrics**: never add placeholder KPI tiles, hardcoded counters, or unactionable status badges just to fill horizontal space (`lint/placeholder`).
