import Blocks
import SwiftUI

internal struct CardButton: View {
    @Environment(\.look) private var look
    internal let title: String
    internal var primary = false
    internal var tint: Color?
    internal var compact = false

    internal var body: some View {
        let palette = look.palette
        let tint = tint ?? palette.link
        let solid = look.style.fills == .solid
        let pill = look.style.buttons == .pill
        let (ink, fill): (Color, Color) =
            look.style.buttons == .filled || pill
            ? (primary ? palette.background : tint, primary ? tint : .clear)
            : (
                primary ? (palette.dark ? Color.black : .white) : solid ? palette.background : tint,
                primary || solid ? tint : tint.opacity(look.tint(0.12, outline: 0))
            )
        LookText(.button, title, 15, primary ? .semibold : .regular)
            .lineLimit(compact ? 1 : nil)
            .padding(.horizontal, 14).frame(height: 36).frame(maxWidth: compact ? nil : .infinity)
            .finished(.ground(.button, radius: pill ? FinishPart.pill : look.pillCorner, tint: self.tint, variant: primary ? .primary : nil)) {
                $0.foregroundStyle(ink).background(fill, in: pill ? AnyShape(Capsule()) : look.pill)
            }
            .accessibilityLabel(title)
    }
}

extension View {
    internal func plainButton(radius: CGFloat) -> some View {
        finished(.ground(.button, radius: radius)) { $0 }
    }
}
