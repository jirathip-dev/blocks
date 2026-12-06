import Blocks
import SwiftUI

internal struct Grounded: ViewModifier {
    @Environment(\.look) private var look

    internal func body(content: Content) -> some View {
        content.background {
            if let tiles = look.tiles, look.style.page != .plain {
                DotGrid(tiles: tiles, color: look.palette.token(tiles.dot)).padding(-BlocksView.inset)
            }
        }
    }
}
