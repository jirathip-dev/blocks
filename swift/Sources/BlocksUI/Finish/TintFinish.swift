import Blocks
import SwiftUI

extension Look {
    internal func tint<T>(_ plain: T, outline: T) -> T { style.fills == .outline ? outline : plain }
}

extension View {
    internal func chip(_ look: Look, floating: Bool = false) -> some View {
        finished(.ground(.tint, radius: look.pillCorner)) {
            if look.style.fills == .outline {
                $0
            } else {
                $0.surface(look, radius: FinishPart.pill, interactive: true, floating: floating)
            }
        }
    }

    internal func tinted(_ look: Look, _ tint: Color, rim: Bool = false) -> some View {
        finished(.ground(.tint, radius: look.pillCorner, tint: tint)) {
            let solid = look.style.fills == .solid
            $0.foregroundStyle(solid ? look.palette.background : tint)
                .background(look.tint(tint.opacity(solid ? 1 : 0.16), outline: Color.clear), in: look.pill)
                .overlay { if rim && look.style.fills == .outline { look.pill.stroke(tint, lineWidth: 1) } }
        }
    }
}
