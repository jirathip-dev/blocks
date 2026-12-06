# Boundaries and state

## Which module may call which

```mermaid
flowchart LR
    subgraph web [HTML and React]
        wk["render/kind/*.ts<br>react/src/kinds/*.ts"] --> wp["render/menu.ts<br>react/src/menu.ts"]
        wp --> wb["web/src/menu.ts"]
        wp --> wa["Ctx: act, tap"]
        shell["shell/mount.ts: the trail"] --> wp
    end
    subgraph site [static page]
        sk["site/kind/*.rs"] --> sm["site/menu.rs"] --> sw["site/write.rs"]
    end
    subgraph egui
        dk["draw/*.rs"] --> dm["menu.rs"] --> da["act.rs, bidi, look"]
    end
    subgraph swift [SwiftUI]
        vk["Kind/*.swift"] --> vp["Part/MenuButton.swift"] --> vi["MenuItems, ActButton"]
        ba["BlockActs: long press"] --> vi
    end
```

| Module | Owns | May use | Must not |
|---|---|---|---|
| a kind file (screen, row, card, composer), in any renderer | which of its fields are a menu, the button's label and where it sits | the menu part | write a popover, a popup or a `Menu`; handle a key; keep open state |
| `web/src/render/menu.ts`, `web/react/src/menu.ts` | the markup of `shapes.md`; turning acts and options into entries | `Ctx`, `web/src/menu.ts`, the generated words | know a kind |
| `web/src/menu.ts` | focus, the keys, type-ahead, closing on a pick, `aria-expanded` | the DOM | import a block type, `Ctx`, a renderer or the stream; place the popover (CSS does) |
| `web/src/css/base/menu.css` | placement, size, the rule, the check column, the fallback with no anchor positioning | tokens | a raw colour or size |
| `crates/blocks/src/site/menu.rs` | the same markup, and a chip as a radio group in the composer's form | `site/write.rs` | script |
| `crates/blocks-desktop/src/menu.rs` (layer `desktop-cx`) | the button, the popup, the keys egui lacks (Home, End, type-ahead), each entry's action in the pass's record | `act`, `bidi`, `look`, `cx`, `drawn` | be called from outside `draw/`; hand egui a label except through `bidi` |
| `swift/Sources/BlocksUI/Part/MenuButton.swift` | the `Menu`, its button, a chip's check marks, the ids of its entries | `MenuItems`, `ActButton`, `Part/Menu.swift` on watchOS | draw its own overlay |
| `swift/Sources/BlocksUI/BlockActs.swift` | the long press and right click, as today | `MenuItems` | |
| the guard, `rules/menu_nested.rs` | an entry with its own `menu` | the guard's `cx` | |

The bans in `adr.md` hold the first row: `popover`, `Popup::` and ` Menu {` may appear in the parts alone.

## What every renderer does

| | HTML | React | Static page | egui | SwiftUI |
|---|---|---|---|---|---|
| Opens with | the browser's `popovertarget` | the same | the same, no script | `Popup::menu` on the button's response | the system's `Menu` |
| Placed by | CSS anchor positioning | the same | the same | the popup's anchor and its alternatives | the system |
| One at a time | the browser (`popover` is `auto`) | the same | the same | egui holds one popup | the system |
| Outside click, Escape | the browser | the same | the same | the popup, set to close on a click outside | the system |
| Arrows, Home, End, type-ahead | `menu.ts` | `menu.ts` | none | egui's arrows; the part adds the rest | the system's, where the platform has them |
| A pick | `wired` closes, then the entry's `pick` | the same | a form post or a link; the page changes | the part closes, then `act` | the system closes, then `ActButton` |
| An op that changes the owner | the block is redrawn: the menu closes | kept open, entries updated | none | kept open, entries updated | kept open, entries updated |
| In a sheet or modal | inside the `<dialog>`, over it | the same | the same | a popup over the window | the system's |
| Shot open by the harness | yes | yes | one run with scripts off | yes | no |

## State: one menu

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open: the button (click, tap, Enter, Space, ArrowDown) / close any other menu, focus the checked entry or the first enabled one
    Open --> Open: ArrowDown, ArrowUp, Home, End, a letter / move focus among the enabled entries
    Open --> Open: a click on an entry that is off / nothing
    Open --> Closed: Escape, the button again / focus the button
    Open --> Closed: Tab / focus moves on from the button
    Open --> Closed: a click or tap outside, another menu opens
    Open --> Closed: the owner is hidden or removed, the screen is left
    Open --> Picked: an enabled entry (click, tap, Enter, Space)
    Picked --> Closed: close, focus the button, then run the entry
    Closed --> [*]
```

Only `Picked` sends anything, and it sends after the menu is closed. So whatever the entry opens (a confirm, a sheet,
a screen) opens over the owner, never over a menu: that is the whole of "one overlay deep" for a popover. No renderer
keeps this state itself: the browser, egui's memory or the system holds `Open`, and nothing about a menu is in the
screen's local state or on the wire.

## State: what an entry runs

```mermaid
stateDiagram-v2
    [*] --> Picked
    Picked --> Asking: the act has a confirm / the renderer's confirm, the one overlay
    Asking --> [*]: cancel / nothing sent
    Asking --> Running: ok
    Picked --> Running: no confirm
    Running --> [*]: tap / open, sheet, thread, link, copy or set, as a button's tap
    Running --> [*]: action / post it from the owner block, with its values
```

## State: a chip's option

```mermaid
stateDiagram-v2
    [*] --> Shown: the chip shows cur, or its name with none
    Shown --> Shown: pick the checked option / nothing
    Shown --> Sent: pick another, the composer has acts.model / post it with the chip's name and the option
    Sent --> Shown: the server's op changes cur / the chip shows it
    Sent --> Shown: the post fails / the chip still shows cur
    Shown --> Kept: pick another, no acts.model / the chip shows the pick
    Kept --> Kept: send a message / the pick rides in its values
    Kept --> Kept: pick again / the chip shows the new pick
```

With `acts.model` the server owns the value: the chip never shows a pick the server has not confirmed. SwiftUI sets
the pick locally as well today; its slice removes that.
