import Blocks
import Foundation
import SwiftUI

internal struct RowFold: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    internal let block: Blocks.Table
    internal let row: Blocks.TableRow

    internal var body: some View {
        if let open = row.fold?.open, let said = block.folding(row) {
            Button {
                act(BlockAction(action: "fold", block: block.id, values: ["row": .string(row.id), "open": .bool(!open)]))
            } label: {
                Text(open ? "▾" : "▸").ui(Scale.cell, .regular, look).frame(minWidth: Scale.icon, minHeight: Scale.icon).contentShape(.rect)
            }
            .buttonStyle(.plain).foregroundStyle(look.palette.mute)
            .accessibilityLabel(said.name).accessibilityValue(said.state)
            .modifier(Identified(id: "fold", action: true))
        }
    }
}

internal struct RowTone: ViewModifier {
    @Environment(\.look) private var look
    internal let tone: Tone?
    internal var bar = true
    internal var bleed = true

    internal func body(content: Content) -> some View {
        if let c = look.palette.tone(tone?.rawValue) {
            content.background {
                c.opacity(Token.wash)
                    .overlay(alignment: .leading) { if bar { Rectangle().fill(c).frame(width: Token.rule) } }
                    .padding(.horizontal, bleed ? -Token.s2 : 0).padding(.vertical, bleed ? -Scale.pad : 0)
            }
        } else {
            content
        }
    }
}

internal struct SparkLine: Shape {
    internal let points: [(x: Double, y: Double)]

    internal func path(in r: CGRect) -> Path {
        Path { p in p.addLines(points.map { CGPoint(x: r.minX + $0.x * r.width, y: r.maxY - $0.y * r.height) }) }
    }
}

internal struct TableEmptyBody: View {
    @Environment(\.look) private var look
    internal let block: Blocks.Table
    internal let cols: [Column]
    internal let state: Blocks.EmptyState

    internal var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if !cols.isEmpty {
                if block.phone == .grid {
                    headers
                } else {
                    ViewThatFits(in: .horizontal) {
                        headers.frame(minWidth: Scale.wide)
                        Color.clear.frame(height: 0)
                    }
                }
            }
            EmptyText(state: state, framed: false)
        }
    }

    private var headers: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: Token.s4) {
                ForEach(cols, id: \.id) { c in
                    let label = [c.label, c.sign].compactMap { $0 }.joined(separator: " ")
                    Text(label).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute)
                        .frame(maxWidth: .infinity, alignment: c.end ? .trailing : .leading)
                }
            }
            .padding(.horizontal, Token.s2 + Scale.pad).padding(.vertical, Token.s2)
            Rectangle().fill(look.palette.line).frame(height: 1)
        }
    }
}

internal struct CellBadgeView: View {
    @Environment(\.look) private var look
    internal let badge: CellBadge

    internal var body: some View {
        let tint = look.palette.tone(badge.tone?.rawValue) ?? look.palette.mute
        Text(badge.text).ui(Scale.count, .regular, look).lineLimit(1).fixedSize()
            .padding(.horizontal, Scale.pad).foregroundStyle(tint)
            .overlay(Rectangle().stroke(tint, lineWidth: 1))
            .help(badge.hint ?? "").accessibilityHint(badge.hint ?? "")
    }
}

internal struct TableCardTitle: View {
    @Environment(\.look) private var look
    @Environment(\.fixedNow) private var fixed
    internal let col: Column?
    internal let cell: Cell?
    internal let fallback: String
    internal let thai: Bool

    internal var body: some View {
        let text = col.map { $0.shown(cell, thai: thai, at: fixed.orNow) } ?? fallback
        HStack(spacing: Scale.gap) {
            Text(text).ui(Scale.glyph, .regular, look)
            if let badge = cell?.badge { CellBadgeView(badge: badge) }
        }
        .modifier(SubLine(sub: cell?.sub, end: false))
    }
}

internal struct SubLine: ViewModifier {
    @Environment(\.look) private var look
    internal let sub: String?
    internal let end: Bool

    internal func body(content: Content) -> some View {
        if let sub {
            VStack(alignment: end ? .trailing : .leading, spacing: 0) {
                content
                Text(sub).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute)
            }
        } else {
            content
        }
    }
}

internal struct TableCardMeta: View {
    @Environment(\.look) private var look
    @Environment(\.fixedNow) private var fixed
    internal let cols: [Column]
    internal let row: Blocks.TableRow
    internal let thai: Bool

    private func under(_ c: Column) -> String { row.cells[c.id]?.sub.map { "\n\($0)" } ?? "" }

    internal var body: some View {
        if cols.contains(where: { row.cells[$0.id]?.badge != nil || $0.highlight == true }) {
            PillRow(gap: Scale.gap) {
                ForEach(Array(cols.enumerated()), id: \.element.id) { i, c in
                    HStack(spacing: Scale.pad) {
                        Text("\(i > 0 ? "· " : "")\(c.label) \(c.shown(row.cells[c.id], thai: thai, at: fixed.orNow))\(under(c))")
                            .ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute)
                        if let badge = row.cells[c.id]?.badge { CellBadgeView(badge: badge) }
                    }
                    .modifier(Highlight(on: c.highlight == true))
                }
            }
        } else {
            let text = cols.map { "\($0.label) \($0.shown(row.cells[$0.id], thai: thai, at: fixed.orNow))\(under($0))" }.joined(separator: " · ")
            Text(text).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute)
        }
    }
}

internal struct TableActButton: View {
    @Environment(\.look) private var look
    internal let act: Act
    internal var phone = false

    internal var body: some View {
        let tint = act.style == .destructive ? look.palette.red : (look.palette.tone(act.tone?.rawValue) ?? look.palette.link)
        let minHit = phone ? Token.ctl + Token.s2 : Token.ctlFit
        ActButton(source: Source(act)) {
            if act.style == .primary {
                Text(act.label).ui(Token.fsFit, .semibold, look).lineLimit(1)
                    .padding(.horizontal, Token.s2).frame(minHeight: Token.ctlFit)
                    .foregroundStyle(look.palette.background)
                    .background(look.palette.link, in: .rect(cornerRadius: look.radius(Scale.gap)))
                    .frame(minHeight: minHit).contentShape(.rect)
            } else {
                Text(act.label).ui(Token.fsFit, .semibold, look).lineLimit(1)
                    .padding(.horizontal, Token.s2).frame(minHeight: Token.ctlFit)
                    .tinted(look, tint)
                    .frame(minHeight: minHit).contentShape(.rect)
            }
        }
        .accessibilityLabel(act.label)
    }
}
