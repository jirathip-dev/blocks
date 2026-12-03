import Blocks
import SwiftUI

internal struct Figured: ViewModifier {
    @Environment(\.look) private var look
    internal let type: String

    @ViewBuilder internal func body(content: Content) -> some View {
        if look.style.figures == .tabular && ["stat", "table", "lines", "chart"].contains(type) {
            content.monospacedDigit()
        } else {
            content
        }
    }
}
