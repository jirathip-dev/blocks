# finish style: how the callers read (#469)

Every sketch is the code after the PR. A name not in the tree today is new.

## 1. An app registers its look

```swift
BlocksView(screen, source: source, act: send)
    .blocksLook(look)
    .finishStyle(.surface, PanelSurface())
    .finishStyle(.button, PanelButton())
    .finishStyle(.headerLabel, BrandLabel())
    .finishStyle(.sectionLabel, BrandLabel())
```

A finish with no style draws as today. A style set nearer the blocks replaces one set further out, for that finish only.

## 2. A surface: the app paints the ground

```swift
struct PanelSurface: FinishStyle {
    func body(_ part: FinishPart) -> some View {
        part.content.background(PanelShader(corner: part.radius, accent: part.tint))
    }
}
```

`part.content` is what the kind put in the tile, padded and sized, with no ground. Blocks draws no card colour, no
edge, no glass and no stripe under it. `part.tint` is a card's kind colour, where the kind has one.

## 3. A button: variant, colour, press

```swift
struct PanelButton: FinishStyle {
    func body(_ part: FinishPart) -> some View {
        let filled = part.variant == .primary
        part.content
            .foregroundStyle(filled ? Brand.onAccent : part.tint ?? Brand.ink)
            .background(ButtonShader(filled: filled, held: part.isPressed, tint: part.tint), in: .rect(cornerRadius: part.radius))
    }
}
```

The content is the button's label, already padded to the button's size. Its text is a `button-label` part, so the
app's label style, if it has one, has drawn it. A disabled button is SwiftUI's own `isEnabled`, read in a view the
style returns.

## 4. A label: the look's face

```swift
struct BrandLabel: FinishStyle {
    func body(_ part: FinishPart) -> some View {
        part.content.font(.custom("Departure Mono", size: part.size).weight(part.weight)).tracking(0.4)
    }
}
```

`part.content` is the text after the look's case, prefix and suffix; `part.text` is the same string. Blocks sets its
own font around the style's result, so a style that sets none keeps Blocks' type, and the colour the kind gave the
label still applies unless the style sets one.

## 5. A kind: nothing new to call

```swift
VStack(alignment: .leading, spacing: 8) {
    if let title = block.title { LookText(.section, title, 12).foregroundStyle(look.palette.mute) }
    content()
}
.padding(12).frame(maxWidth: .infinity, alignment: .leading)
.surface(look, radius: 16)
```

Two calls change shape, for every kind that makes them:

```swift
LookText(.header, header, 12, .semibold)
```

```swift
.surface(look, radius: 20, stripe: tint)
```

`LookText` owns its size and weight, since the style needs them; `.ui(…)` after a `LookText` goes. `View.stripe` is
deleted: a card's stripe is part of how its surface is painted.

## 6. A finish file: the part, then today's paint

```swift
extension View {
    internal func surface(_ look: Look, radius: CGFloat = 22, interactive: Bool = false, stripe: Color? = nil) -> some View {
        finished(.ground(.surface, radius: Surfaced.corner(look, radius), tint: stripe)) {
            $0.modifier(Surfaced(look: look, radius: radius, interactive: interactive, stripe: stripe))
        }
        .modifier(Settled(look: look, still: interactive))
    }
}
```

```swift
internal var body: some View {
    let shown = look.label(role, text)
    Text(shown).finished(.lettered(finish, shown, size, weight)) { $0 }.ui(size, weight, look)
}
```

`finished` is the seam: it draws the app's style when one is registered, the closure when none is, and reports the
finish as worn either way. The closure is the code that is in the file today.

## 7. A button that holds a part

```swift
Button { … } label: { label }.pressable(sends)
```

In place of `.buttonStyle(.plain)` in `ActButton`, and on the two bare buttons whose label is a `CardButton` (a
card's main button, the composer's send).

## 8. A test, and an app's headless gate

```swift
let run = try Snapshot(card).finishStyle(.surface, Flat()).finishStyle(.button, Flat()).held(["approve"]).run([])
```

`Snapshot.finishStyle` is public, as `Snapshot.blockStyle` is, so an app's headless run draws with its own styles and
`--check` fails a style that squeezes a block to nothing. `.held` draws the buttons that send these acts as held, as
`.opened` draws a tool open: for the harness.

## 9. `docs/extending.md`: a new step 2, the old 2 to 4 move down

```markdown
## 2. A finish, drawn the app's way

When the look is the app's own drawing and not a value: a shader on every tile, its own button, its own label face.
A finish is a named way the look draws a part: `surface`, `tint`, `button`, `mark` and a label for each role.

- Web: style the finish's class in the app's stylesheet.
- SwiftUI: register a style for the finish; it paints every part that wears it.

The kind still lays the part out, and no kind's view is replaced.
```

With one CSS example (`.as-surface { … }`) and one Swift example (section 1 and 2 above) under it.
