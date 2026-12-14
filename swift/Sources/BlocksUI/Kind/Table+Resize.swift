import SwiftUI

/// Interactive column resize strip: drag, double-tap auto-fit/reset, and keyboard/VoiceOver adjustment.
internal struct ColumnResized: ViewModifier {
    @Environment(\.look) private var look
    internal let label: String
    internal let currentWidth: CGFloat
    internal let autoFitWidth: CGFloat
    internal let onChange: (CGFloat) -> Void
    internal let onReset: () -> Void
    @State private var startWidth: CGFloat?
    @State private var hovering = false
    @State private var lastAutoFit = false

    internal func body(content: Content) -> some View {
        content.overlay(alignment: .trailing) { handle }
    }

    private var handle: some View {
        let active = startWidth != nil
        let show = active || hovering
        return ZStack {
            Color.clear.frame(width: Scale.resizeHit).contentShape(Rectangle())
            Rectangle()
                .fill(active ? look.palette.link : look.palette.edge)
                .frame(width: 1)
                .opacity(show ? 1 : 0)
        }
        .onHover { hovering = $0 }
        .modifier(ResizedDrag(
            onDrag: { dx in
                let base = startWidth ?? currentWidth
                if startWidth == nil { startWidth = base }
                lastAutoFit = false
                onChange(clamp(base + dx))
            },
            onEnd: { startWidth = nil }))
        .onTapGesture(count: 2) { autoFitOrReset() }
        .focusable()
        #if !os(watchOS)
            .onKeyPress(keys: [.leftArrow, .rightArrow, .return, .home]) { press in
                let delta = press.modifiers.contains(.shift) ? Scale.colBigStep : Scale.colStep
                switch press.key {
                case .leftArrow:
                    lastAutoFit = false
                    onChange(clamp(currentWidth - delta))
                case .rightArrow:
                    lastAutoFit = false
                    onChange(clamp(currentWidth + delta))
                case .return:
                    autoFitOrReset()
                case .home:
                    lastAutoFit = false
                    onReset()
                default:
                    return .ignored
                }
                return .handled
            }
        #endif
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Resize \(label) column")
        .accessibilityValue("\(Int(currentWidth.rounded())) pt")
        .accessibilityAdjustableAction { dir in
            lastAutoFit = false
            switch dir {
            case .increment: onChange(clamp(currentWidth + Scale.colStep))
            case .decrement: onChange(clamp(currentWidth - Scale.colStep))
            @unknown default: break
            }
        }
        .accessibilityAction(named: "Auto-fit") { autoFitOrReset() }
        .accessibilityAction(named: "Reset width") {
            lastAutoFit = false
            onReset()
        }
    }

    private func autoFitOrReset() {
        if lastAutoFit || abs(currentWidth - autoFitWidth) < 1 {
            lastAutoFit = false
            onReset()
        } else {
            lastAutoFit = true
            onChange(clamp(autoFitWidth))
        }
    }

    private func clamp(_ w: CGFloat) -> CGFloat {
        min(Scale.colMax, max(Scale.colMin, w.rounded()))
    }
}
