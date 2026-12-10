import Blocks
import SwiftUI

internal struct SectionBlock: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    internal let block: Blocks.Section

    internal var body: some View {
        let palette = look.palette
        VStack(alignment: .leading, spacing: 6) {
            if let header = block.header {
                if let open = block.fold?.open {
                    Button {
                        act(BlockAction(action: "fold", block: block.id, values: ["open": .bool(!open)]))
                    } label: {
                        HStack(spacing: Scale.gap) {
                            Image(systemName: open ? "chevron.down" : "chevron.right").imageScale(.small)
                            LookText(.header, header, 12, .semibold)
                        }
                        .frame(maxWidth: .infinity, alignment: .leading).contentShape(.rect)
                    }
                    .buttonStyle(.plain).foregroundStyle(palette.mute)
                    .accessibilityValue(open ? "expanded" : "collapsed")
                    .modifier(Identified(id: "fold", action: true))
                } else if look.terminal {
                    BoxHeader { LookText(.header, header, 12, .semibold) }
                } else {
                    LookText(.header, header, 12, .semibold)
                        .foregroundStyle(palette.mute)
                }
            }
            if block.fold?.open != false {
                BlockStack(blocks: block.blocks)
                if let footer = block.footer { Text(footer).ui(12, .regular, look).foregroundStyle(palette.mute) }
            }
        }
    }
}
