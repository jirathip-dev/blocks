# finish style: the shapes (#469)

## 1. Where things live

```
crates/blocks/src/theme/finish.rs            Variant::ALL                                    one line
crates/blocks/src/codegen/swift.rs           writes Finish.Variant beside Finish             F1
swift/Sources/Blocks/Gen/Style.swift         + Finish.Variant                                generated
swift/Sources/BlocksUI/Finish/
  FinishStyle.swift    FinishStyle, FinishPart, .finishStyle, the registry, finished()       new, F1
  Pressed.swift        the button style, .pressable, .held                                   new, F3
  Worn.swift           WornFinishes only: wears() moves into FinishStyle.swift, private      F1
  SurfaceFinish.swift, TintFinish.swift, ButtonFinish.swift, MarkFinish.swift, LabelFinish.swift
                       each builds its part and keeps today's paint as the plain path        F2
swift/Sources/BlocksUI/ActButton.swift       .pressable in place of .buttonStyle(.plain)     F3
swift/Sources/BlocksSnapshot/Snapshot.swift  + finishStyle, held                             F4
swift/Tests/BlocksTests/FinishStyleTests.swift                                               new, F4
```

`AppBlocks.swift` (shared, 95 of 100 lines) is not touched: the public names live in the collected `Finish/` folder.

## 2. The public shapes

```swift
/// How an app draws every part that wears one finish.
public protocol FinishStyle: Sendable {
    associatedtype Body: View
    @ViewBuilder @MainActor func body(_ part: FinishPart) -> Body
}

/// One part, as its finish's style is handed it.
public struct FinishPart {
    public let finish: Finish
    public let content: AnyView
    public let variant: Finish.Variant?
    public let tint: Color?
    public let radius: CGFloat
    public let isPressed: Bool
    public let text: String?
    public let size: CGFloat
    public let weight: Font.Weight

    /// The radius of a pill: larger than any pill is tall, so a rounded rectangle clamps it.
    public static let pill: CGFloat
}

extension View {
    /// Draws every part below that wears `finish` with `style`, in place of Blocks' own paint.
    public func finishStyle<S: FinishStyle>(_ finish: Finish, _ style: S) -> some View
}
```

```swift
extension Finish {
    public enum Variant: String, Sendable, CaseIterable { case primary = "primary" }
}
```

- `FinishPart` has no public initialiser: Blocks builds it. A field added later breaks no app.
- Inside, its facts are built by two functions only, so a ground never carries a text and a label never a radius:
  `FinishPart.Facts.ground(_ finish:, radius:, tint:, variant:)` and `.lettered(_ finish:, _ text:, _ size:, _ weight:)`.
- `Finish.Variant` is generated from `theme::Variant`, as `Finish` is from `theme::Finish`: one list.

## 3. What each finish fills in

| Finish | Its helper today | `content` | `variant` | `tint` | `radius` | `text`, `size`, `weight` |
|---|---|---|---|---|---|---|
| `surface` | `.surface(look, radius:, interactive:, stripe:)` | the tile's content, no ground | nil | a card's kind colour, else nil | the corner the look gives this tile: the tile radius, or the kind's radius as the style value draws it | nil, 0, regular |
| `tint` | `.tinted(look, tint, rim:)`, `.chip(look)` | the pill's content, no ink, no fill | nil | the fill's colour; nil for a chip | `pill`, or 0 under a square look | nil, 0, regular |
| `button` | `CardButton(title:primary:tint:)` | the label at the button's size, no ink, no fill | `.primary` or nil | the button's colour | `pill`, or 0 under a square look | nil, 0, regular |
| `mark` | `Mark(text:size:weight:) { symbol }` | the symbol, or the word under `marks: text` | nil | nil | 0 | the word, its size and weight |
| `<role>-label` | `LookText(role, text, size, weight)` | the text, decorated, no font | nil | nil | 0 | the decorated text, its size and weight |

`isPressed` is the same for every finish: true while the BlocksUI button the part sits in is held (`boundaries.md`, section 3).

- **Content arrives laid out and unpainted.** Padding, frame and line limit are the kind's. Ink, ground, edge,
  shadow and face are the finish's: Blocks' own on the plain path, the app's on the styled one.
- **A label's and a mark's font is a default, not a coat.** Blocks sets `size` and `weight` in the look's family
  around the style's result; a `.font` inside the style wins.
- **A chip under no `tint` style still draws as a pill surface**, as today, so an app's `surface` style draws it,
  with `radius` a pill's. A plain path may use another finish's helper; that is the only way finishes nest.
- **Not a part:** `look.tint(_:outline:)` and `look.mark(_:text:)` pick a value, and the fault notice of a card with
  no poster calls `look.label` outside a `LookText`. No style reaches them, as no finish is worn there today.

## 4. The inside

```swift
extension EnvironmentValues {
    @Entry fileprivate var finishStyles: [Finish: @MainActor @Sendable (FinishPart) -> AnyView] = [:]
}

extension View {
    internal func finished<Plain: View>(_ part: FinishPart.Facts, @ViewBuilder plain: @escaping (Self) -> Plain) -> some View
}
```

- `FinishPart.Facts` is the part without its `content` and `isPressed`: what a finish file knows. `finished` adds
  the two when a style is registered, and only then: the plain path builds no `AnyView`.
- The registry entry and `wears` are `fileprivate` to `FinishStyle.swift`: a kind cannot read which styles are
  registered, and cannot report a finish it did not draw through the seam.
- `finished` and the pressed entry (`partPressed`, written by `Pressed.swift`, read by `finished`) are internal to
  BlocksUI and banned outside `Finish/` (`adr.md`, last section).

## 5. The press

```swift
internal struct Pressed: ButtonStyle
extension View {
    internal func pressable(_ act: String?) -> some View
    package func held(_ acts: Set<String>) -> some View
}
```

`act` is the act the button sends, which `.held` names. `pressable` is `.buttonStyle(.plain)` while no style for `surface`, `tint` or `button` is registered above it, and
`.buttonStyle(Pressed())` once one is. `boundaries.md` section 3 says what `Pressed` draws.
