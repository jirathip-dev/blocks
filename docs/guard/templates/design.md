# Design Workflow Template (`design.md`)

Copy this file into your repository's design lane workflow config (`design.md`) in any Blocks consumer repository to run Blocks-native design lanes.

---

# Design Lane Rules (Blocks-Native)

## Core rule: real Blocks JSON, never static HTML mockups

Design lanes author **real Blocks `Screen` JSON** (and `layout.json` when navigation or split shell geometry changes), rendered through the repo's real pinned theme and checked by `blocks check --render`.

- **Never** create standalone `.html` / `.css` mockups or screenshot fake markup.
- Approved Blocks JSON fixtures become the **literal contract** the `impl` lane builds against.
- Follow the composition, craft, anti-pattern, and selection guides in `skill/blocks/rules/`:
  - `skill/blocks/rules/compose.md`
  - `skill/blocks/rules/quality.md`
  - `skill/blocks/rules/anti-patterns.md`
  - `skill/blocks/rules/components.md`

## 1. Author real fixtures

1. Place screen fixtures under the repo's configured `screens` directory in `.blocks/guard.json` (for example `fixtures/screens/<feature>/<screen>.json`).
2. When introducing or changing app navigation, tabs, or split panes, update `layout.json` alongside the screen fixtures.
3. Cover the required states for every designed screen:
   - **default** (representative realistic data, never lorem ipsum or `TODO` placeholders),
   - **empty** (explicit `empty` copy + primary next action),
   - **loading** (`activity`, `tool` `state: "running"`, `working`, or `busy`),
   - **error** (`tone: "bad"` callout or field error + recovery action),
   - **long** (long titles, dense metadata, and many rows to stress wrapping and scroll).
4. Ensure every action name used in fixtures is listed in `.blocks/guard.json` `handlers` (or document new handlers for `impl`).

## 2. Validate with the guard (0 findings required)

Run the full static + rendered probe check under the repo's pinned theme before taking screenshots or requesting owner approval:

```sh
blocks check --render
```

Requirements before proceeding:
- Exit code **0** (`0 new errors`).
- **0 render findings** (`render/contrast`, `render/tap-target`, `render/overflow`, `render/overlap`, `render/clipped-text`, `render/truncated`).
- **0 nav/shell/chips findings** (`nav/missing-icon`, `nav/group-too-long`, `chips/too-many`, `shell/side-chrome`).
- **0 CSS contract findings** (`css/private-selector`, `css/raw-colour`).
- Never suppress a design defect with `.blocks/ignore/` or grow `.blocks/baseline/`.

## 3. Render desktop & phone screenshots (light + dark)

Render every new or changed fixture at desktop (`1440x900`) and phone (`390x844`) under the repo's pinned theme:

```sh
blocks check --shot <fixture-name>
```

Inspect all generated screenshots under:
- `shots/1440/<fixture-name>/<fixture-name>.png` (desktop `1440x900`)
- `shots/390/<fixture-name>/<fixture-name>.png` (phone `390x844`)

Verify **both light and dark modes** under the pinned theme before submitting (when your harness supports a dark-mode pass, capture and review both light and dark renders for each viewport).

## 4. Visual craft self-review

Before submitting to the owner, confirm every rendered screenshot passes:
- [ ] Clear typographic hierarchy (`screen.title` -> `section.header` -> `row` / `table` / `stat`); no duplicate page titles.
- [ ] Grouped hairlined `list` / `table` used for collections instead of bordered `card` box soup.
- [ ] Distinct surface elevation (`--bg` vs `--card` vs `--edge`) and readable contrast in both light and dark modes.
- [ ] Tabular figures (`figures: tabular`) aligned cleanly in `stat`, `table`, `lines`, and `chart`.
- [ ] Every sidebar `nav` link has a built-in `icon` or `image`, <= 12 links per group, and no orphan page chrome in the sidebar.
- [ ] No >10-option `choice` chip walls; no duplicate modal `×` + `Close` buttons; <= 3 actions per bar/row with at most 1 primary button.
- [ ] `empty`, `loading`, `error`, and `long` states all render cleanly at both `1440x900` and `390x844`.

## 5. Approval & handoff to `impl`

1. Write `docs/design/<feature>/README.md` summarizing the user flow, screen inventory, fixture paths, new actions/handlers, and open owner decisions (renders stay on the design branch; only `README.md` lands on the integration branch).
2. Present the `1440x900` and `390x844` light + dark renders and the `blocks check --render` result to the owner for approval.
3. Once approved, the `impl` lane treats the approved Blocks `Screen` JSON + `layout.json` fixtures as the literal contract and wires real application state, handlers, and tests to produce matching screens.
