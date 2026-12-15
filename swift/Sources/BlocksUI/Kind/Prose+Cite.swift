import Blocks
import SwiftUI

extension EnvironmentValues {
    @Entry internal var citeSources: String?
}

internal struct CiteRun: TextAttribute {}

internal struct CitePills: TextRenderer {
    internal static let scale = 0.75
    internal static let rise = 0.12
    internal let fill: Color
    internal let edge: Color

    internal static func label(_ n: UInt32) -> String { "Source \(n)" }

    internal static func link(_ n: UInt32, sources: String?) -> URL? {
        sources.flatMap { URL(string: "#\($0)-\(n)") }
    }

    internal static func pill(_ n: UInt32, fontSize: Double, sources: String?, palette: Palette) -> SwiftUI.Text {
        var run = AttributedString("\u{2009}\(n)\u{2009}")
        run[AttributeScopes.SwiftUIAttributes.FontAttribute.self] = .system(size: CGFloat(fontSize * scale), weight: .semibold).monospacedDigit()
        run.baselineOffset = CGFloat(fontSize * rise)
        run.foregroundColor = palette.mute
        if let url = link(n, sources: sources) { (run.link, run.foregroundColor) = (url, palette.link) }
        return Text(run).customAttribute(CiteRun()).accessibilityLabel(label(n))
    }

    internal func draw(layout: SwiftUI.Text.Layout, in ctx: inout GraphicsContext) {
        for line in layout {
            for run in line {
                if run[CiteRun.self] != nil {
                    let box = run.typographicBounds.rect
                    let side = max(box.width, box.height)
                    let shape = Capsule().path(in: CGRect(x: box.midX - side / 2, y: box.minY, width: side, height: box.height))
                    ctx.fill(shape, with: .color(fill))
                    ctx.stroke(shape, with: .color(edge), lineWidth: 1)
                }
                ctx.draw(run)
            }
        }
    }
}
