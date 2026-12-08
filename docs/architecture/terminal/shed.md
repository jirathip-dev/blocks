# terminal: how the terminal service's screen stream maps to it, and its issue (#499)

Read at the terminal service's `b10f48da`. The adapter is the app's (the chat app's server, the terminal service's
desktop app); blocks never imports the terminal service.

## In: `screen.watch` to `Paint`

| the terminal service's `ScreenUpdate` | blocks |
|---|---|
| `seq` | the adapter's own: the `since` of its next `screen.watch` |
| `full`, with `rows` and `cols` | `size`: the client empties the grid, then takes the rows |
| `lines`: `row`, `runs` | `rows`: `at`, `runs` |
| a run's `text`, `fg`, `bg`, `bold`, `italic`, `underline`, `inverse` | the same names; a flag that is false is left out |
| a colour: an index, or `[r, g, b]`; `null` | the same form; left out |
| `cursor`: `[row, col]` | `cursor`: `row`, `col`; held inside the grid by the adapter |
| `scrollback`, a count | `earlier` is set while it is over the rows of `history` held |
| the terminal's name and command (`get`) | `title` |
| the chat app's owner label, or the app's own rule | `input`, or none |

One update is one `Paint`. The adapter applies it to its own block with `Terminal::paint` and puts the screen,
or hands the op to its view (`usage.md` parts 2 and 5).

## Out: an event to a terminal-service call

| blocks | the terminal service today |
|---|---|
| `text` | `terminal.input` with the text |
| `key` | `terminal.keys` with one name: `ctrl+c` for `c` with `ctrl`, `shift+tab`, `pageup` for `page-up`, the rest as named |
| `paste` | `send` with `no_enter`, and `draft_wait` 0: the terminal service brackets it when the program asked for that |
| `resize` | `terminal.resize` |
| `focus`, `blur` | nothing; the app may use them to pick whose size a shared shell takes |
| the `earlier` action | `read` with `history`: plain text, all of it; the adapter cuts a page and makes each line a row of one run |
| rows that left the top, for `scrolled` | `read` with `history` and `since`: the lines since the last read, as plain text |

A key the terminal service does not know (`alt` with anything, `shift` with an arrow, `f1` to `f12`, `insert`) is
refused by the terminal service with `UnknownKey`; the adapter drops it.

## The terminal-service issue

One issue in the terminal service, for T7. None of it blocks the blocks slices or the chat app's move: the last column
is what a terminal does until it lands.

| the terminal service gains | So that | Until then |
|---|---|---|
| the cursor's visibility and shape in `ScreenUpdate` | a program that hides its cursor, or asks for a bar, looks right | always a visible block, as the chat app's tab draws today |
| the title a program sets (OSC 0 and 2) in `ScreenUpdate` | `title` follows the program | the terminal's name and command |
| a run's width in cells when it is not one per character | a wide or a combining character keeps the row in line in every renderer | no `cells`: a row with wide characters can run out of line, as today |
| the rows that left the top in each update, as runs | `history` stays joined to the screen, in colour, with no second call | plain text by `read` with `since` |
| a read of history by range, as runs | `earlier` pages are in colour and cost a page, not the whole scrollback | plain text, all of it, cut by the adapter |
| a run's `link`: OSC 8, and the URLs the terminal service finds in a row | links in output | nothing is a link, as today |
| key names with `alt` and `shift`, `f1` to `f12`, `insert`; a `terminal.paste` | every `key` event has a terminal-service name; a paste needs no `send` options | those keys are dropped; `send` as above |

Not asked of the terminal service: the mouse (no `mouse` event in the kind yet), and reflow on resize (it sends a
full frame after a resize, which `size` carries).
