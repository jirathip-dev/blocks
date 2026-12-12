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
    /// Whether it draws the search box: `search`, `multi`, `create` or `query`, as the crate's `PickerField::searched`.
    public var searched: Bool { search == true || multi == true || create == true || query != nil }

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
}
