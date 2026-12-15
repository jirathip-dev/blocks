import Blocks
import SwiftUI

internal struct ListBlock: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.behaved) private var behaved
    @State private var held: [String]?
    internal let block: Blocks.List

    private var rows: [(key: String, row: Block)] {
        let q = block.id.flatMap { behaved.seek[$0]?.q } ?? ""
        let all = block.rows.enumerated().map { (key: $1.id ?? "#\($0)", row: $1) }.filter { q.isEmpty || hits(said((try? JSONValue($0.row)) ?? .null), q) }
        guard let held else { return all }
        return held.compactMap { id in all.first { $0.key == id } } + all.filter { !held.contains($0.key) }
    }

    private var column: CGFloat? {
        let widths = block.rows.compactMap { row -> CGFloat? in
            guard case .row(let line) = row, let figure = line.figure, figure.avatars?.isEmpty == false else { return nil }
            return Faces.width(figure, Scale.faces.row)
        }
        return widths.max()
    }

    private var page: Page? { if case .page(let p) = block.more { p } else { nil } }
    private var virtual: Bool { block.across != true && (block.virtualize ?? (block.rows.count > Scale.virtual)) }

    private var rowLines: [Row] { block.rows.compactMap { if case .row(let line) = $0 { line } else { nil } } }

    private var entries: [Row] { block.style == .feed ? rowLines : [] }

    internal var body: some View {
        Group {
            if !entries.isEmpty {
                RowFeed(rows: entries, compact: block.density == .compact, more: block.more)
            } else if block.style == .sources, !rowLines.isEmpty {
                SourcesList(rows: rowLines)
            } else if block.rows.isEmpty, let empty = block.empty {
                EmptyText(state: empty)
            } else if block.style == .pairs {
                ListPairs(block: block)
            } else if block.across == true {
                AcrossRow(rows: rows)
            } else if let tiles = look.tiles {
                Stacked(lazy: virtual, spacing: tiles.seam) {
                    ForEach(rows, id: \.key) { item in
                        if case .row(let line) = item.row {
                            reorderable(RowBlock(block: line).surface(look), line).modifier(Reported(block: item.row))
                                .modifier(Identified(id: item.row.id))
                        } else {
                            BlockNode(block: item.row)
                        }
                    }
                    if let page { MoreRow(page: page, held: held != nil) }
                }
            } else {
                lines(rows)
            }
        }
        .environment(\.figureColumn, column)
        .animation(still ? nil : .snappy, value: held)
        .modifier(PageSaid(count: block.rows.count, paging: page != nil))
    }

    @ViewBuilder
    private func reorderable(_ view: some View, _ line: Row) -> some View {
        if let reorder = block.reorder, let id = line.id {
            view.modifier(
                Gestured(
                    rules: block, grab: id, gesture: reorder, label: "Move \(line.title ?? id)",
                    reach: { Int(($0.translation.height / 44).rounded()) }, value: { .array($0.map(JSONValue.string)) },
                    show: { held = $0 }))
        } else {
            view
        }
    }

    private func lines(_ rows: [(key: String, row: Block)]) -> some View {
        Stacked(lazy: virtual) {
            ForEach(Array(rows.enumerated()), id: \.element.key) { index, item in
                if case .row(let line) = item.row {
                    reorderable(RowBlock(block: line), line).modifier(Reported(block: item.row))
                        .modifier(Identified(id: item.row.id))
                } else {
                    BlockNode(block: item.row)
                }
                if index < rows.count - 1 || page != nil {
                    Rectangle().fill(look.palette.line).frame(height: 0.5).padding(.leading, 12)
                }
            }
            if let page { MoreRow(page: page, held: held != nil) }
        }
        .surface(look, radius: 16)
    }
}

internal struct Stacked<Content: View>: View {
    internal let lazy: Bool
    internal var alignment: HorizontalAlignment = .center
    internal var spacing: CGFloat = 0
    internal var pinned: PinnedScrollableViews = []
    @ViewBuilder internal let content: () -> Content

    internal var body: some View {
        if lazy {
            LazyVStack(alignment: alignment, spacing: spacing, pinnedViews: pinned, content: content)
        } else {
            VStack(alignment: alignment, spacing: spacing, content: content)
        }
    }
}
