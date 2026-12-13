import Blocks
import Foundation
import SwiftUI

extension Blocks.Table {
    /// The layout as sent: the columns marked `hide` hidden, no order set.
    internal var layout: ColumnLayout { ColumnLayout(hidden: columns.filter { $0.hide == true }.map(\.id), order: []) }

    /// Every column in `l`'s order: the first first, then those `order` names, then the rest as sent.
    internal func arranged(_ l: ColumnLayout) -> [Column] {
        let rank = { (i: Int, c: Column) in i == 0 ? -1 : l.order.firstIndex(of: c.id) ?? Int.max }
        return columns.enumerated().sorted { (rank($0.offset, $0.element), $0.offset) < (rank($1.offset, $1.element), $1.offset) }.map(\.element)
    }

    /// The columns a view draws: the first always and the rest unless hidden, in `l`'s order, start pins first and end pins last.
    internal func laid(_ l: ColumnLayout) -> [Column] {
        let first = columns.first?.id
        let edge = { (c: Column) in c.pin == .start ? 0 : c.pin == .end ? 2 : 1 }
        let shown = arranged(l).filter { $0.id == first || !l.hidden.contains($0.id) }
        return shown.enumerated().sorted { (edge($0.element), $0.offset) < (edge($1.element), $1.offset) }.map(\.element)
    }

    /// `l` with column `id` moved `by` places in the arranged order; the first column stays first.
    internal func moved(_ l: ColumnLayout, _ id: String, by: Int) -> ColumnLayout {
        var ids = arranged(l).map(\.id)
        if let at = ids.firstIndex(of: id), at > 0, at + by > 0, at + by < ids.count { ids.insert(ids.remove(at: at), at: at + by) }
        return ColumnLayout(hidden: l.hidden, order: ids)
    }

    /// The header bands over `cols`: each run of neighbours in one band is its label and span; none without `bands`.
    internal func banded(_ cols: [Column]) -> [(label: String?, span: Int)] {
        guard let bands = self.bands, !bands.isEmpty else { return [] }
        var out: [(label: String?, span: Int)] = []
        for c in cols {
            let band = bands.first { $0.columns.contains(c.id) }?.label
            if band != nil, let last = out.last, last.label == band { out[out.count - 1].span += 1 } else { out.append((band, 1)) }
        }
        return out
    }

    /// A facet column's values: each item row's cell as drawn, once, in the column's sort order.
    internal func facets(_ c: Column, at now: Date) -> [String] {
        let cells = rows.filter { $0.group != true }.compactMap { $0.cells[c.id] }.sorted { c.before($0, $1, at: now) }
        var out: [String] = []
        for v in cells.map({ c.shown($0, thai: false, at: now) }) where !out.contains(v) { out.append(v) }
        return out
    }

    /// Whether a row holds, in each column `chosen` sets values for, one of them as drawn.
    internal func faceted(_ r: Blocks.TableRow, _ chosen: [String: Set<String>], at now: Date) -> Bool {
        chosen.allSatisfy { id, vs in
            guard !vs.isEmpty, let c = columns.first(where: { $0.id == id }) else { return true }
            return r.cells[id].map { vs.contains(c.shown($0, thai: false, at: now)) } ?? false
        }
    }
}

/// A table's column layout a view keeps in its store: the columns hidden and the order set, by id.
internal struct ColumnLayout: Codable, Equatable {
    internal var hidden: [String]
    internal var order: [String]

    /// The layout a stored text holds, or nil when it holds none.
    internal static func read(_ s: String) -> Self? { try? JSONDecoder().decode(Self.self, from: Data(s.utf8)) }
    internal var text: String { (try? String(data: JSONEncoder().encode(self), encoding: .utf8)) ?? "" }
}

/// How far a wide table has scrolled sideways: a start pin moves by `x`, an end pin by `x` less the overflow.
internal struct Pinning: Equatable {
    internal var x: CGFloat = 0
    internal var over: CGFloat = 0

    internal func shift(_ c: Column) -> CGFloat { c.pin == .start ? x : c.pin == .end ? x - over : 0 }
}

/// A pinned column's cell in a wide table: it moves against the sideways scroll, over the cells it passes.
internal struct Pinned: ViewModifier {
    @Environment(\.look) private var look
    internal let col: Column
    internal let pinning: Pinning?
    internal var first = false

    internal func body(content: Content) -> some View {
        if let pinning, col.pin != nil || first {
            content.padding(.horizontal, Scale.gap).background(look.palette.card).padding(.horizontal, -Scale.gap)
                .offset(x: col.pin != nil ? pinning.shift(col) : pinning.x).zIndex(1)
        } else {
            content
        }
    }
}

extension TableBar {
    internal var narrowed: Bool { !q.isEmpty || facets.values.contains { !$0.isEmpty } }
    internal func w(_ key: String, _ values: [String: String] = [:]) -> String { fieldWord(key, values, thai: thai) }

    internal func facet(_ c: Column) -> some View {
        let on = facets[c.id] ?? []
        return Menu(on.isEmpty ? c.label.lowercased() : "\(c.label.lowercased()) · \(on.count)") {
            ForEach(block.facets(c, at: fixed.orNow), id: \.self) { v in
                Toggle(v, isOn: Binding { on.contains(v) } set: { want in
                    facets[c.id] = want ? on.union([v]) : on.subtracting([v])
                })
            }
            if !on.isEmpty { Button(w("clear")) { facets[c.id] = nil } }
        }
        .fixedSize()
    }

    internal var columnsMenu: some View {
        let all = block.arranged(layout)
        return Menu(layout.hidden.isEmpty ? w("columns") : w("colsHidden", ["n": "\(layout.hidden.count)"])) {
            ForEach(Array(all.enumerated()).dropFirst(), id: \.element.id) { i, c in
                Toggle(c.label, isOn: Binding { !layout.hidden.contains(c.id) } set: { on in
                    layout.hidden = layout.hidden.filter { $0 != c.id } + (on ? [] : [c.id])
                })
                Menu("move \(c.label)") {
                    Button("earlier") { layout = block.moved(layout, c.id, by: -1) }.disabled(i < 2)
                    Button("later") { layout = block.moved(layout, c.id, by: 1) }.disabled(i + 1 >= all.count)
                }
            }
        }
        .fixedSize()
    }
}

/// A horizontal scroll that hands its content the offsets pinned columns hold against.
internal struct PinScroll<Content: View>: View {
    @State private var pinning = Pinning()
    internal var wide = true
    internal let content: (Pinning) -> Content

    internal var body: some View {
        ScrollView(.horizontal) { content(pinning) }
            .onScrollGeometryChange(for: Pinning.self) { g in
                Pinning(x: g.contentOffset.x, over: Swift.max(0, g.contentSize.width - g.containerSize.width))
            } action: { _, now in pinning = now }
            .frame(minWidth: wide ? Scale.wide : nil, idealWidth: wide ? Scale.wide : nil, maxWidth: .infinity)
    }
}
