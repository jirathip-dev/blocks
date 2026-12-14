import Blocks
import SwiftUI

internal struct TreeBlock: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @Environment(\.accessibilityReduceMotion) private var reduce
    @State private var opened: [String: Bool] = [:]
    @State private var query: String?
    @State private var typed = false
    @FocusState private var focus: String?
    private let fire = Fire()
    internal let block: Blocks.Tree

    private var q: String { query ?? block.search?.value ?? "" }
    private func isOpen(_ node: TreeItem) -> Bool { opened[node.id] ?? node.expanded ?? false }

    internal var body: some View {
        let lines = block.lines(isOpen, q: q)
        VStack(alignment: .leading, spacing: Token.s2) {
            if let title = block.title {
                LookText(.header, title, Scale.meta, .semibold).foregroundStyle(look.palette.mute)
            }
            if let search = block.search { field(search) }
            if lines.isEmpty {
                EmptyText(text: block.empty ?? "Nothing here")
            } else {
                keyed(
                    VStack(alignment: .leading, spacing: 0) {
                        ForEach(lines, id: \.key) { line in
                            TreeRow(line: line, compact: block.density == .compact, focus: $focus) { toggle(line.node, $0) }
                        }
                    }, lines)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .onChange(of: block.nodes) { old, new in
            let (was, now) = (Blocks.Tree.expanded(old), Blocks.Tree.expanded(new))
            for (id, e) in now where was[id] != e { opened[id] = nil }
        }
        .onChange(of: block.search?.value) { query = nil }
        .task(id: q) {
            guard typed, let sent = block.searched(q) else { return }
            guard (try? await Task.sleep(for: .seconds(Blocks.Tree.debounce))) != nil else { return }
            act(sent)
        }
    }

    private func toggle(_ node: TreeItem, _ open: Bool) {
        withAnimation(reduce || look.still ? nil : .snappy) { opened[node.id] = open }
        for sent in block.toggled(node, open: open) { act(sent) }
    }

    private func field(_ search: TreeSearch) -> some View {
        let palette = look.palette
        let text = Binding(get: { q }, set: { (query, typed) = ($0, true) })
        let name = search.placeholder ?? block.title.map { "Filter \($0)" } ?? "Filter"
        return HStack(spacing: Scale.gap) {
            Image(systemName: "magnifyingglass").foregroundStyle(palette.mute).accessibilityHidden(true)
            TextField(search.placeholder ?? "Filter", text: text)
                .textFieldStyle(.plain).ui(Scale.cell, .regular, look)
                .accessibilityLabel(name).accessibilityAddTraits(.isSearchField)
            if !q.isEmpty {
                Button {
                    (query, typed) = ("", true)
                } label: {
                    Image(systemName: "xmark.circle.fill").foregroundStyle(palette.mute)
                        .frame(minWidth: 44, minHeight: 44).contentShape(.rect)
                }
                .buttonStyle(.plain).pointer().accessibilityLabel("Clear \(name)")
            }
        }
        .padding(.leading, Token.s3).frame(minHeight: 44)
        .background(palette.card, in: Capsule())
        .overlay(Capsule().strokeBorder(palette.line, lineWidth: 1))
    }

    @ViewBuilder private func keyed(_ list: some View, _ lines: [TreeLine]) -> some View {
        #if os(watchOS)
            list
        #else
            list.onKeyPress(keys: [.upArrow, .downArrow, .leftArrow, .rightArrow, .home, .end, .return, .space]) { press in
                key(press.key, lines) ? .handled : .ignored
            }
        #endif
    }

    private func key(_ key: KeyEquivalent, _ lines: [TreeLine]) -> Bool {
        guard let at = lines.firstIndex(where: { $0.key == focus }) else { return false }
        let line = lines[at]
        switch key {
        case .downArrow: focus = lines[min(at + 1, lines.count - 1)].key
        case .upArrow: focus = lines[max(at - 1, 0)].key
        case .home: focus = lines.first?.key
        case .end: focus = lines.last?.key
        case .rightArrow:
            guard line.branch else { return false }
            if !line.open {
                toggle(line.node, true)
            } else if at + 1 < lines.count, lines[at + 1].parent == line.node.id {
                focus = lines[at + 1].key
            }
        case .leftArrow:
            if line.branch, line.open {
                toggle(line.node, false)
            } else if let parent = line.parent {
                focus = parent
            }
        default:
            if line.loads, let more = line.node.more {
                fire(more.source(["parent": .string(line.node.id)]))
            } else if let tap = line.node.tap {
                fire(Source(tap: tap))
            } else if line.branch {
                toggle(line.node, !line.open)
            }
        }
        return true
    }
}
