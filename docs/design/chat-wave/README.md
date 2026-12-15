## Summary

Decision: a group chat draws each incoming message as a bubble with the sender's name in their own colour above it and a small round face at its bottom-left once per run; my own messages are plain grey bubbles on the right. Reactions sit as small pills under a bubble (mine grey-filled with a tick, carried unchanged from the approved #909), with a smiley "+" that opens the picker: a popover on a wide screen, a bottom sheet on a phone. A system message is a centred labelled line ("Yesterday", "Fresh start · earlier summarized ›") that can be tapped and has a ⋯ menu. When several senders work, one shimmering line says so ("Mira and Scout are working…"), still under Reduce Motion. A new chat starts with a "To:" bar of recipient pills with ×, typing filters a floating list of ordinary rows with ⌘1–⌘3; one recipient opens a 1:1 chat, two or more a group.
Screens: the group thread with the divider's menu open; the same thread with the reaction picker open; a new chat with the To: bar and its pick list. Clean light, 1440 and 390, every part drawn as it will look, no stand-ins.
Open questions: (1) Name the To: bar's new kind `tokens` (my pick, reusable for assignees or tags) or `recipients`? (2) Let a message pin its sender colour with an optional palette slot 0–11, falling back to a hash of the name (my pick), or always hash the name?

## Images

| Image | What it shows |
|---|---|
| `chat-group-light-1440.png`, `chat-group-light-390.png` | The group thread. A plain divider "Yesterday" (a hairline each side of a muted centred label, no tap). Kit's one-message run: green name above, green face at the bubble's bottom-left. The tappable divider "Fresh start · earlier summarized ›" with its ⋯ button at the row's end; its menu is open ("Open summary", a rule, then "Forget this" in the bad tone). Mira's two-message run: name once above the first bubble, the face once at the last bubble's bottom-left, the inner corners tightened between the two bubbles; under it the chips ✓👍 3 (mine), 🎉 2, 👀 1 and the add chip. Scout's run with ✓❤️ 1. My two messages right-aligned on `--edge` grey with no name, face or accent bar, and 🙏 2 under them. Kit again. The multi-sender activity line "Mira and Scout are working…" shown mid-shimmer, then the composer pill |
| `chat-picker-light-1440.png`, `chat-picker-light-390.png` | The same thread with the reaction picker open on Mira's second message (its bubble ringed in her colour). 1440: a popover anchored under the add chip, about 7 hit-heights wide. 390: a bottom sheet with a grab handle over the scrim. Both: "Add reaction" and a close button, the six quick picks (👍 ❤️ 😂 🎉 😮 🙏, mine 👍 filled), the search field, then "Smileys & people" in an 8-column grid. As approved in #909 at `c7a6689` |
| `chat-new-light-1440.png`, `chat-new-light-390.png` | A new chat. The To: bar is pinned at the top of the main column: muted "To:", two recipient pills (face, name, ×) for Mira and Scout, then the typed filter "ki". Under it floats the pick list (#924's glass): Kit, Kira and Kiko as ordinary rows with a face, title and subtitle; Kit is the active option. 1440 shows the ⌘1, ⌘2, ⌘3 keycaps at the row end; 390 hides them. The composer below already reads "Message Mira, Scout" |

## Reuse

- **#909 reactions and the message menu (unchanged from `c7a6689`):** `reactions`, `react` and `menu: Act[]` are fields on the existing `message` kind, not a new kind. `menu` has the `Act[]` shape of `row`'s and `card`'s menu and is drawn by `web/src/render/menu.ts` (the open menu in `chat-group` is that menu's `.mnu` look). A chip is `chips.ts`'s toggle button (`aria-pressed`; "on" is Clean's on-chip: `--edge` fill and the ✓). The phone picker is the modal's bottom-sheet layer; the pop uses `--enter`, `--motion` and `--ease`.
- **#913 the labelled divider:** `message` with `role: "system"` (it already draws with no avatar), plus `tap: Tap` beside #909's `menu`. Checked `section.header` first: it is a left-aligned group heading (with `fold`), not a centred line with a tap and a menu, so nothing is added to `section`. In a list, `list.rows` already takes any block, so a system message works there as it is. `card.divider` is untouched.
- **#952 the To: bar:** one new core kind (open question 1). Its pick list holds ordinary `row` blocks (title, subtitle, `value` for the keycap) and wears `.as-surface` (glass once #924 lands). The pill's face reuses the message face; an empty filter reuses `list.empty`; the keyboard reuses the command bar's (#610) combobox and listbox.
- **#953 the group look and the shimmer:** no new kind. `message` gains `look: "group"` (like `composer`'s `look: "pill"`) and an optional `color` slot into the existing contrast-checked `--cat-0`…`--cat-11`. Runs extend `said()` in `web/src/render/block.ts`, which already marks a continuation `.cont`. The shimmer is a flag on #908's `Activity`.

## Rules impl follows

### 1. #909 reactions and the message menu (unchanged from `c7a6689`)

- **Wire:** `Reaction { emoji, count, mine? }` in `kind/parts.rs`. On `Message`: `reactions: Option<Vec<Reaction>>`, `react: Option<String>`, `menu: Option<Vec<Act>>`. A chip with count 0 is not drawn; two chips with one emoji are a `Built::check` fault.
- **Actions:** a chip tap sends `react` on the message's id with `{ emoji, on: !mine }`; a pick sends `{ emoji, on: true }`; picking an emoji already mine closes the picker and sends nothing. The renderer flips `mine` and moves the count by one at once; the app's patch wins.
- **Chip:** a 32 px pill (`--r-pill`, 1 px `--edge`, `--bg` fill, `--fs-meta` semibold tabular count) in a button with a 44 px hit area each way. Mine: `--edge` fill and a ✓ before the emoji. Named "👍 thumbs up, 3, you reacted" (CLDR name in the screen's locale). Counts over 999 read `1.2k`, then `12k`. Chips wrap under the bubble, aligned to its start (to its end for my messages). The add chip (smiley-plus icon, "Add reaction") ends the row only when `react` is set and the message has reactions. With no `react` the chips are read-only, with no add chip and no menu entry.
- **Pop:** only when a chip is added (`scale 0.6 → 1.12 → 1`, `opacity 0 → 1`) or a count rises (`scale 1 → 1.12 → 1`), over 240 ms scaled by `--motion` on `--ease`, transform and opacity only. Never on first paint, a removal or a count drop. Under Reduce Motion a new chip only fades in and a count change does not move.
- **Picker:** opens from the add chip, a 500 ms long-press, right-click, the ⋯ menu's "Add reaction…" (prepended when `react` is set) and SwiftUI's VoiceOver action "Add reaction". Six quick picks (mine filled), the search field (focused on open), then Unicode's groups (Smileys & people first) in an arrow-key `grid` of named buttons. A ~340 px popover anchored to its opener at 1440, a bottom sheet with a grab handle at 390. Enter picks; Esc or a tap outside closes and returns focus to the opener. The static site draws the chips as plain text and no picker.

### 2. #913 a system message as a labelled divider

- **Wire:** `tap: Option<Tap>` on `Message`, beside #909's `menu`. A system message with a `name` and no `blocks` is no empty state, and its `name` may run to 80 characters (`lint/empty-state` and `lint/label-long` change; see `## blocks check`).
- **Look:** a system message with no `activity` is one row: a 1 px `--line` hairline, the `name` centred in `--mute` at `--fs-meta` weight 500, a second hairline. Legacy `blocks` draw quietly under the label.
- **Plain** (no `tap`, no `menu`): an `article` named by the label, hairlines `aria-hidden`, nothing to focus.
- **`tap`:** the label is a button (a link for a URL tap) with a 44 px hit height and a trailing `›`; Enter or Space runs it.
- **`menu`:** a ⋯ button (44 × 44, "More: <label>") at the row's end, the label staying centred on the row; it opens `menu.ts`. A long-press or right-click on the row opens the same menu; the button keeps it reachable by keyboard and VoiceOver.
- **Renderers:** live web, static site (a link or a post form for `tap`, plain action buttons for `menu`), SwiftUI (`Divider` hairlines, a `Button`, `.contextMenu`, `.accessibilityAction`, a ⋯ `Menu`), desktop (`bidi`/`words` text, AccessKit button and menu).

### 3. #952 the To: bar

- **Wire:** a new core kind (open question 1): `Token { id, name, avatar? }`; `Tokens { id?, label, placeholder?, action, tokens: Vec<Token>, query?, filter?, rows: Vec<Block>, empty? }`. Two tokens with one id, or a non-`row` in `rows`, fail `Built::check`.
- **Bar:** pinned at the top of the main column under the screen's header, a 1 px `--line` rule under it. One wrapping line: the muted label ("To:"), the pills, then a borderless input (44 px tall) that takes the rest of the line and wraps below the pills when they fill it. A pill is 28 px tall on `--card` with a 1 px `--edge` rim: a 20 px face (initial on the sender colour), the name, and an × button "Remove <name>" with a 44 px hit area.
- **Pick list:** while the input is focused or has text, a floating list wearing `.as-surface` opens under the bar (glass with #924; Clean's card until then), 4 px below it, inset 8 px from the column's sides. Its rows are ordinary rows with a 32 px face; the active row sits on `--line`. Rows already picked are left out. Typing filters `rows` by title and subtitle (and sends `filter`, debounced 120 ms, when set); no match shows `empty` ("No matches").
- **Keyboard:** the input is a `combobox` (`aria-expanded`, `aria-controls`, `aria-activedescendant`) over a `listbox` of the rows. ↑/↓ move the active row. The first nine visible rows show a keycap at the row's end, ⌘1…⌘9 on Apple and Ctrl 1…9 elsewhere, hidden at 600 px and narrower. Enter, a tap or the shortcut adds the token, clears the text, keeps focus and sends `action` with `{ tokens, picked }`. Backspace in an empty input removes the last token, announces "Removed <name>" and sends `{ tokens, removed }`; × does the same for its token. Esc closes the list and keeps the tokens.
- **1:1 or group:** the app decides: one token, it patches in a 1:1 draft; two or more, a group draft.
- **Renderers:** live web; static site (a form with remove buttons and the visible filtered rows, no shortcuts); SwiftUI (a flow of pills, `.glassEffect` list with #924, `.keyboardShortcut("1"…"9", modifiers: .command)` on iPad and Mac); desktop (`bidi`/`words`, egui focus and shortcuts, AccessKit combobox and listbox).

### 4. #953 the group look and the shimmer line

- **Wire:** `look: Option<MessageLook>` (`default`, `group`) and `color: Option<u8>` (0–11, else a hash of `name` mod 12) on `Message`; `shimmer: Option<bool>` on `Activity`.
- **Incoming (`look: "group"`, role `agent`):** a 22 px face column, an 8 px gap, then the bubble column. A run's first message shows the name above the bubble, lined up with the bubble's text, in `--cat-<n>` at `--fs-meta` weight 600, with the time in `--mute`; the role word is hidden. Later messages in the run hide the name and sit 2 px apart. The run's last message (before another sender, a divider or the end) shows the 22 px round face (initial in `--bg` on `--cat-<n>`, `aria-hidden`) at its bubble's bottom-left, above its chips; the others leave the column empty. The bubble: `--card` fill, `--fg` text, corners 1.5 × `--radius`, the inner corners half `--radius` between bubbles of one run, at most 78 % of the column (84 % on a phone).
- **Mine (`look: "group"`, role `owner`):** right-aligned, `--edge` fill, `--fg` text, no accent bar, face or name; the same run corners, mirrored.
- **Shimmer line (a system message whose `activity` has `shimmer: true`):** one quiet line, aligned with the bubbles' text: no hairlines, no name, no face, ellipsis on overflow, the full phrase in `title`, `role="status"` and polite, as #908. A sheen sweeps across the `--mute` text to `--fg` and back, left to right, over 1.6 s scaled by `--motion`, moving only `transform` and `opacity` (an overflow-clipped `--fg` copy of the line under a translated window). The image shows one frame of it. Under Reduce Motion or `--motion: 0` the sheen is gone and the line is still, in `--mute`.
- **Renderers:** SwiftUI masks an offset `--fg` copy (still under `accessibilityReduceMotion`), desktop moves a sheen with `ctx.animate_value_with_time` over `bidi`/`words` text, the static site draws the still line.

### 5. Fixtures and parity (every renderer)

- `fixtures/blocks/message-reactions.json`: none, mine and counts, many wrapping, read-only, the picker open, long text and empty.
- `fixtures/blocks/message-divider.json`: plain, with tap and menu, between messages and in a list, long text and empty.
- `fixtures/blocks/tokens.json`: empty, one token, two or more, the filtered list with ⌘1–⌘3, no match, long text and many rows.
- `fixtures/blocks/message-group.json`: a run with sender colours and the 22 px face, my grey bubbles, the shimmer line and its still state, long text and empty.
- Each at 390 and 1440, at parity on live web, static site, SwiftUI and desktop, with tests that reach every tap, menu, picker, remove and shortcut by keyboard and VoiceOver.

## Stand-ins

None. Every part is drawn as it will look. Two notes on the drawing, not the design:

- The glass of the pick list, the picker, the menu and the composer is #924's (not landed): its tint, rim, top shine and lift are drawn; WebKit's screenshot skips backdrop blur, so the shots show the unblurred tint.
- Motion (the pop, the shimmer) is specified above; a shot shows one frame.

## blocks check

From this folder, with the repo's `blocks` CLI and `.blocks/guard.json` (the screens, `proposal.css`, `preview.js`, the shot harness):

```sh
blocks check --all --render
```

Seven findings are ignored, each with its reason in `.blocks/ignore/`, because they come from the lints this wave changes: `lint/empty-state` on the two dividers in each thread screen and on the shimmer line (a divider's `name` and an `activity` are its content), and `lint/label-long` on "Fresh start · earlier summarized" (32 characters, a divider label may run to 80). The last line:

`3 screens checked: 0 new errors, 0 known, 7 ignored, 0 warnings. PASS`

## Files

- `screens/chat-group.json`, `screens/chat-picker.json`, `screens/chat-new.json`: the three screens as valid core Blocks JSON (messages, a form, a list of rows, the composer pill).
- `preview.js`: preview only. It holds the proposed wire fields per block (`PROPOSED`: reactions, tap and menu, group look and colours, shimmer, tokens) and draws them onto the real screen DOM, as #924's and #982's approved designs did.
- `proposal.css`: preview only, scheme and style tokens only (`blocks check` holds it to `css/raw-colour` and `css/private-selector`). Impl moves these rules into the renderers.
- `clean.css`: the Clean look from `site/looks.json` through `web/src/core/look.ts`'s `css()` (with `surface: glass`, which emits nothing until #924 lands).
- `render.sh`: draws the six PNGs with the repo's shot harness (`web/shot/cli.ts`, WebKit, `web/dist`); `ONLY=<screen>` draws one screen.
- `.blocks/guard.json`, `.blocks/ignore/`: the check's config and its reasoned ignores.

## Renders

`980-chat-wave/` at 8260a4d on the `design` branch.
