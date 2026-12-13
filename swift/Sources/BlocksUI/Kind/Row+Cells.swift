import Blocks
import SwiftUI

internal struct RowRailView: View {
    @Environment(\.look) private var look
    internal let rail: RowRail
    internal let stacked: Bool

    internal var body: some View {
        let palette = look.palette
        if stacked {
            HStack(spacing: Token.s2) {
                Text(rail.label).ui(Scale.title, .semibold, look).foregroundStyle(palette.foreground)
                if let sub = rail.sub, !sub.isEmpty {
                    Text(sub).ui(Scale.meta, .regular, look).foregroundStyle(palette.mute)
                }
                Spacer(minLength: 0)
            }
            .padding(.horizontal, Token.s2 + Scale.pad).padding(.vertical, Scale.pad)
        } else {
            VStack(spacing: 0) {
                Text(rail.label).ui(Scale.title, .semibold, look).foregroundStyle(palette.foreground)
                if let sub = rail.sub, !sub.isEmpty {
                    Text(sub).ui(Scale.meta, .regular, look).foregroundStyle(palette.mute)
                }
            }
            .frame(minWidth: Scale.pull)
            .padding(.horizontal, Token.s2).padding(.vertical, Scale.pad)
        }
    }
}

internal struct PairedRow: View {
    @Environment(\.look) private var look
    internal let block: Row
    internal let cells: [Block]

    internal var body: some View {
        ViewThatFits(in: .horizontal) {
            wide.frame(minWidth: Scale.wide, idealWidth: Scale.wide, maxWidth: .infinity)
            narrow
        }
        .frame(minHeight: 44)
        .background(block.current == true ? look.palette.line : .clear)
        .modifier(Lifted(lifted: block.lifted == true))
    }

    private var wide: some View {
        HStack(alignment: .center, spacing: 0) {
            if let rail = block.rail {
                RowRailView(rail: rail, stacked: false)
                Rectangle().fill(look.palette.line).frame(width: 1)
            }
            HStack(alignment: .center, spacing: 0) {
                if let first = cells.first {
                    BlockNode(block: first).frame(maxWidth: .infinity, alignment: .leading)
                }
                if cells.count > 1 {
                    Rectangle().fill(look.palette.line).frame(width: 1)
                    BlockNode(block: cells[1]).frame(maxWidth: .infinity, alignment: .leading)
                } else {
                    Color.clear.frame(maxWidth: .infinity)
                }
            }
        }
        .fixedSize(horizontal: false, vertical: true)
    }

    private var narrow: some View {
        VStack(alignment: .leading, spacing: 0) {
            if let rail = block.rail {
                RowRailView(rail: rail, stacked: true)
                Rectangle().fill(look.palette.line).frame(height: 1)
            }
            ForEach(Array(cells.enumerated()), id: \.offset) { index, cell in
                if index > 0 {
                    Rectangle().fill(look.palette.line).frame(height: 1)
                }
                BlockNode(block: cell).frame(maxWidth: .infinity, alignment: .leading)
            }
        }
    }
}
