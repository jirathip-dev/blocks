import Blocks
import SwiftUI

extension Look {
    internal var tabShape: AnyShape {
        !square && style.corners != .one ? AnyShape(Capsule()) : AnyShape(RoundedRectangle(cornerRadius: tiles?.radius ?? 0))
    }

    internal var framed: Bool { style.frames != .fill }
}

internal struct TabBarGround: ViewModifier {
    internal let look: Look

    @ViewBuilder internal func body(content: Content) -> some View {
        if look.style.surface == .glass {
            content.floating(look, radius: 44)
        } else {
            content.background(look.palette.card, in: look.tabShape)
                .overlay { if look.framed { look.tabShape.stroke(look.palette.edge, lineWidth: 1) } }
                .shadow(color: look.palette.foreground.opacity(0.12), radius: Scale.gap)
        }
    }
}
