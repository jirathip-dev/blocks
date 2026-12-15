import Blocks
import SwiftUI

extension Modal {
    fileprivate var effectiveVariant: ModalVariant {
        let raw = self.variant.flatMap { ModalVariant.all.contains($0) ? $0 : nil } ?? .dialog
        return raw == .dialog && self.size == .modalScale(.full) ? .full : raw
    }

    fileprivate var isWideDialog: Bool {
        effectiveVariant == .dialog && self.size == .modalScale(.wide)
    }

    internal func doneOff(_ state: BlockState, _ values: [String: JSONValue]) -> Bool {
        guard done?.off != true else { return true }
        let json = (try? JSONValue(self)) ?? .null
        return !Behaviour(json, state: Behaviour.state(json, edits: state.merging(values.mapValues(Lit.init)) { $1 })).says.isEmpty
    }
}

internal struct ModalBlock: View {
    @Environment(\.proseContext) private var proseContext
    internal let block: Modal

    internal var body: some View {
        Group {
            if block.effectiveVariant == .side || block.effectiveVariant == .full || block.isWideDialog {
                DrawerBlock(block: block)
            } else {
                SheetBlock(block: block)
            }
        }
        .environment(\.proseContext, proseContext == .compact ? .compact : .body)
    }
}

internal struct DrawerBlock: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @State private var values: [String: JSONValue] = [:]
    internal let block: Modal

    internal var body: some View {
        let palette = look.palette
        VStack(alignment: .leading, spacing: 0) {
            header.padding(Token.s4)
            Divider()
            ScrollView { ModalColumns(blocks: block.blocks).padding(Token.s4) }
                .environment(\.form, $values)
                .environment(\.onSurface, true)
            Divider()
            footer.padding(Token.s4)
        }
        .background(palette.card)
        .overlay(Rectangle().fill(palette.edge).frame(width: 1), alignment: .leading)
        .frame(maxWidth: width)
        .frame(maxWidth: .infinity, alignment: block.effectiveVariant == .side ? .trailing : .center)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(block.title)
    }

    private var width: CGFloat {
        if block.effectiveVariant == .side {
            if case .modalBox(let box) = block.size, let w = box.w { return CGFloat(w) }
            return 480
        }
        if block.isWideDialog { return Scale.modalWide }
        return .infinity
    }

    private var header: some View {
        HStack(alignment: .firstTextBaseline, spacing: Token.s2) {
            Text(block.title).ui(Token.s4, .semibold, look).lineLimit(2)
            if let meta = block.meta {
                Text(meta).ui(Token.meta, .regular, look).foregroundStyle(look.palette.mute).lineLimit(1)
            }
            Spacer(minLength: Token.s2)
            ForEach(Array((block.actions ?? []).enumerated()), id: \.offset) { _, item in
                ActButton(source: Source(item)) { CardButton(title: item.label, primary: false) }
                    .fixedSize()
            }
        }
    }

    private var footer: some View {
        HStack(spacing: Token.s4) {
            if let status = block.status { ScreenStatus(status: status) }
            Spacer(minLength: 0)
            if block.cancel != nil || block.close != nil {
                DismissButton(block: block, changed: !values.isEmpty)
            }
            if let done = block.done {
                DoneButton(done: done, values: block.blocks.fieldValues.merging(values) { $1 }, off: block.doneOff(behaved.state, values))
            }
        }
    }
}

internal struct ModalColumns: View {
    internal let blocks: [Block]
    internal var spacing = Token.s4

    private static func aside(_ block: Block) -> Bool {
        if case .section(let s) = block { s.side == .bool(true) } else { false }
    }

    internal var body: some View {
        let lead = blocks.firstIndex { !Self.aside($0) }
        let start = Array(blocks.prefix(lead ?? 0))
        let rest = Array(blocks.dropFirst(lead ?? 0))
        let end = rest.filter(Self.aside)
        let main = rest.filter { !Self.aside($0) }
        if lead == nil || (start.isEmpty && end.isEmpty) {
            BlockStack(blocks: blocks, spacing: spacing)
        } else {
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .top, spacing: Token.s4) {
                    if !start.isEmpty { BlockStack(blocks: start, spacing: Token.s4).frame(width: Token.s4 * 15, alignment: .leading) }
                    BlockStack(blocks: main, spacing: Token.s4).frame(minWidth: Token.s4 * 15, maxWidth: .infinity, alignment: .leading)
                    if !end.isEmpty { BlockStack(blocks: end, spacing: Token.s4).frame(minWidth: Token.s4 * 15, maxWidth: .infinity, alignment: .leading) }
                }
                VStack(alignment: .leading, spacing: Token.s4) {
                    BlockStack(blocks: start, spacing: Token.s4)
                    BlockStack(blocks: main, spacing: Token.s4)
                    BlockStack(blocks: end, spacing: Token.s4)
                }
            }
        }
    }
}
