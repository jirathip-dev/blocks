import Blocks
import SwiftUI

/// One drawn line of a tree: a node at its depth, or the "Load more…" line under an open branch.
internal struct TreeLine: Equatable {
    internal let node: TreeItem
    internal let depth: Int
    internal let open: Bool
    internal let parent: String?
    internal let at: Int
    internal let of: Int
    internal var loads = false

    internal var key: String { loads ? "\(node.id)/more" : node.id }
    internal var branch: Bool { !loads && node.branch }
}

extension TreeItem {
    internal var branch: Bool { children != nil || more != nil }

    internal var sub: String? {
        switch subtitle {
        case .string(let s): s
        case .label(let l): if case .string(let s) = l.text { s } else { nil }
        case nil: nil
        }
    }

    internal var words: String { [label, sub].compactMap { $0 }.joined(separator: " ") }
}

extension Blocks.More {
    /// What the "Load more…" line does: opens the link, or sends the page's action with its cursor and `values`.
    internal func source(_ values: [String: JSONValue] = [:]) -> Source {
        switch self {
        case .string(let url): Source(tap: Tap(url: url))
        case .page(let p): Source(action: p.action, values: values.merging(["cursor": .string(p.cursor)]) { $1 })
        }
    }
}

extension Blocks.Tree {
    internal static let debounce = 0.25

    /// The lines drawn: open branches' children, and with `q` only the nodes it hits and their ancestors, shown open.
    internal func lines(_ isOpen: (TreeItem) -> Bool, q: String = "") -> [TreeLine] {
        let q = q.trimmingCharacters(in: .whitespaces)
        var out: [TreeLine] = []
        func keeps(_ n: TreeItem) -> Bool { hits(n.words, q) || (n.children ?? []).contains(where: keeps) }
        func add(_ nodes: [TreeItem], _ depth: Int, _ parent: String?, _ filter: Bool) {
            let shown = filter ? nodes.filter(keeps) : nodes
            for (i, n) in shown.enumerated() {
                let narrow = filter && !hits(n.words, q)
                let open = n.branch && (narrow || isOpen(n))
                out.append(TreeLine(node: n, depth: depth, open: open, parent: parent, at: i + 1, of: shown.count))
                guard open else { continue }
                add(n.children ?? [], depth + 1, n.id, narrow)
                if !narrow, n.more != nil {
                    let count = (n.children ?? []).count + 1
                    out.append(TreeLine(node: n, depth: depth + 1, open: false, parent: n.id, at: count, of: count, loads: true))
                }
            }
        }
        add(nodes, 0, nil, !q.isEmpty)
        return out
    }

    /// What a branch's expand or collapse sends: `toggle` with its id and state when set, and its first page when it opens with no children yet.
    internal func toggled(_ node: TreeItem, open: Bool) -> [BlockAction] {
        var out: [BlockAction] = []
        if let toggle = self.toggle { out.append(BlockAction(action: toggle, values: ["id": .string(node.id), "open": .bool(open)])) }
        if open, (node.children ?? []).isEmpty, case .page? = node.more, let first = node.more?.source(["parent": .string(node.id)]).sent() {
            out.append(first)
        }
        return out
    }

    /// What typing in the search sends, when it has an action.
    internal func searched(_ q: String) -> BlockAction? {
        search?.action.map { BlockAction(action: $0, values: ["q": .string(q)]) }
    }

    internal static func expanded(_ nodes: [TreeItem]) -> [String: Bool] {
        nodes.reduce(into: [:]) { out, n in
            out[n.id] = n.expanded
            out.merge(expanded(n.children ?? [])) { $1 }
        }
    }
}
