import Blocks
import SwiftUI

internal struct SettledBlock<Full: View>: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    internal let settled: Settled?
    @ViewBuilder internal var full: Full

    internal var body: some View {
        let tiles = look.tiles ?? .default
        let still = reduce || look.motion == 0
        ZStack(alignment: .topLeading) {
            if let settled {
                SettledLine(settled: settled) { full }
                    .transition(still ? .opacity : .opacity.combined(with: .offset(y: tiles.rise)))
            } else {
                full.transition(.opacity)
            }
        }
        .animation(look.motion == 0 ? nil : eased(look.easing, tiles.enter * look.motion), value: settled)
    }
}

internal struct SettledLine<Full: View>: View {
    @Environment(\.look) private var look
    @State private var open = false
    internal let settled: Settled
    @ViewBuilder internal var full: Full

    internal static func glyph(_ tone: Tone?) -> String {
        switch tone?.rawValue {
        case "bad", "fail": "✕"
        case "warn", "needs": "!"
        default: "✓"
        }
    }

    internal var body: some View {
        let palette = look.palette
        VStack(alignment: .leading, spacing: Scale.gap) {
            HStack(spacing: Scale.gap) {
                Text(Self.glyph(settled.tone)).ui(Scale.cell, .bold, look)
                    .foregroundStyle(palette.tone(settled.tone?.rawValue) ?? palette.green).accessibilityHidden(true)
                Text(settled.text).ui(Scale.cell, .regular, look).foregroundStyle(palette.foreground)
                    .lineLimit(1).truncationMode(.tail).frame(maxWidth: .infinity, alignment: .leading)
                if let reopen = settled.reopen {
                    Button {
                        open.toggle()
                    } label: {
                        Text(reopen).ui(Scale.cell, .regular, look).foregroundStyle(palette.link).lineLimit(1)
                    }
                    .modifier(Hit()).accessibilityAddTraits(open ? .isSelected : [])
                }
            }
            .frame(minHeight: 44)
            if open { full }
        }
    }
}
