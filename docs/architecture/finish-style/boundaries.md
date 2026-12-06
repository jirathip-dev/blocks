# finish style: who may call whom (#469)

## 1. The modules

```
the app ── .finishStyle(finish, style) ──▶ the registry (environment, private to Finish/FinishStyle.swift)
                                                  │ looked up by
BlocksUI/Kind/<Kind>.swift ── calls ──▶ Finish/<X>Finish.swift ── finished(facts) { today's paint } ──▶ the seam
                                                                                                         │
                                          the app's style.body(part)  ◀── a style is registered ─────────┤
                                          today's paint               ◀── none is ───────────────────────┤
                                          WornFinishes (the harness)  ◀── either way ────────────────────┘
ActButton ── .pressable ──▶ Finish/Pressed.swift ── the held state, down the environment ──▶ the seam
```

| Module | May use | May not | Enforced by |
|---|---|---|---|
| an app | `FinishStyle`, `FinishPart`, `.finishStyle`, `Finish`, the `look` entry | building a `FinishPart`; replacing a kind's view | no public initialiser; `AppBlocks` refuses a core kind's name, as today |
| `Finish/FinishStyle.swift` | the registry, `WornFinishes`, the pressed entry | a kind's types; a style value: it paints nothing itself | the registry and `wears` are `fileprivate` to it; it holds no paint to review |
| `Finish/<X>Finish.swift` | `look.style`, `finished`, another finish's helper on its plain path | looking a style up itself; reporting a finish outside `finished` | the compiler: both are private to the seam |
| `Finish/Pressed.swift` | the pressed entry, a `Scale` token for the dim | which finish or kind is under the button | it reads one preference: "a ground part here was drawn by an app's style" |
| `BlocksUI/Kind/**`, `Field/**`, `Part/**`, `Glance/**`, the rest | the helpers in `Finish/`, `.pressable` | `finished`, the pressed entry, the registry | two new `[[ban]]`s; the compiler for the registry |
| `BlocksSnapshot` | `.finishStyle`, `.held`, `WornFinishes` | judging a style: it draws and reports | the tests in section 4 |

A finish file never asks whether a style is registered, and a style never learns which kind its part belongs to.
An app that must know the kind wraps the block: that is `.blockStyle`, which stays as it is.

## 2. One part's drawing

```mermaid
stateDiagram-v2
    [*] --> Plain: no style for its finish above it
    [*] --> Styled: a style for its finish above it
    Plain --> Styled: the app adds .finishStyle above / the part is built again
    Styled --> Plain: the modifier goes / the part is built again
    Styled --> Styled: a nearer .finishStyle for the same finish / the nearest draws
    Plain --> Plain: the look changes / Blocks' paint follows the look
    Styled --> Styled: the look changes / the style reads the look entry if it wants to
    Plain --> [*]: the block is removed
    Styled --> [*]: the block is removed
```

- In both states the part is reported as wearing its finish, settles in the build-up and keeps its accessibility
  name and its act: those sit outside the choice.
- `Plain` to `Styled` builds the part's views again, so local state under it (an open fold, a typed draft) resets.
  An app registers at its root, once; nothing in Blocks registers or removes a style.
- Whether a part wears the finish at all is still the part's own state (#392's chart): the look and the registry
  never change it.

## 3. One press

Which button style a BlocksUI button uses is fixed by the registry above it; what a press draws is fixed by what is
under the label.

| Above the button | Under its label | At rest | Held | Disabled |
|---|---|---|---|---|
| no style for `surface`, `tint` or `button` | anything | as today | the plain button style's dim, as today | the plain button style's dim, as today |
| a style for one of them | no ground part drawn by an app's style | the same pixels | Blocks dims the whole label, one token | Blocks dims the whole label, the same token |
| a style for one of them | a ground part drawn by an app's style | the style's | the styles draw it: `part.isPressed` is true for every part under the label | the styles draw it: SwiftUI's `isEnabled` |

```mermaid
stateDiagram-v2
    [*] --> Rest
    Rest --> Held: finger or pointer down on the button
    Held --> Rest: up inside / the act fires
    Held --> Rest: dragged off, or the scroll takes it / nothing fires
    Rest --> Disabled: its act is sent or locked
    Disabled --> Rest: the act is free again
    state Held {
        [*] --> AppDraws: a ground part under the label is the app's
        [*] --> BlocksDims: none is
    }
```

- A ground is `surface`, `tint` or `button`. A label's or a mark's style under the label does not take the press
  over: an app that only sets a face keeps Blocks' dim.
- The plain button style stays while nothing is registered because its held and disabled looks are the system's:
  Blocks cannot redraw them pixel for pixel, and the AC is that nothing changes.
- A glance form's links and intent buttons keep the plain style always: the system archives the form and there is
  no held state to hand over. Its parts still draw through a registered style.

## 4. What is checked

| What must hold | Enforcer |
|---|---|
| no style registered: every snapshot unchanged | the gates that exist, which all run with none: `fixtures/trees/swift`, `blocks-snap --check`, the measured look check, `WornTests` |
| a worn part draws through its style | the compiler: `wears` is private to `finished`. `FinishStyleTests`: under a recording style on all 15 finishes, over every `fixtures/blocks` file, the finishes the style was called for equal the run's `worn` report, kind by kind |
| a style replaces the paint and keeps the content | `FinishStyleTests`: a card under a flat `surface` style has no pixel of the card colour or the edge inside its tile, and its tree (roles, names, bounds) equals the plain run's |
| a label's style gets its size and weight; Blocks' font is the default | `FinishStyleTests`: a style that returns `part.content` unchanged draws the plain run's PNG, for every label role a fixture wears |
| a held button with an app's ground gives `isPressed`; one without it dims | `FinishStyleTests` with `Snapshot.held`: the style's held colour is in the shot; a button with no styled ground differs from its rest shot |
| no kind reaches the seam or the pressed entry | the two `[[ban]]`s in `adr.md` |
| an app's style hides no block | the app's own headless run with its styles (`Snapshot.finishStyle`), where a block squeezed to nothing fails `--check`, as for a `BlockStyle` |
