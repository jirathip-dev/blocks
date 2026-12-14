import Blocks
import SwiftUI

internal struct ListPairs: View {
    @Environment(\.look) private var look
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var size
    #endif
    internal let block: Blocks.List

    private var compact: Bool {
        #if os(iOS)
            size == .compact
        #else
            false
        #endif
    }

    private var pairs: [(key: String, row: Row)] {
        block.rows.enumerated().compactMap { at, item in
            if case .row(let row) = item { (key: row.id ?? "#\(at)", row: row) } else { nil }
        }
    }

    internal var body: some View {
        let pairs = pairs
        if compact {
            VStack(spacing: 0) {
                ForEach(Array(pairs.enumerated()), id: \.element.key) { at, pair in
                    if at > 0 { Rectangle().fill(look.palette.line).frame(height: 1) }
                    Pair(row: pair.row, across: true)
                }
            }
        } else {
            let count = min(max(Int(block.columns ?? 2), 1), 3)
            let column = GridItem(.flexible(), spacing: Token.s4, alignment: .topLeading)
            LazyVGrid(columns: Array(repeating: column, count: count), alignment: .leading, spacing: Token.s3) {
                ForEach(pairs, id: \.key) { Pair(row: $0.row, across: false) }
            }
        }
    }
}

private struct Pair: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    let row: Row
    let across: Bool

    var body: some View {
        HStack(spacing: Scale.gap) {
            if let tap = row.tap {
                ActButton(source: Source(tap: tap)) { shown(link: true) }.buttonStyle(.plain)
            } else {
                shown(link: false)
            }
            if let button = row.button { RowButton(button: button) }
        }
        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
        .modifier(Reported(block: .row(row)))
        .modifier(Identified(id: row.id))
    }

    @ViewBuilder private func shown(link: Bool) -> some View {
        let palette = look.palette
        let title = Text(row.title ?? "").ui(Scale.meta, .regular, look).foregroundStyle(palette.mute)
        let value = HStack(spacing: Scale.gap) {
            if let value = row.value {
                RelativeValue { value.text(at: $0, behaved.view.values) }.ui(Token.fs, .medium, look)
                    .monospacedDigit().foregroundStyle(link ? palette.link : palette.foreground)
            }
            if let badge = row.badge { Pill(badge: badge) }
        }
        if across {
            HStack(spacing: Token.s3) {
                title
                Spacer(minLength: Scale.gap)
                value
            }
        } else {
            VStack(alignment: .leading, spacing: Scale.pad) {
                title
                value
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}
