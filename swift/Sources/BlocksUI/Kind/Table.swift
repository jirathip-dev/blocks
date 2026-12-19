import Blocks
import Foundation
import SwiftUI

internal struct TableBlock: View {
    @Environment(\.look) private var look
    @Environment(\.fixedNow) private var fixed
    @Environment(\.act) private var act
    @Environment(\.locale) private var locale
    @Environment(\.thai) private var screenThai
    @Environment(\.behaved) private var behaved
    internal let block: Blocks.Table
    @State private var sort: TableOrder?
    @State private var q: String
    @State private var filters: [FilterClause]
    @State private var typed = false
    @State private var ticked: Set<String> = []
    @State private var grid = GridState()
    @AppStorage private var stored: String
    @AppStorage private var storedFilters: String

    internal init(block: Blocks.Table) {
        self.block = block
        _sort = State(initialValue: block.sort.map { TableOrder(by: $0.by, desc: $0.dir == .desc) })
        _q = State(initialValue: block.filters?.query ?? "")
        let key = "table-filters:\(block.id ?? "table")"
        _stored = AppStorage(wrappedValue: "", "table:\(block.id ?? "table")")
        _storedFilters = AppStorage(wrappedValue: "", key)
        let saved = block.filters?.action == nil ? (try? JSONDecoder().decode([FilterClause].self, from: Data((UserDefaults.standard.string(forKey: key) ?? "").utf8))) : nil
        _filters = State(initialValue: block.filters?.active ?? saved ?? [])
    }

    private var thai: Bool { screenThai || locale.language.languageCode == .thai }
    private var labelOf: (Shown) -> String { { $0.text(at: fixed.orNow, [:]) } }
    private var fields: [FilterField] { block.filterFields(label: labelOf) }
    private var layout: Binding<ColumnLayout> { Binding { ColumnLayout.read(stored) ?? block.layout } set: { stored = $0.text } }
    private var cols: [Column] { block.laid(layout.wrappedValue) }
    private var sought: String { block.id.flatMap { behaved.seek[$0]?.q } ?? q }
    private var narrowed: Bool { !sought.isEmpty || !filters.isEmpty }
    private var kept: [Blocks.TableRow] {
        let all = grid.rows(block)
        if block.filters?.action != nil { return all }
        let words = sought.lowercased().split(whereSeparator: \.isWhitespace).map(String.init)
        let flds = fields
        let hit = { (r: Blocks.TableRow) in
            block.matchesClauses(r, fields: flds, active: filters, label: labelOf)
                && words.allSatisfy { w in cols.contains { $0.shown(r.cells[$0.id], thai: thai, at: fixed.orNow).lowercased().contains(w) } }
        }
        return all.enumerated().filter { i, r in r.group == true ? GridState.items(all, i).contains(where: hit) : hit(r) }.map(\.element)
    }
    private var ticks: [String] { kept.map(\.id).filter(ticked.contains) }

    internal var body: some View {
        let rows = block.sorted(kept, by: sort, at: fixed.orNow)
        let items = rows.filter { $0.group != true }
        let flds = fields
        VStack(alignment: .leading, spacing: 0) {
            if !block.rows.isEmpty || block.title != nil || !filters.isEmpty || block.filters != nil {
                TableBar(block: block, cols: cols, fields: flds, shown: items.count, thai: thai, sort: $sort, q: $q, filters: $filters, layout: layout, ticked: $ticked, ticks: ticks, applyFilters: applyFilters, clearFilters: clearFilters, submitSearch: submitSearch, send: send)
                if ticks.isEmpty, !flds.isEmpty, !filters.isEmpty {
                    FilterBarView(
                        fields: flds,
                        active: filters,
                        thai: thai,
                        counts: { block.facetCounts(field: $0, fields: flds, active: filters, query: sought, thai: thai, label: labelOf) },
                        tones: { block.optionTones(field: $0, label: labelOf) },
                        onChange: applyFilters,
                        onClear: clearFilters
                    )
                }
                Rectangle().fill(look.palette.line).frame(height: 1)
            }
            if items.isEmpty {
                TableEmptyBody(block: block, cols: cols, state: block.rows.isEmpty ? (block.empty ?? .string("No rows yet.")) : .string(sought.isEmpty ? "No rows match the filters." : fieldWord("nomatch", ["q": sought], thai: thai)))
            } else {
                let handles = block.reorder != nil && sort == nil && !narrowed
                if block.phone == .grid {
                    PinScroll(wide: false, pinStart: true, pinEnd: cols.contains { $0.pin == .end }) { p in TableGrid(block: block, cols: cols, rows: rows, thai: thai, handles: handles, sort: $sort, layout: layout, ticked: $ticked, grid: $grid, pinning: p, resizable: false) }
                } else {
                    ViewThatFits(in: .horizontal) {
                        TableGrid(block: block, cols: cols, rows: rows, thai: thai, handles: handles, sort: $sort, layout: layout, ticked: $ticked, grid: $grid).frame(minWidth: 600)
                        if cols.contains(where: { $0.pin != nil }) {
                            PinScroll(pinStart: cols.contains { $0.pin == .start }, pinEnd: cols.contains { $0.pin == .end }) { p in TableGrid(block: block, cols: cols, rows: rows, thai: thai, handles: handles, sort: $sort, layout: layout, ticked: $ticked, grid: $grid, pinning: p) }
                        }
                        TableCards(block: block, cols: cols, rows: rows, thai: thai, handles: handles, density: block.rowDensity(layout.wrappedValue), ticked: $ticked, grid: $grid)
                    }
                }
            }
            GridFillStatus(block: block, fill: grid.fill, thai: thai)
        }
        .surface(look, radius: 0).modifier(FillEscape(grid: $grid))
        .onChange(of: q) {
            ticked.formIntersection(kept.map(\.id))
            typed = true
            if q.isEmpty, block.filters?.action != nil { submitSearch() }
        }
        .onChange(of: filters) { ticked.formIntersection(kept.map(\.id)) }
        .onChange(of: block.filters?.active) { if let a = block.filters?.active { filters = a } }
        .onChange(of: block.filters?.query) { if let bq = block.filters?.query { q = bq; typed = false } }
        .onChange(of: block.rows) { grid.refused = nil }
        .task(id: q) {
            guard typed, !q.isEmpty, block.filters?.action != nil else { return }
            guard (try? await Task.sleep(for: .seconds(Scale.rest))) != nil else { return }
            submitSearch()
        }
        .modifier(PageSaid(count: block.rows.count, paging: block.more != nil))
        .sheet(isPresented: Binding { grid.sheet != nil } set: { if !$0 { grid.sheet = nil } }) {
            if let r = rows.first(where: { $0.id == grid.sheet }) { TableSheet(block: block, row: r, rows: rows, thai: thai, grid: $grid) }
        }
    }

    private func applyFilters(_ next: [FilterClause]) {
        filters = next
        if block.filters?.action == nil {
            storedFilters = next.isEmpty ? "" : ((try? String(data: JSONEncoder().encode(next), encoding: .utf8)) ?? "")
        } else if let action = block.filters?.action {
            send(action, ["query": .string(q), "filters": .array(next.map(\.json))])
        }
    }

    private func clearFilters() {
        q = ""
        typed = false
        applyFilters([])
    }

    private func submitSearch() {
        typed = false
        if let action = block.filters?.action {
            send(action, ["query": .string(q), "filters": .array(filters.map(\.json))])
        }
    }

    private func send(_ action: String, _ values: [String: JSONValue]) { act(BlockAction(action: action, block: block.id, values: values)) }
}

internal struct TableCell: View {
    @Environment(\.look) private var look
    @Environment(\.fixedNow) private var fixed
    internal let block: Blocks.Table
    internal let col: Column
    internal let cell: Cell?
    internal let thai: Bool
    internal var est = false

    internal var body: some View {
        let text = col.shown(cell, thai: thai, at: fixed.orNow)
        let val = cell?.plain
        HStack(spacing: Scale.gap) {
            if col.kind == .act, case .act(let a) = val {
                TableActButton(act: a)
            } else if case .label(let l) = val {
                Text(text).ui(11, .regular, look).padding(.horizontal, 4)
                    .foregroundStyle(look.palette.tone(l.tone?.rawValue) ?? look.palette.mute)
                    .overlay(Rectangle().stroke(look.palette.tone(l.tone?.rawValue) ?? look.palette.mute, lineWidth: 1))
            } else if col.kind == .check, case .bool(let on) = val {
                Image(systemName: on ? "checkmark.square.fill" : "square").foregroundStyle(look.palette.mute)
                    .accessibilityLabel(col.label).accessibilityValue(text)
            } else if col.kind == .spark, case .list(let ns) = val, !ns.isEmpty {
                SparkLine(points: Column.spark(ns))
                    .stroke(look.palette.tone(col.tone?.rawValue) ?? look.palette.link, style: StrokeStyle(lineWidth: Scale.mark, lineJoin: .round))
                    .frame(width: Scale.strip, height: Scale.glyph).accessibilityElement().accessibilityLabel(text)
            } else {
                if col.kind == .bar, case .number(let n) = val {
                    let fill = Swift.min(1, Swift.max(0, n / block.barMax(col)))
                    Rectangle().fill(look.palette.line).frame(width: 48, height: 6)
                        .overlay(alignment: .leading) { Rectangle().fill(look.palette.tone(col.tone?.rawValue) ?? look.palette.link).frame(width: 48 * fill) }
                }
                Text(text).ui(14, .regular, look).lineLimit(1).truncationMode(.tail).italic(est)
                    .foregroundStyle(est ? AnyShapeStyle(look.palette.amber) : AnyShapeStyle(.foreground))
                    .frame(maxWidth: col.width.map { CGFloat($0) * 8 }, alignment: col.end ? .trailing : .leading)
            }
            if let badge = cell?.badge { CellBadgeView(badge: badge) }
        }
        .accessibilityHint(est ? "estimate" : "")
        .modifier(SubLine(sub: cell?.sub, end: col.end))
    }
}

internal struct TableTick: View {
    @Environment(\.look) private var look
    internal let on: Bool
    internal let label: String
    internal let flip: () -> Void

    internal var body: some View {
        Button(action: flip) { Image(systemName: on ? "checkmark.square.fill" : "square") }
            .buttonStyle(.plain).foregroundStyle(look.palette.mute).accessibilityLabel(label)
    }
}

internal struct TableGrid: View {
    @Environment(\.look) private var look
    @Environment(\.fixedNow) private var fixed
    internal let block: Blocks.Table
    internal let cols: [Column]
    internal let rows: [Blocks.TableRow]
    internal let thai: Bool
    internal let handles: Bool
    @Binding internal var sort: TableOrder?
    @Binding internal var layout: ColumnLayout
    @Binding internal var ticked: Set<String>
    @Binding internal var grid: GridState
    internal var pinning: Pinning?
    internal var resizable = true
    @FocusState private var cursor: String?

    private var items: [Blocks.TableRow] { rows.filter { $0.group != true } }
    private var rowV: CGFloat {
        switch block.rowDensity(layout) {
        case .compact: Scale.compactRowV
        case .comfortable: Scale.comfyRowV
        default: Scale.defaultRowV
        }
    }

    internal var body: some View {
        if block.windowed { lazy } else { full }
    }

    private var lead: Int { (handles ? 1 : 0) + (block.select != nil ? 1 : 0) }
    private var totaled: Bool { cols.contains { $0.total != nil } }
    private var edges: PinEdges { block.pinEdges(cols, pinning: pinning, widths: layout.widths, firstPinned: block.phone == .grid) }

    private var full: some View {
        Grid(alignment: .leading, horizontalSpacing: 16, verticalSpacing: rowV) {
            let bands = block.banded(cols)
            if !bands.isEmpty {
                GridRow {
                    if handles { Color.clear.gridCellUnsizedAxes([.horizontal, .vertical]) }
                    if block.select != nil { Color.clear.gridCellUnsizedAxes([.horizontal, .vertical]) }
                    ForEach(Array(bands.enumerated()), id: \.offset) { _, band in
                        Text(band.label ?? "").ui(Scale.meta, .semibold, look).frame(maxWidth: .infinity)
                            .overlay(alignment: .bottom) { if band.label != nil { Rectangle().fill(look.palette.line).frame(height: 1).offset(y: Scale.gap) } }
                            .gridCellColumns(band.span).modifier(PinnedBand(cols: band.cols, pinning: pinning, edges: edges))
                    }
                }
            }
            GridRow { headCells }
            ForEach(Blocks.Table.open(rows), id: \.element.id) { i, r in
                GridRow { cells(i, r) }.fontWeight(r.group == true ? .semibold : nil)
                if !r.opened.isEmpty {
                    GridRow { DetailBlocks(row: r).gridCellColumns(cols.count + lead) }
                }
            }
            if let page = block.more {
                GridRow { MoreRow(page: page, held: grid.busy).gridCellColumns(cols.count + lead) }
            }
            if totaled { GridRow { totalCells } }
        }
        .padding(12).onPreferenceChange(GridRowTops.self) { grid.rowYs = $0 }
    }

    private var lazy: some View {
        Stacked(lazy: true, alignment: .leading, spacing: Token.s2, pinned: [.sectionHeaders, .sectionFooters]) {
            Section {
                ForEach(Blocks.Table.open(rows), id: \.element.id) { i, r in
                    HStack(spacing: Token.s4) { cells(i, r) }.fontWeight(r.group == true ? .semibold : nil)
                    if !r.opened.isEmpty { DetailBlocks(row: r) }
                }
                if let page = block.more { MoreRow(page: page, held: grid.busy) }
            } header: {
                HStack(spacing: Token.s4) { headCells }.padding(.vertical, Scale.gap).background(look.palette.card)
            } footer: {
                if totaled { HStack(spacing: Token.s4) { totalCells }.padding(.vertical, Scale.gap).background(look.palette.card) }
            }
        }
        .padding(Token.s3).onPreferenceChange(GridRowTops.self) { grid.rowYs = $0 }
    }

    @ViewBuilder private var headCells: some View {
        if handles { Color.clear.gridCellUnsizedAxes([.horizontal, .vertical]).modifier(SizedColumn(width: leadWidth, end: false)) }
        if block.select != nil {
            TableTick(on: items.allSatisfy { ticked.contains($0.id) }, label: "Select all shown rows") {
                ticked = items.allSatisfy({ ticked.contains($0.id) }) ? [] : Set(items.map(\.id))
            }
            .modifier(SizedColumn(width: leadWidth, end: false))
        }
        ForEach(Array(cols.enumerated()), id: \.element.id) { j, c in
            header(c).gridColumnAlignment(c.end ? .trailing : .leading).modifier(Highlight(on: c.highlight == true))
                .modifier(SizedColumn(width: width(c), end: c.end))
                .modifier(Pinned(col: c, pinning: pinning, first: j == 0 && block.phone == .grid, edges: edges))
        }
    }

    @ViewBuilder private func cells(_ i: Int, _ r: Blocks.TableRow) -> some View {
        if handles { GridHandle(block: block, row: r, grid: $grid).modifier(SizedColumn(width: leadWidth, end: false)) }
        if block.select != nil {
            Group {
                if r.group == true { Color.clear.gridCellUnsizedAxes([.horizontal, .vertical]) } else {
                    TableTick(on: ticked.contains(r.id), label: "Select \(r.id)") { flip(r.id) }
                }
            }
            .modifier(SizedColumn(width: leadWidth, end: false))
        }
        ForEach(Array(cols.enumerated()), id: \.element.id) { j, c in
            Group {
                if r.group == true, j == 0 || r.cells[c.id] == nil {
                    GroupCell(block: block, col: c, first: j == 0, rows: rows, at: i, thai: thai, grid: grid)
                } else if let d = r.detail(of: c.id) {
                    DetailToggle(block: block, row: r, detail: d, col: c) { TableCell(block: block, col: c, cell: r.cells[c.id], thai: thai) }
                } else if j == 0, let d = r.detail(of: nil) {
                    DetailToggle(block: block, row: r, detail: d) { TableCell(block: block, col: c, cell: r.cells[c.id], thai: thai) }
                } else if j == 0, r.tap != nil, block.edit == nil, c.kind != .act {
                    ActButton(source: Source(tap: r.tap)) { TableCell(block: block, col: c, cell: r.cells[c.id], thai: thai) }
                } else {
                    GridCell(block: block, row: r, col: c, rows: rows, thai: thai, cursor: $cursor, grid: $grid, next: next(r))
                }
            }
            .modifier(Highlight(on: c.highlight == true))
            .modifier(SizedColumn(width: width(c), end: c.end))
            .modifier(Pinned(col: c, pinning: pinning, first: j == 0 && block.phone == .grid, edges: edges))
            .modifier(RowTone(tone: r.tone, bar: j == 0))
            .modifier(RowTop(id: r.id, on: j == 0 && r.group != true))
        }
    }

    @ViewBuilder private var totalCells: some View {
        if handles { Color.clear.gridCellUnsizedAxes([.horizontal, .vertical]).modifier(SizedColumn(width: leadWidth, end: false)) }
        if block.select != nil { Color.clear.gridCellUnsizedAxes([.horizontal, .vertical]).modifier(SizedColumn(width: leadWidth, end: false)) }
        ForEach(Array(cols.enumerated()), id: \.element.id) { i, c in
            let t = c.total(items)
            Text(i == 0 ? block.totalWord(items.count, thai: thai) : [t?.word, t?.value].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " "))
                .ui(14, .semibold, look).opacity(grid.waits(block, c, items) ? 0.5 : 1).modifier(Highlight(on: i > 0 && c.highlight == true))
                .modifier(SizedColumn(width: width(c), end: c.end))
                .modifier(Pinned(col: c, pinning: pinning, first: i == 0 && block.phone == .grid, edges: edges))
        }
    }

    private var leadWidth: CGFloat? { block.windowed ? 44 : nil }
    private func width(_ c: Column) -> CGFloat? { block.columnWidth(c, widths: layout.widths) ?? (block.windowed ? block.estimatedWidth(c, widths: layout.widths) : nil) }

    private func next(_ r: Blocks.TableRow) -> String? { items.firstIndex { $0.id == r.id }.flatMap { items.indices.contains($0 + 1) ? items[$0 + 1].id : nil } }
    private func flip(_ id: String) { if ticked.contains(id) { ticked.remove(id) } else { ticked.insert(id) } }
    private func setWidth(_ id: String, _ w: CGFloat?) {
        var ws = layout.widths ?? [:]
        ws[id] = w
        layout.widths = ws.isEmpty ? nil : ws
    }

    @ViewBuilder private func header(_ c: Column) -> some View {
        let on = sort?.by == c.id ? sort?.desc : nil
        let label = [c.label, c.sign, on.map { $0 ? "↓" : "↑" }].compactMap { $0 }.joined(separator: " ")
        let btn = Button { sort = on == true ? nil : TableOrder(by: c.id, desc: on == false) } label: {
            Text(label).ui(12, on == nil ? .regular : .semibold, look).lineLimit(1).truncationMode(.tail)
                .foregroundStyle(on == nil ? look.palette.mute : look.palette.foreground)
        }.buttonStyle(.plain).disabled(c.sort == false)
        if resizable {
            btn.modifier(ColumnResized(
                label: c.label, currentWidth: block.estimatedWidth(c, widths: layout.widths),
                autoFitWidth: block.autoFitWidth(c, rows: rows, thai: thai, at: fixed.orNow),
                onChange: { setWidth(c.id, $0) }, onReset: { setWidth(c.id, nil) }))
        } else {
            btn
        }
    }
}

internal struct TableCards: View {
    @Environment(\.look) private var look
    @Environment(\.fixedNow) private var fixed
    internal let block: Blocks.Table
    internal let cols: [Column]
    internal let rows: [Blocks.TableRow]
    internal let thai: Bool
    internal let handles: Bool
    internal var density: TableDensity = .`default`
    @Binding internal var ticked: Set<String>
    @Binding internal var grid: GridState

    private var cardV: CGFloat {
        switch density {
        case .compact: Scale.compactCardV
        case .comfortable: Scale.comfyCardV
        default: Scale.defaultCardV
        }
    }

    internal var body: some View {
        let roles = Blocks.Table.roles(cols)
        let part = { (p: PhonePart) in cols.indices.filter { roles[$0] == p }.map { cols[$0] } }
        let items = rows.filter { $0.group != true }
        Stacked(lazy: block.windowed, alignment: .leading) {
            ForEach(Blocks.Table.open(rows), id: \.element.id) { i, r in
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    if handles { GridHandle(block: block, row: r, grid: $grid) }
                    if block.select != nil, r.group != true {
                        TableTick(on: ticked.contains(r.id), label: "Select \(r.id)") {
                            if ticked.contains(r.id) { ticked.remove(r.id) } else { ticked.insert(r.id) }
                        }
                    }
                    if r.group == true {
                        RowFold(block: block, row: r)
                        if block.edit != nil, r.fixed != true, block.columns.dropFirst().contains(where: block.editable) {
                            Button { grid.sheet = r.id } label: { group(r, i, part) }.buttonStyle(.plain).accessibilityLabel("Edit \(block.name(r))")
                        } else { group(r, i, part) }
                    } else if block.edit != nil {
                        Button { grid.sheet = r.id } label: { line(r, part, more: true) }.buttonStyle(.plain).accessibilityLabel("Edit \(block.name(r))")
                        trailingActs(r, part)
                    } else {
                        ActButton(source: Source(tap: r.tap)) { line(r, part, more: r.tap != nil) }
                        trailingActs(r, part)
                    }
                }
                .padding(.horizontal, Scale.cardH).padding(.vertical, cardV).frame(minHeight: 44, alignment: .leading)
                .background(r.group == true ? look.palette.background : .clear).modifier(RowTone(tone: r.tone, bleed: false))
                if r.group != true, r.detail?.isEmpty == false {
                    VStack(alignment: .leading, spacing: Token.s2) {
                        DetailCardBar(block: block, row: r, thai: thai)
                        if !r.opened.isEmpty { DetailBlocks(row: r) }
                    }
                    .padding(.horizontal, Scale.cardH).padding(.bottom, cardV)
                }
                Rectangle().fill(look.palette.line).frame(height: 1)
            }
            if let page = block.more {
                MoreRow(page: page, held: grid.busy)
                Rectangle().fill(look.palette.line).frame(height: 1)
            }
            if let c = part(.value).first, let t = c.total(items) {
                HStack {
                    Text(block.totalWord(items.count, thai: thai)).ui(15, .semibold, look)
                    Spacer()
                    Text(t.value).ui(Scale.title, .semibold, look).opacity(grid.waits(block, c, items) ? 0.5 : 1)
                }
                .padding(12)
            }
        }
    }

    @ViewBuilder
    private func trailingActs(_ r: Blocks.TableRow, _ part: (PhonePart) -> [Column]) -> some View {
        let actCols = (part(.value) + part(.meta)).filter { $0.kind == .act }
        ForEach(actCols, id: \.id) { c in
            if let cell = r.cells[c.id], case .act(let a) = cell.plain {
                HStack(spacing: Scale.gap) {
                    TableActButton(act: a, phone: true)
                    if let badge = cell.badge { CellBadgeView(badge: badge) }
                }
            }
        }
    }

    private func group(_ r: Blocks.TableRow, _ i: Int, _ part: (PhonePart) -> [Column]) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: Token.s2) {
            Text(block.name(r)).ui(15, .semibold, look)
            if let m = r.head?.meta { Text("· \(m)").ui(Scale.title, .regular, look).foregroundStyle(look.palette.mute) }
            if let c = cols.first, let badge = r.cells[c.id]?.badge { CellBadgeView(badge: badge) }
            Spacer(minLength: Scale.pad)
            if let c = part(.value).first { GroupCell(block: block, col: c, first: false, rows: rows, at: i, thai: thai, grid: grid) }
        }
        .foregroundStyle(look.palette.foreground)
    }

    private func line(_ r: Blocks.TableRow, _ part: (PhonePart) -> [Column], more: Bool) -> some View {
        let sparks = part(.meta).filter { $0.kind == .spark && r.cells[$0.id] != nil }
        let meta = part(.meta).filter { r.cells[$0.id] != nil && $0.kind != .spark && $0.kind != .act }
        let tail = (part(.tag) + part(.value)).filter { $0.kind != .act }
        return VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 8) {
                TableCardTitle(col: part(.title).first, cell: part(.title).first.flatMap { r.cells[$0.id] }, fallback: r.id, thai: thai)
                Spacer(minLength: 4)
                ForEach(tail, id: \.id) { c in
                    TableCell(block: block, col: c, cell: r.cells[c.id], thai: thai, est: r.estimated?.contains(c.id) == true)
                        .opacity(grid.waits(block, c, [r]) ? 0.5 : 1).modifier(Highlight(on: c.highlight == true))
                }
                if more { Text("›").ui(16, .bold, look).foregroundStyle(look.palette.mute) }
            }
            if !meta.isEmpty || !sparks.isEmpty {
                HStack(spacing: Scale.gap) {
                    if !meta.isEmpty { TableCardMeta(cols: meta, row: r, thai: thai) }
                    Spacer(minLength: Scale.pad)
                    ForEach(sparks, id: \.id) { c in TableCell(block: block, col: c, cell: r.cells[c.id], thai: thai) }
                }
            }
        }
        .foregroundStyle(look.palette.foreground)
        .contentShape(.rect)
    }
}

extension Blocks.Table {
    internal var windowed: Bool { self.virtualize ?? (self.rows.count > Scale.virtual) }
}
