import Blocks
import SwiftUI

internal struct ToolBlock: View {
    @Environment(\.look) private var look
    @Environment(\.folds) private var folds
    @Environment(\.inTraceRail) private var inRail
    @Environment(\.traceSourceNumber) private var sourceNumber
    internal let block: Blocks.Tool

    private var key: String { block.id ?? block.name }
    private var kind: ToolKind { block.kind ?? .tool }
    private var defaultOpen: Bool {
        kind == .thought && !(block.body ?? "").isEmpty && (block.blocks ?? []).isEmpty
    }
    private var open: Bool {
        defaultOpen ? !folds.open.contains(key) : folds.open.contains(key)
    }

    internal var body: some View {
        SettledBlock(settled: block.settled) { full }
    }

    @ViewBuilder private var full: some View {
        let palette = look.palette
        let failed = block.state == .failed
        let content = Group {
            switch kind {
            case .source: sourceStep
            case .thought: thoughtStep
            case .plan: planStep
            default: standardStep
            }
        }
        .environment(\.proseContext, .compact)
        .overlay(alignment: .leading) {
            if failed { Rectangle().fill(palette.red).frame(width: Scale.mark) }
        }
        .accessibilityAddTraits(block.state == .running ? .updatesFrequently : [])

        if inRail {
            content
        } else {
            content
                .background(palette.card)
                .overlay(Rectangle().strokeBorder(palette.edge, lineWidth: 1))
        }
    }

    @ViewBuilder private var sourceStep: some View {
        let palette = look.palette
        let row = HStack(spacing: Token.s2) {
            Text("\(sourceNumber ?? 1)")
                .ui(Scale.count, .semibold, look)
                .monospacedDigit()
                .foregroundStyle(palette.mute)
                .frame(width: Scale.glyph, height: Scale.glyph)
                .background(palette.card)
                .overlay(Circle().strokeBorder(palette.edge, lineWidth: 1))
                .clipShape(Circle())
                .accessibilityHidden(true)
            Text(block.name)
                .ui(Scale.meta, .medium, look)
                .foregroundStyle(palette.link)
                .lineLimit(1)
                .truncationMode(.tail)
            if let summary = block.summary, !summary.isEmpty {
                Text(summary)
                    .ui(Scale.meta, .regular, look)
                    .foregroundStyle(palette.mute)
                    .lineLimit(1)
                    .truncationMode(.tail)
            }
            Spacer(minLength: 0)
            if block.tap != nil {
                Text("↗")
                    .ui(Scale.meta, .regular, look)
                    .foregroundStyle(palette.mute)
                    .frame(width: Scale.glyph)
                    .accessibilityHidden(true)
            }
        }
        .padding(.horizontal, Token.s2 + Scale.pad)
        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
        .contentShape(.rect)

        if let tap = block.tap {
            ActButton(source: Source(tap: tap)) { row }
                .accessibilityLabel(block.name)
                .accessibilityAddTraits(tap.url == nil ? .isButton : .isLink)
        } else {
            row
        }
    }

    private var thoughtStep: some View {
        let body = block.body.flatMap { $0.isEmpty ? nil : $0 }
        let blocks = block.blocks ?? []
        let foldable = body != nil || !blocks.isEmpty
        return VStack(alignment: .leading, spacing: 0) {
            stepHeader(foldable: foldable, monoName: false, summaryText: block.summary ?? "")
            if foldable && open {
                if let text = body {
                    Text(text)
                        .ui(Scale.meta, .regular, look)
                        .foregroundStyle(look.palette.mute)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.leading, Token.s2 + Scale.pad + Scale.glyph + Token.s2)
                        .padding(.trailing, Token.s2 + Scale.pad)
                        .padding(.bottom, Scale.pad)
                }
                if !blocks.isEmpty {
                    BlockStack(blocks: blocks)
                        .padding(.leading, inRail ? Token.s2 + Scale.pad + Scale.glyph + Token.s2 : Token.s2 + Scale.pad)
                        .padding(.trailing, Token.s2 + Scale.pad)
                        .padding(.bottom, Scale.pad)
                }
            }
        }
    }

    private var planStep: some View {
        let items = block.items ?? []
        let done = items.filter { $0.state == .done }.count
        let sum = items.isEmpty ? (block.summary ?? "") : "\(done)/\(items.count)"
        return VStack(alignment: .leading, spacing: 0) {
            stepHeader(foldable: false, monoName: false, summaryText: sum)
            if !items.isEmpty {
                VStack(alignment: .leading, spacing: Scale.pad) {
                    ForEach(Array(items.enumerated()), id: \.offset) { _, item in
                        planItemRow(item)
                    }
                }
                .padding(.leading, Token.s2 + Scale.pad + Scale.glyph + Token.s2)
                .padding(.trailing, Token.s2 + Scale.pad)
                .padding(.bottom, Scale.pad)
            }
            if let text = block.body {
                shown(text)
            }
            if let blocks = block.blocks {
                BlockStack(blocks: blocks).padding(Token.s2 + Scale.pad)
            }
        }
    }

    private func planItemRow(_ item: TraceItem) -> some View {
        let palette = look.palette
        let markColor: Color =
            switch item.state {
            case .done: palette.green
            case .running: palette.green
            case .failed: palette.red
            default: palette.mute
            }
        return HStack(alignment: .firstTextBaseline, spacing: Token.s2) {
            Text(traceItemGlyph(item.state))
                .ui(Scale.meta, .bold, look)
                .foregroundStyle(markColor)
                .frame(width: Token.s2 + Scale.pad)
                .accessibilityHidden(true)
            Text(item.label)
                .ui(Scale.meta, .regular, look)
                .foregroundStyle(item.state == .todo ? palette.mute : palette.foreground)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private var standardStep: some View {
        let foldable = block.body != nil || block.blocks != nil
        return VStack(alignment: .leading, spacing: 0) {
            stepHeader(foldable: foldable, monoName: true, summaryText: block.summary ?? "")
            if foldable && open {
                if let text = block.body { shown(text) }
                if let blocks = block.blocks {
                    BlockStack(blocks: blocks)
                        .padding(.leading, inRail ? Token.s2 + Scale.pad + Scale.glyph + Token.s2 : Token.s2 + Scale.pad)
                        .padding(.trailing, Token.s2 + Scale.pad)
                        .padding(.bottom, Token.s2 + Scale.pad)
                }
            }
        }
    }

    @ViewBuilder
    private func stepHeader(foldable: Bool, monoName: Bool, summaryText: String) -> some View {
        if foldable {
            Button { folds.flip(key) } label: {
                headRow(chevron: true, monoName: monoName, summaryText: summaryText)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(block.name)
            .accessibilityValue(open ? "expanded" : "collapsed")
        } else {
            headRow(chevron: false, monoName: monoName, summaryText: summaryText)
        }
    }

    private func headRow(chevron: Bool, monoName: Bool, summaryText: String) -> some View {
        let palette = look.palette
        let glyphColor: Color =
            switch block.state {
            case .running: palette.green
            case .failed: palette.red
            default: inRail ? palette.mute : palette.foreground
            }
        return HStack(spacing: Token.s2) {
            Text(traceStepGlyph(block.state, kind: kind))
                .ui(Scale.cell, .bold, look)
                .foregroundStyle(glyphColor)
                .frame(width: Scale.glyph)
                .background(inRail ? palette.card : .clear)
                .accessibilityHidden(true)
            Group {
                if monoName {
                    Text(block.name).font(.system(size: Scale.cell, weight: .bold, design: .monospaced))
                } else {
                    Text(block.name).ui(Scale.cell, .semibold, look)
                }
            }
            .foregroundStyle(palette.foreground)
            .lineLimit(1)
            .layoutPriority(1)
            Text(summaryText)
                .ui(Scale.meta, .regular, look)
                .foregroundStyle(block.state == .failed ? palette.red : palette.mute)
                .lineLimit(1)
            Spacer(minLength: 0)
            durationView
            if chevron {
                Text("›")
                    .ui(Scale.cell, .bold, look)
                    .foregroundStyle(palette.mute)
                    .frame(width: Scale.glyph)
                    .rotationEffect(.degrees(open ? 90 : 0))
                    .accessibilityHidden(true)
            }
        }
        .padding(.horizontal, Token.s2 + Scale.pad)
        .frame(maxWidth: .infinity, minHeight: 44)
        .contentShape(.rect)
    }

    @ViewBuilder private var durationView: some View {
        if let ms = block.duration_ms {
            Text(formatDurationMs(ms))
                .ui(Scale.count, .regular, look)
                .monospacedDigit()
                .foregroundStyle(look.palette.mute)
                .fixedSize()
        } else if block.state == .running, block.since != nil {
            Clocked(every: 1) { now in
                if let ms = elapsedMs(since: block.since, now: now) {
                    Text(formatDurationMs(ms))
                        .ui(Scale.count, .regular, look)
                        .monospacedDigit()
                        .foregroundStyle(look.palette.mute)
                        .fixedSize()
                }
            }
        }
    }

    @ViewBuilder private func shown(_ text: String) -> some View {
        let count = text.split(separator: "\n", omittingEmptySubsequences: false).count
        let box = CodeBox(
            shown: text,
            copy: text,
            label: "output",
            caret: nil,
            highlight: block.highlight,
            failed: block.state == .failed,
            maxHeight: count > 12 ? Scale.fold : nil,
            framed: inRail)
        if inRail {
            box
                .padding(.leading, Token.s2 + Scale.pad + Scale.glyph + Token.s2)
                .padding(.trailing, Token.s2 + Scale.pad)
                .padding(.bottom, Scale.pad)
        } else {
            box
        }
    }
}
