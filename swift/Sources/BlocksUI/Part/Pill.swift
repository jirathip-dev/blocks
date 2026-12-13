import Blocks
import SwiftUI

internal struct Pill: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    internal let badge: Blocks.Chip

    internal init(badge: Blocks.Label) {
        self.badge = Blocks.Chip(glyph: badge.glyph, mono: badge.mono, popover: badge.popover, text: badge.text, tone: badge.tone)
    }

    internal init(chip: Blocks.Chip) {
        badge = chip
    }

    internal var body: some View {
        if let tap = badge.tap {
            ActButton(source: Source(tap: tap)) { chip }
                .buttonStyle(.plain)
                #if os(iOS)
                .frame(minHeight: 44).contentShape(.rect)
                #endif
        } else if let popover = badge.popover {
            Peek(popover: popover) { chip }
        } else {
            chip
        }
    }

    private var chip: some View {
        let palette = look.palette
        let fill = Color.chip(badge)
        let ink = badge.fill.map { $0.dark == palette.dark ? palette.foreground : palette.background }
        let tint = ink ?? palette.tone(badge.tone?.rawValue) ?? palette.mute
        let glyph = badge.glyph.flatMap { $0.isEmpty ? nil : $0 }
        let label = HStack(spacing: Scale.pad) {
            if let glyph { Text(glyph).accessibilityHidden(true) }
            RelativeValue { badge.text.text(at: $0, behaved.view.values) }
        }
        return Group {
            if badge.mono == true {
                label.font(.system(size: Scale.count, weight: .bold, design: .monospaced))
            } else {
                label.ui(Scale.count, .bold, look)
            }
        }
        .foregroundStyle(tint)
        .padding(.horizontal, 8).padding(.vertical, 3)
        .background(fill ?? tint.opacity(0.15), in: look.pill)
    }
}

internal struct Peek<Chip: View>: View {
    @State private var shown = false
    internal let popover: Blocks.Popover
    @ViewBuilder internal let chip: () -> Chip

    internal var body: some View {
        let button = Button { shown.toggle() } label: { chip() }
            .buttonStyle(.plain)
        #if os(watchOS)
        button.sheet(isPresented: $shown) { PeekLines(popover: popover) }
        #else
        button
            .onHover { if $0 { shown = true } }
            .popover(isPresented: $shown) { PeekLines(popover: popover).presentationCompactAdaptation(.popover) }
        #endif
    }
}

internal struct PeekLines: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    internal let popover: Blocks.Popover

    internal var body: some View {
        VStack(alignment: .leading, spacing: Scale.pad) {
            if let title = popover.title {
                Text(title).ui(Scale.meta, .bold, look).foregroundStyle(look.palette.foreground)
            }
            ForEach(Array(popover.items.enumerated()), id: \.offset) { _, item in
                HStack(spacing: Scale.pad) {
                    if let glyph = item.glyph.flatMap({ $0.isEmpty ? nil : $0 }) ?? PeekLines.glyphs[item.tone?.rawValue ?? ""] {
                        Text(glyph).accessibilityHidden(true)
                            .foregroundStyle(look.palette.tone(item.tone?.rawValue) ?? look.palette.mute)
                    }
                    RelativeValue { item.text.text(at: $0, behaved.view.values) }
                        .foregroundStyle(item.tone == .mute ? look.palette.mute : look.palette.foreground)
                }
                .ui(Scale.meta, .regular, look)
            }
        }
        .padding(Token.s2)
        .accessibilityElement(children: .combine)
    }

    private static var glyphs: [String: String] { ["ok": "✓", "warn": "!", "bad": "×"] }
}

internal struct PhaseDot: View {
    @Environment(\.look) private var look
    internal let tone: Tone

    internal var body: some View {
        Circle()
            .fill(look.palette.tone(tone.rawValue) ?? look.palette.mute)
            .frame(width: Token.s2, height: Token.s2)
            .accessibilityHidden(true)
    }
}

internal struct ChangedDot: View {
    @Environment(\.look) private var look

    internal var body: some View {
        Circle()
            .fill(look.palette.lead)
            .frame(width: Scale.gap, height: Scale.gap)
            .accessibilityElement()
            .accessibilityAddTraits(.isImage)
            .accessibilityLabel(fieldWord("changed"))
    }
}

internal struct AvatarRow: View {
    @Environment(\.look) private var look
    internal let avatars: [String]

    internal var body: some View {
        HStack(spacing: Scale.pad) {
            ForEach(Array(avatars.enumerated()), id: \.offset) { _, initials in
                Text(initials)
                    .ui(Scale.count, .bold, look)
                    .foregroundStyle(look.palette.foreground)
                    .padding(.horizontal, Scale.pad)
                    .frame(minWidth: Scale.icon, minHeight: Scale.icon)
                    .background(look.palette.line, in: Capsule())
                    .overlay(Capsule().strokeBorder(look.palette.edge, lineWidth: 1))
            }
        }
    }
}

internal struct PillList: View {
    internal let badges: [Blocks.Chip]

    internal var body: some View {
        PillRow(gap: Scale.pad) {
            ForEach(Array(badges.enumerated()), id: \.offset) { _, badge in
                Pill(chip: badge)
            }
        }
    }
}

internal struct PillRow: SwiftUI.Layout {
    internal let gap: CGFloat

    private func rows(_ width: CGFloat, _ subviews: Subviews) -> [(CGFloat, [(Int, CGSize)])] {
        var out: [(CGFloat, [(Int, CGSize)])] = []
        var line: [(Int, CGSize)] = []
        var x: CGFloat = 0
        var h: CGFloat = 0
        for (i, sub) in subviews.enumerated() {
            let raw = sub.sizeThatFits(.unspecified)
            let size = raw.width > width ? sub.sizeThatFits(ProposedViewSize(width: width, height: nil)) : raw
            if !line.isEmpty, x + gap + size.width > width {
                out.append((h, line))
                line = []
                x = 0
                h = 0
            }
            if !line.isEmpty { x += gap }
            line.append((i, size))
            x += size.width
            h = max(h, size.height)
        }
        if !line.isEmpty { out.append((h, line)) }
        return out
    }

    internal func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache _: inout Void) -> CGSize {
        let lines = rows(proposal.width ?? .infinity, subviews)
        let width = lines.map { $0.1.reduce(CGFloat(0)) { $0 + $1.1.width } + gap * CGFloat(max(0, $0.1.count - 1)) }.max() ?? 0
        let height = lines.reduce(CGFloat(0)) { $0 + $1.0 } + gap * CGFloat(max(0, lines.count - 1))
        return CGSize(width: proposal.width ?? width, height: height)
    }

    internal func placeSubviews(in bounds: CGRect, proposal _: ProposedViewSize, subviews: Subviews, cache _: inout Void) {
        var y = bounds.minY
        for (h, line) in rows(bounds.width, subviews) {
            var x = bounds.minX
            for (i, size) in line {
                subviews[i].place(at: CGPoint(x: x, y: y + (h - size.height) / 2), proposal: ProposedViewSize(size))
                x += size.width + gap
            }
            y += h + gap
        }
    }
}
