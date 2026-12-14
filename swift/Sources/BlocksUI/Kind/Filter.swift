import Blocks
import Foundation
import SwiftUI

internal struct FilterBlock: View {
    @Environment(\.act) private var act
    @Environment(\.locale) private var locale
    @Environment(\.setState) private var setState
    internal let block: Blocks.Filter
    @State private var active: [FilterClause]
    @State private var query: String
    @State private var typed = false

    internal init(block: Blocks.Filter) {
        self.block = block
        _active = State(initialValue: block.active ?? [])
        _query = State(initialValue: block.query ?? "")
    }

    private var thai: Bool { locale.language.languageCode == .thai }

    internal var body: some View {
        FilterBarView(
            fields: block.fields,
            active: active,
            query: block.search == false ? nil : Binding(
                get: { query },
                set: { next in
                    query = next
                    typed = true
                    syncState(active: active, query: next)
                    if next.isEmpty { fire(active: active, query: "") }
                }
            ),
            searchPlaceholder: block.placeholder ?? "Search…",
            standalone: true,
            countText: block.count,
            thai: thai,
            onChange: { next in
                active = next
                syncState(active: next, query: query)
                fire(active: next, query: query)
            },
            onSubmitSearch: {
                typed = false
                fire(active: active, query: query)
            },
            onClear: {
                active = []
                query = ""
                typed = false
                syncState(active: [], query: "")
                fire(active: [], query: "")
            }
        )
        .onChange(of: block.active) { active = block.active ?? [] }
        .onChange(of: block.query) { query = block.query ?? ""; typed = false }
        .task(id: query) {
            guard typed, !query.isEmpty, block.action != nil else { return }
            guard (try? await Task.sleep(for: .seconds(Scale.rest))) != nil else { return }
            typed = false
            fire(active: active, query: query)
        }
    }

    private func syncState(active: [FilterClause], query: String) {
        guard let name = block.name, !name.isEmpty else { return }
        setState(Filter.stateEntries(name: name, fields: block.fields, active: active, query: query))
    }

    private func fire(active: [FilterClause], query: String) {
        guard let action = block.action else { return }
        act(BlockAction(action: action, block: block.id, values: [
            "query": .string(query),
            "filters": .array(active.map(\.json)),
        ]))
    }
}
