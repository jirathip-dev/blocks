# image choice: module boundaries, what each renderer does, the statechart (#471)

## Which module gains what

No layer, ban or size rule in `.drover/arch.toml` changes. Each row stays inside what its layer may use today, and
every file is one kind's own file in a folder that is already collected.

| Module | Gains | Calls |
|---|---|---|
| `kind/parts.rs` | `src` on `ChoiceOption` | nothing |
| `kind/core/choice.rs` | `selected`, `Choice::tiled`, the `choice-icon` sample | `kind` only |
| `built.rs`, `tree.rs`, `behave.rs`, `wire.rs`, `patch.rs`, `diff.rs` | nothing: a `src` is checked as every link is, the tree and the ops are as they were | |
| `guard/` | nothing: `catalog/media` reads every `src` already | |
| `site/kind/choice.rs` | the tiles, the pressed state | `site/write.rs` (`link`, `submit`), which gains the picture inside a button |
| `web/src/render/kind/choice.ts` | the same | `render/dom.ts`, `render/act.ts` (`linkable`), the generated types |
| `web/react/src/kinds/choice.ts` | the same | `draw.ts`, `h.ts`, the core's `linkable` |
| `web/src/css/kind/choice.css` | the grid, the tile, the picture's box | the tokens |
| `swift/Sources/BlocksUI/Kind/Choice.swift` | the tiles, the selected trait | `Part/Picture.swift`, `ActButton`, the look |
| `crates/blocks-desktop/src/draw/choice.rs` | the selected option drawn pressed | `act::press`, `bidi::text`, as today |
| `site/src/kinds.rs` | the picker on the kinds page | the crate's builders |

## What every renderer does

| Renderer | Tiles | Selected | Picture | A tap |
|---|---|---|---|---|
| static page | `tiles` on the root; each `pick` button holds the picture, then the label | `on as-tint`, `aria-pressed`, the label's `as-picked-label` | an `<img>` for a `src` `write::link` allows, else an empty box | posts the form it posts today |
| HTML | the same markup | the same | `linkable`, else an empty box | `c.act` with today's values and the option's `confirm` |
| React | the same markup | the same | the same | `cx.act`, the same |
| SwiftUI | a `LazyVGrid` of adaptive columns, each tile an `ActButton` with today's `Source` | the look's lead colour, as a selected chip has it, and the selected trait | `Picture(src:, alt: nil)`; its missing state is the empty box | `act`, the same |
| egui | none: today's wrapped buttons, by label | `Button::selectable` | none (README question 1) | `act::send`, as today |

In every renderer `recommended`, `other`, `default` and `question` do what they do today, in both forms.

## The rules, each with its check

| Rule | Checked by |
|---|---|
| the three HTML writers write the same tiles | `fixtures/html/choice-icon.html`: `web/test/site.test.ts` compares the static page with the live render per fixture; `web/react/test/markup.test.ts` compares the adapter with the HTML renderer per fixture and on a case in `markup/choice.json` |
| every option has a role and a name; no picture lacks both `alt` and `aria-hidden` | `blocks-shot --check` (HTML and React), `blocks-snap --check` and `blocks-desk --check` on `fixtures/blocks/choice-icon.json`, the first two at 390 and 1440 |
| a renderer keeps no pick of its own | the script in `usage.md` part 5, run by each harness: the mark moves with the answer, never with the tap |
| the tap sends what a choice sends | the same script: the action out, compared across harnesses |
| a `src` is a link the crate allows | `Built::check`'s link fault over the fixtures; `catalog/media` for a model-written screen |
| long labels, no options and 200 tiles hold | the three stress files, through every harness's stress check |

## The statechart

One choice with `selected`. The selection lives in the app; a renderer has two states of its own, both short.

```mermaid
stateDiagram-v2
    [*] --> Shown: the screen names `selected`
    Shown --> Asking: tap an option that has a `confirm`
    Asking --> Shown: cancel
    Asking --> Sending: ok
    Shown --> Sending: tap an option (the selected one too)
    Sending --> Shown: answered, and the app's ops move `selected` or leave it
    Sending --> Shown: refused, the toast says why, `selected` as it was
```

| State | Drawn |
|---|---|
| Shown | the option whose `value` is `selected` is marked; the rest are not |
| Asking | the option's confirm, as any action's |
| Sending | the tapped option is busy, as any button whose action is out; the mark has not moved |

There is no optimistic state: an app icon change can fail or be cancelled on the device, and a mark that moved
early would have to move back. A choice with no `selected` has the same chart with nothing marked.
