import Blocks
import BlocksUI
import Foundation

@MainActor
struct Check {
    let expect: TreeNode?
    let ids: DrawnIdList?
    let measure: Bool
    let width: CGFloat
    let look: Look

    func faults(_ seen: Drawn, _ tree: TreeNode, _ shot: String) throws -> ([Seen], [String]) {
        var faults: [String] = []
        if let expect { Self.same(expect, tree, shot, &faults) }
        let probed = try Self.probe(tree, seen.texts, seen.fixed, width).map {
            try JSONValue.object(["rule": .string($0), "at": .string($1), "detail": .string($2), "shot": .string(shot)]).decode(Seen.self)
        }
        faults += probed.filter { !Self.drawn.contains($0.rule) }.map { "\(shot): \($0.rule) \($0.at): \($0.detail)" }
        faults += seen.menus.values.filter { $0.said.isEmpty }.map { "\(shot): render/no-name menu \($0.key): the menu button has no name" }
        if measure { faults += Snapshot.measure(seen.png, tree, look: look).map { "\(shot): \($0)" } }
        if let ids, ids != seen.drawnIds {
            faults.append("\(shot): drew ids \(seen.drawnIds), expected \(ids)")
        }
        return (probed, faults)
    }

    static let drawn: Set = ["render/truncated", "render/clipped-text", "render/tap-target"]

    private static func who(_ n: TreeNode) -> String { n.kind + (n.id.map { "#\($0)" } ?? "") }

    private static func same(_ want: TreeNode, _ got: TreeNode?, _ at: String, _ out: inout [String]) {
        if let got, got.kind == want.kind, got.id == want.id, got.drawn == .hidden, want.drawn == .native { return }
        guard let got, want.kind == got.kind, want.id == got.id, want.drawn == got.drawn else {
            let drew = got.map { "\(who($0)) \($0.drawn.rawValue)" } ?? "nothing"
            return out.append("\(at): drew \(drew), expected \(who(want)) \(want.drawn.rawValue)")
        }
        let here = "\(at)/\(who(got))"
        if want.role != got.role || want.name != got.name {
            out.append("\(here): drew \(got.role) \"\(got.name)\", expected \(want.role) \"\(want.name)\"")
        }
        if want.children.count != got.children.count {
            out.append("\(here): \(got.children.count) children, expected \(want.children.count)")
        }
        for (i, child) in want.children.enumerated() {
            same(child, got.children.indices.contains(i) ? got.children[i] : nil, here, &out)
        }
    }

    private static func probe(_ tree: TreeNode, _ texts: [[(box: CGRect, full: CGRect)]], _ fixed: [Bool], _ width: CGFloat) -> [(String, String, String)] {
        func across(_ n: TreeNode) -> Bool {
            n.kind == "carousel" || n.kind == "list" && n.children.count > 1 && Set(n.children.map { rect($0).minY.rounded() }).count == 1
        }
        func walk(_ n: TreeNode, _ at: String, _ scrolled: Bool) -> [(TreeNode, String, Bool)] {
            [(n, at, scrolled)] + n.children.indices.flatMap { walk(n.children[$0], "\(at)/\(step(n.children, $0))", scrolled || across(n)) }
        }
        let all = walk(tree, step([tree], 0), false)
        let blocks = all.map { ($0.0, $0.1) }
        let px = { (v: CGFloat) in String(format: "%g", v) }
        let unnamed = blocks.filter { $0.0.role.isEmpty || $0.0.name.isEmpty }.map {
            ("render/no-name", $0.1, $0.0.role.isEmpty ? "the block has no role" : "the block has no name")
        }
        let sizeless = blocks.filter { $0.0.drawn != .hidden }.map { ($0.1, rect($0.0)) }.filter { !($1.width > 0 && $1.height > 0) }.map {
            ("render/no-size", $0, "\(px($1.width)) by \(px($1.height)) px")
        }
        let outside = all.filter { !$0.2 }.map { ($0.1, rect($0.0)) }.filter { $1.minX < -0.5 || $1.maxX > width + 0.5 }.map {
            ("render/overflow", $0, "the block spans \(px($1.minX.rounded())) to \(px($1.maxX.rounded())) px in a \(px(width)) px screen")
        }
        let wide = all.filter { !$0.2 }.map { rect($0.0).maxX }.max() ?? 0
        let page = wide > width + 0.5 ? [("render/overflow", "", "the page is \(px(wide.rounded())) px wide in a \(px(width)) px screen")] : []
        let skip = Set(zip(blocks, fixed).filter(\.1).map(\.0.1))
        let covered = blocks.flatMap { n, at in
            let kids = n.children.indices.filter { n.children[$0].drawn != .hidden && !skip.contains("\(at)/\(step(n.children, $0))") }
            return kids.enumerated().flatMap { i, a in
                kids.dropFirst(i + 1).filter { b in
                    let both = rect(n.children[a]).intersection(rect(n.children[b]))
                    return !both.isNull && both.width > 0.5 && both.height > 0.5
                }.map { ("render/overlap", "\(at)/\(step(n.children, a))", "it covers \(step(n.children, $0))") }
            }
        }
        let shown = zip(blocks, texts).filter { $0.0.0.drawn != .hidden }
        return unnamed + sizeless + outside + page + covered + shown.flatMap { cut($0.0.0, $0.0.1, $0.1) }
            + shown.compactMap { small($0.0.0, $0.0.1) }
    }

    private static func cut(_ n: TreeNode, _ at: String, _ texts: [(box: CGRect, full: CGRect)]) -> [(String, String, String)] {
        let own = rect(n)
        let texts = texts.filter { $0.box.width > 1 && $0.box.height > 1 }
        let truncated = texts.filter { $0.full.height > $0.box.height + 1 }.map {
            ("render/truncated", at, "the text needs \(px($0.full.height)) px but draws in \(px($0.box.height)) px, so it ends in an ellipsis")
        }
        let clipped = texts.filter { $0.box.minY < own.minY - 1 || $0.box.maxY > own.maxY + 1 }.map {
            ("render/clipped-text", at, "the text needs \(px($0.box.width)) by \(px($0.box.height)) px in a \(px(own.width)) by \(px(own.height)) px box")
        }
        return truncated + clipped
    }

    private static func small(_ n: TreeNode, _ at: String) -> (String, String, String)? {
        let r = rect(n)
        guard ["button", "link"].contains(n.role), r.width > 0, r.height > 0, r.width < 44 || r.height < 44 else { return nil }
        return ("render/tap-target", at, "the \(n.role) is \(px(r.width)) by \(px(r.height)) px")
    }

    private static func px(_ v: CGFloat) -> String { String(format: "%g", v.rounded()) }

    private static func step(_ sibs: [TreeNode], _ i: Int) -> String {
        let n = sibs[i]
        if let id = n.id { return "\(n.kind)#\(id)" }
        return "\(n.kind)~\(sibs[..<i].filter { $0.id == nil && $0.kind == n.kind }.count)"
    }

    private static func rect(_ n: TreeNode) -> CGRect {
        guard let r = n.rect, r.count == 4 else { return .zero }
        return CGRect(x: r[0], y: r[1], width: r[2], height: r[3])
    }
}
