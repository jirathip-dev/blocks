import Blocks
import BlocksUI
import Foundation
import SwiftUI

@MainActor
struct Run {
    var screen: Block
    var edits = BlockState()
    var picks = Picks()
    var opened = Set<String>()
    var seen = Drawn()
    var out = Out()
    var now: Date
    let terms = TermDesk()
    let acts = Acts()
    let key: String
    let check: Check?
    let draw: @MainActor (Run) -> Drawn

    init(_ screen: Block, now: Date, check: Check?, draw: @escaping @MainActor (Run) -> Drawn) throws {
        self.screen = screen
        self.now = now
        self.key = try JSONValue(screen).id ?? ""
        self.check = check
        self.draw = draw
        redraw()
    }

    mutating func redraw() {
        seen = draw(self)
        out.worn.merge(seen.worn) { $0.union($1) }
        for (id, (name, values)) in seen.heard.sorted(by: { $0.key < $1.key }) {
            if let values {
                out.sent.append(.object(["screen": .string(key), "action": .string(name), "block": .string(id), "values": .object(values)]))
            } else {
                out.dropped.append("event \(id) \(name)")
            }
        }
    }

    mutating func tick(_ ms: UInt64) {
        now += Double(ms) / 1000
        terms.elapse(Int(ms))
        flush()
        redraw()
    }

    func typing(_ id: String?) -> TermTyping? { id.flatMap(terms.drawn).flatMap { $0.typed ? $0 : nil } }

    mutating func flush() {
        terms.frame()
        for a in acts.take() {
            var action: [String: JSONValue] = ["screen": .string(key), "action": .string(a.action), "values": .object(a.values)]
            if let block = a.block { action["block"] = .string(block) }
            out.sent.append(.object(action))
        }
    }

    mutating func take(_ shot: String) throws {
        let tree = try seen.tree.decode(TreeNode.self)
        out.pngs[shot] = seen.png
        out.trees[shot] = tree
        out.shots.append(shot)
        guard let check else { return }
        let (found, faults) = try check.faults(seen, tree, shot)
        out.found += found
        out.faults += faults
    }

    func report(paint: Double) throws -> SnapshotRun {
        let report = try JSONValue.object([
            "shots": .array(out.shots.map(JSONValue.string)), "sent": .array(out.sent),
            "dropped": .array(out.dropped.map(JSONValue.string)),
            "timings": .object(["first_paint_ms": .number(paint), "steps_ms": .array(out.times.map(JSONValue.number))]),
            "worn": .object(out.worn.mapValues { .array($0.sorted().map(JSONValue.string)) }),
        ]).decode(Report.self)
        return SnapshotRun(report: report, pngs: out.pngs, trees: out.trees, seen: out.found, faults: out.faults)
    }

    static func find(_ b: JSONValue, _ id: String) -> JSONValue? { first(b) { $0.id == id } }

    private static func trackDetails(_ rows: [JSONValue]) -> [JSONValue] {
        rows.flatMap { $0.list("detail") + trackDetails($0.list("children")) }
    }

    static func first(_ b: JSONValue, _ hit: (JSONValue) -> Bool) -> JSONValue? {
        if hit(b) { return b }
        let kids = b.list("blocks") + b.list("rows") + b.list("buttons") + b.list("cells") + b.list("rounds").flatMap { $0.list("blocks") } + (b.type == "row" ? b.list("detail") : []) + trackDetails(b.list("tracks"))
        for kid in kids { if let found = first(kid, hit) { return found } }
        return nil
    }
}

@MainActor
final class Acts {
    private var sent: [BlockAction] = []

    func keep(_ a: BlockAction) { sent.append(a) }

    func take() -> [BlockAction] {
        defer { sent = [] }
        return sent
    }
}

struct Out {
    var shots: [String] = [], sent: [JSONValue] = [], dropped: [String] = [], times: [Double] = []
    var pngs: [String: Data] = [:], trees: [String: TreeNode] = [:], found: [Seen] = [], faults: [String] = []
    var worn: [String: Set<String>] = [:]
}

@MainActor
final class Drawn {
    var tree: JSONValue = .null
    var taps: [String: BlockAction] = [:]
    var heard: [String: (String, [String: JSONValue]?)] = [:]
    var png = Data()
    var drawnIds = DrawnIdList(blocks: [], actions: [])
    var worn: [String: Set<String>] = [:]
    var menus: [String: DrawnMenu] = [:]
    var texts: [[(box: CGRect, full: CGRect)]] = []
    var fixed: [Bool] = []

    func keep(menus: [DrawnMenu]) -> Color {
        self.menus = Dictionary(menus.map { ($0.key, $0) }) { first, _ in first }
        return .clear
    }

    func keep(worn: [String: Set<String>]) -> Color {
        self.worn = worn
        return .clear
    }

    func keep(_ ids: [String]) -> Color {
        let of = { (kind: String) in ids.filter { $0.hasPrefix(kind) }.map { String($0.dropFirst(kind.count)) } }
        drawnIds = DrawnIdList(blocks: of("block:"), actions: of("action:"))
        return .clear
    }

    func keep(_ blocks: [DrawnBlock], _ proxy: GeometryProxy) -> Color {
        texts = []
        fixed = []
        tree = blocks.first.map { node($0, proxy) } ?? .null
        return .clear
    }

    private func node(_ b: DrawnBlock, _ proxy: GeometryProxy) -> JSONValue {
        let r = proxy[b.bounds]
        if let id = b.id, let tap = b.tap, !b.hidden, taps[id] == nil { taps[id] = tap }
        texts.append(b.texts.map { (proxy[$0.box], proxy[$0.full]) })
        fixed.append(b.fixed)
        return .object([
            "kind": .string(b.kind), "id": b.id.map(JSONValue.string) ?? .null,
            "variant": b.variant.map(JSONValue.string) ?? .null, "drawn": .string(b.hidden ? "hidden" : b.native ? "native" : "fallback"),
            "role": .string(b.role), "name": .string(b.name),
            "rect": .array([r.minX, r.minY, r.width, r.height].map { .number(Double($0)) }),
            "children": .array(b.children.map { node($0, proxy) }),
        ])
    }
}
