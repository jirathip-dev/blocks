import Foundation

/// A run of a subtitle: its text and whether it is one of the subtitle's hits.
public struct HitRun: Equatable, Sendable {
    public let text: String
    public let hit: Bool

    public init(text: String, hit: Bool) {
        self.text = text
        self.hit = hit
    }
}

extension Label {
    /// The text cut into runs at its hits: ranges in Unicode characters, sorted, merged when they overlap or touch, widened to whole letters.
    public var hitRuns: [HitRun]? {
        guard case .string(let text) = self.text, let hits, !hits.isEmpty else { return nil }
        let scalars = Array(text.unicodeScalars)
        var edges = [0]
        for letter in text { edges.append((edges.last ?? 0) + letter.unicodeScalars.count) }
        let n = scalars.count
        let spans = hits.compactMap { h -> (Int, Int)? in
            guard h.count == 2 else { return nil }
            let from = min(Int(h[0]), n)
            let to = min(Int(h[1]), n)
            let a = edges.last { $0 <= from } ?? 0
            let b = edges.first { $0 >= to } ?? n
            return a < b ? (a, b) : nil
        }.sorted { $0.0 < $1.0 }
        var merged: [(Int, Int)] = []
        for s in spans {
            if let last = merged.last, s.0 <= last.1 {
                merged[merged.count - 1].1 = max(last.1, s.1)
            } else {
                merged.append(s)
            }
        }
        let piece = { (a: Int, b: Int) in String(String.UnicodeScalarView(scalars[a..<b])) }
        var out: [HitRun] = []
        var at = 0
        for (a, b) in merged {
            if a > at { out.append(HitRun(text: piece(at, a), hit: false)) }
            out.append(HitRun(text: piece(a, b), hit: true))
            at = b
        }
        if at < n { out.append(HitRun(text: piece(at, n), hit: false)) }
        return out
    }
}
