import Foundation

extension FilterKind {
    /// Operators allowed for this filter field kind.
    public var allowedOps: [FilterOp] {
        switch self {
        case .pick: [.is, .isNot]
        case .text: [.is, .isNot, .contains]
        case .number: [.gt, .lt, .between, .is, .isNot]
        case .date: [.between, .gt, .lt, .is]
        case .bool: [.is]
        default: []
        }
    }
}

extension FilterOp {
    /// Short human label drawn on a chip's operator segment.
    public var label: String {
        switch self {
        case .is: "is"
        case .isNot: "is not"
        case .contains: "contains"
        case .gt: ">"
        case .lt: "<"
        case .between: "between"
        default: rawValue
        }
    }
}

extension FilterField {
    /// Operators offered for this field, intersecting optional `ops` with its kind's allowed set.
    public var offeredOps: [FilterOp] {
        let base = kind.allowedOps
        guard let ops, !ops.isEmpty else { return base }
        let kept = ops.filter { base.contains($0) }
        return kept.isEmpty ? base : kept
    }

    /// Whether `op` is allowed for this field.
    public func allows(_ op: FilterOp) -> Bool {
        guard kind.allowedOps.contains(op) else { return false }
        return ops.map { $0.contains(op) } ?? true
    }

    /// Default operator when adding a clause on this field.
    public var defaultOp: FilterOp {
        if let first = ops?.first, allows(first) { return first }
        switch kind {
        case .pick, .bool: return .is
        case .text: return (options?.isEmpty == false) ? .is : .contains
        case .number: return .gt
        case .date: return .between
        default: return .is
        }
    }

    /// Formats a single value for display in a chip or picker.
    public func formatValue(_ value: String, thai: Bool = false) -> String {
        switch kind {
        case .pick, .text:
            return options?.first { $0.value == value }?.label ?? value
        case .bool:
            guard let b = Filter.parseBool(value) else { return value }
            return b ? "yes" : "no"
        case .date:
            let p = value.split(separator: "-").compactMap { Int($0) }
            guard p.count == 3, (1...12).contains(p[1]) else { return value }
            let be = era == .be
            let months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
            let thaiMonths = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
            let names = be && thai ? thaiMonths : months
            return "\(p[2]) \(names[p[1] - 1]) \(p[0] + (be ? 543 : 0))"
        case .number:
            guard let n = Filter.parseNumber(value) else { return value }
            if let cur = currency {
                let sign = Column.signs[cur] ?? cur
                let fixed = abs(n - n.rounded(.towardZero)) > 1e-9
                return "\(sign)\(Column.grouped(n, 2, fixed: fixed))"
            }
            let fmt = Column.grouped(n, 2, fixed: false)
            return unit.map { "\(fmt) \($0)" } ?? fmt
        default:
            return value
        }
    }

    /// Formats a clause's values as `(short, full)` labels.
    public func formatClause(_ clause: FilterClause, thai: Bool = false) -> (short: String, full: String) {
        if clause.op == .between, clause.values.count >= 2 {
            let text = "\(formatValue(clause.values[0], thai: thai)) – \(formatValue(clause.values[1], thai: thai))"
            return (text, text)
        }
        let parts = clause.values.map { formatValue($0, thai: thai) }
        let full = parts.joined(separator: ", ")
        let short = parts.count > 2 ? "\(parts[0]), \(parts[1]) +\(parts.count - 2)" : full
        return (short, full)
    }
}

extension FilterClause {
    /// Serializes a clause as the JSON wire object sent in action payloads.
    public var json: JSONValue {
        .object(["field": .string(field), "op": .string(op.rawValue), "values": .array(values.map(JSONValue.string))])
    }
}

extension Filter {
    /// Parses a numeric filter input (commas and spaces ignored) into a finite Double.
    public static func parseNumber(_ raw: String) -> Double? {
        let cleaned = raw.filter { $0 != "," && !$0.isWhitespace }
        guard cleaned.wholeMatch(of: /[+-]?([0-9]+\.?[0-9]*|\.[0-9]+)/) != nil, let n = Double(cleaned), n.isFinite else { return nil }
        return n
    }

    /// Parses a boolean filter string (`true`/`yes`/`1` or `false`/`no`/`0`).
    public static func parseBool(_ raw: String) -> Bool? {
        switch raw.trimmingCharacters(in: .whitespacesAndNewlines).lowercased() {
        case "true", "yes", "1": true
        case "false", "no", "0": false
        default: nil
        }
    }

    /// Whether `raw` is a YYYY-MM-DD ISO date string.
    public static func isISO(_ raw: String) -> Bool {
        raw.trimmingCharacters(in: .whitespacesAndNewlines).wholeMatch(of: /[0-9]{4}-[0-9]{2}-[0-9]{2}/) != nil
    }

    /// Merges `next` into `active`: same `(field, op)` updates in place, otherwise appends.
    public static func upsert(_ active: [FilterClause], next: FilterClause) -> [FilterClause] {
        var out = active
        guard let idx = out.firstIndex(where: { $0.field == next.field && $0.op == next.op }) else {
            out.append(next)
            return out
        }
        if next.op == .is || next.op == .isNot {
            var vals = out[idx].values
            for v in next.values where !vals.contains(v) { vals.append(v) }
            out[idx].values = vals
        } else {
            out[idx].values = next.values
        }
        return out
    }

    /// Cycles a chip's operator to the next compatible operator for its field and current values.
    public static func nextCompatibleOp(field: FilterField, clause: FilterClause) -> FilterClause? {
        let ops = field.offeredOps
        guard ops.count > 1 else { return nil }
        let start = ops.firstIndex(of: clause.op) ?? 0
        for step in 1..<ops.count {
            let op = ops[(start + step) % ops.count]
            if op == clause.op || op == .between { continue }
            if (op == .contains || op == .gt || op == .lt), clause.values.count > 1 {
                if clause.op == .between, let first = clause.values.first {
                    return FilterClause(field: clause.field, op: op, values: [first])
                }
                continue
            }
            if clause.op == .between, let first = clause.values.first {
                return FilterClause(field: clause.field, op: op, values: [first])
            }
            return FilterClause(field: clause.field, op: op, values: clause.values)
        }
        return nil
    }

    /// Builds the legacy `facets` map from active `is` clauses for export backward compatibility.
    public static func legacyFacets(_ active: [FilterClause]) -> [String: [String]] {
        var out: [String: [String]] = [:]
        for c in active where c.op == .is {
            var vals = out[c.field] ?? []
            for v in c.values where !vals.contains(v) { vals.append(v) }
            out[c.field] = vals
        }
        return out
    }

    /// Computes local `BlockState` literal entries for a named `filter` block.
    public static func stateEntries(name: String, fields: [FilterField], active: [FilterClause], query: String) -> BlockState {
        var out: BlockState = [
            name: active.isEmpty ? .null : .number(Double(active.count)),
            "\(name).query": query.isEmpty ? .null : .string(query),
        ]
        for f in fields {
            guard let c = active.first(where: { $0.field == f.id }) else {
                out["\(name).\(f.id)"] = .null
                out["\(name).\(f.id).op"] = .null
                continue
            }
            out["\(name).\(f.id).op"] = .string(c.op.rawValue)
            if f.kind == .bool {
                out["\(name).\(f.id)"] = c.values.first.flatMap(parseBool).map(Lit.bool) ?? .null
            } else if f.kind == .number, c.values.count == 1, let n = c.values.first.flatMap(parseNumber) {
                out["\(name).\(f.id)"] = .number(n)
            } else {
                out["\(name).\(f.id)"] = .string(c.values.joined(separator: ","))
            }
        }
        return out
    }
}

extension Table {
    private func fieldFromColumn(_ col: Column, label: (Shown) -> String) -> FilterField? {
        let kind: FilterKind
        switch col.kind {
        case .tone, .pick: kind = .pick
        case .text: kind = .text
        case .number, .money, .bar: kind = .number
        case .date: kind = .date
        case .check: kind = .bool
        default: return nil
        }
        var opts: [PickOption]?
        if col.kind == .pick {
            opts = col.options
        } else if col.kind == .tone || col.kind == .text {
            var vals: [String] = []
            for r in rows where r.group != true {
                guard let c = r.cells[col.id] else { continue }
                let s = col.shown(c, thai: false, label: label)
                if !s.isEmpty, !vals.contains(s) { vals.append(s) }
            }
            vals.sort()
            if !vals.isEmpty { opts = vals.map { PickOption(label: $0, value: $0) } }
        }
        return FilterField(currency: col.currency, era: col.era, id: col.id, kind: kind, label: col.label, options: opts, unit: col.unit)
    }

    /// Structured filter fields derived from `Column.facet == true` plus optional `Table.filters.fields`.
    public func filterFields(label: (Shown) -> String = { Column.plain($0) ?? "" }) -> [FilterField] {
        let extra = filters?.fields ?? []
        var out: [FilterField] = []
        for col in columns where col.facet == true {
            if let override = extra.first(where: { $0.id == col.id }) {
                out.append(override)
            } else if let derived = fieldFromColumn(col, label: label) {
                out.append(derived)
            }
        }
        for f in extra where !out.contains(where: { $0.id == f.id }) {
            out.append(f)
        }
        return out
    }

    private func cellMatches(col: Column, cell: Cell, field: FilterField, clause: FilterClause, label: (Shown) -> String) -> Bool {
        let plain = cell.plain
        switch field.kind {
        case .pick:
            let raw: String = if case .string(let s) = plain { s } else { "" }
            let disp = col.shown(cell, thai: false, label: label)
            let hit = { (v: String) in v.lowercased() == raw.lowercased() || v.lowercased() == disp.lowercased() }
            return clause.op == .is ? clause.values.contains(where: hit) : clause.op == .isNot ? !clause.values.contains(where: hit) : false
        case .text:
            let disp = col.shown(cell, thai: false, label: label).lowercased()
            switch clause.op {
            case .is: return clause.values.contains { $0.lowercased() == disp }
            case .isNot: return !clause.values.contains { $0.lowercased() == disp }
            case .contains: return disp.contains((clause.values.first ?? "").lowercased())
            default: return false
            }
        case .number:
            guard case .number(let n) = plain, n.isFinite else { return false }
            switch clause.op {
            case .gt: return clause.values.first.flatMap(Filter.parseNumber).map { n > $0 } ?? false
            case .lt: return clause.values.first.flatMap(Filter.parseNumber).map { n < $0 } ?? false
            case .between:
                guard clause.values.count >= 2, let lo = Filter.parseNumber(clause.values[0]), let hi = Filter.parseNumber(clause.values[1]) else { return false }
                return n >= lo && n <= hi
            case .is: return clause.values.compactMap(Filter.parseNumber).contains { abs(n - $0) <= .ulpOfOne }
            case .isNot: return !clause.values.compactMap(Filter.parseNumber).contains { abs(n - $0) <= .ulpOfOne }
            default: return false
            }
        case .date:
            guard case .string(let raw) = plain else { return false }
            let d = raw.trimmingCharacters(in: .whitespacesAndNewlines)
            guard !d.isEmpty else { return false }
            switch clause.op {
            case .between:
                guard clause.values.count >= 2 else { return false }
                let lo = clause.values[0].trimmingCharacters(in: .whitespacesAndNewlines)
                let hi = clause.values[1].trimmingCharacters(in: .whitespacesAndNewlines)
                return !lo.isEmpty && !hi.isEmpty && d >= lo && d <= hi
            case .gt: return d > (clause.values.first ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            case .lt: return d < (clause.values.first ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            case .is: return clause.values.contains { d == $0.trimmingCharacters(in: .whitespacesAndNewlines) }
            default: return false
            }
        case .bool:
            guard case .bool(let b) = plain, clause.op == .is else { return false }
            return clause.values.compactMap(Filter.parseBool).contains(b)
        default:
            return true
        }
    }

    /// Whether `row` satisfies all active filter clauses.
    public func matchesClauses(_ row: TableRow, fields: [FilterField], active: [FilterClause], label: (Shown) -> String = { Column.plain($0) ?? "" }) -> Bool {
        active.allSatisfy { clause in
            guard let col = columns.first(where: { $0.id == clause.field }),
                  let field = fields.first(where: { $0.id == clause.field }) else { return true }
            guard let cell = row.cells[col.id] else { return false }
            return cellMatches(col: col, cell: cell, field: field, clause: clause, label: label)
        }
    }

    /// Counts matching item rows per option of `field` while applying all other active clauses and `query`.
    public func facetCounts(field: FilterField, fields: [FilterField], active: [FilterClause], query: String, thai: Bool = false, label: (Shown) -> String = { Column.plain($0) ?? "" }) -> [String: Int] {
        guard let col = columns.first(where: { $0.id == field.id }) else { return [:] }
        let others = active.filter { $0.field != field.id }
        let words = query.lowercased().split(whereSeparator: \.isWhitespace).map(String.init)
        var counts: [String: Int] = [:]
        for row in rows where row.group != true {
            let r = worked(row)
            guard matchesClauses(r, fields: fields, active: others, label: label) else { continue }
            if !words.isEmpty {
                let line = columns.map { $0.shown(r.cells[$0.id], thai: thai, label: label).lowercased() }.joined(separator: " ")
                guard words.allSatisfy(line.contains) else { continue }
            }
            guard let cell = r.cells[col.id] else { continue }
            let key: String = if col.kind == .pick, case .string(let s) = cell.plain { s } else { col.shown(cell, thai: false, label: label) }
            counts[key, default: 0] += 1
        }
        return counts
    }

    /// Extracts label tones per option value for tone columns.
    public func optionTones(field: FilterField, label: (Shown) -> String = { Column.plain($0) ?? "" }) -> [String: Tone] {
        guard let col = columns.first(where: { $0.id == field.id }), col.kind == .tone else { return [:] }
        var out: [String: Tone] = [:]
        for r in rows {
            if let cell = r.cells[col.id], case .label(let l) = cell.plain, let tone = l.tone {
                out[col.shown(cell, thai: false, label: label)] = tone
            }
        }
        return out
    }
}
