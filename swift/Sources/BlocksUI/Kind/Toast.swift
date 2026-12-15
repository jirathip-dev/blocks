import Blocks
import SwiftUI

internal struct ToastBlock<Parts: View>: View {
    @Environment(\.look) private var look
    @Environment(\.acted) private var acted
    @State private var gone = false
    @State private var pending: Source?
    private let fire = Fire()
    internal let block: Toast
    internal var floating = false
    @ViewBuilder internal var parts: Parts

    internal var body: some View {
        if gone {
            EmptyView()
        } else if block.title.isEmpty {
            if let fallback = block.fallback {
                FallbackRow(fallback: fallback)
            } else {
                FallbackRow(fallback: JSONValue.object(["title": .string("Done")]))
            }
        } else {
            let (tick, glyph) = mark
            HStack(spacing: Scale.pad * 2) {
                HStack(spacing: 8) {
                    Group {
                        if block.tone == .working { Dots() } else { Text(glyph) }
                    }
                    .ui(13, .bold, look).foregroundStyle(tick).frame(minWidth: 16).accessibilityHidden(true)
                    Text(block.title).ui(13, .regular, look).foregroundStyle(look.palette.foreground).lineLimit(3)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                .padding(.vertical, 8).accessibilityElement(children: .ignore).accessibilityLabel(block.title)
                parts
                if !floating, let u = block.undo {
                    let label = u.label.map { $0.isEmpty ? "undo" : $0 } ?? "undo"
                    let source = Source(action: u.action, values: u.values, confirm: Confirmation(u.confirm, label: label))
                    Button {
                        if source.confirm == nil { undo(source) } else { pending = source }
                    } label: {
                        Text(label).ui(Scale.cell, .regular, look).lineLimit(1).truncationMode(.tail)
                            .foregroundStyle(look.palette.link)
                    }
                    .modifier(Hit())
                    .modifier(Confirming(pending: $pending) { undo($0) })
                }
            }
            .padding(.leading, 12).padding(.trailing, 8).frame(minHeight: 44)
            .background(look.palette.card)
            .overlay(alignment: .leading) { Rectangle().fill(tick).frame(width: 3) }
            .overlay(Rectangle().strokeBorder(floating ? look.palette.lead : look.palette.edge, lineWidth: 1))
            .accessibilityElement(children: .contain)
            .onAppear { Haptics.play(block.haptic) }
        }
    }

    private func undo(_ source: Source) {
        guard let acted, let sent = source.sent() else {
            fire(source)
            gone = true
            return
        }
        Task { gone = await acted(sent) }
    }

    private var mark: (Color, String) {
        let palette = look.palette
        switch block.tone?.rawValue {
        case "ok": return (palette.green, "✓")
        case "warn": return (palette.amber, "!")
        case "bad": return (palette.red, "×")
        case let other?: return (palette.tones[other] ?? palette.lead, "")
        default: return (palette.lead, "")
        }
    }
}

extension ToastBlock where Parts == EmptyView {
    internal init(block: Toast) { self.init(block: block) { EmptyView() } }
}

private struct Dots: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce

    var body: some View {
        if reduce || look.motion == 0 {
            Text("•")
        } else {
            PhaseAnimator([0, 1, 2]) { lit in
                HStack(spacing: 0) {
                    ForEach(0..<3, id: \.self) { Text("•").opacity($0 == lit ? 1 : 0.3) }
                }
            } animation: { _ in .linear(duration: (look.tiles ?? .default).build * look.motion) }
        }
    }
}
