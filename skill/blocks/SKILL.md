---
name: blocks
description: Build a blocks screen as data: the kinds and their fields, the guard's rules, and example screens that pass them. Use it when writing or changing a screen.
---

# blocks

A screen is data: a `screen` or `modal` block of typed blocks, checked, then drawn by a renderer. Start a new screen from a page in `examples/` (each has no guard finding), build it from the kinds below, keep it clear of the rules in `rules.md`, and check it with `blocks check`. Setting up and reading the guard: `docs/guard.md` in the blocks repo.

## Kinds

- [`screen`](kinds/screen.md): A whole screen; on the web (HTML and React) its `title`, a Back control for `back` (it sends the action `back`) and its `actions` draw as one top bar that stays at the top while the blocks scroll, and no bar when all three are unset; `narrow` keeps the bar and blocks in one centred column of a capped width on wide screens (web); the Swift views and the desktop draw the title and actions and leave Back to the host app.
- [`modal`](kinds/modal.md): A box over a screen: a dialog dragged by its header, a fixed confirm or alert, or a tool window that resizes and folds to a pill.
- [`sheet`](kinds/sheet.md): The modal kind under its older name, drawn the same way: write `modal` in a new screen.
- [`section`](kinds/section.md): A titled group of blocks; with `fold`, its header folds it and the app keeps whether it is open.
- [`list`](kinds/list.md): A list of rows.
- [`row`](kinds/row.md): One row of a list; `key` (an issue ID) leads its title in muted text, `bar` draws a thin progress bar under its title and subtitle, its count shown in `value`.
- [`card`](kinds/card.md): A card: an ask, a run, a config or a proposal; `divider` draws a line between its header and its blocks.
- [`choice`](kinds/choice.md): Options to pick from: buttons that send an answer, a grid of pictures, or chips kept under a name.
- [`form`](kinds/form.md): A form of fields; also the `config` kind. `beside` draws a second button at the submit's leading side, the two at equal width (the desktop renderer stacks it under the submit).
- [`config`](kinds/config.md): Settings as fields: the form kind under its settings name. With `live`, React sends each edit about 300 ms after the last keystroke, and at once on leaving the field; the web, desktop and Swift renderers send on change only.
- [`secret`](kinds/secret.md): A secret's input: its value is never sent back.
- [`run`](kinds/run.md): A command the owner approves to run.
- [`button`](kinds/button.md): A button.
- [`chips`](kinds/chips.md): The choice kind's chips under their older name: write `choice` with its `name`.
- [`stat`](kinds/stat.md): Figures: a list of tiles, or one tile inline.
- [`text`](kinds/text.md): Text: short markdown, a tree of parts, or a plain styled line.
- [`images`](kinds/images.md): A strip of images.
- [`web`](kinds/web.md): A web view of a fixed height.
- [`diff`](kinds/diff.md): A file's diff; `trimmed` draws it as one row, and with `folded` its header folds it.
- [`editor`](kinds/editor.md): A text editor and its errors.
- [`scene`](kinds/scene.md): Lanes at work.
- [`diagram`](kinds/diagram.md): A diagram from its source, with counts and its nodes.
- [`composer`](kinds/composer.md): A message box: its send action, its chips and the messages queued; each send, queue or steer carries `values.nonce`, a fresh random id a retry repeats.
- [`lines`](kinds/lines.md): Repeating rows of fields with add and remove, running totals and a balance check.
- [`prose`](kinds/prose.md): The text kind's parts under their older name: write `text` with the same `parts`.
- [`hero`](kinds/hero.md): A page's opening: a title, a line, a picture and its actions.
- [`media`](kinds/media.md): A picture or a video of a known size.
- [`nav`](kinds/nav.md): Navigation: a side nav (an icon rail that opens on hover or pin, a drawer on a phone; `pinned` starts it pinned on wide screens until the user's own pin), or with `variant` "bar" one row of links.
- [`sidebar`](kinds/sidebar.md): The nav kind's side nav under its older name: write `nav`.
- [`island`](kinds/island.md): A client component the app hosts: its props in, its named events out.
- [`table`](kinds/table.md): A data table: typed columns, rows by id, sort, filter, totals, row select and export.
- [`steps`](kinds/steps.md): A stepper of named steps with its current one; `style` "dots" draws a compact track of dots (the desktop renderer draws the normal stepper).
- [`chart`](kinds/chart.md): A chart: series over named x values, or with the word `plot`, `box` or `heat` a line plot, a box plot or a heat map.
- [`toast`](kinds/toast.md): A short line after an action, in a tone, with an optional undo: an answer's toast, or drawn where it sits.
- [`pages`](kinds/pages.md): A document as the app's server drew it, one picture a page: paged and zoomed in the view, with its PDF.
- [`timeline`](kinds/timeline.md): Rows of bars on a day axis from `from` to `to` (ISO days); `move`, `stretch` and `draw` each send a `DaySpan`.
- [`import`](kinds/import.md): A spreadsheet import the app's server reads: upload a file, check the column match and the row errors, confirm one action.
- [`message`](kinds/message.md): One message of a conversation: who said it, what was said as blocks, and its attachments.
- [`tool`](kinds/tool.md): One tool call: its name, a one-line summary, its state, and a body and blocks shown when it is opened.
- [`boxplot`](kinds/boxplot.md): The chart kind's box plot under its older name: write `chart` with the word `box`.
- [`heat`](kinds/heat.md): The chart kind's heat map under its older name: write `chart` with the word `heat`.
- [`plot`](kinds/plot.md): The chart kind's plot under its older name: write `chart` with the word `plot`.
- [`glance`](kinds/glance.md): What an island and a widget show of one thing: a head every form draws from, and each form's own part.
- [`gauge`](kinds/gauge.md): One value from 0 to 100 on a face, with its number, named marks and small gauges beside it.
- [`terminal`](kinds/terminal.md): A live terminal: a grid of styled rows its source keeps, a cursor, and what is typed sent as one action.

## More

- `rules.md`: every guard rule, what fires it and its fix
- `examples/`: whole screens with no finding
- `evals/`: prompts and what a screen built for each must hold
- `testing.md`: a Rust feature test of a screen and an answer
- `extensions.md`: an app's and its packages' own kinds in one bundle
