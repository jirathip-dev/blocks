import Blocks
import SwiftUI

internal struct RowTickBox: View {
    @Environment(\.look) private var look
    private let fire = Fire()
    internal let tick: RowTick
    internal let title: String

    internal var body: some View {
        let on = tick.checked == true
        let live = tick.action != nil && tick.disabled != true
        Button {
            fire(Source(action: tick.action, values: tick.values), values: ["checked": .bool(!on)])
        } label: {
            Image(systemName: on ? "checkmark.square.fill" : "square").font(.system(size: Scale.glyph))
                .foregroundStyle(on ? look.palette.link : look.palette.mute).frame(width: 44, height: 44).contentShape(.rect)
        }
        .buttonStyle(.plain)
        .disabled(!live)
        .accessibilityLabel(title)
        .accessibilityAddTraits(on ? .isSelected : [])
    }
}
