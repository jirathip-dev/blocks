---
description: mandatory pre-review PASS/FAIL Delivery Gate checklist and `blocks check --hook` workspace setup
---

# Mandatory Delivery Gate

Both `design` and `impl` lanes must complete this PASS/FAIL checklist before requesting owner review or handing off a screen. Any `FAIL` item blocks sign-off until fixed (never waive a defect with inline waivers `guard/no-inline-waiver` or unreasoned `.blocks/baseline/` entries).

---

## Pre-Review PASS/FAIL Checklist

| Gate | Requirement | How to verify |
|---|---|---|
| **1. Design Read** | 1-line Design Read (`Mode`, preset, `ENERGY`/`RHYTHM`/`MOTION` 1–3) recorded before authoring (`rules/design-read.md`). | Present in `docs/design/<feature>/README.md` or PR body. |
| **2. Guard (`--render`)** | `blocks check --render` exits **0** with **0 findings** across static, render, CSS, nav, chips, shell, and skill/stale rules. | `blocks check --render` (and `blocks check --app <url>` for mounted shells). |
| **3. Viewports & modes** | Both desktop (`1440×900`) and phone (`390×844`) verified in **both light and dark** modes under the pinned theme. | `blocks check --shot <fixture>` + visual inspection of light & dark renders at `1440` and `390`. |
| **4. All 4 states** | `empty`, `loading`, `error`, and `long` (including Thai / long labels at `390px`) render cleanly with zero clipping, overlap, or dead ends. | `blocks check --states` (`guard/state-fixtures`) + `harden` pass (`rules/steering.md`). |
| **5. Anti-slop clean** | Zero nested cards (`lint/nesting`, no `card` box soup), zero pill soup (`chips/too-many` ≤ 10, restrained `badges`, `nav/group-too-long` ≤ 12), zero AI boilerplate copy (`lint/placeholder`, `clarify`), zero custom CSS restyling (`css/no-restyle`, `css/private-selector`, `css/raw-colour`). | `blocks check --render` + `rules/anti-patterns.md` check. |
| **6. Cognitive Load ≤ 4** | ≤ 4 primary visual groups per viewport; Purpose Gate passed; zero Placebo Controls; all 8 `critique` rubric items green (`rules/steering.md`). | Manual `critique` audit against `rules/steering.md` & `rules/design-read.md`. |
| **7. Platform parity** | Pure Blocks JSON + pinned theme tokens; no CSS-only layout dependencies breaking Web DOM/React, SwiftUI, or desktop (`adapt`). | Schema-valid Blocks JSON + zero private CSS overrides. |
| **8. Refactor contract** | When refactoring an existing screen, 100% of actions, fields, displayed data, and destructive confirmations are preserved or explicitly waived with a human `reason` (`rules/refactor-contract.md`). | `blocks inventory <before>` + `blocks check --contract <before.inventory.json>` exits **0**. |

---

## Copy-Paste Delivery Gate Sign-Off Block

Include this block in `docs/design/<feature>/README.md` and in the PR body:

```markdown
## Delivery Gate

Design Read: Mode=Operate (Clean) | ENERGY=2 RHYTHM=1 MOTION=1 — <focal hierarchy & user job>

- [ ] `blocks check --render`: PASS (exit 0, 0 findings)
- [ ] Viewports & modes: PASS (`1440×900` + `390×844`, light + dark verified)
- [ ] Required states: PASS (`empty`, `loading`, `error`, `long` verified)
- [ ] Anti-slop clean: PASS (zero nested cards, zero pill soup, zero AI boilerplate copy, zero custom CSS restyling)
- [ ] Cognitive Load: PASS (≤ 4 primary groups per viewport, Purpose Gate & zero Placebo Controls verified)
- [ ] Platform parity: PASS (pure Blocks JSON + pinned theme tokens)
```

---

## Agent Workspace Hook (`blocks check --hook`)

Wire `blocks check --hook` as a `PostToolUse` hook in agent workspaces so every edit to a screen fixture (`.json`) or stylesheet (`.css`/`.html`) gets immediate 1-line static feedback with rule doc pointers (no browser launch, sub-second turnaround):

Claude Code (`.claude/settings.json`):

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

`blocks check --hook` reads edited paths from the `PostToolUse` JSON payload on stdin (or accepts explicit paths: `blocks check --hook fixtures/screens/home.json web/app.css`), exits `0` when clean, and exits `1` printing one actionable nudge per finding with its `skill/blocks/rules/*.md` pointer.

## Navigation

Apply this checklist when adding or changing navigation, including migrations.
Record the renderer version, app theme, route, viewport and result for each check.

1. Inventory routes, actions and selected states before changing the shell. Check the pinned schema and skill. Use Blocks MCP when available or the matching CLI offline. Preserve the migration contract and run the normal stress and delivery checks.
2. Use one sidebar nav with a stable id. Put destinations, labels, badges and the initial pin preference in the screen. Set `pinned: false` for hover-first use. Preserve a user's stored choice. Use `phone: "labelled"` for visible tab names.
3. On web split layouts with these options, choose `root.config` values per app. `desktopRail` accepts `inset`, `floating` or `flush`. `phoneBar` accepts `floating` or `docked`. `navSelection` accepts `fill` or `marker`. `paneSpacing` accepts `compact` or `comfortable`. Omit optional keys to inherit defaults. Use app tokens for color, type and corners. Avoid private renderer selectors and duplicate nav wrappers. When a pin lacks a capability, test a candidate separately and upgrade the published pin before shipping.
4. At 1440 px, hover, leave and return before collapse. Navigate without pinning, test explicit pin and unpin across routes, Tab, Escape and visible focus. Verify exact query selections, detail links and back navigation.
5. At 390 px, test the tab bar, overflow menu, long translated labels, badges and the last scrollable action above the safe area. Check light and dark modes with the app's real theme. Preserve actions and avoid clipping or overlapping the composer. Include the results in design, implementation and review evidence.
