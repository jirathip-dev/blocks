# terminal: module boundaries, what stays in the view, statecharts (#499)

## Which module gains what

No layer in `arch.toml` changes. Each row stays inside what its layer may use today.

| Module | Slice | Gains | Calls |
|---|---|---|---|
| `kind/core/terminal.rs` | T1 | the types of `shapes.md`; `unfit`, `paint`, `fallback`, `colour`, `fit`, `typed`, `batch`, `copied`, `column`; the samples | `parts.rs`'s `Page` |
| `wire.rs` | T1 | `Op::Paint`; `old`'s arm | `kind` |
| `patch.rs` | T1 | `apply`'s arm | `Terminal::paint` |
| `diff.rs` | T1 | the `paint` of two terminals | `kind`, `wire`, `patch` |
| `built.rs`, `tree.rs` | T1 | `Terminal::unfit`; the `log` role; the `key` and `paste` steps | `kind` |
| `shelf.rs`, `mirror.rs`, `web/src/stream.ts` | | nothing | |
| `web/src/core/kind/terminal.ts` | T1 | the rules' TS ports | the generated types |
| `web/src/core/apply.ts`, `web/src/patch.ts` | T1 | the `paint` arm; one `case` that marks the block for the late draw, as `points` | `core/kind/terminal.ts` |
| `swift/Sources/Blocks/Kind/Terminal+Rules.swift`, `Walk.swift`, `Apply.swift` | T1 | the rules' Swift ports; the typed walk's arm; the `paint` arm | the generated types |
| the three harnesses | T1 | the `key` and `paste` steps, which a fallback ignores | |
| `site/kind/terminal.rs`, `web/src/render/kind/terminal.ts`, `web/src/css/kind/terminal.css` | T2 | the static rows; draw, `sync` and typing; the look | the TS rules, `Ctx.act`, `Ctx.tap` |
| `web/src/shell/host.ts` | T2 | hands the patcher `sync: { terminal }`, beside `plot` | `render/kind/terminal.ts` |
| `web/react/src/kinds/terminal.ts` | T3 | the React view | the TS rules, `act.ts` |
| `crates/blocks-desktop/src/draw/terminal.rs` | T4 | the egui view | the Rust rules, `act::send`, `act::tap` |
| `swift/Sources/BlocksUI/Kind/Terminal.swift` | T5 | the SwiftUI view | the Swift rules, the view's `act` |

Who may call whom:

```text
the source (the terminal service)  ──updates──▶  the app's adapter  ──put, or its own paint──▶  blocks' stream  ──frames──▶  the view
the source (the terminal service)  ◀──calls────  the app's adapter  ◀──────────── one Action ──────────────────────────────  the view
```

- A view calls the shared rules and the host's `act` and `tap`. It calls no transport, no clock but its
  host's timers, and no other kind's view.
- The shared rules call nothing: no time, no I/O, no pixels but the four numbers `fit` is handed.
- The adapter is the app's, outside blocks. blocks never imports the terminal service.

## The rules, each with its check

| Rule | Checked by |
|---|---|
| A view never reads an escape code or measures a character: a run starts at the sum of the `column`s before it | `fixtures/terminal/`: the wide-character sample's box edge sits in its column in every renderer's tree and shot |
| A client changes no row by itself | `fixtures/terminal/stream.json`: three languages end on the crate's screen |
| Every renderer sends the same events for the same input | the stage script of `usage.md` part 6: one expected `sent` for all four, but for each harness's own fit and the keys row a desktop lacks |
| A read-only terminal sends nothing typed | the same script on `terminal-watch`: `sent` holds the `earlier` action alone |
| Nothing typed is stored | review, and a test per renderer: after the script, its store and its drafts hold no key of the terminal |
| A view writes no raw colour for 0 to 15 | the token lints that exist; the generated table is the one place |
| The patcher names no kind | `patch.ts`'s 200-line limit; the host hands it the table of in-place views |
| A terminal is drawn once per frame, changed rows only | HTML: the stream fixture with every frame in 16.7 ms and each patch in 4 ms. Swift: each frame applied in 2 ms |

## What stays in the view

None of this is in the block, in an op or in an action; a renderer keeps it per terminal id and drops it when
the block goes.

| State | Rule |
|---|---|
| where the reader is scrolled to | statechart 1 |
| the selection | by characters within rows; a selected row painted again keeps it while its text (its runs' text joined, pens ignored) is unchanged, else loses it; `copied` says what a copy holds |
| focus | a tap or click in the grid takes it, and on a link also opens the link; the cursor is hollow without it |
| the armed `ctrl` of the keys row | arms the next character typed, then lets go |
| the font size | the look's code face and size; a pinch on a touch screen sets 8 to 28 px; a change fits again |
| the batch not yet sent | statechart 2; never written to the draft store |
| the last size sent | statechart 3 |

## Statechart 1: the reader

```mermaid
stateDiagram-v2
    [*] --> Following
    Following --> Following: paint, the view stays on the last row
    Following --> Reading: the reader scrolls up
    Reading --> Reading: paint, the rows in view do not move
    Reading --> Asking: the top of history comes into view, and earlier is set
    Asking --> Reading: history grew, the rows in view do not move
    Asking --> Refused: the action failed
    Refused --> Asking: retry
    Reading --> Following: the reader scrolls to the end, taps latest, or types
```

`Asking` sends the `earlier` action once per cursor, as a list's next page does (`render/more.ts`). A read-only
terminal has the same chart; only its last arrow lacks "or types".

## Statechart 2: what is typed

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Held: an event
    Held --> Held: an event in the same display frame, batch joins it
    Held --> Sending: the frame ends, one action goes out
    Sending --> Sending: an event, kept behind the one in flight
    Sending --> Sending: answered, and events wait, the next action goes out
    Sending --> Idle: answered, nothing waits
    Sending --> Idle: failed, the batch and what waits are dropped, the answer's toast says why
```

A terminal with no `input` never leaves `Idle`: every event is dropped where it is made. The egui stage has no
answer to wait for: it hands the app one action per pass with that pass's events, and the app's transport keeps
their order.

## Statechart 3: the size and the focus

```mermaid
stateDiagram-v2
    [*] --> Blurred
    Blurred --> Focused: a tap or click in the grid, sends focus, and resize when the fit is not the grid
    Focused --> Blurred: focus leaves, sends blur
    Focused --> Settling: the box or the font size changed
    Blurred --> Settling: the box or the font size changed
    Settling --> Settling: it changed again, the 300 ms start over
    Settling --> Focused: 300 ms passed with focus, sends resize when fit is not the last size sent
    Settling --> Blurred: 300 ms passed without focus, sends resize when fit is not the last size sent
```

The first draw counts as a change of the box. A terminal with no `input` sends none of this. A view never
sends a size because the grid differs from its fit: only its own fit changing, or focus gained, sends one.

## At 390

| | Rule |
|---|---|
| The grid | drawn at the block's `cols` and rows whatever the box is: wider scrolls sideways, smaller sits top left |
| The keys row | on a device whose keyboard is on the screen, for a terminal with `input`: `esc`, `tab`, `ctrl`, `←`, `↓`, `↑`, `→`, `^C`, `paste`; under the grid, above the keyboard; it scrolls sideways before it wraps |
| A key of the row | sends its `key` event and leaves the typing focus where it was; each has a name (`escape`, `control C`) and the size of any blocks button |
| `ctrl` | pressed once it is armed and says so; the next character goes out as a `key` with `ctrl`, then it lets go |
| `paste` | the clipboard's text as `paste`; where the platform refuses the clipboard, a text box to paste into |
| Typing | a tap in the grid opens the keyboard; autocorrect, capitals and suggestions are off |
| Read-only | no keys row, no keyboard; it selects, copies, scrolls and fetches earlier lines |
| egui | no keys row: a desktop has the keys |
