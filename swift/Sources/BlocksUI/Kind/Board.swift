import Blocks
import SwiftUI

/// A section with `move` as a board: its lanes side by side (stacked when narrow), each with its header, its count and its cards, each card moved by the board's rules.
internal struct BoardBlock: View {
    @Environment(\.look) private var look
    @State private var size: CGSize = .zero
    @State private var target: String?
    internal let block: Blocks.Section
    internal let move: Blocks.Gesture

    private var lanes: [Blocks.Section] { block.lanes }
    private var stacked: Bool { size.width < Token.s4 * 45 }
    private var lane: CGFloat {
        let gaps = Token.s4 * CGFloat(max(0, lanes.count - 1))
        let along = stacked ? size.height : size.width
        return max(stacked ? Token.s4 : Token.s4 * 16, (along - gaps) / CGFloat(max(1, lanes.count)))
    }

    internal var body: some View {
        Group {
            if stacked {
                VStack(alignment: .leading, spacing: Token.s4) { ForEach(lanes, id: \.id) { column($0) } }
            } else {
                ScrollView(.horizontal) {
                    HStack(alignment: .top, spacing: Token.s4) {
                        ForEach(lanes, id: \.id) { l in column(l).frame(width: lane, alignment: .topLeading) }
                    }
                }
            }
        }
        .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
    }

    private func column(_ l: Blocks.Section) -> some View {
        let n = l.cards.count
        let lists = l.blocks.compactMap { if case .list(let x) = $0 { x } else { nil } }
        let empty = lists.lazy.compactMap(\.empty).first?.title ?? "No cards"
        return VStack(alignment: .leading, spacing: Token.s2) {
            HStack(spacing: Scale.gap) {
                LookText(.header, l.header ?? l.id ?? "", Scale.meta, .semibold)
                Spacer(minLength: 0)
                Text("\(n)").ui(Scale.count, .semibold, look).accessibilityLabel(n == 1 ? "1 card" : "\(n) cards")
            }
            .foregroundStyle(look.palette.mute)
            ForEach(Array(l.blocks.enumerated()), id: \.offset) { _, b in
                switch b {
                case .card(let c) where c.id != nil: card(c)
                case .list(let x):
                    VStack(alignment: .leading, spacing: Token.s2) {
                        ForEach(x.rows.compactMap { if case .card(let c) = $0, c.id != nil { c } else { nil } }, id: \.id) { card($0) }
                        if n == 0, x == lists.first { EmptyText(text: empty) }
                    }
                    .modifier(Reported(block: b)).modifier(Identified(id: x.id))
                default: EmptyView()
                }
            }
            if n == 0, lists.isEmpty { EmptyText(text: empty) }
        }
        .padding(Token.s2).frame(maxWidth: .infinity, alignment: .topLeading)
        .background(look.palette.line, in: .rect(cornerRadius: Token.s4))
        .overlay {
            if target != nil, target == l.id {
                RoundedRectangle(cornerRadius: Token.s4).strokeBorder(look.palette.lead, lineWidth: Token.ring)
            }
        }
        .modifier(Reported(block: .section(l))).modifier(Identified(id: l.id))
    }

    private func card(_ c: Card) -> some View {
        let id = c.id ?? ""
        return BlockNode(block: .card(c)).frame(maxWidth: .infinity, alignment: .leading)
            .modifier(
                Gestured(
                    rules: Board(block), grab: id, gesture: move, label: "Move \(c.title ?? id)",
                    reach: { Int(((stacked ? $0.translation.height : $0.translation.width) / lane).rounded()) },
                    value: { .object(["card": .string($0.card), "lane": .string($0.lane)]) }, show: { target = $0?.lane })
            )
            .environment(\.actionBlock, block.id)
    }
}
