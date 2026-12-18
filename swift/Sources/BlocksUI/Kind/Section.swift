import Blocks
import SwiftUI

internal struct SectionBlock: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @Environment(\.columnEdge) private var edge
    @Environment(\.proseContext) private var proseContext
    internal let block: Blocks.Section

    internal var body: some View {
        Group {
            if block.look == .trace {
                TraceSectionView(block: block)
            } else if let edge, block.column != nil {
                ColumnBlock(block: block, edge: edge)
            } else if block.frame == .window || block.frame == .phone {
                DeviceBlock(block: block)
            } else if block.frame == .inset {
                plain.insetFrame(look)
            } else {
                plain
            }
        }
        .environment(\.proseContext, proseContext == .compact ? .compact : .body)
    }

    private var plain: some View {
        let palette = look.palette
        return VStack(alignment: .leading, spacing: 6) {
            if let bar = block.bar, !bar.isEmpty {
                HStack(spacing: Scale.gap) { ForEach(Array(bar.enumerated()), id: \.offset) { ToolbarItemView(item: $1) } }
            }
            if let header = block.header {
                if let open = block.fold?.open {
                    Button {
                        act(BlockAction(action: "fold", block: block.id, values: ["open": .bool(!open)]))
                    } label: {
                        HStack(spacing: Scale.gap) {
                            Image(systemName: open ? "chevron.down" : "chevron.right").imageScale(.small)
                            heading(header)
                        }
                        .frame(maxWidth: .infinity, alignment: .leading).contentShape(.rect)
                    }
                    .buttonStyle(.plain).foregroundStyle(outer ? palette.foreground : palette.mute)
                    .accessibilityValue(open ? "expanded" : "collapsed")
                    .modifier(Identified(id: "fold", action: true))
                } else if look.terminal {
                    BoxHeader { heading(header) }
                } else {
                    heading(header)
                        .foregroundStyle(outer ? palette.foreground : palette.mute)
                }
            }
            if block.fold?.open != false {
                if let move = block.move {
                    BoardBlock(block: block, move: move)
                } else if let columns = block.columns, columns != .bool(false) {
                    Columns(blocks: block.blocks, parent: block.id, tabbed: columns == .sectionPhone(.tabs), pane: block.pane)
                } else {
                    BlockStack(blocks: block.blocks)
                }
                if let footer = block.footer { SectionFoot(text: footer) }
                if let foot = block.foot { SideFoot(foot: foot) }
            }
        }
        .background {
            if let backdrop = block.backdrop, block.fold?.open != false { BackdropStill(backdrop: backdrop) }
        }
    }

    private var outer: Bool {
        block.blocks.contains { if case .section = $0 { true } else { false } }
    }

    private func heading(_ header: String) -> LookText {
        outer ? LookText(.header, header, Scale.cell, .bold) : LookText(.header, header, Scale.meta, .semibold)
    }
}

private struct SectionFoot: View {
    @Environment(\.look) private var look
    let text: String

    var body: some View {
        Text(text).ui(12, .regular, look).foregroundStyle(look.palette.mute)
    }
}

private struct Columns: View {
    @State private var width: CGFloat = 0
    let blocks: [Block]
    let parent: String?
    let tabbed: Bool
    let pane: String?
    @Environment(\.act) private var act

    private var tabs: [(id: String, title: String)] {
        guard parent != nil, tabbed, blocks.count > 1 else { return [] }
        let items = blocks.compactMap { b -> (id: String, title: String)? in
            guard case .section(let s) = b, let id = s.id, !id.isEmpty, let title = s.header, !title.isEmpty else { return nil }
            return (id, title)
        }
        return Set(items.map { $0.id }).count == blocks.count ? items : []
    }

    var body: some View {
        Group {
            if width >= Token.s4 * 45 {
                ScrollView(.horizontal) {
                    HStack(alignment: .top, spacing: Token.s4) {
                        ForEach(Array(blocks.enumerated()), id: \.offset) { i, b in
                            BlockNode(block: b)
                                .frame(width: fills[i], alignment: .topLeading)
                                .environment(\.columnEdge, i == blocks.count - 1 && i > 0 ? .leading : .trailing)
                        }
                    }
                }
            } else if !tabs.isEmpty {
                let at = tabs.firstIndex { $0.id == pane } ?? 0
                let pick = Binding(get: { at }, set: { i in
                    if tabs.indices.contains(i) { act(BlockAction(action: "fold", block: parent, values: ["tab": .string(tabs[i].id)])) }
                })
                VStack(alignment: .leading, spacing: Token.s3) {
                    ScreenTabs(labels: tabs.map(\.title), at: pick)
                    ForEach(Array(blocks.enumerated()), id: \.offset) { i, b in
                        if i == at { BlockNode(block: b) } else { Color.clear.frame(width: 0, height: 0).modifier(Reported(block: b, hidden: true)) }
                    }
                }
            } else {
                BlockStack(blocks: blocks.filter(DeviceBlock.leads) + blocks.filter { !DeviceBlock.leads($0) })
            }
        }
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { width = $0 }
    }

    private var fills: [CGFloat?] {
        let cols = blocks.map { b -> (SectionColumn?, Bool) in
            switch b {
            case .section(let s) where s.frame == .phone: (SectionColumn(width: UInt32(DeviceBlock.phoneWidth)), false)
            case .section(let s): (s.column, s.fold?.open == false)
            default: (nil, false)
            }
        }
        let fixed = cols.reduce(CGFloat(0)) { sum, c in
            sum + (c.1 ? ColumnBlock.strip : c.0?.width.map { CGFloat($0) } ?? 0)
        }
        let shares = cols.reduce(0) { sum, c in sum + (c.1 || c.0?.width != nil ? 0 : Int(c.0?.fill ?? 1)) }
        let left = max(0, width - fixed - Token.s4 * CGFloat(max(0, blocks.count - 1)))
        return cols.map { c in
            if c.1 || c.0?.width != nil { return nil }
            let share = left * CGFloat(c.0?.fill ?? 1) / CGFloat(max(1, shares))
            let least = c.0?.min.map { CGFloat($0) } ?? Token.s4 * 15
            return min(max(share, least), max(least, c.0?.max.map { CGFloat($0) } ?? .infinity))
        }
    }
}

private struct ColumnBlock: View {
    static let strip: CGFloat = Token.s2 * 4 + Token.ring * 2
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @State private var drag: CGFloat = 0
    let block: Blocks.Section
    let edge: HorizontalEdge

    var body: some View {
        let column = block.column ?? SectionColumn()
        let open = block.fold?.open
        if open == false {
            fold(open: false).frame(width: Self.strip).frame(maxHeight: .infinity, alignment: .top)
        } else {
            VStack(alignment: .leading, spacing: Token.s2) {
                if let open { fold(open: open) } else if let header = block.header {
                    LookText(.header, header, 12, .semibold).foregroundStyle(look.palette.mute)
                }
                ScrollView(.vertical) {
                    BlockStack(blocks: block.blocks).frame(maxWidth: .infinity, alignment: .leading)
                }
                if let footer = block.footer { SectionFoot(text: footer) }
                if let foot = block.foot { SideFoot(foot: foot) }
            }
            .frame(width: column.width.map { CGFloat($0) + drag })
            .overlay(alignment: edge == .trailing ? .trailing : .leading) { handle }
        }
    }

    private func fold(open: Bool) -> some View {
        let back = (edge == .trailing) == open
        return Button {
            act(BlockAction(action: "fold", block: block.id, values: ["open": .bool(!open)]))
        } label: {
            let mark = Image(systemName: back ? "arrowtriangle.left.fill" : "arrowtriangle.right.fill").imageScale(.small)
            if open {
                HStack(spacing: Scale.gap) { mark; LookText(.header, block.header ?? "", 12, .semibold) }
                    .frame(maxWidth: .infinity, alignment: .leading)
            } else {
                VStack(spacing: Scale.gap) {
                    mark
                    LookText(.header, block.header ?? "", 12, .semibold).fixedSize().rotationEffect(.degrees(90))
                }
            }
        }
        .buttonStyle(.plain).foregroundStyle(look.palette.mute).contentShape(.rect)
        .accessibilityLabel(block.header ?? "")
        .accessibilityValue(open ? "expanded" : "collapsed")
        .modifier(Identified(id: "fold", action: true))
    }

    @ViewBuilder private var handle: some View {
        if let g = block.stretch, let id = block.id, let from = block.start(id) {
            let sign: CGFloat = edge == .trailing ? 1 : -1
            Rectangle().fill(.clear).frame(width: Token.s2).contentShape(.rect)
                .modifier(
                    Gestured(
                        rules: block, grab: id, gesture: g, label: "resize \(block.header ?? id)",
                        reach: { Int((sign * $0.translation.width).rounded()) }, value: { .number(Double($0)) },
                        show: { drag = $0.map { CGFloat($0) - CGFloat(from) } ?? 0 }))
        }
    }
}

extension EnvironmentValues {
    @Entry internal var columnEdge: HorizontalEdge?
}

private struct SideFoot: View {
    @Environment(\.look) private var look
    let foot: Blocks.SectionFoot

    var body: some View {
        HStack(spacing: Scale.gap) {
            ActButton(source: Source(foot.profile)) {
                HStack(spacing: Scale.gap) {
                    if let symbol = foot.profile.symbol { Image(systemName: symbol).accessibilityHidden(true) }
                    Text(foot.profile.label).ui(Token.fs, .semibold, look)
                }
                .foregroundStyle(look.palette.foreground).frame(minHeight: 44)
            }
            Spacer(minLength: Scale.gap)
            ToolbarItemView(item: foot.quick)
        }
    }
}

private struct TraceSectionView: View {
    @Environment(\.folds) private var folds
    @Environment(\.fixedNow) private var fixed
    let block: Blocks.Section

    private var defaultOpen: Bool { block.fold?.open == true }
    private var openKey: String { "trace:\(block.id ?? "")" }
    private var shutKey: String { "trace-shut:\(block.id ?? "")" }
    private var isOpen: Bool { folds.open.contains(openKey) || (defaultOpen && !folds.open.contains(shutKey)) }

    var body: some View {
        let initial = traceSummary(block.blocks, now: fixed.orNow, header: block.header)
        VStack(alignment: .leading, spacing: Scale.gap) {
            if initial.hasRunningSince && block.header == nil {
                Clocked(every: 1) { now in
                    rail(traceSummary(block.blocks, now: now, header: block.header))
                }
            } else {
                rail(initial)
            }
            if let footer = block.footer { SectionFoot(text: footer) }
        }
    }

    private func rail(_ summary: TraceSummary) -> some View {
        TraceRail(
            head: summary.head,
            running: summary.running,
            failed: summary.failed,
            open: isOpen,
            toggle: flip,
            blocks: block.blocks)
    }

    private func flip() {
        if isOpen {
            if folds.open.contains(openKey) { folds.flip(openKey) }
            if defaultOpen && !folds.open.contains(shutKey) { folds.flip(shutKey) }
        } else {
            if !folds.open.contains(openKey) { folds.flip(openKey) }
            if folds.open.contains(shutKey) { folds.flip(shutKey) }
        }
    }
}
