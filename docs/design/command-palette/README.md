# Command palette (#1139)

## Summary

Decision: a new `command` block is one search field over named groups of commands. Each command has an icon, a label, an optional grey second line and badge, and its shortcut keys at the right edge. Typing filters the list at once. ↑ ↓ Home End move a highlight that skips greyed-out commands, Enter runs it, and Esc closes the palette when it sits in a pop-up. With no match it shows its own empty message. Put it in a pop-up (or return it from the ⌘K bar) and it is the ⌘K palette; put it on a page and it is an inline palette. Every shortcut holds ⌘, Ctrl or ⌥ (⇧ only alongside one of them), and none fires while you type in another text field.
Screens: the palette just opened over a page, the palette after typing "dep", and an inline palette on a Help page with nothing matching.
Open questions: none.

## Images

Each screen is drawn in light and dark at 1440 × 900 and 390 × 844, in the `clean` look with `surface: glass`: `<screen>-<light|dark>-<1440|390>.png`.

| Images | What it shows | Decision it carries |
|---|---|---|
| `1-palette-light-1440.png`, `1-palette-dark-1440.png`, `1-palette-light-390.png`, `1-palette-dark-390.png` (`screens/1-palette.json`) | The palette opened by ⌘K over a deploys page, nothing typed. The focused field is followed by three groups (Suggestions, Navigation, Actions). Each command shows an icon tile, a label, an optional grey line, an optional badge ("3 new") and its keys at the right (⌘ D, ⌥ H, ⌘ ,). The first command is highlighted. "Billing settings" is greyed out ("Owner only · unavailable") and skipped by the arrows. The foot line reads ↑ ↓ Navigate · ↵ Open · Esc Close. At 390 the palette is a full-height sheet, and the foot line is gone (no keyboard) | groups, icons, right-aligned keys, disabled items, the first item active, the foot hint, the modal and phone presentation |
| `2-typed-light-1440.png`, `2-typed-dark-1440.png`, `2-typed-light-390.png`, `2-typed-dark-390.png` (`screens/2-typed.json`) | After typing "dep": only matching commands are left. Groups with no match are hidden and headings stay over the rest. The "Deploys" group came back in the `query` reply, which carries every group shown (it replaces the groups, it never adds one). ↓ once has moved the highlight to "Roll back last deploy". Enter would run it and close the palette | instant filtering, the server `query` reply replacing the groups, keyboard movement |
| `3-inline-light-1440.png`, `3-inline-dark-1440.png`, `3-inline-light-390.png`, `3-inline-dark-390.png` (`screens/3-inline.json`) | The same block placed on a Help page as an inline palette. "kubernetes" matches nothing, so its `empty` shows: an icon tile, a title, a grey hint and a "Search the docs" button. There is no foot line or Esc, because there is nothing to close | inline presentation, the structured empty state |

## Wire shape (additive v3, `SCHEMA_VERSION` stays 3)

```json
{
  "type": "command", "id": "cmd",
  "placeholder": "Type a command or search…",
  "query": "find",
  "groups": [
    { "heading": "Suggestions", "items": [
      { "id": "new-deploy", "label": "New deploy", "subtitle": "Ship a service to an environment",
        "icon": "send", "keywords": ["ship", "release"], "shortcut": ["mod", "D"],
        "tap": { "action": "new-deploy" } },
      { "id": "billing", "label": "Billing settings", "subtitle": "Owner only",
        "icon": "gear", "disabled": true, "tap": { "url": "/billing" } },
      { "id": "home", "label": "Home", "icon": "home", "shortcut": ["alt", "H"], "tap": { "url": "/" } },
      { "id": "inbox", "label": "Open inbox", "badge": { "text": "3 new", "tone": "info" },
        "icon": "inbox", "tap": { "url": "/inbox" } }
    ]}
  ],
  "empty": { "icon": "search", "title": "No commands match", "detail": "Try a shorter word." },
  "footer": [ { "kbd": ["↑", "↓"], "label": "Navigate" }, { "kbd": ["Enter"], "label": "Open" }, { "kbd": ["Esc"], "label": "Close" } ]
}
```

- `groups[].heading` is optional. A group with none draws its items with no heading.
- Item fields: `id` (required, unique in the block), `label` (required), `subtitle`, `icon` (a built-in icon name), `keywords` (extra match words, never drawn), `shortcut` (a `kbd` chord as in #1091, at most 4 keys, holding at least one of `mod`, `ctrl` or `alt` plus a key; `shift` counts only alongside one of them, since ⇧ H alone is a capital H typed in the field), `badge` (a `Label`), `disabled`, and `tap` (the existing `Tap`: an `action` with `values`, a `url` or a `sheet`). The issue's "`tap` / `action`" is this one `tap`, so there is only one way to say it.
- `query` is the action read with `?q=<text>` as the person types. Its reply's `command` block carries every group to show and replaces `groups` whole: it never adds a group to the local ones (debounced 120 ms, last reply wins). Without `query`, filtering is client-side only.
- `empty` is the existing `EmptyState` (a plain string or `RichEmpty`). When it is absent the default is the plain string "No results".
- `footer` is an optional list of `{ kbd, label }` hints. It is drawn only in a pop-up on a device with a keyboard. Leaving it out draws no foot line.
- There is no `variant` field: where the block sits decides it. Inside a `modal`, or as the ⌘K bar's screen, the block is in modal mode. Anywhere else it is inline.
- A command with no `shortcut` gets none: the palette never hands out ⌘1…⌘9 digits by itself.

## Reuse

- **Kinds and parts:** `EmptyState` / `RichEmpty` (#1092) for `empty`; `Label` for `badge`; `Tap` for `tap`; the `kbd` chord type and its keycap drawing from #1091 (`kbdKey`, `kbdAriaShortcuts`, `kbdAriaLabel`) for `shortcut` and `footer`; the icon tile of `Figure.icon` (#1092) for `icon`; `modal` for the pop-up; the shell's ⌘K bar (`web/src/shell/command.ts`, #610) for opening.
- **Tokens:** no new token. Group headings take the section header's look (`--mute`). Items take the row's sizes (`--ctl`/`--hit` height, `--s3` gaps). Keycaps take #1091's keycap look. The active item is drawn as described below.
- **Look:** drawn in `clean` with `surface: glass`. Every look's axes apply; nothing is per-look.

## Rules impl follows

- **Matching.** Matching is case- and accent-insensitive over `label`, `subtitle` and `keywords`. A substring match ranks first, then a subsequence match ("ndp" matches "New deploy"). Order is kept within each group, a group with no match is hidden, and the matched letters in `label` are drawn bold (the `Label.hits` ranges). With `query` set, the local filter runs at once, and the server reply replaces all the groups when it arrives (the reply is the whole list; the local filter then runs over it).
- **Keys.** The field is `role="combobox"` with `aria-expanded`, `aria-controls` naming the listbox and `aria-activedescendant` naming the active item. Groups are `role="group"`, labelled by their heading. Items are `role="option"` with `aria-selected`, and disabled ones are `aria-disabled="true"`. ↓/↑ move to the next or previous enabled item across groups, stopping at the ends (no wrap). Home/End go to the first or last enabled item, and the active item scrolls into view. The first enabled item is active after each filter. Enter runs the active item's `tap` like a click; a disabled item never runs. Esc in modal mode closes the palette and puts focus back where it was. Inline, Esc clears the field. An item's `shortcut` also runs it from anywhere while the block is on screen (inline) or open (modal), and is exposed as `aria-keyshortcuts`. It never fires while focus is in a text field (`input`, `textarea`, `contenteditable`, or a native text field) other than the palette's own field; in the palette's own field it does fire. A shortcut always holds ⌘, Ctrl or ⌥, so typing in the field (capitals included) never triggers one.
- **Active item.** It has a 2 px `--l` bar at its start edge plus a fill, so the state is not shown by colour alone. The fill must keep title and subtitle at 4.5:1 or better in every look and scheme. The row `current` look (`--edge` fill under `--mute` text) measured 4.20:1 inside a modal while drawing this design, so it must not be reused as is. The look check (`fixtures/look`) gets a command fixture with an active item.
- **Disabled item.** Its label and icon are in `--mute`, it takes no pointer cursor, and it shows no hover. It stays in the list and the arrows skip it.
- **Layout.** Each item is one line: icon tile, label, subtitle, badge, then the keys flush at the end edge (the left edge in right-to-left). At 390 or less the subtitle wraps under the label, and the keys stay right on the label's line. The keys are hidden on a touch-only device (`(hover: none)`).
- **Modal.** The palette is 560 wide, pinned a fifth of the way down, and does not re-centre as the list shrinks (the shots show a stand-in modal that re-centres). The field stays pinned at the top while the groups scroll under it. On a phone it is a full-height sheet whose body is opaque `--card`, so the page does not show through the glass. The foot line sits at the bottom in `--mute`.
- **Shell ⌘K.** When the ⌘K node's screen returns a `command` block, the bar uses that block's own field, keys and active item. It drops its own `input[type=search]` and row walking in `web/src/shell/command.ts`, and its `?q=` read becomes the block's `query`. That leaves one keyboard path, not two. A screen with no `command` block keeps today's behaviour.
- **Renderers.** Web DOM and React share one view, `web/src/core/kind/command.ts`. `site` draws it as static HTML: the field, groups and items, with the first item active and no filtering. SwiftUI uses `.searchable` with `List` sections, `.keyboardShortcut` for each `shortcut`, and `.onKeyPress` for ↑ ↓ ↵. egui draws the field, groups and keycaps through `bidi` and `words`, with arrow and Enter handling in `blocks-desktop`.
- **Stress fixtures.** long-text (a 120-character label and subtitle: they truncate with an ellipsis and the keys stay visible), empty (no groups: the `empty` state), and many-row (200 items in 10 groups: the scroll and the active item scrolling into view).
- **Checks.** `Built::check` refuses two items with the same `id` in one block, a `shortcut` over 4 keys or with a blank key (the existing `unfit_kbd`), and a `shortcut` with none of `mod`, `ctrl` or `alt` (plain letters such as `["G", "H"]`, or `["shift", "H"]`), with the fix text "add mod, ctrl or alt". The samples use only modifier chords (⌘ D, ⌥ H, ⌘ ⇧ Z). An item with no `label` fails the name rule.

## Stand-ins

Each is marked "⚠ STAND-IN" in the images. All of them are the `command` kind this issue builds ([blocks#1139](https://github.com/jirathip-dev/blocks/issues/1139)), so no other issue was filed.

- **The search field** is drawn as a labelled text field in a form. A search-only form inside a `modal` floats over the next block in the shot (it takes the page's pinned search-bar place), so the plain field stands in. The Command draws its own field, with a search icon and no label, pinned at the top ([#1139](https://github.com/jirathip-dev/blocks/issues/1139)).
- **The active item** is marked with "▸" in its title. Its real look is the bar and fill above ([#1139](https://github.com/jirathip-dev/blocks/issues/1139)).
- **The keycaps** on items are drawn as the row's value text ("⌘ D"), and in the foot line as code spans. The Command draws #1091's keycaps ([#1139](https://github.com/jirathip-dev/blocks/issues/1139)).
- **The disabled item** is a row with no tap and "unavailable" in its subtitle. The Command draws it muted and skipped ([#1139](https://github.com/jirathip-dev/blocks/issues/1139)).
- **The matched letters** in screen 2 are not drawn bold ([#1139](https://github.com/jirathip-dev/blocks/issues/1139)).
- **The inline palette** is a form plus an empty list carrying the `empty` state ([#1139](https://github.com/jirathip-dev/blocks/issues/1139)).

## blocks check

Run from this folder with the recipe's `.blocks/guard.json` (theme `default`; removed before commit): `blocks check --all --render`

```text
3 screens checked: 0 new errors, 0 known, 0 ignored, 1 warnings. PASS
```

The one warning is `guard/handlers-unlisted`, because a design folder has no handler registry. Every shot (3 screens × light, dark × 1440, 390) exited 0.

## Files

- `screens/1-palette.json`, `screens/2-typed.json`, `screens/3-inline.json`: one Blocks screen per image.
- `clean.css`: the `clean` look with `surface: glass`, written by `css()` from `web/src/core/look.ts` (not by hand).
- The 12 PNGs, drawn by `web/shot/cli.ts` (WebKit) from `web/dist` with the recipe's render step in `.drover/design.md`. There is no hand-written CSS.

## Renders

`1139-command-palette/` at a8ebfed
