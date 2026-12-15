import Blocks
import SwiftUI

internal struct SourcesList: View {
    @Environment(\.look) private var look
    internal let rows: [Row]

    internal var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(rows.enumerated()), id: \.offset) { index, row in
                if index > 0 { Rectangle().fill(look.palette.line).frame(height: 1) }
                SourceEntry(row: row, n: index + 1)
                    .modifier(Reported(block: .row(row)))
                    .modifier(Identified(id: row.id))
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

internal struct SourceEntry: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    internal let row: Row
    internal let n: Int

    internal var body: some View {
        let palette = look.palette
        HStack(alignment: .firstTextBaseline, spacing: Token.s2) {
            Text("\(n)").ui(Scale.count, .semibold, look).monospacedDigit().foregroundStyle(palette.mute)
                .frame(width: Token.s4, height: Token.s4)
                .background(palette.background, in: Capsule())
                .overlay(Capsule().strokeBorder(palette.edge, lineWidth: 1))
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: Scale.pad) {
                title
                if let subtitle = row.subtitle {
                    RelativeValue { FeedEntry.said(subtitle).text(at: $0, behaved.view.values) }
                        .ui(Scale.meta, .regular, look).foregroundStyle(palette.mute)
                        .fixedSize(horizontal: false, vertical: true)
                }
                if let body = row.body {
                    Text(body).ui(Scale.meta, .regular, look).foregroundStyle(palette.mute).lineLimit(2)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(.vertical, Token.s2).padding(.trailing, Token.s3)
        .frame(minHeight: Carousel.hit, alignment: .leading)
    }

    @ViewBuilder private var title: some View {
        let palette = look.palette
        let name = row.title ?? ""
        if let tap = row.tap {
            ActButton(source: Source(tap: tap)) {
                HStack(alignment: .firstTextBaseline, spacing: Scale.pad) {
                    Text(name).ui(Scale.meta, .medium, look).foregroundStyle(palette.link)
                        .fixedSize(horizontal: false, vertical: true)
                    Text(tap.url == nil ? "›" : "↗").ui(Scale.meta, .medium, look).foregroundStyle(palette.mute)
                        .accessibilityHidden(true)
                }
                .contentShape(.rect)
            }
            .accessibilityLabel(name)
        } else {
            Text(name).ui(Scale.meta, .medium, look).foregroundStyle(palette.foreground)
                .fixedSize(horizontal: false, vertical: true)
        }
    }
}
