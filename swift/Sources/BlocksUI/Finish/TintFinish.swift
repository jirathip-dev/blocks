import Blocks
import SwiftUI

extension Look {
    internal func tint<T>(_ plain: T, outline: T) -> T { style.fills == .outline ? outline : plain }
}

extension View {
    @ViewBuilder internal func chip(_ look: Look) -> some View {
        if look.style.fills == .outline { wears(.tint) } else { surface(look, radius: 99, interactive: true).wears(.tint) }
    }

    internal func tinted(_ look: Look, _ tint: Color, rim: Bool = false) -> some View {
        let solid = look.style.fills == .solid
        return foregroundStyle(solid ? look.palette.background : tint)
            .background(look.tint(tint.opacity(solid ? 1 : 0.16), outline: Color.clear), in: look.pill)
            .overlay { if rim && look.style.fills == .outline { look.pill.stroke(tint, lineWidth: 1) } }
            .wears(.tint)
    }
}
