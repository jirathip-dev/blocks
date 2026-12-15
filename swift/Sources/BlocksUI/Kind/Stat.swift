import Blocks
import SwiftUI

internal struct StatBlock: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.setState) private var setState
    internal let block: Stat

    internal var body: some View {
        let pick = block.items != nil ? block.pick.flatMap { $0.name.isEmpty ? nil : $0 } : nil
        let picked: String? = pick.flatMap { p in
            if let lit = behaved.state[p.name] {
                if case .string(let s) = lit { return s }
                return nil
            }
            return p.`default`
        }
        TileGrid(seam: look.tiles?.seam ?? 10, pick: pick != nil) {
            if let items = block.items {
                ForEach(Array(items.enumerated()), id: \.offset) { _, item in
                    if let pick, let id = item.id, !id.isEmpty {
                        pickTile(item, pick: pick, id: id, on: picked == id)
                    } else {
                        tile(item.label, item.value, item.tone, item.unit, item.spark, item.figure, on: false, interactive: false)
                    }
                }
            } else {
                tile(block.label, block.value, block.tone, block.unit, block.spark, block.figure, on: false, interactive: false)
            }
        }
    }

    private func pickTile(_ item: Tile, pick: StatPick, id: String, on: Bool) -> some View {
        Button {
            setState([pick.name: on ? .null : .string(id)])
        } label: {
            tile(item.label, item.value, item.tone, item.unit, item.spark, item.figure, on: on, interactive: true)
                .frame(minWidth: 44, minHeight: 44)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain).pointer()
        .accessibilityAddTraits(on ? .isSelected : [])
    }

    private func tile(
        _ label: String?, _ value: Shown?, _ tone: Tone?, _ unit: String?, _ spark: [Double]?,
        _ figure: Blocks.Figure?, on: Bool, interactive: Bool
    ) -> some View {
        let palette = look.palette
        let icon = figure.flatMap { IconTile(figure: $0) }
        return VStack(alignment: .leading, spacing: 4) {
            if let icon { icon.padding(.bottom, Scale.pad) }
            Text(label ?? "").ui(Token.meta, .regular, look).lineLimit(1).foregroundStyle(palette.mute)
            HStack(alignment: .firstTextBaseline, spacing: 4) {
                RelativeValue { value?.text(at: $0, behaved.view.values) ?? "" }.ui(look.statValue, .semibold, look)
                    .foregroundStyle(icon != nil ? palette.foreground : (palette.tone(tone?.rawValue) ?? palette.foreground))
                    .lineLimit(1).minimumScaleFactor(0.5)
                if let unit { Text(unit).ui(Token.fs, .regular, look).foregroundStyle(palette.mute) }
            }
            if let spark, !spark.isEmpty {
                Sparkline(points: spark).frame(height: look.sparkHeight)
            }
        }
        .padding(look.statPad).frame(maxWidth: .infinity, alignment: .leading)
        .surface(look, radius: Token.s4, interactive: interactive, current: on)
    }
}

private struct TileGrid: SwiftUI.Layout {
    let seam: CGFloat
    var pick = false

    private func columns(_ width: CGFloat?, _ tiles: Subviews) -> (count: Int, width: CGFloat) {
        let widest = max(tiles.map { $0.sizeThatFits(.unspecified).width }.max() ?? 0, pick ? Scale.strip : 0)
        let fits = { (n: Int) in CGFloat(n) * widest + CGFloat(n - 1) * self.seam <= (width ?? .infinity) }
        let cap = pick ? 3 : 4
        let count = ([tiles.count] + (1...max(min(cap, tiles.count), 1)).reversed()).first(where: fits) ?? 1
        let room = width.map { ($0 - CGFloat(count - 1) * seam) / CGFloat(count) } ?? widest
        return (count, room)
    }

    private func rows(_ tiles: Subviews, _ columns: (count: Int, width: CGFloat)) -> [(Range<Int>, CGFloat)] {
        stride(from: 0, to: tiles.count, by: columns.count).map { start in
            let row = start..<min(start + columns.count, tiles.count)
            let tall = row.map { tiles[$0].sizeThatFits(ProposedViewSize(width: columns.width, height: nil)).height }
            return (row, tall.max() ?? 0)
        }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache _: inout Void) -> CGSize {
        guard !subviews.isEmpty else { return .zero }
        let columns = columns(proposal.width, subviews)
        let heights = rows(subviews, columns).map(\.1)
        let wide = CGFloat(columns.count) * columns.width + CGFloat(columns.count - 1) * seam
        return CGSize(width: wide, height: heights.reduce(0, +) + CGFloat(max(heights.count - 1, 0)) * seam)
    }

    func placeSubviews(in bounds: CGRect, proposal _: ProposedViewSize, subviews: Subviews, cache _: inout Void) {
        guard !subviews.isEmpty else { return }
        let columns = columns(bounds.width, subviews)
        var top = bounds.minY
        for (row, tall) in rows(subviews, columns) {
            for (column, index) in row.enumerated() {
                let x = bounds.minX + CGFloat(column) * (columns.width + seam)
                subviews[index].place(
                    at: CGPoint(x: x, y: top + tall / 2), anchor: .leading,
                    proposal: ProposedViewSize(width: columns.width, height: nil))
            }
            top += tall + seam
        }
    }
}

internal struct Sparkline: View {
    @Environment(\.look) private var look
    internal let points: [Double]

    internal var body: some View {
        GeometryReader { size in
            let low = points.min() ?? 0
            let span = max((points.max() ?? 0) - low, 1)
            let step = size.size.width / CGFloat(max(points.count - 1, 1))
            Path { path in
                for (index, point) in points.enumerated() {
                    let point = CGPoint(x: CGFloat(index) * step, y: size.size.height * (1 - (point - low) / span))
                    if index == 0 { path.move(to: point) } else { path.addLine(to: point) }
                }
            }
            .stroke(look.palette.lead, lineWidth: 1.5)
        }
    }
}
