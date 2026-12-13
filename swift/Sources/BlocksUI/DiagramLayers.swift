import Blocks
import SwiftUI

/// A `layers` diagram's graph: nodes in layers by the longest path, each layer ordered to cut crossings, each cycle's edges marked.
internal struct Layers: Sendable, Equatable {
    internal struct Link: Sendable, Equatable {
        internal let from: String
        internal let to: String
        internal var cycle = false
    }

    internal private(set) var ids: [String] = []
    internal private(set) var nodes: [String: Node] = [:]
    internal private(set) var links: [Link] = []
    internal private(set) var rows: [[String]] = []
    internal private(set) var depth: [String: Int] = [:]

    internal var cyclic: Bool { links.contains { $0.cycle } }

    internal init(nodes given: Nodes?, edges: [DiagramEdge]) {
        let listed: [(String, Node)] =
            switch given {
            case .list(let list): list.compactMap { n in n.id.map { ($0, n) } }
            case .map(let map): map.sorted { $0.key < $1.key }.map { ($0.key, $0.value) }
            case nil: []
            }
        for (id, node) in listed where nodes[id] == nil {
            ids.append(id)
            nodes[id] = node
        }
        for edge in edges where nodes[edge.from] != nil && nodes[edge.to] != nil {
            if !links.contains(where: { $0.from == edge.from && $0.to == edge.to }) {
                links.append(Link(from: edge.from, to: edge.to))
            }
        }
        let all = links
        for i in links.indices { links[i].cycle = all[i].from == all[i].to || Self.reaches(all, all[i].to, all[i].from) }
        layer()
    }

    private static func reaches(_ links: [Link], _ start: String, _ end: String) -> Bool {
        var seen: Set<String> = []
        var todo = [start]
        while let n = todo.popLast() {
            for link in links where link.from == n && !seen.contains(link.to) {
                if link.to == end { return true }
                seen.insert(link.to)
                todo.append(link.to)
            }
        }
        return false
    }

    private func pos(_ id: String) -> Double {
        let row = rows[safe: depth[id, default: 0]] ?? []
        return Double(row.firstIndex(of: id) ?? -1) - Double(row.count - 1) / 2
    }

    private mutating func layer() {
        let down = links.filter { !$0.cycle || (ids.firstIndex(of: $0.from) ?? 0) < (ids.firstIndex(of: $0.to) ?? 0) }
        depth = Dictionary(uniqueKeysWithValues: ids.map { ($0, 0) })
        for _ in ids {
            for link in down { depth[link.to] = max(depth[link.to, default: 0], depth[link.from, default: 0] + 1) }
        }
        rows = (0...(depth.values.max() ?? 0)).map { d in ids.filter { depth[$0] == d } }
        for pass in 0..<4 {
            let up = pass % 2 == 1
            let each = rows.indices.filter { up ? $0 < rows.count - 1 : $0 > 0 }
            for i in up ? each.reversed() : each {
                let keyed = rows[i].enumerated().map { n, id in
                    let near = down.filter { up ? $0.from == id : $0.to == id }.map { pos(up ? $0.to : $0.from) }
                    return (key: near.isEmpty ? pos(id) : near.reduce(0, +) / Double(near.count), n: n, id: id)
                }
                rows[i] = keyed.sorted { $0.key != $1.key ? $0.key < $1.key : $0.n < $1.n }.map(\.id)
            }
        }
    }
}

extension Array {
    fileprivate subscript(safe i: Int) -> Element? { indices.contains(i) ? self[i] : nil }
}

internal struct LayersMetrics {
    internal static let wide = Self([168, 54, 28, 40, 18])
    internal static let phone = Self([100, 50, 12, 32, 12])
    internal static let top: CGFloat = 28
    internal static let lift: CGFloat = 28
    internal static let loop: CGFloat = 14

    internal let width: CGFloat
    internal let height: CGFloat
    internal let gap: CGFloat
    internal let rowGap: CGFloat
    internal let gutter: CGFloat

    private init(_ m: [CGFloat]) {
        (width, height, gap, rowGap, gutter) = (m[0], m[1], m[2], m[3], m[4])
    }
}

internal struct LayersMap: View {
    @Environment(\.look) private var look
    internal let graph: Layers
    internal let selected: String?
    internal let metrics: LayersMetrics

    private func span(_ n: Int) -> CGFloat { CGFloat(n) * metrics.width + CGFloat(max(0, n - 1)) * metrics.gap }

    private var size: CGSize {
        let width = (graph.rows.map { span($0.count) }.max() ?? 0) + 2 * metrics.gutter
        let rows = CGFloat(graph.rows.count)
        return CGSize(width: width, height: LayersMetrics.top + rows * (metrics.height + metrics.rowGap) - metrics.rowGap + 12)
    }

    private var boxes: [String: CGRect] {
        let width = size.width
        var out: [String: CGRect] = [:]
        for (i, row) in graph.rows.enumerated() {
            for (n, id) in row.enumerated() {
                let x = (width - span(row.count)) / 2 + CGFloat(n) * (metrics.width + metrics.gap)
                let y = LayersMetrics.top + CGFloat(i) * (metrics.height + metrics.rowGap)
                out[id] = CGRect(x: x, y: y, width: metrics.width, height: metrics.height)
            }
        }
        return out
    }

    internal var body: some View {
        let boxes = boxes
        ZStack(alignment: .topLeading) {
            Canvas { context, _ in draw(boxes, in: &context) }
            ForEach(graph.ids, id: \.self) { id in
                let node = graph.nodes[id]
                let r = boxes[id] ?? .zero
                let cycle = graph.links.contains { $0.cycle && ($0.from == id || $0.to == id) }
                ActButton(source: Source(tap: node?.tap)) {
                    LayerNode(id: id, node: node, picked: selected == id, cycle: cycle, height: metrics.height)
                }
                .frame(width: r.width).position(x: r.midX, y: r.midY)
            }
        }
        .frame(width: size.width, height: size.height)
    }

    internal func curve(_ link: Layers.Link, _ f: CGRect, _ t: CGRect) -> [CGPoint] {
        let (fd, td) = (graph.depth[link.from, default: 0], graph.depth[link.to, default: 0])
        if link.from == link.to {
            let (r, l) = (f.maxX, LayersMetrics.loop)
            return [.init(x: r, y: f.midY - 8), .init(x: r + l, y: f.midY - 8), .init(x: r + l, y: f.midY + 8), .init(x: r, y: f.midY + 8)]
        }
        if td > fd {
            let mid = (f.maxY + t.minY) / 2
            return [.init(x: f.midX, y: f.maxY), .init(x: f.midX, y: mid), .init(x: t.midX, y: mid), .init(x: t.midX, y: t.minY)]
        }
        let (sx, ex, lift) = (f.midX + f.width / 4, t.midX + t.width / 4, LayersMetrics.lift)
        let (end, pull) = td == fd ? (t.minY, t.minY - lift) : (t.maxY, t.maxY + lift)
        return [.init(x: sx, y: f.minY), .init(x: sx, y: f.minY - lift), .init(x: ex, y: pull), .init(x: ex, y: end)]
    }

    private func draw(_ boxes: [String: CGRect], in context: inout GraphicsContext) {
        let palette = look.palette
        for link in graph.links {
            guard let f = boxes[link.from], let t = boxes[link.to] else { continue }
            let p = curve(link, f, t)
            var path = Path()
            path.move(to: p[0])
            path.addCurve(to: p[3], control1: p[1], control2: p[2])
            let color = link.cycle ? palette.red : palette.mute.opacity(0.7)
            context.stroke(path, with: .color(color), style: StrokeStyle(lineWidth: link.cycle ? Token.ring : 1))
            let angle = atan2(p[3].y - p[2].y, p[3].x - p[2].x)
            var head = Path()
            head.addLines(
                [-0.45, 0, 0.45].map { turn in
                    turn == 0 ? p[3] : CGPoint(x: p[3].x - 8 * cos(angle + turn), y: p[3].y - 8 * sin(angle + turn))
                })
            context.fill(head, with: .color(link.cycle ? palette.red : palette.mute))
        }
    }
}

internal struct LayerNode: View {
    @Environment(\.look) private var look
    internal let id: String
    internal let node: Node?
    internal let picked: Bool
    internal let cycle: Bool
    internal let height: CGFloat

    private var ghost: Bool { node?.look == .ghost }
    private var dim: Bool { !ghost && node?.look == .dim }
    private var name: String { node?.label ?? id }
    private var chips: [String] { node?.chips ?? [] }

    private var aria: String {
        ([name] + chips + (ghost ? ["outside the filter"] : dim ? ["done"] : []) + (cycle ? ["in a cycle"] : []))
            .joined(separator: ", ")
    }

    internal var body: some View {
        let palette = look.palette
        let tint = palette.tone(node?.state?.rawValue ?? "idle") ?? palette.mute
        let shape = RoundedRectangle(cornerRadius: look.radius(12))
        VStack(alignment: .leading, spacing: Scale.pad) {
            Text(name).ui(Scale.meta, .medium, look).foregroundStyle(palette.foreground)
            if !chips.isEmpty {
                HStack(spacing: Scale.pad) {
                    ForEach(chips.indices, id: \.self) { i in
                        Text(chips[i]).ui(Scale.count, .regular, look).foregroundStyle(palette.mute)
                            .padding(.horizontal, Scale.pad).background(palette.edge, in: .capsule)
                    }
                }
            }
        }
        .lineLimit(1).minimumScaleFactor(0.8).padding(.horizontal, Token.s2)
        .frame(maxWidth: .infinity, minHeight: height, maxHeight: height, alignment: .leading)
        .background(ghost ? .clear : palette.background, in: shape)
        .overlay(alignment: .leading) { Rectangle().fill(tint).frame(width: Scale.mark) }
        .clipShape(shape)
        .overlay(
            shape.strokeBorder(
                picked ? palette.lead : palette.edge,
                style: StrokeStyle(lineWidth: picked ? Token.ring : 1, dash: ghost ? [4, 3] : []))
        )
        .opacity(dim ? 0.5 : 1)
        .accessibilityLabel(aria)
    }
}

internal struct LayersBlock: View {
    @Environment(\.look) private var look
    internal let block: Diagram

    internal var body: some View {
        let graph = Layers(nodes: block.nodes, edges: block.edges ?? [])
        let map = { (metrics: LayersMetrics) in LayersMap(graph: graph, selected: block.selected, metrics: metrics) }
        VStack(spacing: Scale.pad) {
            if graph.cyclic {
                Text("Cycle").ui(Scale.meta, .semibold, look).foregroundStyle(look.palette.red)
                    .padding(.horizontal, Token.s2).overlay(Capsule().strokeBorder(look.palette.red))
            }
            ViewThatFits(in: .horizontal) {
                map(.wide)
                map(.phone)
                ScrollView(.horizontal) { map(.phone) }
            }
        }
    }
}
