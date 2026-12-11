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
