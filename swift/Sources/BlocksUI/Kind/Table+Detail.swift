import Blocks
import SwiftUI

extension Blocks.TableRow {
    /// The detail a cell in `column` opens, or the row's own with none.
    internal func detail(of column: String?) -> RowDetail? { detail?.first { $0.column == column } }

    /// The details drawn open right under the row, in the order sent.
    internal var opened: [RowDetail] { (detail ?? []).filter { $0.open == true } }
}

/// The toggle that opens or closes a detail in place: a cell's shows its figure, the row's an arrow; it sends `fold`.
internal struct DetailToggle<Label: View>: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    internal let block: Blocks.Table
    internal let row: Blocks.TableRow
    internal let detail: RowDetail
    internal var col: Column?
    @ViewBuilder internal let label: () -> Label

    internal var body: some View {
        let open = detail.open == true
        let what = col.map { "\($0.label) of \(block.name(row))" } ?? block.name(row)
        Button {
            var values: [String: JSONValue] = ["row": .string(row.id), "open": .bool(!open)]
            if let c = col { values["column"] = .string(c.id) }
            act(BlockAction(action: "fold", block: block.id, values: values))
        } label: {
            HStack(spacing: Scale.gap) {
                label()
                Text(open ? "▾" : "▸").ui(Scale.cell, .regular, look).foregroundStyle(look.palette.mute)
            }
            .frame(minHeight: Scale.icon).contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(open ? "Close" : "Open") \(what)").accessibilityValue(open ? "expanded" : "collapsed")
        .modifier(Identified(id: "fold", action: true))
    }
}

/// The blocks a row's open details draw right under it.
internal struct DetailBlocks: View {
    @Environment(\.look) private var look
    internal let row: Blocks.TableRow

    internal var body: some View {
        VStack(alignment: .leading, spacing: Token.s2) {
            ForEach(Array(row.opened.enumerated()), id: \.offset) { _, d in BlockStack(blocks: d.blocks) }
        }
        .padding(Token.s2).frame(maxWidth: .infinity, alignment: .leading).background(look.palette.background)
    }
}

/// A card's detail toggles on a phone: one per detail its row opens, each named by its figure.
internal struct DetailCardBar: View {
    @Environment(\.fixedNow) private var fixed
    internal let block: Blocks.Table
    internal let row: Blocks.TableRow
    internal let thai: Bool

    internal var body: some View {
        let ds = row.detail ?? []
        if !ds.isEmpty {
            HStack(spacing: Token.s3) {
                ForEach(Array(ds.enumerated()), id: \.offset) { _, d in
                    let col = d.column.flatMap { id in block.columns.first { $0.id == id } }
                    DetailToggle(block: block, row: row, detail: d, col: col) {
                        Text(col.map { "\($0.label) \($0.shown(row.cells[$0.id], thai: thai, at: fixed.orNow))" } ?? block.name(row))
                    }
                }
            }
        }
    }
}

/// A highlighted column's tint over its header, cells and total.
internal struct Highlight: ViewModifier {
    @Environment(\.look) private var look
    internal let on: Bool

    internal func body(content: Content) -> some View {
        if on {
            content.background { look.palette.link.opacity(Token.wash).padding(.horizontal, -Token.s2).padding(.vertical, -Scale.pad) }
        } else {
            content
        }
    }
}
