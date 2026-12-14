import Blocks
import SwiftUI

private enum Seg {
    static let dense: CGFloat = 2
    static let tall: CGFloat = 24
}

extension Steps {
    internal var ticks: [StepsTick] { self.items ?? [] }

    internal var tappable: Bool { ticks.contains { $0.tap != nil } }

    internal var tickName: String { self.title.flatMap { $0.trimmingCharacters(in: .whitespaces).isEmpty ? nil : $0 } ?? "Status tracker" }

    internal var emptyText: String {
        self.empty.flatMap { $0.trimmingCharacters(in: .whitespaces).isEmpty ? nil : $0 } ?? "No status history"
    }
}

extension StepsTick {
    /// The segment's label, then its meta after a dot, as the crate's `reading`.
    internal var reading: String { meta.flatMap { $0.isEmpty ? nil : "\(label) · \($0)" } ?? label }
}

internal struct TicksBlock: View {
    @Environment(\.look) private var look
    @State private var picked: Int?
    internal let block: Steps

    private var compact: Bool { block.compact == true }

    internal var body: some View {
        if block.ticks.isEmpty {
            if !compact {
                Text(block.emptyText).ui(Scale.cell, .regular, look).foregroundStyle(look.palette.mute)
                    .padding(Token.s3).frame(maxWidth: .infinity, alignment: .leading).surface(look, radius: Token.s4)
            }
        } else if compact {
            tile
        } else {
            tile.padding(.vertical, Token.s2).padding(.horizontal, Token.s3).surface(look, radius: Token.s4)
        }
    }

    private var tile: some View {
        let palette = look.palette
        return VStack(alignment: .leading, spacing: Token.s2) {
            if block.title != nil || block.summary != nil {
                HStack(alignment: .firstTextBaseline, spacing: Token.s2) {
                    if let title = block.title {
                        if let tone = palette.tone(block.tone?.rawValue) {
                            Circle().fill(tone).frame(width: Token.s2, height: Token.s2).accessibilityHidden(true)
                        }
                        Text(title).ui(Scale.cell, .medium, look).foregroundStyle(palette.foreground).lineLimit(1)
                    }
                    Spacer(minLength: Token.s2)
                    if let summary = block.summary {
                        Text(summary).ui(Scale.meta, .regular, look).monospacedDigit().lineLimit(1)
                            .foregroundStyle(palette.tone(block.tone?.rawValue) ?? palette.mute)
                    }
                }
            }
            if block.tappable { taps } else { strip }
            if let at = picked, block.ticks.indices.contains(at) {
                Text(block.ticks[at].reading).ui(Scale.meta, .regular, look).foregroundStyle(palette.mute).lineLimit(1)
                    .accessibilityHidden(true)
            }
            if block.from != nil || block.to != nil {
                HStack {
                    Text(block.from ?? "")
                    Spacer(minLength: Token.s2)
                    Text(block.to ?? "")
                }
                .ui(Scale.meta, .regular, look).monospacedDigit().foregroundStyle(palette.mute).lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(block.tickName)
    }

    private var gap: CGFloat { block.ticks.count > 12 ? Seg.dense : Scale.pad }

    private var height: CGFloat { compact ? Token.s4 : Seg.tall }

    private var strip: some View {
        let items = block.ticks
        return GeometryReader { size in
            HStack(spacing: gap) {
                ForEach(Array(items.enumerated()), id: \.offset) { at, item in
                    segment(item, lit: picked == at).frame(minWidth: Scale.pad, maxWidth: .infinity)
                }
            }
            .contentShape(.rect)
            .onTapGesture(coordinateSpace: .local) { at in pick(at.x, size.size.width) }
            #if !os(watchOS)
                .onContinuousHover { phase in
                    if case .active(let at) = phase { pick(at.x, size.size.width) } else { picked = nil }
                }
            #endif
        }
        .frame(height: height)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(block.tickName)
        .accessibilityValue(reading)
        .accessibilityAdjustableAction { direction in
            let from = picked ?? items.firstIndex { $0.current == true } ?? items.count - 1
            switch direction {
            case .increment: picked = min(from + 1, items.count - 1)
            case .decrement: picked = max(from - 1, 0)
            @unknown default: break
            }
        }
    }

    private func pick(_ x: CGFloat, _ width: CGFloat) {
        let count = block.ticks.count
        picked = min(max(Int(x / max(width, 1) * CGFloat(count)), 0), count - 1)
    }

    private var reading: String {
        let items = block.ticks
        let at = picked ?? items.firstIndex { $0.current == true } ?? items.count - 1
        return "\(items[at].reading), \(at + 1) of \(items.count)"
    }

    private var taps: some View {
        ViewThatFits(in: .horizontal) {
            row(fill: true)
            ScrollView(.horizontal, showsIndicators: false) { row(fill: false) }
        }
    }

    private func row(fill: Bool) -> some View {
        HStack(spacing: gap) {
            ForEach(Array(block.ticks.enumerated()), id: \.offset) { _, item in
                let bar = segment(item, lit: false).padding(.horizontal, Scale.pad)
                    .frame(minWidth: look.controlHeight, maxWidth: fill ? .infinity : nil, minHeight: 44)
                    .contentShape(.rect)
                if let tap = item.tap {
                    ActButton(source: Source(tap: tap)) { bar }.buttonStyle(.plain).pointer()
                        .accessibilityLabel(item.reading)
                        .accessibilityAddTraits(item.current == true ? .isSelected : [])
                } else {
                    bar.accessibilityElement(children: .ignore).accessibilityLabel(item.reading)
                        .accessibilityAddTraits(item.current == true ? .isSelected : [])
                }
            }
        }
    }

    private func segment(_ item: StepsTick, lit: Bool) -> some View {
        let palette = look.palette
        let tone = ["mute", "idle"].contains(item.tone?.rawValue ?? "") ? nil : palette.tone(item.tone?.rawValue)
        let shape = RoundedRectangle(cornerRadius: look.radius(Scale.pad, least: Seg.dense))
        return shape.fill(tone ?? .clear)
            .overlay { if tone == nil { shape.strokeBorder(palette.edge, lineWidth: 1) } }
            .overlay {
                if item.current == true || lit {
                    shape.stroke(palette.foreground, lineWidth: lit ? 1 : Token.ring).padding(-Seg.dense)
                }
            }
            .frame(height: height)
    }
}
