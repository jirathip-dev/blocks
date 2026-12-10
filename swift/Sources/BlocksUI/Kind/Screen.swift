import Blocks
import SwiftUI

internal struct ScreenBlock: View {
    @Environment(\.look) private var look
    @Environment(\.refresh) private var refresh
    @Environment(\.screenTitle) private var shown
    internal let block: Screen

    internal var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 8) {
                if shown {
                    HStack(spacing: 0) {
                        if look.terminal { Text("> ").foregroundStyle(look.palette.amber) }
                        Text(block.title ?? "")
                    }
                    .ui(block.large == false ? 17 : 30, .bold, look)
                }
                Spacer(minLength: 4)
                ForEach(Array((block.actions ?? []).enumerated()), id: \.offset) { _, item in
                    ToolbarItemView(item: item)
                }
                if block.refresh == true, let refresh {
                    Button(action: refresh) { RoundButton(symbol: "arrow.clockwise", ascii: "r", size: 36) }
                        .buttonStyle(.plain).accessibilityLabel("Refresh")
                }
                if let done = block.done { DoneButton(done: done) }
            }
            .modifier(BoxTitle())
            stack
        }
        .modifier(Grounded())
        .modifier(BuildsUp())
    }

    @ViewBuilder private var stack: some View {
        let all = block.blocks ?? []
        let gap = look.tiles.map { $0.dotGap * 2 } ?? 14
        let side = block.focus == true ? [] : all.filter(Self.aside)
        let rest = all.filter { !Self.aside($0) }
        let mains = rest.filter { !Self.rail($0) }
        if side.isEmpty || mains.isEmpty {
            BlockStack(blocks: all, spacing: gap)
        } else {
            let main = BlockStack(blocks: mains, spacing: gap)
            let column = BlockStack(blocks: side, spacing: gap)
            BlockStack(blocks: rest.filter(Self.rail), spacing: gap)
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .top, spacing: gap) {
                    main.frame(minWidth: Token.s4 * 23, idealWidth: Token.s4 * 23, maxWidth: .infinity, alignment: .leading)
                    column.frame(width: Token.s4 * 20, alignment: .leading)
                }
                VStack(alignment: .leading, spacing: gap) {
                    main
                    column
                }
            }
        }
    }

    private static func rail(_ block: Block) -> Bool {
        if case .sidebar = block { true } else { false }
    }

    private static func aside(_ block: Block) -> Bool {
        if case .section(let s) = block { s.side == true } else { false }
    }
}

internal struct ToolbarItemView: View {
    internal let item: Act

    internal var body: some View {
        let icon = RoundButton(symbol: item.symbol ?? "ellipsis", ascii: item.label, size: 36).accessibilityLabel(item.label)
        if let menu = item.menu {
            MenuButton(name: item.label, said: item.label, acts: menu) { icon }.environment(\.actionBlock, nil)
        } else {
            ActButton(source: Source(item)) { icon }
        }
    }
}
