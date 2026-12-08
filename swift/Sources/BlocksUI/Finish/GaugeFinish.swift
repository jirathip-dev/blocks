import Blocks
import SwiftUI

/// One gauge's face: the part an app's `gauge` finish style draws, else Blocks' ring.
internal struct GaugeFace: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    internal let fraction: Double?
    internal let side: CGFloat
    internal var text: String?
    internal var size: CGFloat = 0
    internal var weight: Font.Weight = .regular

    internal var body: some View {
        let facts = FinishPart.Facts.scaled(
            .gauge, fraction: fraction, variant: text == nil ? nil : .primary, text: text, size, weight)
        number.frame(width: side, height: side)
            .finished(facts) { $0.modifier(Ring(look: look, still: reduce, fraction: fraction, width: text == nil ? Scale.mark : Scale.gap)) }
    }

    @ViewBuilder private var number: some View {
        if let text { Text(text).ui(size, weight, look).monospacedDigit() } else { Color.clear }
    }
}

private struct Ring: ViewModifier {
    let look: Look
    let still: Bool
    let fraction: Double?
    let width: CGFloat

    func body(content: Content) -> some View {
        content.foregroundStyle(look.palette.foreground)
            .background {
                ZStack {
                    Circle().stroke(look.palette.line, lineWidth: width)
                    Circle().trim(from: 0, to: fraction ?? 0).rotation(.degrees(-90))
                        .stroke(look.palette.lead, style: StrokeStyle(lineWidth: width, lineCap: .butt))
                }
                .padding(width / 2)
                .animation(
                    still || look.motion == 0 ? nil : eased(look.easing, (look.tiles ?? .default).enter * look.motion),
                    value: fraction)
            }
    }
}
