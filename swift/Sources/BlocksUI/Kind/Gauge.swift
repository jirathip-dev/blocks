import Blocks
import SwiftUI

extension Blocks.Gauge {
    internal var fraction: Double? { value.map { Double(min($0, 100)) / 100 } }
    internal var number: String { value.map { String(min($0, 100)) } ?? "–" }
    internal var emptyText: String { self.empty.flatMap { $0.isEmpty ? nil : $0 } ?? "No data yet" }

    internal var mark: GaugeMark? {
        guard let value else { return nil }
        return (marks ?? []).filter { $0.at <= value }.max { $0.at < $1.at }
    }

    internal var reading: String? {
        guard value != nil else { return nil }
        return mark.map { "\(number), \($0.label)" } ?? number
    }
}

extension GaugeSide {
    internal var fraction: Double? { value.map { Double(min($0, 100)) / 100 } }
    internal var figure: String { text ?? value.map { String(min($0, 100)) } ?? "–" }
    internal var reading: String { sub.flatMap { $0.isEmpty ? nil : "\(figure), \($0)" } ?? figure }
}

internal struct GaugeBlock: View {
    @Environment(\.look) private var look
    internal let block: Blocks.Gauge

    internal var body: some View {
        let palette = look.palette
        VStack(alignment: .leading, spacing: Scale.gap * 2) {
            LookText(.title, block.title, Scale.title, .semibold)
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .center, spacing: Scale.gap * 4) { main(palette); sides(palette) }
                VStack(alignment: .leading, spacing: Scale.gap * 2) { main(palette); sides(palette) }
            }
        }
        .padding(Scale.gap * 2).frame(maxWidth: .infinity, alignment: .leading)
        .surface(look)
    }

    private func main(_ palette: Palette) -> some View {
        VStack(spacing: Scale.gap) {
            GaugeFace(fraction: block.fraction, side: Scale.face, text: block.number, size: Scale.figure, weight: .bold)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(block.title)
                .accessibilityValue(block.reading ?? block.emptyText)
            if block.value == nil {
                Text(block.emptyText).ui(Scale.meta, .regular, look).foregroundStyle(palette.mute)
                    .multilineTextAlignment(.center).frame(maxWidth: Scale.face)
                    .fixedSize(horizontal: false, vertical: true)
            } else if let marks = block.marks, !marks.isEmpty {
                HStack(spacing: Scale.gap * 2) {
                    ForEach(Array(marks.enumerated()), id: \.offset) { _, m in
                        let on = m.at == block.mark?.at
                        Text(m.label).underline(on).ui(Scale.meta, on ? .bold : .regular, look)
                            .foregroundStyle(on ? palette.foreground : palette.mute)
                            .accessibilityAddTraits(on ? .isSelected : [])
                    }
                }
            }
        }
        .frame(maxWidth: Scale.face)
    }

    @ViewBuilder private func sides(_ palette: Palette) -> some View {
        if let sides = block.sides, !sides.isEmpty {
            VStack(alignment: .leading, spacing: Scale.gap * 2) {
                ForEach(Array(sides.enumerated()), id: \.offset) { _, s in
                    HStack(spacing: Scale.gap * 2) {
                        GaugeFace(fraction: s.fraction, side: 44)
                            .accessibilityElement(children: .ignore)
                            .accessibilityLabel(s.label)
                            .accessibilityValue(s.reading)
                        VStack(alignment: .leading, spacing: Scale.pad / 2) {
                            Text(s.label).ui(Scale.meta, .regular, look).foregroundStyle(palette.mute)
                            Text(s.figure).ui(Scale.cell, .semibold, look).foregroundStyle(palette.foreground)
                            if let sub = s.sub, !sub.isEmpty {
                                Text(sub).ui(Scale.meta, .regular, look).foregroundStyle(palette.mute)
                            }
                        }
                        .fixedSize(horizontal: false, vertical: true)
                    }
                }
            }
        }
    }
}
