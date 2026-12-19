import Blocks
import SwiftUI

extension Look {
    internal var type: TypeDesign { style.type }
    internal var square: Bool { tiles.map { $0.radius == 0 } ?? (style.radius == 0) }
    internal var motion: Double { style.motion ?? 1 }
    internal var easing: [Double] { bezier(blocksCurves[(style.easing ?? .standard).rawValue] ?? "") }
    internal var readable: Bool { style.sizes != .fit }
    internal var controlHeight: CGFloat { readable ? Token.ctl : Token.ctlFit }
    internal var statValue: CGFloat { readable ? Token.stat : Token.fs }
    internal var statPad: CGFloat { readable ? Token.s3 : Token.s2 }
    internal var sparkHeight: CGFloat { readable ? Token.stat : Token.s4 }
    internal var pill: AnyShape {
        square || style.corners == .one ? AnyShape(RoundedRectangle(cornerRadius: tiles?.radius ?? 0)) : AnyShape(Capsule())
    }

    internal func radius(_ value: CGFloat, least: CGFloat = 0) -> CGFloat {
        max(tiles?.radius ?? value * style.radius, least)
    }

    internal func proseMetrics(context: ProsePreset, rhythm: ProseRhythm?, compact: Bool = false) -> ProseMetrics {
        let base: Double = readable ? Double(compact ? Scale.glyph : Token.fs) : Double(Token.fsFit)
        let sp = style.space ?? 1
        return ProseMetrics.resolve(
            base: base, context: context, rhythm: rhythm, theme: style.prose,
            s1: Double(Scale.pad) * sp, s2: Double(Token.s2) * sp
        )
    }

    internal func fontSize(_ size: CGFloat) -> CGFloat {
        readable ? size : max(Token.metaFit, size - (Token.fs - Token.fsFit))
    }
}

extension Token {
    internal static let s2: CGFloat = 8
    internal static let s3: CGFloat = 12
    internal static let s4: CGFloat = 16
    internal static let ring: CGFloat = 2
    internal static let fs: CGFloat = 14
    internal static let fsFit: CGFloat = 13
    internal static let meta: CGFloat = 12
    internal static let metaFit: CGFloat = 11
    internal static let ctl: CGFloat = 36
    internal static let ctlFit: CGFloat = 28
    internal static let stat: CGFloat = 22
    internal static let rule: CGFloat = 3
    internal static let wash: Double = 0.16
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
    static let hit: CGFloat = 44
    static let wide: CGFloat = 600
    static let modalWide: CGFloat = 860
    static let strip: CGFloat = 88
    static let fold: CGFloat = 200
    static let toast: CGFloat = 520
    static let face: CGFloat = 160
    static let figure: CGFloat = 40
    static let fade: CGFloat = 72
    static let pull: CGFloat = 52
    static let card: (inset: CGFloat, round: CGFloat, gap: CGFloat) = (14, 20, 10)
    static let dip: CGFloat = 0.92
    static let rest = 0.24
    static let blink = 0.5
    static let tick = 0.05
    static let held = 0.6
    static let settled = 1.0
    static let copied = 1.5
    static let colMin: CGFloat = 72
    static let colMax: CGFloat = 640
    static let colDefault: CGFloat = 120
    static let colChar: CGFloat = 8
    static let colStep: CGFloat = 16
    static let colBigStep: CGFloat = 48
    static let resizeHit: CGFloat = 8
    static let seamWidth: CGFloat = 12
    static let seamFade = 0.36
    static let compactRowV: CGFloat = 4
    static let defaultRowV: CGFloat = 10
    static let comfyRowV: CGFloat = 16
    static let compactCardV: CGFloat = 8
    static let defaultCardV: CGFloat = 12
    static let comfyCardV: CGFloat = 16
    static let cardH: CGFloat = 12
    static let intent = 0.3
    static let bridge = 0.15
    static let hover: (min: CGFloat, max: CGFloat) = (180, 360)
    static let virtual = 200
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
        let pt = fontSize(size)
        return family.map { .custom($0, size: pt).weight(weight) }
            ?? .system(size: pt, weight: weight, design: type == .mono ? .monospaced : type == .serif ? .serif : .default)
    }
}
