# backdrop: module boundaries and state

## Who may call whom

```
crate   kind/backdrop.rs ─────────► kind (wire!, words!, Fit)      types and their fit; no layout, no clock
        kind/core/{section,hero}.rs ► kind/backdrop.rs              the field and its fit call
        built/land.rs ────────────► (the built walk)                Fault::Land: land.on is a block on the screen, outside the holder
        site/backdrop.rs ─────────► site/write                      the static layer; no JS, no perch
        site/kind/{section,hero}.rs ► site/backdrop.rs
web     render/backdrop.ts ───────► render/dom, gen/types           builds the layer from the field; pure DOM build
        render/kind/{section,hero}.ts ► render/backdrop.ts, backdrop.ts (start/stop on mount/unmount)
        core/backdrop.ts ─────────► (nothing)                       the maths: progress, pose; no DOM, unit-tested
        backdrop.ts ──────────────► core/backdrop.ts                the live loop: listeners, rAF, observers, perches
react   react/src/backdrop.ts ────► web's render/backdrop.ts markup, backdrop.ts in an effect
        react/src/kinds/{section,hero}.ts ► react/src/backdrop.ts
swift   BlocksUI/Backdrop.swift ◄── Kind/Section.swift, Kind/Hero.swift   the still: rest spots and perches
shot    web/shot/probe/overlap.ts                                   reads item and holder-content boxes in the page
```

- `backdrop.ts` is the only module that reads layout or the clock for the layer, and the only one that touches an
  item's `transform`, its `hidden` frame, or a perch.
- `backdrop.ts` never reads the model; it reads the markup's `--x`, `--depth`, `data-land` (the renderer wrote them).
- `land.on` is an id, checked by `Built::check`, found by the loop with `[data-id="…"]` (else `#…`) in the screen root.
- No renderer draws or removes `.bd-perch`: the web renderer's patch replaces whole elements (the loop
  re-perches), and React never holds the perch or a landing item's frames in its tree (below).

### React and the moved items

React renders the layer's items; the loop moves a landing item's element into the target's perch. To keep React's
tree true, the React layer renders each landing item as an empty placeholder `<div class="bd-i" data-slot>` and the
loop builds the item's frames itself, from the placeholder's data, inside the perch or the slot. So React owns the
placeholders, the loop owns the frames and the perches, and neither removes the other's nodes. The test:

```ts
// web/react/test/backdrop.test.ts
test("a target re-rendered while an item is perched gets its perch back and React logs no error", ...);
// mount the sample, settle with Reduce Motion (items perched), re-render the `mac` card with a new key and with a
// changed title; after one frame each landing item sits in `mac`'s .bd-perch again, console.error was never called,
// and unmounting removes every perch.
```

## One frame, motion allowed

```
pointermove / scroll ──► mark dirty ──► one rAF ──► for each item on screen: pose() ──► write transform (+ frame)
resize / ResizeObserver(holder, targets) / screen-root mutation ──► layout pass: read boxes, rest and perch spots
IntersectionObserver(holder, targets) ──► none visible: no rAF, no blink timers
document hidden ──► no blink timers
```

Reads happen only in the layout pass; a frame only writes. That is what holds 16.7 ms with 32 items.

## Statechart: the layer

```
            ┌──────────── matchMedia(reduce) flips ─────────────┐
            ▼                                                    │
  ┌──────┐ mount  ┌──────────────────────────┐  reduce ┌─────────┴──┐
  │static├───────►│ motion                   │────────►│ still      │
  │(SSR) │        │  idle ⇄ running(rAF)     │◄────────│ one layout │
  └──────┘        │  hidden: no rAF, no blink│  allow  │ pass, no   │
                  └────────────┬─────────────┘         │ listeners  │
                               │ unmount / holder folds└─────┬──────┘
                               ▼                             │ unmount
                     (stopped: listeners, observers, perches removed)
```

`static` is the server's markup before the module loads, and the no-JS page: items at rest, none perched.

## Statechart: an item with `land` (motion)

```
          p ≤ 0.25            0.25 < p < 1              p ≥ 1
  ┌──────────────┐  p>0.25  ┌──────────────┐  p≥1   ┌──────────────┐
  │ resting      ├─────────►│ flying(t)    ├───────►│ perched      │
  │ in its slot, │◄─────────┤ in the layer,│◄───────┤ in target's  │
  │ drifting     │  p≤0.25  │ arc          │  p<1   │ .bd-perch    │
  └──────────────┘          └──────────────┘        └──────┬───────┘
                                                           │ target's element replaced
         target gone ── from any state ──► resting         ▼
         until it is back                           perched (re-perched on the next layout pass)
```

- Flying is drawn in the layer, which does not clip, so the item crosses into the next section on its way. An item
  never lands while its target is missing or `display:none`.
- Perched, it rides the target with no frame work, still faces the pointer and blinks, at depth 100.
- Still (Reduce Motion): every landing item is `perched`, every other `resting` at `p = 0`, no pointer.

## The rules and their enforcers

| Rule | Enforced by |
|---|---|
| items never cover the holder's words or buttons | `render/overlap` in `blocks check --shot` at 390 and 1440; its bad fixture |
| a landing id exists, outside the holder | `Built::check` → `Fault::Land`; the CI test over the fixtures |
| per frame only `transform` changes | `css/motion` on `backdrop.css`; the frame budget test |
| Reduce Motion is still | `web/test/backdrop.test.ts` with `reducedMotion: "reduce"` |
| a perch survives a target redraw, React untouched | `web/react/test/backdrop.test.ts` |
| decorative images are hidden from readers | `blocks-shot --check`'s image rule; `alt=""` + `aria-hidden` |
| no raw sizes or colours | the web lint: sizes and shadow from style and scheme tokens |
