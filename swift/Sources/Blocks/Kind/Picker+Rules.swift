import Foundation

extension FieldValue {
    /// The value as an option's text: `team`, `12500`, `true`.
    public var option: String {
        switch self {
        case .string(let s): s
        case .number(let n): n == n.rounded() && abs(n) < 1e15 ? String(Int64(n)) : String(n)
        case .bool(let b): String(b)
        }
    }
}

extension PickerField {
    /// Option count at or above which `searched` turns on when `search` is omitted.
    public static let autoSearch = 8
    /// Maximum deduplicated option count for a segmented picker.
    public static let segments = 4

    private var isSegmented: Bool {
        guard `as` == .segmented else { return false }
        var seen: [String] = []
        for o in (options ?? []) + [value?.option].compactMap(\.self) where !o.isEmpty && !seen.contains(o) {
            seen.append(o)
        }
        return seen.count <= Self.segments
    }

    /// Whether it draws the search box: `search`, `multi`, `create`, `query`, or at least `autoSearch` options unless `search == false`, as the crate's `PickerField::searched`.
    public var searched: Bool {
        multi == true || create == true || query != nil || search == true
            || (search == nil && !isSegmented && (options?.count ?? 0) >= Self.autoSearch)
    }

    /// What its search box lists for the typed `q`, as the crate's `PickerField::shortlist`: the options holding every typed word in any case, its value first, the `picked` ones left out of a multi picker; then, with `create`, the trimmed text as a new option when no option is it.
    public func shortlist(_ q: String, picked: [String] = []) -> (hits: [String], add: String?) {
        var all: [String] = []
        for o in [value?.option].compactMap(\.self) + (options ?? []) where !o.isEmpty && !all.contains(o) { all.append(o) }
        let words = q.split(whereSeparator: \.isWhitespace).map { $0.lowercased() }
        let typed = q.trimmingCharacters(in: .whitespacesAndNewlines)
        let known = (all + picked).contains { $0.lowercased() == typed.lowercased() }
        let add = create == true && !typed.isEmpty && !known ? typed : nil
        let hits = all.filter { o in words.allSatisfy { o.lowercased().contains($0) } && !(multi == true && picked.contains(o)) }
        return (hits, add)
    }
}

extension TextField {
    /// What a `currency` field shows for the typed `text`, as the crate's `TextField::grouped`: its digits grouped in threes (`12,500.5`), a leading `-` and the first `.` kept as typed, anything else dropped.
    public static func grouped(_ text: String) -> String {
        let minus = text.drop { $0.isWhitespace }.hasPrefix("-") ? "-" : ""
        let kept = String(text.filter { ("0"..."9").contains($0) || $0 == "." })
        let dot = kept.firstIndex(of: ".")
        var whole = Substring(dot.map { kept[..<$0] } ?? Substring(kept))
        let part = dot.map { kept[kept.index(after: $0)...].filter { $0 != "." } }
        whole = whole.drop { $0 == "0" }
        let digits = whole.isEmpty && (kept.hasPrefix("0") || kept.hasPrefix(".")) ? "0" : String(whole)
        var out = minus
        for (i, c) in digits.enumerated() {
            if i > 0, (digits.count - i) % 3 == 0 { out.append(",") }
            out.append(c)
        }
        if let part { out += "." + part }
        return out
    }

    /// The number a `currency` field sends for its shown text, nil when it holds none, as the crate's `TextField::ungrouped`.
    public static func ungrouped(_ shown: String) -> Double? {
        Double(shown.filter { $0 != "," }.trimmingCharacters(in: .whitespaces)).flatMap { $0.isFinite ? $0 : nil }
    }

    /// What a `code` field keeps from `text`, as the crate's `TextField::digits`: up to `length` (at least one) ASCII digits in order, replacing `previous` when a full code is pasted over it.
    public static func digits(_ text: String, length: UInt8, replacing previous: String = "") -> String {
        let limit = Int(Swift.max(UInt8(1), length))
        let kept = Array(text.unicodeScalars.filter { ("0"..."9").contains($0) })
        guard kept.count > limit, !previous.isEmpty else {
            return String(kept.prefix(limit).map(Character.init))
        }
        let prev = Array(previous.unicodeScalars.filter { ("0"..."9").contains($0) })
        let added: ArraySlice<Unicode.Scalar>
        if kept.starts(with: prev) {
            added = kept.dropFirst(prev.count)
        } else if kept.count >= prev.count, kept.suffix(prev.count).elementsEqual(prev) {
            added = kept.dropLast(prev.count)
        } else {
            var head = 0
            while head < prev.count, head < kept.count, prev[head] == kept[head] { head += 1 }
            var tail = 0
            while tail < prev.count - head, tail < kept.count - head,
                prev[prev.count - 1 - tail] == kept[kept.count - 1 - tail]
            {
                tail += 1
            }
            added = kept[head..<(kept.count - tail)]
        }
        let chosen = added.count >= limit ? added.prefix(limit) : kept.prefix(limit)
        return String(chosen.map(Character.init))
    }
}
