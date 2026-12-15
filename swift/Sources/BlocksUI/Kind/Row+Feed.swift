import Blocks
import SwiftUI

internal struct RowFeed: View {
    @State private var opened: [String: Bool] = [:]
    @Environment(\.look) private var look
    internal let rows: [Row]
    internal let compact: Bool
    internal let more: Blocks.More?

    internal var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(rows.enumerated()), id: \.offset) { n, row in
                let key = row.id ?? "#\(n)"
                let ends = (first: n == 0, last: n == rows.count - 1 && more == nil)
                FeedEntry(row: row, compact: compact, ends: ends, open: opened[key] ?? row.open ?? false) {
                    opened[key] = $0
                }
                .modifier(Reported(block: .row(row), role: "group"))
                .modifier(Identified(id: row.id))
            }
            if let more { earlier(more) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .onChange(of: rows.map(\.open)) { opened = [:] }
    }

    private func earlier(_ more: Blocks.More) -> some View {
        let palette = look.palette
        let rail = FeedNode.rail(compact)
        return HStack(spacing: compact ? Token.s2 : Token.s3) {
            FeedRail().stroke(palette.edge, style: StrokeStyle(lineWidth: 1, dash: [Scale.mark, Scale.mark]))
                .frame(width: rail).accessibilityHidden(true)
            ActButton(source: more.source()) {
                Text("Load earlier…").ui(Scale.meta, .medium, look).foregroundStyle(palette.link)
                    .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading).contentShape(.rect)
            }
            .accessibilityLabel("Load earlier activity")
        }
        .fixedSize(horizontal: false, vertical: true)
    }
}

internal struct FeedEntry: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.accessibilityReduceMotion) private var reduce
    internal let row: Row
    internal let compact: Bool
    internal let ends: (first: Bool, last: Bool)
    internal let open: Bool
    internal let show: (Bool) -> Void

    internal var body: some View {
        let rail = FeedNode.rail(compact)
        let centre = FeedNode.line / 2
        HStack(alignment: .top, spacing: compact ? Token.s2 : Token.s3) {
            FeedNode(tone: row.tone, icon: compact ? nil : row.icon).frame(width: rail, height: FeedNode.line)
            content.padding(.bottom, compact ? Token.s2 : Token.s4)
        }
        .background(alignment: .topLeading) {
            if !(ends.first && ends.last) {
                VStack(spacing: 0) {
                    Rectangle().fill(ends.first ? .clear : look.palette.edge).frame(width: 1, height: centre)
                    Rectangle().fill(ends.last ? .clear : look.palette.edge).frame(width: 1).frame(maxHeight: .infinity)
                }
                .frame(width: rail).accessibilityHidden(true)
            }
        }
    }

    private var content: some View {
        let palette = look.palette
        return VStack(alignment: .leading, spacing: Scale.pad) {
            if let actor = row.actor { FeedActorLine(actor: actor, compact: compact) }
            HStack(alignment: .firstTextBaseline, spacing: Token.s2) {
                title
                if let badge = row.badge { Pill(badge: badge) }
                Spacer(minLength: Token.s2)
                if let time = row.time {
                    RelativeValue { time.text(at: $0, behaved.view.values) }.ui(Scale.meta, .regular, look)
                        .monospacedDigit().foregroundStyle(palette.mute).lineLimit(1)
                }
            }
            if !compact, let meta = row.meta, !meta.isEmpty {
                RelativeValue { now in meta.map { Self.said($0).text(at: now, behaved.view.values) }.joined(separator: " · ") }
                    .ui(Scale.meta, .regular, look).foregroundStyle(palette.mute)
            }
            if let body = row.body {
                Text(body).ui(compact ? Scale.meta : Token.fs, .regular, look)
                    .foregroundStyle(compact ? palette.mute : palette.foreground)
                    .lineLimit(compact ? 2 : nil).fixedSize(horizontal: false, vertical: true)
            }
            if let detail = row.detail, !detail.isEmpty { self.detail(detail) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    internal static func said(_ line: Toned) -> Shown {
        switch line {
        case .string(let text): .string(text)
        case .label(let label): label.text
        }
    }

    @ViewBuilder private var title: some View {
        let text = Text(row.title ?? "").ui(Scale.cell, .semibold, look).foregroundStyle(look.palette.foreground)
            .fixedSize(horizontal: false, vertical: true)
        if let tap = row.tap {
            ActButton(source: Source(tap: tap)) {
                HStack(alignment: .firstTextBaseline, spacing: Scale.pad) {
                    text
                    Text("›").ui(Scale.cell, .semibold, look).foregroundStyle(look.palette.mute).accessibilityHidden(true)
                }
                .frame(minHeight: 44, alignment: .leading).contentShape(.rect)
            }
            .accessibilityLabel(row.title ?? "")
        } else {
            text
        }
    }

    private func detail(_ blocks: [Block]) -> some View {
        let palette = look.palette
        let label = row.detail_label ?? "Details"
        return VStack(alignment: .leading, spacing: Scale.pad) {
            Button {
                show(!open)
            } label: {
                HStack(spacing: Scale.gap) {
                    Image(systemName: "chevron.right").font(.system(size: Scale.count, weight: .semibold))
                        .rotationEffect(.degrees(open ? 90 : 0))
                        .animation(reduce || look.still ? nil : .snappy, value: open)
                    Text(label).ui(Scale.meta, .medium, look)
                }
                .foregroundStyle(palette.mute).frame(minHeight: 44).contentShape(.rect)
            }
            .buttonStyle(.plain).pointer()
            .accessibilityLabel(label).accessibilityValue(open ? "expanded" : "collapsed")
            if open {
                BlockStack(blocks: blocks, spacing: Token.s2).environment(\.onSurface, true)
                    .padding(.vertical, Token.s2).padding(.horizontal, Token.s3)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(palette.card, in: RoundedRectangle(cornerRadius: look.radius(Token.s3)))
                    .overlay(RoundedRectangle(cornerRadius: look.radius(Token.s3)).strokeBorder(palette.line, lineWidth: 1))
            }
        }
    }
}
