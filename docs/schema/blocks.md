# Blocks

A block is a JSON object whose `type` names its kind, as the host apps send it: `{"type": "row", "title": "Hi"}`.
The core kinds are the superset of both apps': the chat app's 21 (`screen`, `sheet`, `section`, `list`, `row`, `card`,
`choice`, `form`, `config`, `secret`, `run`, `button`, `chips`, `stat`, `text`, `images`, `web`, `diff`, `editor`,
`scene`, `diagram`), the queue app's `composer`, the content kinds `prose`, `hero`, `media`, `nav`, the `island`, the
line-item editor `lines`, `steps` (a stepper or progress bars), the data `table`, the `toast` an action's answer
carries, the `timeline`, and the chat's `message` and `tool`, with every field either app sends.
Each kind has `new(<its required fields>)` and a setter per optional one; a server builds its blocks so, never with
`json!`. Any other `type` is an app's own kind (`AppBlock`): it is
kept whole, and may carry a `fallback` row. A core kind of the wrong shape is refused, by the types and by the
schema. `Built::of` writes a server's own screen with the fallback of each kind a client may not draw, and
`Built::check` lists its faults: an id twice, an unknown kind, a wrong shape, a field its kind lacks, an app kind
named like a core one or with no fallback, a state key read but not declared, a stepper with neither a
current step nor `done`.

A `message` is one message of a conversation: its `role` (`agent`, `owner`, `system`), its speaker's `name` and an
optional `avatar` and `time` (drawn muted beside the name; a repeat speaker's message hides its head, time included),
then its `blocks` in the order they were said (a `prose` for text, a `tool` for each tool call, any
other block), then its `files`, each a `name`, a `tap` that opens it and, for an image, a small `src`, and an optional
live `activity` (`phrase` and `since`). By default (`shimmer` omitted), `activity.phrase` draws a subtle sweeping text
sheen (static under Reduce Motion) while keeping the message layout and elapsed clock intact; `shimmer: true` draws the
quiet single-line borderless style and `shimmer: false` disables the sheen. A `tool` is one
call: its `name`, its `state` (`running`, `done`, `failed`), a one-line `summary` and an optional plain-text `body`
folded until opened. A `prose` with `streaming` is still being written: renderers draw a caret after it and mark it
busy, and `diff` grows it by `append` (stream.md). A settled `prose` code part (`part: "code"`) with more than 30 lines
auto-folds to its first 20 lines with a "Show all N lines" toggle when `fold` is omitted; `streaming: true` disables
auto-folding, `fold: 0` opts out, and `fold: N` folds at `N`. `Prose::read` turns markdown into parts once, on the server.

A `diff` with hunks renders a collapsible file header expanded by default when `folded` is omitted (`folded: true`
starts collapsed; `folded: false` starts expanded and collapsible). A `picker` field with 8 or more options enables its
search box automatically when `search` is omitted (except segmented pickers of at most 4 options); `search: false` opts
out unless `multi`, `create`, or `query` is set.

A `plot` draws up to five named `series`, each two columns of numbers, `x` and `y`, over a number or time `x` axis
(`scale: time` reads seconds as `m:ss`, `h:mm:ss` from an hour). `window` shows the last span of x (none: every
point held), `target` shades a y range, `peak` draws a dashed line whose `label` sits in the legend, and the legend
reads each line's latest value. An axis's `min` and `max` fix its range. `Plot::push` adds a sample and keeps a series
bounded (one point before the window kept; with no window, halved at 20,000 points, keeping each four's lowest and
highest), and `diff` sends the change as `points` (stream.md). `Plot::drawn` (and its TS and Swift ports) gives every
renderer the ranges, ticks, the points to join and the readouts.

A `gauge` is one `value` from 0 to 100 on a face, with its number, named `marks` (each a `label` and the value `at`
which it starts, rising, at most five) and up to three `sides`, small gauges each with a `label`, its own `value`, the
figure it shows (`text`) and a quiet `sub` line. The current mark is the highest one the value has reached; every
client works it out (`Gauge::mark`). With no `value` the face is empty, the number a dash and the `empty` text stands
where the marks would. `Built::check` refuses a value or mark over 100, marks that do not rise, an empty label and
more than five marks or three sides. Its face is the `gauge` finish (`docs/architecture/gauge/`). A client with no
gauge view draws the title over the reading and each side's.

A `sidebar` with `pinned` starts pinned on wide screens: labels and group titles in view, the page pushed aside. The
user's own pin or unpin, kept by the client under the sidebar's id, wins once set; a phone keeps its drawer. Each
link's label is its tooltip in the icon rail.

A `terminal` is a live screen its source keeps (`docs/architecture/terminal/`): `rows`, top down, each a list of runs
of one pen (`fg`, `bg`, `bold`, `italic`, `underline`, `inverse`, a `link`, and `cells` when its width is not one cell
a character), `cols` wide, a `cursor` (`row`, `col`, `shape`, `hidden`), a `title` (its accessible name), and the
`history` above the screen that was fetched, with `earlier`, the page that fetches more. A colour 0 to 15 is a scheme
token, 16 to 255 the xterm palette, `[r, g, b]` itself (`TermColour::shade`, a table generated for TS and Swift). With
an `input` action, what is typed goes out as that action's `values.events`, in order: `text`, `key` (a name or one
character, with `ctrl`, `alt`, `shift`), `paste`, `resize`, `focus`, `blur`; with none it is read-only. `paint`
changes it (stream.md); `fit`, `typed`, `batch`, `copied` and the outbox are the rules every renderer shares, in Rust,
TS and Swift, held together by `fixtures/terminal/`. A client with no terminal view draws the title and the cursor's
row.

A `tree` holds nested `nodes`, each a `TreeItem` with an `id` unique in the tree, a `label`, and a `subtitle`, `icon`
(else a tone dot), `badge`, `tap` and at most two action buttons plus one menu. A node with `children` or `more` is a
branch: it opens and closes at once on the client, which then sends `toggle` (when set) with `{ id, open }`; a
branch's `more` is the next page of its children, sent with `{ cursor, parent }`. `search` filters by label and
subtitle in place, keeping a match's ancestors in view, and sends its `action` with `{ q }`. Arrow keys move, open and
close nodes, Home and End jump, and Enter or Space runs the node's `tap` (a branch with none toggles). `Built::check`
refuses two nodes sharing an id, an empty id or label, and too many actions on a node.

A `list` with `style: "feed"` draws its rows as entries in time order down one vertical rail (newest first by
convention); it is a style of `list`, not a kind. Each entry is a `row` with an `id` and a `title`, and may set a
`time`, `meta` lines, an `actor` (name with an `avatar` or `icon`), a `tone` dot or a ringed `icon`, a `badge`, `body`
text and `detail` blocks behind a disclosure labelled `detail_label` (else "Details"), shown at first with `open`; only
an open entry's details are in the drawn tree. `density: "compact"` tightens it (and a `tree`); the list's `more` ends
the rail with a control that loads earlier entries, and an empty feed draws the list's `empty`. `Built::check` refuses
a feed entry with no id or title, or a block other than a `row`.

A `list` with `style: "sources"` lists what a grounded answer cites; it is a style of `list`, not a kind. Row `n`
(counting from 1) is source `n`: its place in a round index pill, its `title`, its `subtitle` as the domain, path or
line range, its `body` as a two-line snippet and its `tap` as the link; it usually sits in a folding `section` headed
like `3 sources`. A `text` span with `cite: n` is a citation: renderers draw `n` in a small pill that never grows the
line (its `text`, such as `[1]`, is what an older client draws), and with the text's `sources` naming that list the
pill links to row `n` (`#<list id>-<n>`); a tap on a pill whose list sits in a shut folding section sends that
section's `fold` action. Text appended after a citation starts a new plain span. `Built::check` refuses `cite: 0`,
`sources` on a text with no `parts`, and a sources row with no title or a block other than a `row`.

A `carousel` lays its `blocks` side by side in one snap-scrolling strip: `item_width` (`compact`, `medium` by
default, `wide`, `full`) sizes each slide, `peek` shows the edge of the next one, edges fade while more lies past
them, and on a wide screen ‹ › buttons and the arrow, Home and End keys step through it (a swipe on a phone).
`indicators` draws `dots` (by default; a `k / n` counter past eight slides), a `counter` or `none`, and none for a
single slide; with no blocks it shows `empty` (else "No items"). Its slides are its own children for `insert`,
`remove`, `merge` and `replace`. `Built::check` refuses a `carousel`, `screen`, `modal` or `nav` inside one.

A `choice` sends its `action` with `values.choice` the tapped option's `value`. An option with a `src` (a link as
`Built::check` allows one) makes it a grid of tiles, each the picture over its label; with none it is a column of
buttons. `selected` names the current answer's `value`: that option is marked and says pressed, the rest say not
pressed, and a value that names no option marks none. The app owns it: no renderer moves the mark on a tap, the
app's next screen does (`diff` sends it as a `merge`). A client with no picture decoder (the desktop) draws the
tiles' labels. An option with a `tap` runs that tap instead (a `url` opens, an `action` sends its own `values`): a
grid of such tiles with no `selected` is a launcher (`fixtures/blocks/choice-apps.json`).
A chip (a choice with a `name` and no pictures) may carry a `tone`: its picked fill and its unpicked outline take
that tone's colour, so filter chips keep a colour key (`fixtures/blocks/choice-phases.json`). It may carry up to three
`acts` drawn after its label (an icon, else the label, each named by its label): a tap on one runs that act, with its
`confirm`, and never picks the chip (`fixtures/blocks/choice-tabs.json`). `Built::check` checks an option's acts' actions
per option, and refuses `tone` outside chips or cards, `acts` outside chips and more than three acts.
`layout: "cards"`, or an option with an `icon`, `subtitle` or `badge` and no picture, draws the options as cards in
author order: the icon, the label, a Recommended badge on `recommended`, the option's `badge`, then its subtitle in two
lines; one column on a phone, a row of up to three wide (`fixtures/blocks/choice-cards.json`). A card keeps a choice's
`selected`, `multi` (sending the whole next list under `name`), `tap`, `other`, `default` and `settled`.
`style: "follow_up"` draws the options as suggested next prompts: pills with an optional `icon`, wrapping, or on one
scrolling line with `across` (`fixtures/blocks/choice-follow-up.json`). With `mode: "send"` (the default) a tap sends
`action` like any choice; with `mode: "fill"` it puts the option's `value` in the screen's composer instead.
`Built::check` refuses a follow-up with `multi`, `other`,
`default`, `layout`, a picture, a `subtitle`, `badge`, `acts` or `muted`, or an empty label, a sending one with no `action`,
and `mode` outside `style: "follow_up"`.

A `section` with `fold` folds: its header is a button that says whether it is expanded, and `fold.open` says whether
the screen draws it open; a shut one draws its header alone. A tap on the header sends the action `fold` with `block`
the section's `id` and `values.open` the state it asks for. The app owns it and keeps it per section id across
launches: no renderer opens or shuts it on a tap or stores it, the app's next screen does. `Built::check` refuses a
folding section without an `id` (`Unnamed`) or a `header` (`Shape`). A section without `fold` draws as before.

A `section` with `columns: true` lays its blocks side by side once it is at least 720 px wide; narrower (a phone), they
stack in order as plain or folding sections. Each child section's `column` gives its width: `width` px, else a `fill`
share (default 1) of the width the fixed ones leave, never under `min` px (a fill column's default is 240) or over
`max`. Each column scrolls on its own, and the row scrolls sideways when the columns are wider than it. A column with
`fold` folds to a 36 px strip with a ◀/▶ button, sending `fold` as above. A column with a `width` and a `stretch`
gesture has a drag handle on the edge facing its neighbour (the start edge on the last column), run by the gesture
machine like any other: a drag shows the width as it goes and, on release, sends the gesture's `action` with `block`
the section's `id` and the new width in px (from `min` to `max`) under the gesture's `name`; Space, ← or → and Enter
send a 16 px step (Shift: 64), and "Wider" and "Narrower" are its named actions. The app keeps the width and sends it
back as `column.width`; no renderer stores it, and the static page draws no handle. `Built::check` refuses a `column`
on a section that is not a `columns` section's own block, a `stretch` with no `column.width` or a `min` over `max`
(`Shape`), and a stretch without an `id` (`Unnamed`).

Several small pictures that open a viewer are `images`; one picture or video at its size is `media`.

A picture's `src` (in `images`, `media`, a `choice` tile, a `message` file) is a `data:image/` URI, an `http(s)`
address, or a name with no scheme: SwiftUI draws that name from the host app's bundle (an asset catalog name, or a
file such as `icon-dark.png`), `Bundle.main` unless the app sets `.environment(\.pictureBundle, bundle)`. A source
that draws nothing shows the alt box; the web reads a name as a relative URL, the desktop draws the label or alt.

A `composer` sends its `action` (or its `acts`' `queue` or `steer`) with `values` of the picked chips, the `text`,
the `files` and a `nonce`: a random id, fresh for each send, that a retry of a failed send (its draft unchanged)
repeats, so an app stores a retried send once. A new send, or an edit to the draft, gets a new one.

A `lines` block's `calc` maps a column to an `Expr` over its row's values (`{"mul": [{"get": "qty"}, {"get": "price"}]}`),
worked out as you type; its `sum` columns are totalled in minor units (`scale` decimals, default 2), never as floats.

A `table` cell may carry a small badge beside its value: `{"value": <cell>, "badge": {"text": "AUTO", "tone": "info", "hint": "..."}}`, on any column kind, editable or not (`fixtures/blocks/table-badges.json`). Renderers draw the badge after the value (after the input when `edit` is on, keeping the input at its full tap target) with `hint` as its tooltip and accessible description; calculations, sorting, totals and edit baselines read `value`.

A `table` cell may also carry a smaller muted line under its value: `{"value": <cell>, "sub": "Already on other PRs: 0"}`, with or without a `badge` (`fixtures/blocks/table-request.json`); renderers draw it under the value, in the row and on the phone card, and keep it when the value is edited. A group row (`group: true`) with a `head: {"label": "2. Gas detector", "meta"?: "L100306"}` draws one heading across the row (its fold toggle, the label, the muted meta and the item count) in place of its cells and subtotals; a `head` on a row that is not a group row is a fault.

A `toast` is a short line after an action: a `title`, a `tone` (`ok`, `warn`, `bad`, else plain) and an optional
`undo` (`label`, default "undo", and the `action` it sends with its `values` and any `confirm`). An `Answer`'s
`toast` carries one, and the web shell shows it over the screen: one at a time, at most 3 waiting, gone after 4 s
(plain, ok), 6 s (warn) or 8 s (with an undo), a `bad` one only when dismissed. Placed in a screen, every renderer
draws it as one quiet line with no undo. An empty `title` draws the fallback, "Done" unless it has its own.

`fixtures/screens/` holds both apps' screens as they sent them, copied verbatim (the chat app at `8ca09a316`, the queue
app at `dd475fcf0`), and the chat app's screen-test inserts written out as frames. Each
parses into the Rust types and serializes back equal, fits the schema, and decodes in Swift. None has a fault a
reader sees (a wrong shape, an unknown field or kind) but the queue app's `scene` of the herd, its own shape,
which becomes the queue app's app kind `herd`.
