# ADR: how a menu opens on every renderer (#485)

## Summary

Decision: a menu is the platform's own popover, opened by one button and drawn by one shared part in each renderer: the
browser's popover on the web (it opens on the static page with no script), SwiftUI's menu, egui's popup. It is a popover
at every width, 390 included, never a sheet. Its entries are the acts and chip options already on the wire: the schema
gains nothing. One menu is open at a time, a pick closes it before anything runs, and a menu inside a menu is a guard error.
Slices: five issues, none built on this branch: the fixture, script steps and guard rule (#628) first; then the web part, screen actions and chips (#478), egui (#486) and SwiftUI (#629) side by side; then web rows and cards (#466).
Open questions: none. The owner's answers (q5180) are in: SwiftUI keeps the system's menu with closed shots only, the card menu goes to #466, the chips to #478.

## Question

A row, a card and a screen action can carry a `menu`, and a composer chip has options. How does each open, on egui,
HTML, React, the static page and SwiftUI, so that an app writes it once and it behaves the same everywhere?

## What exists, read from the code

- The wire has it all: `Act` (`label`, `icon`, `tone`, `enabled`, `confirm`, `tap` or `action` and `values`, and its own
  `menu`), `row.menu`, `row.button`, `card.menu`, `screen.actions`, and `ComposerChip` (`name`, `cur`, `all`).
- **SwiftUI** draws them with the system's own: a screen action and a chip are a `Menu`; a row's or card's menu is a
  `.contextMenu`, so it has no visible button (long press or right click only). `MenuItems` knows `bad` and nothing else:
  no icon, no divider, no check mark. On watchOS `Part/Menu.swift` stands in with a sheet.
- **HTML and React** draw a screen action's menu flat, one header button per entry (#478), draw no row `button`, row
  `menu` or card `menu` (#466), and draw a chip as a native `<select>`. The static page does the same.
- **egui** draws none of them: no menu anywhere, no chips on the composer.
- Two menus are hand-built on the web already: the shell trail's `…` (`role="menu"`, an absolutely placed `div`, no
  Escape, no outside click) and the table's column and export panels (drawn in the flow).
- `behave` and the guard already walk an act's `menu` one level down, so `enabled` works on an entry today.
- The three harnesses (`blocks-shot`, `blocks-desk`, `blocks-snap`) play one script format (`tree::Step`). A `tap`
  names a block or an action: nothing can open a menu or press a key.
- #476 (`lint/overlay-stack`, queued) flags an overlay opened from inside an overlay. A menu is not in its list.

## Options

### 1. What draws the popover

| | A. Each platform's own popover | B. blocks' own overlay, drawn in the tree by every renderer | C. A sheet (the `modal` kind's frame) |
|---|---|---|---|
| Web | the `popover` attribute and CSS anchor positioning | a placed `div`, as the trail's menu | a `<dialog>` |
| SwiftUI | `Menu`, as today | an overlay from an anchor preference | `.sheet` |
| egui | `egui::Popup::menu` | an `Area` | a window |
| Outside click, Escape, one at a time | the platform's | written three times | the platform's |
| Clipped by a card, a table or a sheet | no: the top layer (measured) | yes on the web, unless moved to the page root | no |
| The static page, with no script | opens and closes | cannot open | cannot open |
| Looks the same in every renderer | no: SwiftUI's is the system's | yes | yes |
| Open state in a headless shot | web and egui; not SwiftUI | all | all |
| Inside a sheet | fine | fine | a sheet on a sheet |
| New code | small: a part per renderer | the most | medium |

### 2. On a phone (390)

| | The same popover | A bottom sheet under 600 px |
|---|---|---|
| Fits | yes: at most 352 px wide, measured at 390 | yes |
| Matches SwiftUI on an iPhone | yes: the system's menu is a popover there | no |
| A chip in a sheet's composer | a popover over the sheet | a sheet over a sheet |
| Code paths on the web | one | two, and a width at which they switch |

### 3. What an entry is

| | The `Act` and chip option as they are, the rest derived | A new `Entry` type with `checked`, `divider`, `group` |
|---|---|---|
| Wire change | none | additive, in three menu fields and the chip |
| Dividers | drawn where the destructive entries begin | wherever the app says |
| Check mark | the chip's `cur` | any entry |
| What can be built wrong | nothing new | a check mark on an action, a divider first or last, two types for one thing |

### 4. A menu inside a menu

Allow submenus (three platforms, three behaviours, and two overlays deep), remove `menu` from the entry's type (a
breaking change to `Act`, which `MenuItems` exposes to apps), or keep the type and flag it in the guard.

## Decision

1. **The platform's own popover (1A), behind one part per renderer.** A kind file hands the part a button and a list
   of entries; only the part opens anything. On the web that is `<button popovertarget>` and `<div popover
   role="menu">`, written the same by the HTML renderer, React and the static page, and drawn beside its button, never
   moved to the page root, so it stays inside a `<dialog>` that holds it. In SwiftUI it is `Menu`. In egui it is
   `egui::Popup::menu`.
2. **Who has a menu.** One rule: an act with a `menu` is a menu button wherever an act is drawn as a button.

   | Owner | The button | Its name in a script |
   |---|---|---|
   | `screen.actions[i]` with `menu` | one header button: the act's label, and its icon where the renderer has art for it | the act's label |
   | `row.button` with `menu` | the row's trailing button | the act's label |
   | `row.menu` | a trailing `⋯` button, after the value and the button, before the reorder handle; named "More" with the row's title | `menu` |
   | `card.menu` | a `⋯` button at the trailing end of the card's head; none on a folded card | `menu` |
   | `composer.chips[i]` | the chip itself: its name, then its current option | the chip's name |

   A row with a `tap` and a menu is two targets side by side, never a button inside a button. The long press and right
   click stay in SwiftUI as a second way to the same entries. An empty menu draws no button; a chip with no options is
   drawn off.
3. **Anchor and placement.** Under its button with a 4 px gap, its trailing edge on the button's trailing edge. With no
   room on that side it lines up on the leading edge; with no room below it opens above. Edges are logical, so
   right-to-left mirrors. It stays on its button when the page scrolls. `measured.md` has each case at 390 and 1440.
4. **Size.** Between 4 and 8 hit targets wide (176 to 352 px), never wider than the screen less its margins. As tall as
   its entries, up to 60 % of the screen's height, then it scrolls. An entry is one hit target tall (44 px); a long
   label wraps. Every size is a token.
5. **On a phone it is the same popover (2).** No sheet at any width. watchOS keeps its sheet, the one place with no room.
6. **Dismissal.** Escape, the button again, Tab, a click or tap outside, opening another menu, choosing an entry, the
   owner being hidden or removed, and leaving the screen. Closing sends nothing. A disabled entry cannot be chosen and
   a click on it leaves the menu open. Whether an outside click also lands on what is under it is the platform's.
7. **Focus and keys.** `boundaries.md` has the chart.

   | Key | Does |
   |---|---|
   | Enter, Space or ArrowDown on the button | opens; focus goes to the checked entry, else the first enabled one |
   | ArrowDown, ArrowUp | the next or previous enabled entry, round the ends |
   | Home, End | the first or last enabled entry |
   | a letter | the next entry whose label starts with what was typed in the last half second |
   | Enter, Space | chooses the focused entry |
   | Escape | closes; focus back on the button |
   | Tab | closes and moves on from the button |

   Focus is never trapped. The web's script and egui's part do the keys; SwiftUI has the system's; the static page has
   the browser's (Tab, Enter, Escape) and no arrows.
8. **One overlay deep.** A menu is closed before its entry runs, so an entry may do whatever a button in the same place
   may: send an action, ask its `confirm`, open a screen, a sheet, a thread or a link. #476 then judges that entry as
   it judges a button there: an entry in a sheet that opens a sheet is `sheet > sheet`. A menu may sit in a sheet or a
   modal (a chip in a new-thread sheet) and is not a level to #476, as a confirm is not: it holds no blocks and nothing
   in it can open while it stays. A menu never opens a menu: an entry's own `menu` is not drawn and is a guard error.
9. **Entries (3: nothing added to the wire).** `shapes.md` has the table. An entry draws its label, its icon where
   the renderer has art, red when its tone is `bad`, dimmed and skipped by the keys when its `enabled` is false. A rule
   is drawn above the first `bad` entry when plain entries come before it; there are no other dividers and no titled
   groups. A chip's options are a radio group: the current one has a check mark and the others keep its column.
10. **What a pick sends.**

    | Chosen | Sent |
    |---|---|
    | an entry with `action` | that action with its `values`, from the owner block, after its `confirm` when it has one |
    | an entry with `tap` | what that tap does anywhere else |
    | a chip's option, the composer has `acts.model` | that action from the composer with `{ <chip name>: <option> }` over the composer's `values`; the chip shows `cur` until the server changes it |
    | a chip's option, no `acts.model` | nothing now: the pick is kept, shown on the chip, and goes in the next send's values |
    | a chip's checked option | nothing |
    | opening, closing, moving focus | nothing |
11. **Ids and the tree.** A menu adds no node to the drawn tree. Each entry that sends an action carries that
    action's id (`data-action`, `action:<name>`) whether the menu is open or closed, so an ids list does not change
    with it. The button has a role and a name in every renderer.
12. **One fixture, three scripts.** `fixtures/blocks/screen-menus.json` holds every owner on one screen.
    `fixtures/menu/open.steps.json` shoots it closed and with each menu open, at 390 and 1440, light and dark;
    `pick.steps.json` picks entries and names what must be sent; `keys.steps.json` drives the keys. A `tap` step gains
    `menu` and `entry`, and a `key` step is new (`shapes.md`). All of it is #628's, merged before any renderer's
    slice starts. SwiftUI plays `pick.steps.json` and shoots closed only.
13. **The old menus go.** The shell trail's `…` moves onto the web part and its CSS is deleted. The table's column and
    export panels are disclosures drawn in the flow, not menus, and stay.

## Consequences

- An app changes nothing: a screen that has a `menu` today starts drawing it, or draws it properly.
- The web's look changes: a screen action's menu becomes one button, and a chip is no longer the browser's `<select>`
  (on a phone, no more system wheel). Each web PR carries a `For apps` line.
- A browser without anchor positioning (before Chrome 125, Safari 26 and Firefox 147, by their release notes, not
  measured) opens the menu in the middle of the screen. It still opens, closes and picks.
- SwiftUI's menu is the system's: not drawn by the look, and not in a headless shot. The owner kept it (q5180) over
  blocks' own popover there: no open shot, the closed look and the same `sent` instead.
- The HTML renderer redraws a block on an op, which closes that block's open menu. React keeps it open.
- No submenus, no titled groups, no second line or shortcut on an entry. A chip's option is one string, both its value
  and its label. Each is an addition for the day an app needs it.
- egui asks no `confirm` today, on a button or an entry. #486 does not change that; it needs its own issue before a
  destructive entry ships in an egui app.

## Guard

`lint/menu-nested`, an error: "a menu entry with a menu of its own". Fix: "List its entries in the one menu, or open
a sheet with `tap.sheet`." It lands with #628, with `fixtures/guard/bad/lint/menu-nested.json`, its `fixed/`
twin and a row in `docs/guard.md`. #476 needs no change: the guard already reads a menu's entries as its owner's acts.

## Hot files

None is converted here. Every new file sits in a folder that is already collected (`web/src/css/`, `web/src/render/`
beside the frozen `index.ts`, `Part/`, the guard's `rules/`). The slices touch four `shared` files by a few lines
each: `web/shot/shot.ts`, `blocks-desktop/src/stage.rs`, `BlockActs.swift` and `.drover/arch.toml`.

## `.drover/arch.toml`

With the web part (#478), so that only the part writes a popover:

```toml
[[ban]]
pattern = "popover"
paths = ["web/src/render/**", "web/react/src/**"]
except = ["web/src/render/menu.ts", "web/react/src/menu.ts"]
reason = "a kind hands its entries to the menu part: only the part writes a popover"
```

With egui (#486): `crates/blocks-desktop/src/menu.rs` joins the `desktop-cx` layer's `paths`, `crate::menu` its
`mods`, and:

```toml
[[ban]]
pattern = "Popup::"
paths = ["crates/blocks-desktop/src/**"]
except = ["crates/blocks-desktop/src/menu.rs"]
reason = "a kind hands its entries to the menu part: only the part opens a popup"
```

With SwiftUI (#629):

```toml
[[ban]]
pattern = " Menu {"
paths = ["swift/Sources/BlocksUI/**"]
except = ["swift/Sources/BlocksUI/Part/**"]
reason = "a kind hands its entries to MenuButton: only Part/ opens a menu"
```
