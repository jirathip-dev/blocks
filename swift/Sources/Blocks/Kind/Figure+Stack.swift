import Foundation

extension Figure {
    /// The faces the stack draws and the `+N` count past its `limit`: three people show all three, six show two and `+4`.
    public var stack: (faces: [Person], more: UInt32?) {
        let all = avatars ?? []
        let limit = Int(max(limit ?? 3, 2))
        let total = count.map { max(Int($0), all.count) } ?? all.count
        if total <= limit { return (all, nil) }
        let shown = Array(all.prefix(limit - 1))
        return (shown, UInt32(exactly: total - shown.count))
    }

    /// The stack read as one name: "Ana and Ben", "Ana, Ben and Chai", "Ana, Ben and 4 more"; Thai words when `thai`.
    public func said(thai: Bool = false) -> String {
        let word = { (key: String) in (thai ? fieldWords[key]?.th : fieldWords[key]?.en) ?? "" }
        let (faces, more) = stack
        let names = faces.map(\.name)
        if let more { return names.joined(separator: ", ") + word("more").replacingOccurrences(of: "{n}", with: "\(more)") }
        guard let last = names.last, names.count > 1 else { return names.joined() }
        return names.dropLast().joined(separator: ", ") + word("and") + last
    }
}
