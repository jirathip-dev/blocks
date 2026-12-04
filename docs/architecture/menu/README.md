# menu: how a menu opens on every renderer (#485)

## Summary

Decision: a menu is the platform's own popover, opened by one button and drawn by one shared part in each renderer: the
browser's popover on the web (it opens on the static page with no script), SwiftUI's menu, egui's popup. It is a popover
at every width, 390 included, never a sheet. Its entries are the acts and chip options already on the wire: the schema
gains nothing. One menu is open at a time, a pick closes it before anything runs, and a menu inside a menu is a guard error.
Slices: five issues, none built on this branch: the fixture, script steps and guard rule (#628) first; then the web part, screen actions and chips (#478), egui (#486) and SwiftUI (#629) side by side; then web rows and cards (#466).
Open questions: none. The owner's answers (q5180) are in: SwiftUI keeps the system's menu with closed shots only, the card menu goes to #466, the chips to #478.

## Read in this order

| File | What |
|---|---|
| `usage.md` | how the callers read: an app's screen, a kind file in each renderer, the scripts, the tests |
| `adr.md` | the question, what exists, the options, the decision in thirteen parts, consequences, the guard rule, the `.drover/arch.toml` lines |
| `shapes.md` | an entry as drawn, the part's input in TS, Rust and Swift, the web's markup, the script steps, the fixture, the shots |
| `boundaries.md` | which module may call which, what every renderer does, three statecharts |
| `measured.md` | the gate's WebKit opening, placing and closing a popover at 390 and 1440; `probe.mjs` is the run |

## The answer at a glance

| The issue asks | Decided |
|---|---|
| anchor | its own button; the menu sits beside it in the page, never moved to the root |
| placement | under the button, trailing edges together; the leading edge or above when there is no room |
| size | 176 to 352 px wide; up to 60 % of the screen tall, then it scrolls; 44 px entries |
| dismissal | Escape, the button, Tab, outside, another menu, a pick, the owner going away; nothing is sent |
| focus and keys | focus enters on open and returns to the button; arrows, Home, End, type-ahead, Enter, Space |
| on a phone | the same popover; no sheet |
| one overlay deep | a pick closes the menu first, so its entry counts as a button of the owner; a menu never opens a menu |
| entry shape | label, icon, destructive, off, a check mark on a chip's current option, one rule before the destructive entries; no groups |
| what it sends | the entry's own action or tap; a chip's pick as the composer's `acts.model` action, or kept for the next send |
| the fixture | `fixtures/blocks/screen-menus.json`, six shots at 390 and 1440, three scripts |

## The slices, in order

| | Slice | Issue | Builds | After |
|---|---|---|---|---|
| M0 | the ADR | #485 | this folder and nothing else: this branch's PR is docs only | |
| M1 | the proof | #628 | the fixture's sample; `fixtures/menu/` (three scripts and the expected `sent`); `menu` and `entry` on a tap step and the `key` step, dropped by each harness until its own slice; `lint/menu-nested` with its fixtures and its `docs/guard.md` row | #485 |
| M2 | the web part | #478 | `web/src/menu.ts`, `render/menu.ts`, `react/src/menu.ts`, `site/menu.rs`, `css/base/menu.css`; a screen action's menu in the three web writers; the steps in `blocks-shot`; the `popover` ban | #628 |
| M4 | web chips | #478, the same PR | a composer's chips on the part in the three web writers; the shell trail's `…` on the part; the `<select>` and trail-menu CSS deleted | #628 |
| M3 | web rows and cards | #466 | a row's `button`, a row's `menu` and a card's `menu` in the three web writers | #478 |
| M5 | egui | #486 | `blocks-desktop/src/menu.rs`; screen, row, card and composer; the steps in `blocks-desk`; the `Popup::` ban | #628 |
| M6 | SwiftUI | #629 | `Part/MenuButton.swift`; a visible `⋯` on a row and a card; the rule, icon, off state and check mark; the chip no longer keeps a pick the server has not confirmed; the steps in `blocks-snap`; the `Menu` ban | #628 |

#478, #486 and #629 can run side by side once #628 is in; #466 follows #478. Rough size, non-test lines: #628 120,
#478 370, #466 120, #486 180, #629 130. #628's script steps change the generated schema, so its PR carries a
`For apps` line; so do the web PRs and #629, for the look.

#628's fixture must pass today's gates as today's renderers draw it (flat header buttons, which wrap at 390; no row or
card menu; `<select>` chips), and each harness drops the new steps until its own slice plays them. Each later slice
turns its own harness's scripts on.

## Decided by the owner (q5180)

1. **No product code on #485's branch.** M1 is its own issue, #628, which #478, #486 and #629 wait on.
2. **SwiftUI keeps the system's `Menu`.** It proves the closed look at 390 and 1440 and the same `sent` as the others
   from `pick.steps.json`. It has no open shot.
3. **No web issue is added.** #466 takes the card's menu (the same `⋯` as the row); #478 takes the chips and the trail.

## Left for an orchestrator or the owner

#628 and #629 are filed and not queued. A lane may hold only its own issue (`REFUSED OWN_ISSUE`), and #628 queued
with no hold could start before this ADR is approved. The waits to set:

| Issue | Queue it | Waits on |
|---|---|---|
| #628 | after #485 | #485 |
| #629 | after #486 | #628 |
| #478 | queued | #628, besides #485 |
| #486 | queued | #628, besides #485 |
| #466 | queued | #478, besides #485 |

Both new issues belong in the epic that holds #486. Two specs need the owner's answer written in, with q5180 as the
basis:

| Issue | Its spec gains |
|---|---|
| #478 | The menu part of this ADR, in the HTML renderer, React and the static page. A composer's chips open on the part, the current option checked; the shell trail's `…` moves onto it; the `<select>` chip and the trail-menu CSS are deleted. `blocks-shot` plays `fixtures/menu/` for `html` and `react`; the `popover` ban lands in `.drover/arch.toml`. The fixture is #628's, not its own. |
| #466 | A card's `menu` too: a `⋯` at the trailing end of the card's head, as the row's. Both use #478's part, in the HTML renderer, React and the static page. |

#486 needs no change.

## Where each ask of the issue is answered

| The issue asks | Where |
|---|---|
| anchor, placement, size | `adr.md` decisions 3 and 4; `measured.md` |
| dismissal, focus and keyboard | `adr.md` decisions 6 and 7; `boundaries.md`, State: one menu |
| how it reads at 390 | `adr.md` option 2 and decision 5; `measured.md` |
| one overlay deep, what a popover may open | `adr.md` decision 8 and Guard; `boundaries.md`, the note under the first chart |
| entry shape, dividers or groups | `adr.md` option 3 and decision 9; `shapes.md`, An entry, as drawn |
| which actions it sends | `adr.md` decision 10; `boundaries.md`, the second and third charts |
| the fixture and its shots | `shapes.md`, The fixture and The shots; `usage.md` parts 7 and 8 |

## What was read

- blocks at `ae8f36f`: `kind/parts.rs` (`Act`, `Tap`, `ComposerChip`), the `row`, `card`, `screen`, `composer` and
  `modal` kinds, `behave.rs`, `tree.rs` (`Step`), the guard's `cx` and rules; `web/src/render/` (`screen`, `row`,
  `card`, `composer`, `table`, `act`, `ctx`, `dom`), `web/src/modal.ts`, `shell/mount.ts` (the trail),
  `web/react/src/` (the same kinds, `act.ts`), `web/shot/`; `site/kind/` (`screen`, `composer`); `blocks-desktop`
  (`act`, `cx`, `stage`, `drawn`, the `screen`, `row`, `card`, `composer` and `chips` views) and `blocks-desk`;
  `BlockActs.swift`, `ActButton.swift`, `Part/Menu.swift`, the `Screen`, `Row`, `Card` and `Composer` views, the
  snapshot harness; `.drover/arch.toml`.
- Issues #466, #476, #478 and #486; `docs/architecture/blocks/renderers.md` (the renderer contract).
- egui 0.37's `containers/popup.rs` and `menu.rs`.
