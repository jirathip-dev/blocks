---
description: ready-to-adopt Blocks-native `design.md` workflow template for design lanes
---

# Design Workflow Template (`design.md`)

Copy this file into your repository's design lane workflow config (`design.md`) in any Blocks consumer repository to run Blocks-native design lanes.

---

# Design Lane Rules (Blocks-Native)

## Core rule: real Blocks JSON, never static HTML mockups

Design lanes author **real Blocks `Screen` JSON** (and `layout.json` when navigation or split shell geometry changes), rendered through the repo's real pinned theme and checked by `blocks check --render`.

- **Never** create standalone `.html` / `.css` mockups or screenshot fake markup.
- Approved Blocks JSON fixtures become the **literal contract** the `impl` lane builds against.
- Follow the composition, craft, anti-pattern, steering, and gate guides in `skill/blocks/rules/`:
  - `skill/blocks/rules/compose.md`
  - `skill/blocks/rules/dense-screens.md`
  - `skill/blocks/rules/quality.md`
  - `skill/blocks/rules/anti-patterns.md`
  - `skill/blocks/rules/components.md`
  - `skill/blocks/rules/steering.md`
  - `skill/blocks/rules/design-read.md`
  - `skill/blocks/rules/delivery-gate.md`

## 1. Open with a 1-line Design Read (3 dials + Surface Mode)

Before writing any screen JSON, record a 1-line **Design Read** (`skill/blocks/rules/design-read.md`) setting the Surface Mode (`Operate` | `Read` | `Persuade` | `Experience`), theme preset (`Clean` | `Slate` | `Editorial` | `Air` | `Compact` | `Terminal`), and the 3 liveliness dials (`1`–`3`):

```text
Design Read: Mode=Operate (Clean) | ENERGY=2 RHYTHM=1 MOTION=1 — <focal hierarchy & user job>
```

Apply the **Purpose Gate** (delete any card, badge, stat, or control whose removal breaks nothing) and **Placebo Control Check** (no dead filters, inert toggles, unwired actions, or decorative metrics) before authoring fixtures.

## 2. Author real fixtures

1. Place screen fixtures under the repo's configured `screens` directory in `.blocks/guard.json` (for example `fixtures/screens/<feature>/<screen>.json`).
2. When introducing or changing app navigation, tabs, or split panes, update `layout.json` alongside the screen fixtures.
3. Cover the required states for every designed screen:
   - **default** (representative realistic data, never lorem ipsum or `TODO` placeholders),
   - **empty** (explicit `empty` copy + primary next action),
   - **loading** (`activity`, `tool` `state: "running"`, `working`, or `busy`),
   - **error** (`tone: "bad"` callout or field error + recovery action),
   - **long** (long titles, Thai/CJK or dense metadata, and many rows to stress wrapping and scroll).
4. Ensure every action name used in fixtures is listed in `.blocks/guard.json` `handlers` (or document new handlers for `impl`).
5. Iterate with the 10-verb steering vocabulary (`distill`, `bolder`, `quieter`, `layout`, `polish`, `harden`, `critique`, `adapt`, `clarify`, `animate`) in `skill/blocks/rules/steering.md`.

### Optional: fast edit feedback with `blocks check --hook` (`PostToolUse`)

Add a `PostToolUse` hook in `.claude/settings.json` so every edit to `.json` / `.css` / `.html` gets immediate static guard nudges:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit",
        "hooks": [
          {
            "type": "command",
            "command": "blocks check --hook"
          }
        ]
      }
    ]
  }
}
```

## 3. Validate with the guard (0 findings required)

Run the full static + rendered probe check under the repo's pinned theme before taking screenshots or requesting owner approval:

```sh
blocks check --render
```

Requirements before proceeding:
- Exit code **0** (`0 new errors`).
- **0 render findings** (`render/contrast`, `render/tap-target`, `render/overflow`, `render/overlap`, `render/clipped-text`, `render/truncated`).
- **0 nav/shell/chips findings** (`nav/missing-icon`, `nav/group-too-long`, `chips/too-many`, `shell/side-chrome`).
- **0 CSS contract findings** (`css/no-restyle`, `css/private-selector`, `css/raw-colour`).
- Never suppress a design defect with inline waivers (`guard/no-inline-waiver`), `.blocks/ignore/`, or unreasoned `.blocks/baseline/` entries.

## 4. Render desktop & phone screenshots (light + dark)

Render every new or changed fixture at desktop (`1440x900`) and phone (`390x844`) under the repo's pinned theme:

```sh
blocks check --shot <fixture-name>
```

Inspect all generated screenshots under:
- `shots/1440/<fixture-name>/<fixture-name>.png` (desktop `1440x900`)
- `shots/390/<fixture-name>/<fixture-name>.png` (phone `390x844`)

Verify **both light and dark modes** under the pinned theme before submitting (when your harness supports a dark-mode pass, capture and review both light and dark renders for each viewport).

## 5. Cognitive Load check & Mandatory Delivery Gate

Run the 8-item `critique` audit (`skill/blocks/rules/steering.md`) and include the **Mandatory Delivery Gate** (`skill/blocks/rules/delivery-gate.md`) PASS/FAIL checklist before requesting review:

- [ ] **Design Read**: 1-line `Mode` + preset + `ENERGY`/`RHYTHM`/`MOTION` (`1`–`3`) recorded at top of spec.
- [ ] **`blocks check --render`**: PASS (exit 0, 0 findings).
- [ ] **Viewports & modes**: PASS (`1440x900` + `390x844`, light + dark visually verified).
- [ ] **Required states**: PASS (`empty`, `loading`, `error`, `long` verified via `blocks check --states`).
- [ ] **Anti-slop clean**: PASS (zero nested cards or `card` box soup, zero pill soup, zero AI boilerplate copy, zero custom CSS restyling, no duplicate modal `×` + `Close`, ≤ 3 actions per bar/row with at most 1 primary CTA).
- [ ] **Cognitive Load & craft**: PASS (≤ 4 primary visual groups per viewport, Purpose Gate passed, zero Placebo Controls, clear typographic hierarchy, `figures: tabular`, consistent icon tiles).
- [ ] **Platform parity**: PASS (pure Blocks JSON + pinned theme tokens across Web DOM/React, SwiftUI, and desktop).

## 6. Approval & handoff to `impl`

1. Write `docs/design/<feature>/README.md` opening with the 1-line Design Read, followed by the user flow, screen inventory, fixture paths, new actions/handlers, Delivery Gate sign-off block, and open owner decisions (renders stay on the design branch; only `README.md` lands on the integration branch).
2. Present the `1440x900` and `390x844` light + dark renders and the `blocks check --render` result to the owner for approval.
3. Once approved, the `impl` lane treats the approved Blocks `Screen` JSON + `layout.json` fixtures as the literal contract and wires real application state, handlers, and tests to produce matching screens.
