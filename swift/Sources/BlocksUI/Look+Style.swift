import Blocks
import SwiftUI

extension Look {
    internal var type: TypeDesign { style.type }
    internal var square: Bool { tiles.map { $0.radius == 0 } ?? (style.radius == 0) }
    internal var motion: Double { style.motion ?? 1 }
    internal var easing: [Double] { bezier(blocksCurves[(style.easing ?? .standard).rawValue] ?? "") }
    internal var pill: AnyShape { square ? AnyShape(Rectangle()) : AnyShape(Capsule()) }

    internal func radius(_ value: CGFloat, least: CGFloat = 0) -> CGFloat {
        max(tiles?.radius ?? value * style.radius, least)
    }
}

internal enum Scale {
    static let title: CGFloat = 15
    static let cell: CGFloat = 14
    static let meta: CGFloat = 12
    static let count: CGFloat = 11
    static let glyph: CGFloat = 16
    static let gap: CGFloat = 6
    static let pad: CGFloat = 4
    static let mark: CGFloat = 3
    static let avatar: CGFloat = 28
    static let faces: (head: CGFloat, row: CGFloat, top: CGFloat) = (28, 36, 56)
    static let tile: (width: CGFloat, height: CGFloat, dot: CGFloat) = (72, 88, 12)
    static let peek: CGFloat = 380
    static let icon: CGFloat = 24
    static let rail: CGFloat = 64
    static let side: CGFloat = 224
    static let wide: CGFloat = 600
    static let modalWide: CGFloat = 860
    static let strip: CGFloat = 88
    static let fold: CGFloat = 200
    static let toast: CGFloat = 520
    static let face: CGFloat = 160
    static let figure: CGFloat = 40
    static let fade: CGFloat = 72
    static let pull: CGFloat = 52
    static let dip: CGFloat = 0.92
    static let rest = 0.24
    static let blink = 0.5
    static let tick = 0.05
    static let held = 0.6
    static let settled = 1.0
    static let copied = 1.5
    static let caret = "▍"
}

extension View {
    internal func ui(_ size: CGFloat, _ weight: Font.Weight = .regular, _ look: Look) -> some View {
        font(look.font(size, weight))
    }
}

extension SwiftUI.Text {
    internal func ui(_ size: CGFloat, _ weight: Font.Weight = .regular, _ look: Look) -> some View {
        let text = font(look.font(size, weight))
        return text.modifier(MeasuredText(text: text))
    }
}

extension Look {
    fileprivate func font(_ size: CGFloat, _ weight: Font.Weight) -> Font {
        family.map { .custom($0, size: size).weight(weight) }
            ?? .system(size: size, weight: weight, design: type == .mono ? .monospaced : type == .serif ? .serif : .default)
    }
}
