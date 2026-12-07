import Blocks
import SwiftUI

extension Look {
    internal var tabShape: AnyShape {
        style.corners == .nested ? AnyShape(Capsule()) : AnyShape(RoundedRectangle(cornerRadius: tiles?.radius ?? 0))
    }

    internal var framed: Bool { style.frames != .fill }
}
