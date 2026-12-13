import Blocks
import SwiftUI

internal struct Grounded: ViewModifier {
    @Environment(\.look) private var look

    internal func body(content: Content) -> some View {
        content.background {
            if let tiles = look.tiles, look.style.page == .dots || (look.style.page == nil && tiles.dot != "transparent") {
                DotGrid(tiles: tiles, color: look.palette.token(tiles.dot)).padding(-BlocksView.inset)
            }
        }
    }
}
