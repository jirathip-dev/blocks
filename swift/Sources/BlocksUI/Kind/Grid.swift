import Blocks
import SwiftUI

/// A fill-down preview in flight: source cell, value to copy, and target row ids currently covered.
internal struct GridFill: Equatable {
    internal var row: String
    internal var column: String
    internal var value: Cell
    internal var rows: [String]
}

/// A table's gestures in flight: the order held, the cell typed into, any fill drag, the edits out, the one refused and the open sheet.
internal struct GridState: Equatable {
    internal var held: [String]?
    internal var typed: CellEdit?
    internal var fill: GridFill?
    internal var fillDrag = FillSession()
    internal var rowYs: [String: CGFloat] = [:]
    internal var out: [String: Cell] = [:]
    internal var refused: String?
    internal var sheet: String?

    internal static func key(_ row: String, _ col: String) -> String { "\(row)\n\(col)" }
    internal var busy: Bool { held != nil || typed != nil || fill != nil || sheet != nil }

    internal func value(for row: Blocks.TableRow, column col: Column) -> Cell? {
        if let t = typed, t.row == row.id, t.column == col.id { return Cell.of(t.value.plain) }
        return (out[Self.key(row.id, col.id)] ?? row.cells[col.id]).map { Cell.of($0.plain) }
    }

    internal static func items(_ rows: [Blocks.TableRow], _ at: Int) -> [Blocks.TableRow] {
        Array(rows.dropFirst(at + 1).prefix { $0.group != true })
    }

    internal func rows(_ b: Blocks.Table) -> [Blocks.TableRow] {
        let base = held.map { ids in ids.compactMap { id in b.rows.first { $0.id == id } } } ?? b.rows
        return base.map { live(b, $0) }
    }

    internal func live(_ b: Blocks.Table, _ row: Blocks.TableRow) -> Blocks.TableRow {
        var r = row
        for c in b.columns { if let v = out[Self.key(r.id, c.id)] { r.cells[c.id] = v.keepingDress(of: r.cells[c.id]) } }
        if let f = fill, f.rows.contains(r.id) { r.cells[f.column] = f.value.keepingDress(of: r.cells[f.column]) }
        if let t = typed, t.row == r.id { r.cells[t.column] = t.value.keepingDress(of: r.cells[t.column]) }
        return b.worked(r)
    }

    /// Whether an app's own column waits on an edit out in one of `rows`.
    internal func waits(_ b: Blocks.Table, _ c: Column, _ rows: [Blocks.TableRow]) -> Bool {
        let app = [.number, .money].contains(c.kind) && b.calc?[c.id] == nil && !b.editable(c)
        return app && rows.contains { r in b.columns.contains { out[Self.key(r.id, $0.id)] != nil } }
    }

    internal static func typed(_ grid: Binding<Self>, _ k: String, next: @escaping () -> Void) -> TypedOut {
        TypedOut(
            preview: { grid.wrappedValue.typed = $0 },
            sent: { e, ok in
                grid.wrappedValue.out[k] = ok == nil ? e.value : nil
                grid.wrappedValue.refused = ok == false ? k : nil
            },
            next: next)
    }
}

internal struct GridRowTops: PreferenceKey {
    internal static var defaultValue: [String: CGFloat] { [:] }

    internal static func reduce(value: inout [String: CGFloat], nextValue: () -> [String: CGFloat]) {
        value.merge(nextValue()) { $1 }
    }
}

internal struct RowTop: ViewModifier {
    internal let id: String
    internal let on: Bool

    internal func body(content: Content) -> some View {
        if on {
            content.background {
                GeometryReader { g in Color.clear.preference(key: GridRowTops.self, value: [id: g.frame(in: .global).minY]) }
            }
        } else {
            content
        }
    }
}

internal struct FillEscape: ViewModifier {
    @Binding internal var grid: GridState

    internal func body(content: Content) -> some View {
        #if !os(watchOS)
            content.onKeyPress(.escape) {
                guard grid.fillDrag.cancel() || grid.fill != nil else { return .ignored }
                grid.fill = nil
                return .handled
            }
        #else
            content
        #endif
    }
}

internal struct GridHandle: View {
    @Environment(\.look) private var look
    internal let block: Blocks.Table
    internal let row: Blocks.TableRow
    @Binding internal var grid: GridState

    internal var body: some View {
        if let reorder = block.reorder, block.word(.row(row.id)) != nil {
            Text("≡").ui(Scale.glyph, .regular, look).foregroundStyle(look.palette.mute).frame(minWidth: 44, minHeight: 44)
                .accessibilityAddTraits(.isButton)
                .modifier(
                    Gestured(
                        rules: block, grab: .row(row.id), gesture: reorder, label: "Move \(block.name(row))",
                        reach: { .rows(Int(($0.translation.height / 44).rounded())) }, value: { $0.json },
                        show: { if case .order(let o)? = $0 { grid.held = o } else { grid.held = nil } }))
        } else {
            Color.clear.frame(width: 44, height: 1)
        }
    }
}

internal struct GridFillHandle: View {
    @Environment(\.look) private var look
    internal let targets: [String]
    internal let rowYs: [String: CGFloat]
    @Binding internal var session: FillSession
    internal let label: String
    internal let active: Bool
    internal let show: ([String]?) -> Void
    internal let send: ([String]) -> Void

    internal var body: some View {
        Rectangle()
            .fill(look.palette.link)
            .frame(width: Token.s2, height: Token.s2)
            .overlay(Rectangle().stroke(look.palette.card, lineWidth: 1))
            .opacity(active ? 1 : 0)
            .contentShape(Rectangle().inset(by: -Token.s2))
            .modifier(Filled(targets: targets, rowYs: rowYs, session: $session, show: show, send: send))
            .accessibilityLabel("Fill down \(label)")
            .accessibilityAction(named: "Fill down") { send(targets) }
    }
}

internal struct GridFillStatus: View {
    @Environment(\.look) private var look
    internal let block: Blocks.Table
    internal let fill: GridFill?
    internal let thai: Bool

    internal var body: some View {
        if let fill, !fill.rows.isEmpty, let col = block.columns.first(where: { $0.id == fill.column }) {
            Text(Blocks.Table.fillStatus(col, fill.value, count: fill.rows.count, thai: thai))
                .ui(Scale.meta, .regular, look)
                .foregroundStyle(look.palette.mute)
                .padding(.horizontal, Token.s2)
                .padding(.vertical, Scale.pad)
        }
    }
}

internal struct GroupCell: View {
    @Environment(\.look) private var look
    internal let block: Blocks.Table
    internal let col: Column
    internal let first: Bool
    internal let rows: [Blocks.TableRow]
    internal let at: Int
    internal let thai: Bool
    internal let grid: GridState

    internal var body: some View {
        let items = GridState.items(rows, at)
        if first, rows.indices.contains(at) {
            HStack(spacing: Scale.gap) {
                RowFold(block: block, row: rows[at])
                Text(block.name(rows[at])).ui(Scale.cell, .semibold, look)
                if let m = rows[at].head?.meta { Text("· \(m)").ui(Scale.cell, .regular, look).foregroundStyle(look.palette.mute) }
                if let badge = rows[at].cells[col.id]?.badge { CellBadgeView(badge: badge) }
                Text("\(items.count)").ui(Scale.count, .regular, look).foregroundStyle(look.palette.mute)
            }
        } else if rows.indices.contains(at), rows[at].head != nil {
            Text("")
        } else if rows.indices.contains(at), let own = rows[at].cells[col.id] {
            TableCell(block: block, col: col, cell: own, thai: thai, est: rows[at].estimated?.contains(col.id) == true)
        } else if col.total != nil, col.total != .count, let t = col.total(items) {
            Text(t.value).ui(Scale.cell, .semibold, look).opacity(grid.waits(block, col, items) ? 0.5 : 1)
        } else {
            Text("")
        }
    }
}

internal struct GridCell: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @Environment(\.acted) private var acted
    internal let block: Blocks.Table
    internal let row: Blocks.TableRow
    internal let col: Column
    internal let rows: [Blocks.TableRow]
    internal let thai: Bool
    internal let cursor: FocusState<String?>.Binding
    @Binding internal var grid: GridState
    internal let next: String?
    internal var inSheet = false
    @State private var over = false

    private var targets: [String] {
        guard block.edit != nil, !inSheet else { return [] }
        return block.fillTargets(in: rows, row: row.id, column: col.id)
    }

    private var fillValue: Cell? { grid.value(for: row, column: col) }

    internal var body: some View {
        let k = GridState.key(row.id, col.id)
        let isSrc = grid.fill?.row == row.id && grid.fill?.column == col.id
        let isTarget = grid.fill?.column == col.id && grid.fill?.rows.contains(row.id) == true
        let active = over || cursor.wrappedValue == k || isSrc
        content(k)
            .background(isTarget ? look.palette.link.opacity(Token.wash) : Color.clear)
            .overlay {
                if isSrc {
                    Rectangle().stroke(look.palette.link, lineWidth: 1)
                } else if isTarget {
                    Rectangle().stroke(look.palette.link, style: StrokeStyle(lineWidth: 1, dash: [Scale.pad, Scale.pad]))
                }
            }
            .overlay(alignment: .bottomTrailing) {
                if !targets.isEmpty, let v = fillValue {
                    GridFillHandle(
                        targets: targets, rowYs: grid.rowYs, session: $grid.fillDrag, label: col.label, active: active,
                        show: { ids in
                            grid.fill = ids.flatMap { $0.isEmpty ? nil : GridFill(row: row.id, column: col.id, value: v, rows: $0) }
                        },
                        send: { ids in
                            grid.fill = nil
                            fillCells(block, col, v, ids, $grid, act: act, acted: acted)
                        })
                }
            }
            .onHover { over = $0 }
            #if !os(watchOS)
                .onKeyPress { press in
                    if press.key == .escape, grid.fillDrag.cancel() || grid.fill != nil {
                        grid.fill = nil
                        return .handled
                    }
                    let d = press.key == KeyEquivalent("d") && (press.modifiers.contains(.control) || press.modifiers.contains(.command))
                    let down = press.key == .downArrow && press.modifiers.contains(.option)
                    guard (d || down), !targets.isEmpty, let v = fillValue else { return .ignored }
                    if cursor.wrappedValue == k { cursor.wrappedValue = nil }
                    fillCells(block, col, v, targets, $grid, act: act, acted: acted)
                    return .handled
                }
            #endif
    }

    @ViewBuilder
    private func content(_ k: String) -> some View {
        let est = row.estimated?.contains(col.id) == true
        let raw = row.cells[col.id]
        let badge = raw?.badge
        if block.edit != nil, block.editable(col), row.fixed != true, col.kind == .check {
            HStack(spacing: Scale.gap) {
                Ticked(
                    table: block, row: row.id, column: col, label: "\(col.label), \(block.name(row))",
                    on: raw?.plain == .bool(true), out: GridState.typed($grid, k) {}
                )
                if let badge { CellBadgeView(badge: badge) }
            }
            .overlay(alignment: .leading) { if grid.refused == k { Rectangle().fill(look.palette.red).frame(width: Scale.mark) } }
            .opacity(grid.out[k] != nil ? 0.5 : 1)
        } else if block.edit != nil, block.editable(col), row.fixed != true, col.kind == .pick {
            HStack(spacing: Scale.gap) {
                PickedCell(
                    table: block, row: row.id, column: col, label: "\(col.label), \(block.name(row))",
                    value: raw.flatMap { if case .string(let s) = $0.plain { s } else { nil } } ?? "", out: GridState.typed($grid, k) {}
                )
                if let badge { CellBadgeView(badge: badge) }
            }
            .overlay(alignment: .leading) { if grid.refused == k { Rectangle().fill(look.palette.red).frame(width: Scale.mark) } }
            .opacity(grid.out[k] != nil ? 0.5 : 1)
        } else if block.edit != nil, block.editable(col), row.fixed != true {
            let maxW = col.width.map { max(CGFloat(44), CGFloat($0) * Token.s2) }
            HStack(spacing: Scale.gap) {
                Typed(
                    table: block, row: row.id, column: col, label: "\(col.label), \(block.name(row))",
                    out: GridState.typed($grid, k) { cursor.wrappedValue = next.map { GridState.key($0, col.id) } },
                    cursor: cursor, key: k
                )
                .ui(Scale.cell, .regular, look).textFieldStyle(.plain).italic(est).foregroundStyle(est ? AnyShapeStyle(look.palette.amber) : AnyShapeStyle(.foreground))
                .frame(minWidth: badge != nil ? 44 : nil, maxWidth: inSheet ? .infinity : (badge != nil ? maxW : col.width.map { CGFloat($0) * Token.s2 }), minHeight: badge != nil ? 44 : nil)
                .layoutPriority(inSheet ? 1 : 0)
                .contentShape(.rect).onTapGesture { cursor.wrappedValue = k }
                .overlay(alignment: .bottom) { Rectangle().fill(look.palette.edge).frame(height: 1) }
                if let badge { CellBadgeView(badge: badge) }
            }
            .overlay(alignment: .leading) { if grid.refused == k { Rectangle().fill(look.palette.red).frame(width: Scale.mark) } }
            .opacity(grid.out[k] != nil ? 0.5 : 1)
        } else if block.calc?[col.id] != nil {
            TableCell(block: block, col: col, cell: raw, thai: thai, est: est).accessibilityValue("worked out")
        } else {
            TableCell(block: block, col: col, cell: raw, thai: thai, est: est).opacity(grid.waits(block, col, [row]) ? 0.5 : 1)
        }
    }
}

internal struct TableSheet: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @Environment(\.acted) private var acted
    internal let block: Blocks.Table
    internal let row: Blocks.TableRow
    internal let rows: [Blocks.TableRow]
    internal let thai: Bool
    @Binding internal var grid: GridState
    @FocusState private var cursor: String?

    internal var body: some View {
        Form {
            Section {
                ForEach(block.columns, id: \.id) { c in
                    let targets = block.edit != nil ? block.fillTargets(in: rows, row: row.id, column: c.id) : []
                    LabeledContent([c.label, c.sign].compactMap { $0 }.joined(separator: " ")) {
                        VStack(alignment: .trailing, spacing: Scale.gap) {
                            GridCell(block: block, row: row, col: c, rows: rows, thai: thai, cursor: $cursor, grid: $grid, next: nil, inSheet: true)
                            if !targets.isEmpty, let v = grid.value(for: row, column: c) {
                                Button("Fill down") {
                                    let latest = grid.value(for: row, column: c) ?? v
                                    if cursor == GridState.key(row.id, c.id) { cursor = nil }
                                    fillCells(block, c, latest, targets, $grid, act: act, acted: acted)
                                }
                                .accessibilityLabel("Fill down \(c.label)")
                            }
                        }
                    }
                }
            } header: {
                Text(block.name(row)).ui(Scale.title, .semibold, look)
            }
            if row.tap != nil { ActButton(source: Source(tap: row.tap)) { Text("open") } }
            Button("done") { grid.sheet = nil }
        }
        .accessibilityLabel("Edit \(block.name(row))")
    }
}
