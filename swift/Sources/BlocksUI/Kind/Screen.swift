import Blocks
import SwiftUI

internal struct ScreenBlock: View {
    @Environment(\.look) private var look
    @Environment(\.refresh) private var refresh
    @Environment(\.screenTitle) private var shown
    internal let block: Screen

    internal var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            if block.bar != false { bar }
            if let column {
                VStack(alignment: .leading, spacing: gap) {
                    ForEach(Array(Self.runs(block.blocks ?? []).enumerated()), id: \.offset) { _, run in
                        if run.contains(where: Self.rail) {
                            BlockStack(blocks: run, spacing: gap)
                        } else {
                            stack(run).frame(maxWidth: column, alignment: .leading).frame(maxWidth: .infinity)
                        }
                    }
                }
            } else {
                stack(block.blocks ?? [])
            }
        }
        .modifier(Grounded())
        .modifier(BuildsUp())
        .modifier(MessagesArrive(screen: block))
        .environment(\.screenID, block.id)
        .environment(\.thai, block.locale?.lang == .th)
        .modifier(OpensAt(at: block.at))
    }

    private var gap: CGFloat { look.tiles.map { $0.dotGap * 2 } ?? 14 }

    private var column: CGFloat? {
        zip(ScreenWidth.all, [40, 55, 75] as [CGFloat]).first { $0.0 == block.width }.map { Token.s4 * $0.1 }
    }

    private var bar: some View {
        HStack(spacing: 8) {
            if shown { heading }
            Spacer(minLength: 4)
            ForEach(Array((block.actions ?? []).enumerated()), id: \.offset) { _, item in
                ToolbarItemView(item: item)
            }
            if block.refresh == true, let refresh {
                Button(action: refresh) { RoundButton(symbol: "arrow.clockwise", ascii: "r", size: 36) }
                    .buttonStyle(.plain).accessibilityLabel("Refresh")
            }
            if let done = block.done { DoneButton(done: done) }
            if let status = block.status { ScreenStatus(status: status) }
        }
        .modifier(BoxTitle())
    }

    private var heading: some View {
        let mute = look.palette.mute
        return HStack(alignment: .firstTextBaseline, spacing: Token.s2) {
            if let mark = block.mark {
                Text(mark).ui(Scale.count, .bold, look).foregroundStyle(mute).lineLimit(1)
                    .padding(.horizontal, Scale.gap).padding(.vertical, Scale.pad)
                    .overlay(RoundedRectangle(cornerRadius: look.radius(Scale.gap)).strokeBorder(look.palette.edge, lineWidth: 1))
            }
            if let figure = block.figure, figure.avatars?.isEmpty == false {
                Faces(figure: figure, size: Scale.faces.head, key: block.id ?? "").alignmentGuide(.firstTextBaseline) { $0[.bottom] * 3 / 4 }
            }
            ForEach(Array((block.trail ?? []).enumerated()), id: \.offset) { _, crumb in
                Text(crumb).ui(Token.fs, .regular, look).foregroundStyle(mute).lineLimit(1)
                Text("/").ui(Token.fs, .regular, look).foregroundStyle(mute).accessibilityHidden(true)
            }
            HStack(spacing: 0) {
                if look.terminal { Text("> ").foregroundStyle(look.palette.amber) }
                Text(block.title ?? "")
            }
            .ui(block.large == false ? 17 : 30, .bold, look).layoutPriority(1)
            if let aside = block.aside { Text(aside).ui(Token.fs, .regular, look).foregroundStyle(mute).lineLimit(1) }
        }
    }

    @ViewBuilder private func stack(_ all: [Block]) -> some View {
        let side = block.focus == true ? [] : all.filter { Self.aside($0) != nil }
        let rest = all.filter { Self.aside($0) == nil }
        let mains = rest.filter { !Self.rail($0) }
        if side.isEmpty || mains.isEmpty {
            BlockStack(blocks: all, spacing: gap)
        } else {
            let main = BlockStack(blocks: mains, spacing: gap)
            let start = side.filter { Self.aside($0) == true }
            let end = side.filter { Self.aside($0) == false }
            BlockStack(blocks: rest.filter(Self.rail), spacing: gap)
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .top, spacing: gap) {
                    if !start.isEmpty { BlockStack(blocks: start, spacing: gap).frame(width: Token.s4 * 20, alignment: .leading) }
                    main.frame(minWidth: Token.s4 * 23, idealWidth: Token.s4 * 23, maxWidth: .infinity, alignment: .leading)
                    if !end.isEmpty { BlockStack(blocks: end, spacing: gap).frame(width: Token.s4 * 20, alignment: .leading) }
                }
                VStack(alignment: .leading, spacing: gap) {
                    if !start.isEmpty { BlockStack(blocks: start, spacing: gap) }
                    main
                    if !end.isEmpty { BlockStack(blocks: end, spacing: gap) }
                }
            }
        }
    }

    private static func runs(_ all: [Block]) -> [[Block]] {
        all.reduce(into: []) { out, x in
            if let last = out.last?.last, rail(last) == rail(x) { out[out.count - 1].append(x) } else { out.append([x]) }
        }
    }

    private static func rail(_ block: Block) -> Bool {
        switch block {
        case .sidebar: true
        case .nav(let n): n.variant != .bar
        default: false
        }
    }

    private static func aside(_ block: Block) -> Bool? {
        guard case .section(let s) = block else { return nil }
        switch s.side {
        case .bool(true): return false
        case .sectionEdge(let e) where e == .start: return true
        case .sectionEdge(let e) where e == .end: return false
        default: return nil
        }
    }
}

internal struct ScreenStatus: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    internal let status: Blocks.Label

    internal var body: some View {
        HStack(spacing: Scale.gap) {
            Circle().fill(look.palette.tone(status.tone?.rawValue) ?? look.palette.mute)
                .frame(width: Token.s2, height: Token.s2)
            RelativeValue { status.text.text(at: $0, behaved.view.values) }.ui(Token.meta, .regular, look)
                .foregroundStyle(look.palette.mute).lineLimit(1)
        }
        .accessibilityElement(children: .combine)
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
