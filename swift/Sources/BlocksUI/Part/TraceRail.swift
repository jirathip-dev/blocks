import Blocks
import SwiftUI

extension EnvironmentValues {
    @Entry internal var inTraceRail = false
    @Entry internal var traceSourceNumber: Int? = nil
}

internal struct TraceRail: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce

    @Environment(\.blocksConversation) private var conversation
    internal let head: String
    internal let running: Bool
    internal let failed: Bool
    internal let open: Bool
    internal let toggle: () -> Void
    internal let blocks: [Block]

    internal var body: some View {
        let palette = look.palette
        let corner = look.radius(conversation?.personal == true ? Token.s4 : Token.s2)
        let glyph: (String, Color) =
            if failed { ("✕", palette.red) }
            else if running { ("↻", palette.green) }
            else { ("✓", palette.lead) }
        let sources = sourceNumbers(blocks)

        VStack(alignment: .leading, spacing: 0) {
            Button(action: toggle) {
                HStack(spacing: Token.s2) {
                    Group {
                        if running, conversation?.personal == true { ConversationProgress() }
                        else { Text(glyph.0).ui(Scale.meta, .bold, look) }
                    }
                        .foregroundStyle(glyph.1)
                        .frame(width: Scale.glyph)
                        .accessibilityHidden(true)
                    Text(head)
                        .ui(Scale.meta, .medium, look)
                        .foregroundStyle(palette.foreground)
                        .lineLimit(1)
                        .truncationMode(.tail)
                    Spacer(minLength: 0)
                    Text("›")
                        .ui(Scale.meta, .bold, look)
                        .foregroundStyle(palette.mute)
                        .frame(width: Scale.glyph)
                        .rotationEffect(.degrees(open ? 90 : 0))
                        .accessibilityHidden(true)
                }
                .padding(.horizontal, Token.s2 + Scale.pad)
                .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                .contentShape(.rect)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(head)
            .accessibilityValue(open ? "expanded" : "collapsed")

            if open {
                Rectangle().fill(palette.edge).frame(height: 1)
                VStack(alignment: .leading, spacing: 0) {
                    ForEach(Array(blocks.enumerated()), id: \.offset) { idx, child in
                        stepRow(child, index: idx, total: blocks.count, sourceNumber: sources[idx])
                    }
                }
                .padding(.vertical, Scale.pad)
            }
        }
        .background(palette.card)
        .overlay { if conversation?.personal != true { RoundedRectangle(cornerRadius: corner).stroke(palette.edge, lineWidth: 1) } }
        .clipShape(RoundedRectangle(cornerRadius: corner))
        .animation(reduce || look.still || look.motion == 0 ? nil : eased(look.easing, (look.tiles ?? .default).enter * look.motion), value: open)
        .accessibilityAddTraits(running ? .updatesFrequently : [])
    }

    private func stepRow(_ child: Block, index: Int, total: Int, sourceNumber: Int?) -> some View {
        let edge = look.palette.edge
        let axisX = Token.s2 + Scale.pad + Token.s2
        let midY = Token.s4 + Scale.gap
        return BlockNode(block: child)
            .environment(\.inTraceRail, true)
            .environment(\.traceSourceNumber, sourceNumber)
            .background(alignment: .topLeading) {
                GeometryReader { geo in
                    let top: CGFloat = index == 0 ? midY : 0
                    let bottom: CGFloat = index == total - 1 ? min(midY, geo.size.height) : geo.size.height
                    if bottom > top {
                        Rectangle()
                            .fill(edge)
                            .frame(width: 1, height: bottom - top)
                            .offset(x: axisX, y: top)
                    }
                }
                .allowsHitTesting(false)
            }
    }

    private func sourceNumbers(_ list: [Block]) -> [Int: Int] {
        var map: [Int: Int] = [:]
        var next = 1
        for (i, b) in list.enumerated() {
            if case .tool(let t) = b, t.kind == .source {
                map[i] = next
                next += 1
            }
        }
        return map
    }
}
