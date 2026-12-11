import SwiftUI

extension View {
    /// The view with `hint` as its accessibility hint and a tip over it while hovered, keyboard-focused or long-pressed, disabled too.
    @ViewBuilder internal func hinted(_ hint: String?) -> some View {
        if let hint { modifier(Hinted(hint: hint)) } else { self }
    }

    /// A pointer's hover feedback on a pressable view: the link pointer on macOS, the highlight on iPadOS.
    @ViewBuilder internal func pointer() -> some View {
        #if os(macOS)
            pointerStyle(.link)
        #elseif os(iOS)
            hoverEffect(.highlight)
        #else
            self
        #endif
    }
}

private struct Hinted: ViewModifier {
    @Environment(\.look) private var look
    @FocusState private var focused: Bool
    @State private var hover = false
    @GestureState private var held = false
    let hint: String

    func body(content: Content) -> some View {
        content
            .focused($focused)
            .accessibilityHint(hint)
            #if !os(watchOS)
            .onHover { hover = $0 }
            #endif
            .simultaneousGesture(LongPressGesture(minimumDuration: .infinity).updating($held) { now, held, _ in held = now })
            .overlay(alignment: .top) {
                if hover || held || focused {
                    Text(hint)
                        .font(.system(size: Scale.meta))
                        .foregroundStyle(look.palette.background)
                        .padding(.horizontal, Token.s2).padding(.vertical, Scale.pad)
                        .background(look.palette.foreground, in: .rect(cornerRadius: look.radius(Scale.cell)))
                        .fixedSize()
                        .frame(height: 0, alignment: .bottom)
                        .offset(y: -Scale.pad)
                        .allowsHitTesting(false)
                        .accessibilityHidden(true)
                }
            }
    }
}
