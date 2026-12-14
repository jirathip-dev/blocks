import Blocks
import SwiftUI

internal struct TreeRow: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.accessibilityReduceMotion) private var reduce
    internal let line: TreeLine
    internal let compact: Bool
    internal let focus: FocusState<String?>.Binding
    internal let toggle: (Bool) -> Void

    private var node: TreeItem { line.node }
    private var step: CGFloat { compact ? Token.s4 : Token.s4 + Scale.pad }
    private var selected: Bool { !line.loads && node.selected == true }
    private var acts: [Act] { line.loads ? [] : node.actions ?? [] }

    private var height: CGFloat {
        #if os(iOS)
            44
        #else
            compact ? Token.ctl : 44
        #endif
    }

    internal var body: some View {
        Group {
            if acts.isEmpty {
                drawn(folded: false)
            } else {
                ViewThatFits(in: .horizontal) {
                    drawn(folded: false).frame(minWidth: Scale.wide, idealWidth: Scale.wide, maxWidth: .infinity)
                    drawn(folded: true)
                }
            }
        }
        .background(selected ? look.palette.edge : .clear, in: RoundedRectangle(cornerRadius: look.radius(Token.s2)))
        .accessibilityElement(children: .contain)
    }

    private func drawn(folded: Bool) -> some View {
        HStack(spacing: 0) {
            Color.clear.frame(width: step * CGFloat(line.depth), height: 0)
            if line.loads {
                loads
            } else {
                chevron
                main
                if let badge = node.badge { Pill(badge: badge).padding(.leading, Scale.gap) }
                actions(folded: folded)
            }
        }
        .padding(.trailing, Scale.pad)
        .frame(minHeight: height)
        .background(alignment: .leading) { guides }
    }

    private var guides: some View {
        HStack(spacing: 0) {
            ForEach(0..<line.depth, id: \.self) { _ in
                Rectangle().fill(selected ? look.palette.background : look.palette.line).frame(width: 1).frame(width: step)
            }
        }
        .accessibilityHidden(true)
    }

    @ViewBuilder private var chevron: some View {
        if line.branch {
            Button {
                toggle(!line.open)
            } label: {
                Image(systemName: "chevron.right").font(.system(size: Scale.count, weight: .semibold))
                    .foregroundStyle(selected ? look.palette.foreground : look.palette.mute)
                    .rotationEffect(.degrees(line.open ? 90 : 0))
                    .animation(reduce || look.still ? nil : .snappy, value: line.open)
                    .frame(width: step, height: height).contentShape(.rect)
            }
            .buttonStyle(.plain).pointer().accessibilityHidden(true)
        } else {
            Color.clear.frame(width: step, height: 0)
        }
    }

    private var main: some View {
        let content = HStack(spacing: Token.s2) {
            mark
            words
        }
        .frame(maxWidth: .infinity, minHeight: height, alignment: .leading).contentShape(.rect)
        return focused(clicked(content))
            .accessibilityLabel(said)
            .accessibilityValue(state)
            .accessibilityAddTraits(selected ? .isSelected : [])
            .accessibilityActions {
                if line.branch { Button(line.open ? "Collapse" : "Expand") { toggle(!line.open) } }
            }
    }

    @ViewBuilder private func clicked(_ content: some View) -> some View {
        if let tap = node.tap {
            ActButton(source: Source(tap: tap)) { content }
        } else if line.branch {
            Button { toggle(!line.open) } label: { content }.buttonStyle(.plain).pointer()
        } else {
            content.accessibilityElement(children: .ignore)
        }
    }

    @ViewBuilder private func focused(_ view: some View) -> some View {
        if look.still { view } else { view.focusable().focused(focus, equals: line.key) }
    }

    private var said: String { [node.label, node.sub].compactMap { $0 }.joined(separator: ", ") }

    private var state: String {
        let open: String? = line.branch ? (line.open ? "expanded" : "collapsed") : nil
        return [open, "level \(line.depth + 1)", "\(line.at) of \(line.of)"].compactMap { $0 }.joined(separator: ", ")
    }

    @ViewBuilder private var mark: some View {
        let tint = node.tone.map(look.palette.feed)
        if let icon = node.icon {
            Image(systemName: blocksIconSymbols[icon] ?? icon).font(.system(size: Scale.meta))
                .foregroundStyle(tint ?? (selected ? look.palette.foreground : look.palette.mute))
                .frame(width: Token.s4).accessibilityHidden(true)
        } else if let tint {
            Circle().fill(tint).frame(width: Token.s2, height: Token.s2).frame(width: Token.s4).accessibilityHidden(true)
        }
    }

    private var words: some View {
        let palette = look.palette
        let weight: Font.Weight = selected ? .semibold : line.branch ? .medium : .regular
        let label = Text(node.label).ui(Scale.cell, weight, look).foregroundStyle(palette.foreground).lineLimit(1)
        return ViewThatFits(in: .horizontal) {
            HStack(alignment: .firstTextBaseline, spacing: Token.s2) {
                label
                subtitle
            }
            VStack(alignment: .leading, spacing: 0) {
                label
                subtitle
            }
        }
    }

    @ViewBuilder private var subtitle: some View {
        let palette = look.palette
        switch node.subtitle {
        case .string(let s):
            Text(s).ui(Scale.meta, .regular, look).foregroundStyle(selected ? palette.foreground : palette.mute).lineLimit(1)
        case .label(let l):
            RelativeValue { l.text.text(at: $0, behaved.view.values) }.ui(Scale.meta, .regular, look)
                .foregroundStyle(palette.tone(l.tone?.rawValue) ?? palette.mute).lineLimit(1)
        case nil:
            EmptyView()
        }
    }

    @ViewBuilder private func actions(folded: Bool) -> some View {
        let inline = acts.filter { $0.menu == nil }
        let menus = acts.compactMap(\.menu)
        if folded {
            if !acts.isEmpty {
                MenuButton(name: "menu", said: More.said(node.label), acts: inline + menus.joined()) { More(title: node.label) }
            }
        } else {
            ForEach(inline.indices, id: \.self) { RowButton(button: inline[$0]) }
            ForEach(menus.indices, id: \.self) { n in
                MenuButton(name: "menu", said: More.said(node.label), acts: menus[n]) { More(title: node.label) }
            }
        }
    }

    private var loads: some View {
        let more = node.more ?? .string("")
        return focused(
            ActButton(source: more.source(["parent": .string(node.id)])) {
                Text("+ Load more…").ui(Scale.meta, .medium, look).foregroundStyle(look.palette.link)
                    .padding(.leading, step)
                    .frame(maxWidth: .infinity, minHeight: height, alignment: .leading).contentShape(.rect)
            }
        )
        .accessibilityLabel("Load more in \(node.label)")
    }
}
