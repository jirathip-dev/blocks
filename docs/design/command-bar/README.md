## Summary

Decision: a layout node whose config has a key (written "mod+k": ⌘K on a Mac, Ctrl K elsewhere) is the command bar. The shell never draws it as a tab. The key opens the node's screen in a centred box with its search field focused. Typing reads that screen again with `?q=`. ↑ and ↓ move a highlighted row, starting on the first one. Enter runs that row's tap and closes the box, and Esc closes it and puts focus back where it was. Wide windows show a "Search ⌘K" button in the top bar. A phone shows a search icon there instead, which opens the same screen as a full-screen sheet.
Screens: the bar just opened (empty query: the app's recent items and actions), the bar while typing (matches, with the second row highlighted), and the screen behind it with its top-bar button and the layout node.
Open questions: (1) No pack from the theme repo is pinned in Cargo.toml, package.json or Package.swift, so these use the repo's default theme. (2) Should a bar with an empty field read the screen with `?q=` (empty) or with no `q` at all? I recommend no `q`.

## Images

The renders and their screen sources stay on the approved design lane's history and are not landed here: only this README lands under `docs/design/` (#2176).

Each screen is drawn at 1440 and 390 as `<screen>-1440.png` and `<screen>-390.png`. The PNGs come from `blocks check --shot <screen>` through the repo's shot harness, run from this folder after `npm ci` in `web/` from its lockfile (no new dependency). At 1440 the box shows the modal's usual drag handle. Impl leaves it off because the bar is fixed.

| Screen | What it shows |
|---|---|
| `1-open-1440.png`, `1-open-390.png` (`screens/1-open.json`) | The bar just opened by ⌘K over any view: the title (the node's label), the focused search field, then whatever the app's screen returns for no query (here a Recent section and an Actions section, each row with a kind badge). The foot is a quiet keys line. At 390 the same screen fills the phone as a sheet and the keys line is hidden |
| `2-typed-1440.png`, `2-typed-390.png` (`screens/2-typed.json`) | After typing "chec": the screen read again with `?q=chec`, replacing its rows in place, with the field and the text still focused. ↓ once has moved the highlight from #49 to #40. Enter would open #40's sheet. A query with no matches shows the list's own `empty` line |
| `3-trigger-1440.png`, `3-trigger-390.png` (`screens/3-trigger.json`) | The screen behind the bar. Its top bar carries "Search ⌘K" (Ctrl K off a Mac) on wide windows and only the search icon at 390. Below it is the layout node that makes the bar: a `screen` node in the `menu` slot with `config.key` |

## Rules impl follows

- **The node.** A layout `screen` node may set `config.key`, a key with an optional `mod+` prefix (`mod` is ⌘ on Apple platforms and Ctrl elsewhere). At most one node in a layout has a key, and the layout check refuses a second one. The node is never drawn as a tab, strip or menu entry.
- **Opening.** The key opens the node anywhere in the shell, including inside a text field. Pressing it again while the bar is open closes the bar. The bar is a `modal` dialog that is fixed (not dragged and not remembered), 560 wide and placed a fifth of the way down. Its title is the node's label. The first `search` field in the screen gets focus, and with no search field, the first row does.
- **Typing.** Each change of the field reads the node's path again with `?q=<text>`. Reads are debounced at 120 ms and only the latest one is drawn, so an older reply never replaces a newer one. The new screen's blocks replace the old ones in place, and the field keeps its focus and caret.
- **Keys.** The field is a combobox and the screen's rows are its listbox (`aria-activedescendant`). ↑ and ↓ move through every row with a tap across the screen's lists, in order, and stop at the ends without wrapping. The first row is highlighted after each read. Enter runs the highlighted row's tap the way a click does, then closes the bar. A `sheet` tap opens after the bar has closed. Esc, × or a click on the scrim closes it, and focus goes back to the element that had it.
- **Phone.** At the 600 px breakpoint or less, the shell adds a search icon (named "Search") to the top bar, which opens the bar as a full-screen sheet with the field focused and the keyboard up. A tap on a row runs it. The keys line is not shown.
- **SwiftUI.** The same node opens a `.sheet` with `.searchable` focused (`.searchFocused`). `.keyboardShortcut("k", modifiers: .command)` opens it on iPad and Mac with a keyboard, and `.onKeyPress(.upArrow/.downArrow/.return)` moves and runs the highlight. The search button is a toolbar item.
- **Look.** It uses tokens only, with no new token. The highlighted row takes the current nav link's look (`--fg`, weight 600) with an `--edge` bar at its start, so it does not rely on colour alone. The keys line uses `--mute`.
- **Stress.** A long query scrolls inside the field. Many rows scroll the box's body while the field stays pinned at the top, and the highlight scrolls into view. An empty reply shows the list's `empty` line.

## Stand-ins

Each one is marked "⚠ STAND-IN" in the screens. All three are what #610 itself builds, so no new issue was filed.

- The search field's focus on opening: a static shot draws it unfocused ([blocks#610](https://github.com/jirathip-dev/blocks/issues/610)).
- The highlighted row: drawn with a ▸ in its title, where impl gives it the current-link look and the edge bar ([blocks#610](https://github.com/jirathip-dev/blocks/issues/610)).
- The top-bar "Search ⌘K" button: the screen draws it as its own action, where impl has the shell add it for the keyed node ([blocks#610](https://github.com/jirathip-dev/blocks/issues/610)).

## blocks check

`blocks check --all` run from this folder over `screens/`: `3 screens checked: 0 new errors, 0 known, 0 ignored, 0 warnings. PASS`. `--shot` on each of the three screens exited 0 at 390 and 1440.

## Files

The three screens (`screens/*.json`) and `.blocks/guard.json` were drawn by Blocks' own renderer with `blocks check --shot <screen>`; like the PNGs, they are not landed with the implementation. There is no hand-written CSS.

## Renders

None kept: no render of this folder was ever committed (`git log --all -- docs/design/command-bar` holds only this README), so there is no folder on the `design` branch.
