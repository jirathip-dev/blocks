# Extending: when blocks lacks a look

When an app needs a look blocks does not give, it climbs this ladder and stops at the first step that works.
It never writes its own copy of a core kind.

## 1. A token

Set it in the app's `Scheme` (colours: `tokens`) or `Style` (type, space, radius, motion, surface, fills: `tint`, `outline` or `solid`).
Every renderer reads the same tokens, so one change reaches the web page, the static site and SwiftUI.

Example: buttons look too round. Set a smaller `radius` in the app's `Style`; no kind changes.

## 2. A finish, drawn the app's way

When the look is the app's own drawing and not a value: a shader on every tile, its own button, its own label face.
A finish is a named way the look draws a part: `surface`, `tint`, `button`, `mark`, `gauge` and a label for each role.

- Web: style the finish's class in the app's stylesheet.
- SwiftUI: register a style for the finish; it paints every part that wears it.

The kind still lays the part out, and no kind's view is replaced.

```css
.as-surface { background: var(--panel-shader); border: none; }
```

```swift
struct PanelSurface: FinishStyle {
    func body(_ part: FinishPart) -> some View {
        part.content.background(PanelShader(corner: part.radius, accent: part.tint))
    }
}

BlocksView(screen, source: source, act: send)
    .finishStyle(.surface, PanelSurface())
    .finishStyle(.headerLabel, BrandLabel())
```

A finish with no style draws as before. `part.content` arrives laid out and unpainted; a label's style also gets
its `text`, `size` and `weight`, a ground's (`surface`, `tint`, `button`) its `radius`, `tint`, `variant` and
`isPressed`, and a gauge's face how full it is (`part.fraction`, on the web `--fraction`) with, on the main face
(`primary`), the number as its `content` and `text`.

## 3. A named variant

When no token gives the look, a design-first issue in this repo adds a name to the kind's typed list
(`Tone`, `CardKind` and the like), drawn in every renderer in the same PR.

Example: a card needs a "receipt" look. The issue adds `receipt` to `CardKind`, with its design,
and the web, site and SwiftUI renderers each draw it.

## 4. A new core kind

When two apps need the block, or one app needs it on many screens. Design first, then one PR in this repo
that adds the kind to every renderer (`docs/architecture/blocks/usage.md`, "A new core kind").

Example: two apps each show a score on a scale. The `gauge` kind landed here (#470), and both use it.

## 5. The app's own kind, or an island

For one app only. It is a box: props in, events out, and a fallback that every other client draws.

- An app kind: registered per language (`AppBlock` on its server, `mount({ blocks })` on its page,
  `.appBlocks` in its Swift app).
- An island: a custom element the page defines; `props` in, a named `blocks-event` out, its fallback until it loads.
  On the web, an element with `data-share="<id>"` inside an opening modal or sheet grows out of the element with the
  same id on the page, gets a `blocks-landed` event when it lands and moves back on close; with Reduce Motion it is
  in place and lands at once. Other renderers open the sheet plainly.

Example: one app draws a seating map. It registers a `seats` kind with a plain row as its fallback.

## Never replace a core kind

An app never replaces a core kind's view, in any renderer. Each one refuses it:

- Rust: `Built::check` returns `Fault::Clash` for an app kind named like a core kind.
- Web: `mount({ blocks })` with a core kind's name does not compile.
- SwiftUI: `AppBlocks` throws `.clash`.

A SwiftUI or desktop wrap (`.blockStyle`) decorates a kind; it does not hide its content.
