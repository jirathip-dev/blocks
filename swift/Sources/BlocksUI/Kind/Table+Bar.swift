import Blocks
import Foundation
import SwiftUI

internal struct TableBar: View {
    @Environment(\.look) private var look
    @Environment(\.fixedNow) internal var fixed
    internal let block: Blocks.Table
    internal let cols: [Column]
    internal let fields: [FilterField]
    internal let shown: Int
    internal let thai: Bool
    @Binding internal var sort: TableOrder?
    @Binding internal var q: String
    @Binding internal var filters: [FilterClause]
    @Binding internal var layout: ColumnLayout
    @Binding internal var ticked: Set<String>
    internal let ticks: [String]
    internal let applyFilters: ([FilterClause]) -> Void
    internal let clearFilters: () -> Void
    internal let submitSearch: () -> Void
    internal let send: (String, [String: JSONValue]) -> Void

    internal func w(_ key: String, _ values: [String: String] = [:]) -> String { fieldWord(key, values, thai: thai) }

    internal var body: some View {
        let n = block.rows.filter { $0.group != true }.count
        HStack(spacing: Token.s2) {
            if ticks.isEmpty {
                SwiftUI.Text(block.title ?? "").ui(Scale.title, .bold, look)
                if block.hide?.contains(.count) != true { SwiftUI.Text(count(n)).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute) }
                if block.reorder != nil, sort != nil || narrowed {
                    SwiftUI.Text("\(sort != nil ? "sorted" : "filtered"), so rows stay put").ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute)
                    Button(w("asSent")) { sort = nil; clearFilters() }
                }
                Spacer(minLength: Scale.pad)
                if n > 0 { controls }
            } else {
                SwiftUI.Text(w("selected", ["n": "\(ticks.count)"])).ui(Scale.title, .bold, look)
                if block.more != nil { SwiftUI.Text("of \(n) loaded").foregroundStyle(look.palette.mute) }
                ForEach(block.select?.actions ?? [], id: \.action) { a in
                    Button(a.label) { send(a.action, ["rows": .array(ticks.map(JSONValue.string))]) }
                        .foregroundStyle(a.bad == true ? look.palette.red : look.palette.foreground)
                }
                Spacer(minLength: Scale.pad)
            }
            exporter
            if !ticks.isEmpty { Button(w("clear")) { ticked = [] } }
        }
        .buttonStyle(.plain).ui(Token.fs, .regular, look).padding(Token.s2)
    }

    private func count(_ n: Int) -> String {
        guard block.more != nil else { return !narrowed ? w(n == 1 ? "row1" : "rowsN", ["n": "\(n)"]) : w("rowsOf", ["n": "\(shown)", "m": "\(n)"]) }
        return !narrowed ? "\(n) loaded, more below\(sort != nil ? " · sorted among these" : "")" : "\(shown) of \(n) loaded"
    }

    @ViewBuilder private var controls: some View {
        if block.filter != false {
            SwiftUI.TextField(w("filter"), text: $q)
                #if !os(watchOS)
                    .textFieldStyle(.roundedBorder)
                #endif
                .onSubmit { submitSearch() }
                .frame(maxWidth: Scale.side)
        }
        if !fields.isEmpty, filters.isEmpty {
            let labelOf: (Shown) -> String = { $0.text(at: fixed.orNow, [:]) }
            AddFilterButton(
                fields: fields,
                active: filters,
                counts: { block.facetCounts(field: $0, fields: fields, active: filters, query: q, thai: thai, label: labelOf) },
                tones: { block.optionTones(field: $0, label: labelOf) },
                onChange: applyFilters
            )
        }
        Menu(w("sort")) {
            Button(w("asSent")) { sort = nil }
            ForEach(cols.filter { $0.sort != false }, id: \.id) { c in
                Button("\(c.label) ↑") { sort = TableOrder(by: c.id, desc: false) }
                Button("\(c.label) ↓") { sort = TableOrder(by: c.id, desc: true) }
            }
        }
        .fixedSize()
        if block.hide?.contains(.density) != true { densityMenu }
        if block.columns.count > 2, block.hide?.contains(.columns) != true { columnsMenu }
    }

    @ViewBuilder private var exporter: some View {
        let formats = block.rows.isEmpty ? [] : block.export ?? []
        let names = ["csv": "CSV", "xlsx": "Excel"]
        let go = { (f: ExportFormat) in
            let sorted: JSONValue = sort.map { .object(["by": .string($0.by), "dir": .string($0.desc ? "desc" : "asc")]) } ?? .null
            let chosen = Filter.legacyFacets(filters).mapValues { JSONValue.array($0.map(JSONValue.string)) }
            send("export", ["format": .string(f.rawValue), "columns": .array(cols.map { .string($0.id) }), "sort": sorted, "q": .string(q), "facets": .object(chosen), "filters": .array(filters.map(\.json)), "rows": .array(ticks.map(JSONValue.string))])
        }
        if formats.count == 1, let f = formats.first {
            Button("\(w("export")) \((names[f.rawValue] ?? f.rawValue).lowercased())") { go(f) }
        } else if !formats.isEmpty {
            Menu(w("export")) { ForEach(formats, id: \.rawValue) { f in Button(names[f.rawValue] ?? f.rawValue) { go(f) } } }.fixedSize()
        }
    }
}

extension TableBar {
    internal var narrowed: Bool { !q.isEmpty || !filters.isEmpty }
    internal var densityMenu: some View {
        let cur = block.rowDensity(layout)
        let title = cur == .`default` ? "density" : "density · \(cur.rawValue)"
        let choices: [TableDensity] = [.compact, .`default`, .comfortable]
        return Menu(title) {
            ForEach(choices, id: \.rawValue) { choice in
                Button(cur == choice ? "✓ \(choice.rawValue)" : choice.rawValue) {
                    layout.density = choice
                }
            }
        }
        .fixedSize()
    }

    internal var columnsMenu: some View {
        let all = block.arranged(layout)
        let hasWidths = !(layout.widths ?? [:]).isEmpty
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
            if hasWidths {
                Divider()
                Button("reset widths") { layout.widths = nil }
            }
        }
        .fixedSize()
    }
}
