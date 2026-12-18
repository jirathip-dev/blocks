import Foundation

/// Where a split `nav` is: `#<node>[/<rest>][?<query>][~<detail>]`, the hash that is its only state.
public struct Route: Sendable, Equatable, Hashable, Codable {
    public var node: String
    public var rest: String?
    public var query: String?
    public var detail: String?

    public init(node: String, rest: String? = nil, query: String? = nil, detail: String? = nil) {
        (self.node, self.rest, self.query, self.detail) = (node, rest, query, detail)
    }

    /// `hash` read at its first `~`, then its first `?`, then its first `/`; a bare node id is `{ node }`.
    public init(parsing hash: String) {
        func cut(_ s: Substring, _ at: Character) -> (Substring, String?) {
            guard let i = s.firstIndex(of: at) else { return (s, nil) }
            let after = s[s.index(after: i)...]
            return (s[..<i], after.isEmpty ? nil : String(after))
        }
        let (head, detail) = cut(hash.hasPrefix("#") ? hash.dropFirst() : Substring(hash), "~")
        let (path, query) = cut(head, "?")
        let (node, rest) = cut(path, "/")
        self.init(node: String(node), rest: rest, query: query, detail: detail)
    }

    /// The hash, `#` first, with a `~` in rest or query written `%7E`.
    public var hash: String {
        func part(_ mark: String, _ s: String?) -> String { s.map { mark + $0 } ?? "" }
        func esc(_ s: String?) -> String? { s?.replacingOccurrences(of: "~", with: "%7E") }
        return "#" + node + part("/", esc(rest)) + part("?", esc(query)) + part("~", detail)
    }

    /// Choose the longest matching path, then the most specific matching query, ignoring detail.
    public func current(_ hrefs: [String]) -> Int? {
        let mine = rest ?? ""
        let params = Set(query?.split(separator: "&") ?? [])
        var best: (Int, Int, Int)?
        for (i, href) in hrefs.enumerated() where href.hasPrefix("#") {
            let link = Route(parsing: href)
            let at = link.rest ?? ""
            let under = at.isEmpty || mine == at || mine.hasPrefix(at + "/")
            let required = link.query?.split(separator: "&") ?? []
            guard link.node == node, under, required.allSatisfy(params.contains) else { continue }
            if best.map({ (at.count, required.count) > ($0.0, $0.1) }) ?? true { best = (at.count, required.count, i) }
        }
        return best?.2
    }
}
