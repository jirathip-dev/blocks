import Blocks
import SwiftUI

extension EnvironmentValues {
    /// The route a split `nav` draws: its `main` node's rest and query, and the detail open beside it.
    @Entry public var route = Route(node: "")
}

internal struct SplitNav<Content: View>: View {
    internal let node: LayoutNode<LayoutPlace>
    internal let content: (LayoutNode<LayoutPlace>) -> Content
    @SceneStorage("blocks.route") private var hash = ""

    internal var body: some View {
        let route = Self.route(hash, in: node)
        NavigationSplitView(preferredCompactColumn: column(route)) {
            ForEach(slot("side"), id: \.id) { SlotView($0, content: content) }
        } content: {
            if let main = slot("main").first(where: { $0.id == route.node }) { SlotView(main, content: content) }
        } detail: {
            if route.detail != nil, let detail = slot("detail").first { SlotView(detail, content: content).environment(\.splitDetail, true) }
        }
        .environment(\.route, route)
        .environment(\.open) { hash = Route(node: route.node, rest: route.rest, query: route.query, detail: $0).hash }
        .environment(\.openThread) { id in
            if let thread = node.config["thread"]?.string { hash = Route(node: thread, rest: id).hash }
        }
        .onOpenURL { url in
            if let at = url.fragment(percentEncoded: true) { hash = "#" + at }
        }
        .onChange(of: route, initial: true) { if route.hash != hash { hash = route.hash } }
    }

    /// `hash` as a route of `nav`: a node no `main` slot holds, or none, is `config.home`.
    nonisolated internal static func route(_ hash: String, in nav: LayoutNode<LayoutPlace>) -> Route {
        let route = Route(parsing: hash)
        let mains = (nav.slots["main"] ?? []).filter { $0.place != .hidden }
        if mains.contains(where: { $0.id == route.node }) { return route }
        let home = nav.config["home"]?.string
        return Route(node: mains.first { $0.id == home }?.id ?? mains.first?.id ?? "")
    }

    private func slot(_ name: String) -> [LayoutNode<LayoutPlace>] {
        (node.slots[name] ?? []).filter { $0.place != .hidden }
    }

    private func column(_ route: Route) -> Binding<NavigationSplitViewColumn> {
        Binding {
            route.detail == nil ? .content : .detail
        } set: { shown in
            if shown != .detail, route.detail != nil {
                hash = Route(node: route.node, rest: route.rest, query: route.query).hash
            }
        }
    }
}
