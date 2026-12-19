---
name: blocks
description: Build a blocks screen as data: the kinds and their fields, the guard's rules, and example screens that pass them. Use it when writing or changing a screen.
---

# blocks

A screen is data: a `screen` or `modal` block of typed blocks, checked, then drawn by a renderer. Start a new screen from a page in `examples/` (each has no guard finding), build it from the kinds below, keep it clear of the rules in `rules.md`, check static fixtures with `blocks check`, verify zero-loss refactors with `blocks inventory <source>` + `blocks check --contract <before.inventory.json>`, or crawl a live mounted app shell in WebKit (`1440×900` and `390×844`) with `blocks check --app <url> [--max-routes <n>] [--skip <pattern>] [--shots <dir>] [--json] [--no-schema]`. Setting up and reading the guard: `docs/guard.md` and `docs/guard/commands.md` in the blocks repo.

For navigation changes, read the Navigation section of `rules/delivery-gate.md`. Use the pinned layout contract and the app's theme. Keep hover, pinning, keyboard access and safe areas in Blocks. Record desktop and phone evidence with the handoff.

## Kinds

- [`screen`](kinds/screen.md): A whole screen; on the web (HTML and React) its `title`, a Back control for `back` (it sends the action `back`) and its `actions` draw as one top bar that stays at the top while the blocks scroll, and no bar when all three are unset; `at` names a message to open at: on first draw it sits a quarter of the view below the bar and its row is lit for 2 s, and no `at` or an id that is no message opens as before; `narrow` keeps the bar and blocks in one centred column of a capped width on wide screens (web); `width` (narrow, medium or wide) centres the blocks in a column of that width on wide screens, full width below it, and leaves the bar and a side nav at full width; `bar: false` draws no top bar, the title still naming the screen for screen readers; the Swift views and the desktop draw the title and actions and leave Back to the host app. Around the title: `figure` is an avatar stack before it, `mark` is a short badge before it (a project's initials), `trail` the muted crumbs that lead to it, each followed by a `/`, `aside` muted words after it, `toggle` a chip after those (filled when pressed, reading its on or off word) that sends its action when tapped, and `status` a light at the bar's end (a dot in its tone, then its text). Floating glass over the blocks: `chrome` (a corner button and a bottom search pill), `pill` (a centred header pill toggling the end column) and `call` (a voice call pill under the header). `header` swaps the bar for a floating chat header, `search` adds a search field hidden at the top of the scroll, `footer` pins a sticky action bar (summary and up to three buttons, one primary) at the bottom of the main column, above the phone bottom nav, and `follow` toggles bottom-anchored streaming follow (auto-enabled on focus/floating screens or screens carrying messages or streaming text). Under the side-column width its end side sections (not a `drawer` one, nor under a `pill`) draw as a row of tabs over the screen, the main blocks first (named by `main_tab`, else the first main section's header, else the title) then each side section (its `tab`, else its header), showing one at a time; `side_stack: true` stacks them under the main blocks instead.
- [`modal`](kinds/modal.md): A box over a screen: a dialog (dragged by its header with `drag: true`; `size` `standard`, `wide` about 860 px, or `full` the viewport less a margin, full screen on a phone for `wide` and `full`), a fixed confirm or alert, a tool window that resizes and folds to a pill, a `side` drawer at the trailing edge (full screen on a phone, a bottom sheet with `phone: "sheet"`) or a `full` near-full-screen modal. The header draws `meta` and `actions`, the footer a `status` line before its buttons; omit `cancel` on read-only dismissible modals and sheets (only non-alert modals with `done`/`ok`, or `alert` modals, render a footer `cancel` button because the header close button, Escape, backdrop tap, and phone swipe already dismiss). A `side` section before the other blocks is a start column, one after them an end column (a `full` modal folds them, and its end column resizes); `tab` draws an edge tab that opens it, and the app keeps it open or closed. Every dismiss (Escape, a tap outside, the close or cancel button, a swipe) sends `close`; nothing dismisses it while `busy`, and `unsaved` is asked first once a field inside it changed.
- [`section`](kinds/section.md): A titled group of blocks; `frame` (`"inset"`) wraps its blocks in a subtle nested surface container, `"window"` draws them as a product's screen in a laptop window (a title bar with red, amber and green dots and the `header` centred, one line) and `"phone"` in a 340 × 680 px phone (bezel, notch, the `header` under it) whose screen scrolls inside, each a region named by its `header` (keep it under 60 characters) that holds its blocks as a screen of their own; in a `columns` section the window fills its lane while the phone keeps its width, a `first` one comes first when the columns stack, and `anchor: "end"` opens its scroll at the last block, as a chat does; with `fold`, its header folds it and the app keeps whether it is open; with `look: "trace"`, it draws a compact collapsible vertical trace rail whose summary is derived from its steps when `header` is omitted; with `columns`, its blocks sit side by side, and stack under 720 px unless it is `"tabs"`, which there shows one of its sections (each with an id and a header) under a chip row of their headers: `pane` names the shown one (else the first), and a tap sends `fold` with `tab` the picked id for the app to send back as `pane`; with `side` (`true` or "end", or "start") a screen's own section sits in a column beside the main one (web, React and HTML), which folds to a rail with its header drawn upright when every section there is shut, and with `drawer` leaves the page at phone widths for a drawer its labelled button opens, else it is a tab there named by `tab` (else its header); a side section's `bar` is a top row of round glass icon actions with no title and its `foot` a footer pinned to the column's bottom, and its current row is a soft pill; with `move` it is a board: its sections are lanes side by side, each with its header, its count and its cards (its lists' card rows), and a card drags to another lane or steps there by keys or named actions, sending a `CardMove`; with `backdrop` (not on a side section or a board), images fill its box behind its blocks, face the pointer, drift on scroll and may land on another block.
- [`list`](kinds/list.md): A list of rows; `across` lays them side by side as a scrolling top row of avatar tiles, each its figure over its title; `style: "feed"` draws its rows in time order down one vertical rail as activity entries, `density: "compact"` tightening them for busy streams, and `more` ends the rail with a control that loads earlier entries; `style: "pairs"` draws its rows as one entity's label/value details (each row's title the label; its value, badge, button and tap the value) in `columns` (1 to 3, default 2) hairlined columns on a wide screen and compact label/value rows on a phone; `style: "sources"` draws its rows as a hairlined numbered list of cited sources (the row's place from 1 in a round pill, its `title`, its `subtitle` as the domain, path or line range, its `body` as a two-line snippet and its `tap` as the link) whose entry `n` a text's citation `cite: n` points at; `virtualize` draws only the rows in view (on by itself past 200 rows, never for `across`).
- [`row`](kinds/row.md): One row of a list; `key` (an issue ID) leads its title in muted text, `meta` adds up to two more muted lines under the subtitle, `bar` draws a thin progress bar under its title and subtitle, its count shown in `value`; `current` marks the row whose page is in view, drawn highlighted; `unread` draws one accent dot at its trailing edge; `tick` draws a checkbox before its title; `badges` wrap in a line of chips under its subtitle, each tap running its own `tap`, not the row's; `buttons` draws up to three acts as buttons, at the row's end on a wide screen and under its subtitle on a phone, folding into its ⋯ menu when they do not fit; `peek` is the preview a long press or right-click lifts above its `menu`, a tap on it running `tap`; `rail` adds a leading label (such as a day number and weekday) `cells` lays one or two child rows side by side at wide widths and stacked on a phone; `muted` lists a row that cannot be picked, drawn in the muted tone with its own tap; in a list styled `feed` the row is one entry on its rail: a `tone` dot (or a ringed `icon`), its `actor`, `time`, `body` text and `detail` blocks behind a disclosure named `detail_label`, shown at first with `open`.
- [`card`](kinds/card.md): A card: an ask, a run, a config or a proposal; `dot` leads its title, `avatars` sit at its end, `badges` wrap beneath it as chips, each tap running its own `tap`, not the card's, `tone: "bad"` washes its surface and border, `divider` separates header from blocks, `buttons_at: "header"` places `buttons` beside the title (wrapping under it on phones; default `"footer"`), and a `front` block (a `media` picture) makes it two-sided: the front drawn alone in the card's border at its own size with an Edit control that turns the card over to the rest of the card at that size, whose Done control turns it back (a cross-fade under reduced motion).
- [`choice`](kinds/choice.md): Options to pick from: buttons that send an answer, a grid of pictures, cards, chips kept under a name (`layout: chips` keeps them chips, each led by its option's `image` or `icon`), or `style: follow_up` prompts that `send` or `fill`; with `across: true`, a chip or prompt row stays on one horizontally scrolling line with edge fades on overflow.
- [`form`](kinds/form.md): A form of fields; also the `config` kind. `beside` draws a second button at the submit's leading side, the two at equal width (the desktop renderer stacks it under the submit). `columns` (2 or more) puts short fields side by side, that many to a line with each label above its value, fewer on a narrow screen (web, React and HTML; the Swift views and the desktop keep one field to a line). `autosave` sends its action once after the edits settle and shows unsaved, saving, saved or a conflict beside the fields. `groups` arranges fields under titled headers with optional `meta`, a tri-state tick-all header check for toggle rows, and optional `fold`. `numpad` draws an on-screen number pad under the fields that stays up between them, bound to its `number` fields and `keyboard: number` text fields in place of the phone's keyboard: digits, a decimal point, a minus that flips the sign, Undo (the last pad edit) and Next (the next empty number field); the web and React renderers only.
- [`config`](kinds/config.md): Settings as fields: the form kind under its settings name. With `live`, React sends each edit about 300 ms after the last keystroke, and at once on leaving the field; the web, desktop and Swift renderers send on change only.
- [`secret`](kinds/secret.md): A secret's input: its value is never sent back.
- [`run`](kinds/run.md): A command the owner approves to run.
- [`button`](kinds/button.md): A button; `icon_only` with a known icon draws a round action with the label spoken and shown on hover; `hint` is a short tip shown on hover, keyboard focus or a long press, also while it is disabled (say why); `form` names a form on the screen whose values its action sends too, over its own `values`; `kbd` shows keycap hints, `group` joins consecutive buttons sharing a name, `pressed` marks toggle state, `icon` draws a leading symbol, and `menu` adds a dropdown (or split menu when paired with `action` or `tap`).
- [`stat`](kinds/stat.md): Figures: a list of tiles, or one tile inline; `pick` turns the tiles into a single-select filter.
- [`text`](kinds/text.md): Text: short markdown, a tree of parts, or a plain styled line.
- [`images`](kinds/images.md): A strip of images.
- [`web`](kinds/web.md): A web view of a fixed height.
- [`diff`](kinds/diff.md): A file's diff; `trimmed` draws it as one row, and its header folds it (`folded: true` starts shut).
- [`editor`](kinds/editor.md): A text editor and its errors.
- [`scene`](kinds/scene.md): Lanes at work.
- [`diagram`](kinds/diagram.md): A diagram: a state chart from its source, with counts and its nodes; with `layout: layers`, a graph of its nodes and `edges` in layers top to bottom, each cycle's edges marked.
- [`composer`](kinds/composer.md): A message box: its send action, its chips and the messages queued; each send, queue or steer carries `values.nonce`, a fresh random id a retry repeats. `look: "pill"` draws a glass pill of +, the field, `acts.mic` and `acts.call`, call turning into send once text is typed, and + opening `add`'s menu; `dictating` replaces the pill while the mic listens. `caret` tints the field's text caret a categorical series colour, as a thread's avatar is; left out, the caret keeps the theme's.
- [`lines`](kinds/lines.md): Repeating rows of fields with add and remove, running totals and a balance check; `autosave` sends the rows once after the edits settle and shows their save state; `detail` fields fold out under a row behind its chevron, edited into its values.
- [`hero`](kinds/hero.md): A page's opening: a title, a line, a picture and its actions, the first of them primary; with `layout` "center" it fills the first screen with its content centred, `logo` an image URL drawn above the title and `wordmark` an image URL (a one-colour SVG) drawn as the title in the text colour, the title text kept for screen readers; `backdrop` puts images behind it that face the pointer, drift on scroll and may land on another block.
- [`media`](kinds/media.md): A picture or a video of a known size.
- [`nav`](kinds/nav.md): Navigation: a side nav (an icon rail that opens on hover or pin, whose footer items can link or open a `menu` popover above them; on a phone a bottom tab bar of icons, with `phone` "labelled" each icon over its label, or with `phone` "drawer" a ☰ in the screen's top bar that opens its groups and footer in a left drawer; `pinned` starts it pinned on wide screens until the user's own pin), or with `variant` "bar" one row of links, or with `variant` "trail" a breadcrumb of `items`, root first, the last the current page (`groups` empty): past `max_visible` (default 4) the middle levels fold into a … menu, and a phone shows a back link to the parent.
- [`island`](kinds/island.md): A client component the app hosts: its props in, its named events out.
- [`table`](kinds/table.md): A data table: typed columns, rows by id, sort, filter, totals, row select and export, header bands, pinned columns and row density; a cell may carry `{ value, badge: { text, tone?, hint? } }` (any column kind, editable or not); `hide` drops the rows count, columns or density menu; `phone` `"grid"` keeps the sideways-scrolling grid with its first column fixed on a phone; `virtualize` draws only the rows in view (on by itself past 200 rows), sort, filter, totals and select still over every row.
- [`steps`](kinds/steps.md): A stepper of named steps with its current one; `style` "dots" draws a compact track of dots (the desktop renderer draws the normal stepper); `style` "ticks" draws `items` as a strip of status ticks, oldest first (an uptime bar, a run history or a compact stage strip) under `title`, `summary` and `tone`, between `from` and `to`: with no tap on any tick the strip is one group read by arrow keys and scrub, else each tick is a button; `style` "play" plays a scripted demo named `title`: chips pick one of its `stories`, each step shows and hides blocks by id anywhere on the screen (a device's too) and the blocks it adds rise in; `captions` jump to their step and the current one is lit; it plays once on screen (`repeat` goes round again), any tap or key stops that and a tap on its `blocks` steps on; with Reduce Motion or no script it shows the first story's last step; it needs an `id`, which holds its step in local state.
- [`chart`](kinds/chart.md): A chart: series over named x values, or with the word `plot`, `box` or `heat` a line plot, a box plot or a heat map.
- [`toast`](kinds/toast.md): A short line after an action, in a tone, with an optional undo: an answer's toast, or drawn where it sits.
- [`pages`](kinds/pages.md): A document as the app's server drew it, one picture a page: paged and zoomed in the view, with its PDF.
- [`timeline`](kinds/timeline.md): Rows of bars on a day axis from `from` to `to` (ISO days); `today` marks a day (else the screen's `locale.today`, else the device's day); `move`, `stretch` and `draw` each send a `DaySpan`. With `aside`, a labelled badge column sits after the track titles and tapping a row's badge opens its `detail` blocks in place; with `fold: "one"`, opening a parent track closes any other open parent and reports its id in state.
- [`import`](kinds/import.md): A spreadsheet import the app's server reads: upload a file, check the column match and the row errors, confirm one action.
- [`message`](kinds/message.md): One message of a conversation: who said it, what was said as blocks, its attachments, what its speaker is doing now and its reactions; a tap or a chip sends `react` with `values.emoji` and `values.on`, and `menu` holds its long-press acts. A `system` message is a centred labelled divider that `tap` opens. `look: "group"` draws a group chat: the sender's name in `color` (else a colour from the name) above the bubble and a small face once per run; `arriving` fades its avatar in once, and `mood` moves it to show how the speaker feels.
- [`tool`](kinds/tool.md): One tool call or trace step (`thought`, `tool`, `source`, `plan`): its name, a one-line summary, its state, optional timing/tap/plan items/highlighted lines, and a body and blocks shown when it is opened.
- [`glance`](kinds/glance.md): What an island and a widget show of one thing: a head every form draws from, and each form's own part.
- [`gauge`](kinds/gauge.md): One value from 0 to 100 on a face, with its number, named marks and small gauges beside it.
- [`terminal`](kinds/terminal.md): A live terminal: a grid of styled rows its source keeps, a cursor, and what is typed sent as one action.
- [`face`](kinds/face.md): An ASCII face as an avatar: `face` picks one of eight (else `name` does), and `state` plays its loop.
- [`keyrow`](kinds/keyrow.md): Terminal keys over the on-screen keyboard: esc, tab, ctrl, the arrows, / | ~ and -; `ctrl` latches for the next key, and each tap sends `action` with `values.key`, the key's name, and `values.ctrl`.
- [`tokens`](kinds/tokens.md): A To: bar: picked tokens with ×, then a field whose text filters `rows`, ordinary rows, in a pick list with ⌘1–⌘9; each pick or removal sends `action` with `values.tokens`, the ids left, and `values.picked` or `values.removed`, and with `filter` set the typed text is sent as `values.query`.
- [`alert`](kinds/alert.md): A persistent inline callout in a tone (`info` by default, `ok`, `warn`, `bad`): a badge with the tone's mark (or `icon`, a short mark), the `title`, an optional markdown `body`, a × for `dismiss` and up to three `actions`, the first drawn primary; a `bad` alert is announced at once.
- [`filter`](kinds/filter.md): A structured facet filter bar: active filter chips (`[Field] [op] [value ×]`), an `+ Add filter` two-step picker and `Clear all`; sends `action` with `values.query` and `values.filters`, or writes filter state under `name` for client `Expr`s.
- [`skeleton`](kinds/skeleton.md): A loading placeholder in the shape of what is coming: a `line`, ragged `text` of `lines`, a `rect`, a `circle`, a `card`, a `list` of `rows` or a `table` of `rows` by `columns`; `width` and `height` are scale steps, a soft shimmer sweeps it unless motion is reduced, and `label` names it for screen readers (default "Loading…").
- [`pagination`](kinds/pagination.md): A pager: the current `page` of `pages` (or of `total` items at `per_page`, default 20), prev and next, a seven-slot window of page numbers and an optional page-size picker; a pick sends `action` with `values.page` and `values.per_page`, writes `page` to the local state `name`, or fills `{page}` and `{per_page}` in `tap`.
- [`tree`](kinds/tree.md): Nested nodes drawn with indent guide lines and chevrons that expand and collapse at once on the client, sending `toggle` with `{ id, open }` when it is set; arrow keys move, open and close, Home and End jump, Enter and Space run a node's tap; a branch's `more` loads its next children with `{ cursor, parent }`; `search` filters in place, and `empty` shows when no node is left.
- [`command`](kinds/command.md): A command palette: a search field over `groups` of commands that filters at once on the client (with `query`, the action read with `q` as you type, whose reply's groups replace these), ↑ ↓ Home End move a highlight that skips disabled commands, Enter runs it, `empty` shows when nothing matches and `footer` hints sit under it in a pop-up; inside a `modal` or the ⌘K bar it closes with Esc.
- [`carousel`](kinds/carousel.md): A horizontal snap-scrolling strip of child blocks (cards, stats, charts, media): `item_width` sizes each slide (default `"medium"`), `peek` shows the edge of the next one, edges fade while more lies past them, ‹ › buttons and the arrow, Home and End keys step through it on a wide screen and a swipe on a phone, and `indicators` draws dots (a counter past eight slides) or a `k / n` counter under it; with no blocks it shows `empty`.
- [`toolbar`](kinds/toolbar.md): A slim bar named `label`: items in `start`, `center` and `end` slots and `overflow` acts behind one ⋯ menu, with no box of its own; `style: "status"` draws it as a quiet strip of live values (`10/10 lanes · staging · synced 4s ago`), one line on a wide screen, wrapping on a phone with its `low` items hidden.
- [`hover_card`](kinds/hover_card.md): A preview anchored to its `trigger`: a pointer resting 300 ms on it or keyboard focus opens a floating card (`title`, `subtitle`, `figure`, `badge`, the `blocks` and at most 2 `actions`) beside it on its `side`, flipped at the viewport's edges; it stays open while the pointer crosses onto it, closes 150 ms after the pointer leaves both, on Escape or on a scroll; on a touch screen a tap on a trigger that does nothing else opens it as a bottom sheet, and a trigger that taps through gets a trailing preview button instead; with `open: "tap"` it is a tip instead: a tap on the trigger (an avatar, an island) springs a small glass callout out under it (over it with no room), an arrow at the trigger, on every screen size, following its blocks as they change, folding away `dismiss.after_ms` after it opens, on a tap outside it (unless `dismiss.tap_outside` is false), on Escape or a second tap, and fading in under reduced motion.

## Guides

- [`rules/anti-patterns.md`](rules/anti-patterns.md): concrete DO vs DON'T pairs for production failures caught by guard and review
- [`rules/components.md`](rules/components.md): complete core kind, field type, and theme axis selection matrix
- [`rules/compose.md`](rules/compose.md): canonical full-page composition recipes for ops dashboards, master-detail splits, settings, filterable tables, and agent chat consoles
- [`rules/delivery-gate.md`](rules/delivery-gate.md): mandatory pre-review PASS/FAIL Delivery Gate checklist and `blocks check --hook` workspace setup
- [`rules/dense-screens.md`](rules/dense-screens.md): "Keep 100% Data, Cut 60% Chrome" dense-screen packing playbook (8+ actions, 10+ fields, 6+ filters, 10+ table columns, rich row details) and `blocks scaffold` starter archetypes
- [`rules/design-read.md`](rules/design-read.md): 1-line 3-dial Design Read (ENERGY/RHYTHM/MOTION), Purpose Gate, and Placebo Control check
- [`rules/quality.md`](rules/quality.md): visual craft bar covering typographic hierarchy, hairlined lists, elevation, tabular numbers, icon tiles, density, and required screen states
- [`rules/refactor-contract.md`](rules/refactor-contract.md): 2-step Zero-Loss Refactor Contract Gate (`blocks inventory` → redesign → `blocks check --contract`), waivers, and MCP tools
- [`rules/steering.md`](rules/steering.md): 10-verb craft steering vocabulary, 8-item Cognitive Load rubric, and Surface Mode to theme preset mapping
- [ok-agent-console](examples/ok-agent-console.md): full-context agent console: floating chat header that follows the stream, `message` turns with a collapsible `trace` section (thought, tool, source, inline code), a `diff`, streaming prose with explicit 3-knob rhythm, and a pill `composer` with chips, attach menu and working state
- [ok-ops-dashboard](examples/ok-ops-dashboard.md): full-context ops dashboard: top bar with search, kbd-hinted actions and status, KPI `stat` strip with tinted icon tiles, facet `filter` bar, connected range button group, dense pinned-column `table` with a structured empty state, and an inset side inspector
- [`templates/design.md`](templates/design.md): ready-to-adopt Blocks-native `design.md` workflow template for design lanes
- [`upgrade.md`](upgrade.md): each release's breaking changes, with a pattern that finds the old usage and what to write
- [`upgrading-blocks.md`](upgrading-blocks.md): move an app's pins to a new release and apply `upgrade.md`

## More

- `rules.md`: every guard rule, what fires it and its fix
- `examples/`: whole screens with no finding
- `evals/`: prompts and what a screen built for each must hold
- `testing.md`: a Rust feature test of a screen and an answer
- `extensions.md`: an app's and its packages' own kinds in one bundle

## MCP server

Run `blocks mcp` (from `cargo install blocks-cli`) to expose this binary's live catalog, JSON schemas, theme axes and tokens, guard rules, screen checker and pattern search over stdio JSON-RPC 2.0 with zero network access.

Claude Code:

```sh
claude mcp add blocks -- blocks mcp
```

Cursor (`.cursor/mcp.json`) or ACP / shed:

```json
{
  "mcpServers": {
    "blocks": {
      "command": "blocks",
      "args": ["mcp"]
    }
  }
}
```

Codex (`~/.codex/config.toml`):

```toml
[mcp_servers.blocks]
command = "blocks"
args = ["mcp"]
```

## PostToolUse hook

Wire `blocks check --hook` as a `PostToolUse` hook in agent workspaces (`.claude/settings.json`) to run fast static guard checks on every edited screen fixture (`.json`) or stylesheet (`.css` / `.html`) and emit 1-line nudges with rule doc pointers:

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
