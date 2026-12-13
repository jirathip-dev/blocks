# Gestures

The model is `docs/architecture/gestures/`; this is what is built. A block names the gestures it allows: a field
named by a word (`reorder`, `move`, `stretch`, `edit`, `draw`, `remove`) holding a `Gesture`, `{action, name,
enabled}`. No field, no gesture. A block with one needs an `id` (`Built::check`'s `Unnamed`); two gestures of one
block may send the same action. A gesture whose `enabled` does not hold puts its action in `View.acts`, and its handle
is disabled.

The renderer owns only the gesture in progress. One machine per grabbed item (`gesture::step`, `core/gesture.ts`,
Swift's `step`: idle, pressed, dragging, previewing, sent, confirmed, refused) is held equal by
`fixtures/gesture/machine.json` and the generated `fixtures/gesture/sim.json`. A kind adds rules (`gesture::Rules`:
the word of a grab, its start, the candidate for a reach, a nudge, the named steps and the words), in its own file in
each language, held equal by `fixtures/gesture/<kind>.json`.

On release one action goes out, its result under the gesture's `name`; a release on the start sends nothing. A
server reads it with `Action::read`. Answered, the item is drawn from the data the answer's ops changed; failed, it
goes back and the toast says why. Until then the candidate is held outside the model (the web `Ctx.held`, SwiftUI's
view state), so a redraw draws the item where it was dropped.

Three ways in send the same action: a pointer (a body after a 300 ms hold in SwiftUI; a handle at once), the keys
(Space grabs, arrows nudge, Shift a big one, Enter drops, Escape cancels) and named accessibility actions, each one
whole gesture of one nudge. Between press and settled only transform and opacity change, over `--enter` times
`--motion`; reduced motion jumps. `zoomed` (web) and `Zoomed` (SwiftUI) are the one pinch, Ctrl and wheel, double
tap and key zoom; the image viewer uses it.

| Kind | Word | Grab | Reach | Result | Named steps |
|---|---|---|---|---|---|
| `list` | `reorder` | a row id whose `handle` is true | places | every child id in the new order | Move up, Move down, Move to top, Move to bottom |
| `table` | `reorder` | a row id not `fixed`; a `group` row takes its items | rows | every row id in the new order; an item stays below the first group row, a group moves between groups; a folded group's items are not counted and move with it, a row moved into a folded group lands at its end | Move up, Move down, Move to top, Move to bottom |
| `table` | `edit` | `{row, column}`: a column with `edit`, not in `calc`, of text, number, money, date, check or pick; not a `fixed` row (a group row's own cells edit too) | the typed text | a `CellEdit` `{row, column, value}`; a text the column can't take gives none | none: each cell is a text field, a tick box or a pick menu |
| `media` | `move`, `stretch`, `remove`, `draw` | `{"body": id}`, `{"start": id}`, `{"end": id}`, `{"remove": id}`, `{"draw": {tool, at, text, group}}` | `{from, to}`, each `[x, y]` 0 to 1 of the picture | a `MarkChange`: `{id, at, to}`; `{id}` for a remove; the new mark, with no id, for a draw | Move up, down, left, right; Longer, Shorter; Delete; Add arrow, Add pin and so on |
| `timeline` | `move` | `{bar, part: "body"}` of a bar not `fixed` | `{days}` | `DaySpan` `{id, start, end}`, the same length, inside `from`..`to`, onto no fixed bar | One day earlier, later; One week earlier, later |
| `timeline` | `stretch` | `{bar, part: "start" or "end"}` | `{days}` | `DaySpan` `{id, start, end}`, at least one day | Start one day earlier, later; End one day earlier, later |
| `timeline` | `draw` | `{row}` | `{days, from}`, `from` the day pressed, else the row's first free day | `DaySpan` `{row, start, end}` over no bar | Add a bar |
| `chart` | `move` | `{series, at}`: a point of a `line`, `bar` or `combo` series not `fixed` | `{steps}`, up is more | a `PointMove` `{series, at, y}`: `at` stays, `y` whole steps from the start, between the axis' bottom and top | Raise, Lower |

A `media`'s `marks` are data the app keeps, each `{id, kind, at, to, text, tone, group, path, fixed}` with places from 0
to 1 of the picture, rounded to 4 decimals and clamped; `tools` lists what can be drawn. A draw under 2 % of the picture
gives no result; a pin or a text mark is placed by a tap, and a text mark only with its words. Keys and named actions
draw at the middle and nudge 1 %, Shift 10 %. A `fixed` mark takes no gesture and is drawn dashed. Every other mark is a
focus stop named by its group, kind, number and the ninth of the picture it is in ("Arrow 1, lower left"); a picked
two-ended mark has a grip on each end. The tool, the pick, the "into" group and a pin tracer's zoom are view state. The
static page and a `media` with no gesture field draw the marks read-only: the picture's name lists them.

A `timeline`'s days are ISO, `end` the last one drawn, and its rows are `tracks` (`TimeRow`: `id`, `title`,
`subtitle`, `bars`), since `rows` is the field every walker reads as child blocks. Its day width is view state: fit
(24 to 48 px) by default, then 48, 32, 24, 16, 8 or 4 px from its zoom buttons; on the web the pointer drags from 24 px up, the
keys and named actions at every width. The static page draws it read-only.

A `chart`'s point moves by its series' `step`, else by what the format shows (100K for `money`, 0.1 for `percent`,
1 otherwise), and reads at that precision while grabbed (฿1.35M for a 50K step). The axis holds still during a drag,
so a point stops at its top; the app may grow it after the answer. A `stacked` or `donut` chart with `move` is unfit.
Each editable series is one Tab stop: Left and Right walk its points, then Space grabs, Up and Down nudge. Where
handles overlap the nearest point wins; a press released where it was is the chart's tap. The static page and a chart
with no `move` take no gesture. `fixtures/gesture/chart.json` holds the rules equal in Rust, TS and Swift.

A `table`'s `calc` maps a column to an `Expr` over its row's cells, worked out in column order (so one may read an
earlier one) as the user types, before anything is sent; group rows (`group: true`) head the items under them, carry
their subtotals (a cell the group row gives draws instead of its subtotal), and sort and filter with them; totals and the row count count items only. A group row with `fold` draws a toggle at its start that sends `fold` with `{row, open}` (the other state); a folded one draws only its header. A row's `tone` tints it with a bar at its start, and the columns its `estimated` names draw in the warn colour, italic. A table's `hide` drops its rows count (`count`) or its columns menu (`columns`). `fixtures/gesture/table.json`
holds the rules equal in Rust, TS and Swift. On a phone a row opens a sheet whose fields each send their own edit.
Every editable column (`edit: true`, not in `calc`) supports fill-down by default unless it sets `fill: false`. Omitted, `true`, or `"group"` stops at the next `group: true` header row (or fills all remaining item rows when ungrouped); `"all"` crosses group boundaries (skipping group headers, folded groups, and `fixed` rows). Dragging the cell's fill handle previews target rows with a status line (`"<value> → N rows · release to fill · Escape cancels"`), `Escape` cancels, `Ctrl/⌘+D` or `Alt+↓` fills to the end of the column's fill scope, and on a phone the row's edit sheet offers a `Fill down` action per fillable field; releasing or invoking sends one `edit` `CellEdit` action per filled cell.
A `pick` column's cells hold one of its `options`' `value`s and draw its `label`; sort, filter and `Column::shown`
(what an app's export writes) use the label, `calc` reads the value. Enter or a tap opens the options as a menu (arrow keys move, Enter picks, Esc cancels), a
typed value must be one of the values or nothing is sent, and on a phone the cell is the row's tag. A client older than
the `pick` kind draws the value as a text column.

The harness steps: `gesture` (`id`, `grab`, `via` and `reach`: the typed `[text]` for a cell, `[dx, dy]` px for `pointer`, `{dir, big}` nudges for
`keys`, step names for `action`) holds the action it sends until the next `answer` (confirms) or `refuse` (fails it).
The Swift harness runs `keys` and `action` through the rules and drops a `pointer`.

`expr` has `div`: two numbers give their quotient, anything else and a division by zero give `null`.
