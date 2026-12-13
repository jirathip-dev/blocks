import Blocks
import SwiftUI

/// The one part that opens a menu: a button of `label` whose entries are acts or a chip's options.
internal struct MenuButton<Label: View>: View {
    @Environment(\.actionBlock) private var block
    @Environment(\.act) private var act
    @Environment(\.behaved) private var behaved
    @Environment(\.pending) private var pending
    @Environment(\.reportsBlocks) private var reports
    @State private var asked: Source?
    private let fire = Fire()
    private let name: String
    private let said: String
    private let entries: Entries
    private let label: Label

    private enum Entries {
        case acts([Act])
        case options([String], checked: String?, sends: String?, values: [String: JSONValue], keep: (String) -> Void)
        case choices([MenuChoice])
    }

    internal init(name: String, said: String, acts: [Act], @ViewBuilder label: () -> Label) {
        (self.name, self.said, self.entries, self.label) = (name, said, .acts(acts), label())
    }

    internal init(
        name: String, said: String, options: [String], checked: String?, sends: String?, values: [String: JSONValue],
        keep: @escaping (String) -> Void, @ViewBuilder label: () -> Label
    ) {
        let entries = Entries.options(options, checked: checked, sends: sends, values: values, keep: keep)
        (self.name, self.said, self.entries, self.label) = (name, said, entries, label())
    }

    internal init(name: String, said: String, choices: [MenuChoice], @ViewBuilder label: () -> Label) {
        (self.name, self.said, self.entries, self.label) = (name, said, .choices(choices), label())
    }

    internal var body: some View {
        if case .acts(let acts) = entries, acts.isEmpty {
            EmptyView()
        } else {
            reported(
                Menu { items } label: { label }
                    #if !os(watchOS)
                        .menuIndicator(.hidden)
                    #endif
                    .buttonStyle(.plain).fixedSize().accessibilityLabel(said).disabled(drawn.isEmpty)
                    .modifier(Confirming(pending: $asked) { fire($0) }))
        }
    }

    @ViewBuilder private var items: some View {
        switch entries {
        case .acts(let acts):
            MenuItems(acts: acts) { item in
                let source = Source(item)
                if source.confirm == nil { fire(source) } else { asked = source }
            }
        case .options(let all, let checked, _, _, _):
            ForEach(all, id: \.self) { value in
                Button { pick(value) } label: {
                    if value == checked { SwiftUI.Label(value, systemImage: "checkmark") } else { Text(value) }
                }
            }
        case .choices(let choices):
            ForEach(Array(choices.enumerated()), id: \.offset) { _, choice in
                Button(action: choice.tap) {
                    if let symbol = choice.symbol {
                        SwiftUI.Label(choice.label, systemImage: symbol)
                    } else {
                        Text(choice.label)
                    }
                }
                .disabled(choice.off)
            }
        }
    }

    private func pick(_ value: String) {
        guard case .options(_, let checked, _, _, let keep) = entries, value != checked else { return }
        if let action = sent(value) { act(action) } else { keep(value) }
    }

    private func sent(_ value: String) -> BlockAction? {
        guard case .options(_, _, let sends?, let values, _) = entries else { return nil }
        return BlockAction(action: sends, values: values.merging([name: .string(value)]) { $1 })
    }

    private var drawn: [DrawnEntry] {
        switch entries {
        case .acts(let acts):
            acts.map {
                DrawnEntry(label: $0.label, off: $0.off(behaved.view.acts, pending), sent: Source($0).sent()?.from(block))
            }
        case .options(let all, let checked, _, _, _):
            all.map { DrawnEntry(label: $0, off: false, sent: $0 == checked ? nil : sent($0)?.from(block)) }
        case .choices(let choices):
            choices.map { DrawnEntry(label: $0.label, off: $0.off, sent: nil) }
        }
    }

    @ViewBuilder private func reported(_ view: some View) -> some View {
        if reports {
            let menu = DrawnMenu(key: "\(block ?? "") \(name)", said: said, entries: drawn)
            view.transformPreference(DrawnMenus.self) { $0.append(menu) }
        } else {
            view
        }
    }
}

/// One local entry of a MenuButton that runs a closure rather than posting a block action.
internal struct MenuChoice {
    internal let label: String
    internal let symbol: String?
    internal let off: Bool
    internal let tap: () -> Void

    internal init(_ label: String, symbol: String? = nil, off: Bool = false, tap: @escaping () -> Void) {
        (self.label, self.symbol, self.off, self.tap) = (label, symbol, off, tap)
    }
}

/// A row's or card's own menu button: `⋯`, said as "More" and the owner's title.
internal struct More: View {
    @Environment(\.look) private var look
    internal let title: String?

    internal static func said(_ title: String?) -> String { ["More", title].compactMap { $0 }.joined(separator: " ") }

    internal var body: some View {
        Text("⋯").ui(Scale.title, .semibold, look).foregroundStyle(look.palette.mute).frame(minWidth: 44)
            .contentShape(.rect)
    }
}

/// One entry of a drawn menu, for the harness: its label, whether it is off, and what picking it sends.
package struct DrawnEntry {
    package let label: String
    package let off: Bool
    package let sent: BlockAction?
}

/// A drawn menu button, for the harness: its owner and name, its accessible name and its entries.
package struct DrawnMenu {
    package let key: String
    package let said: String
    package let entries: [DrawnEntry]
}

/// Every menu button drawn under a view, for the harness.
package struct DrawnMenus: PreferenceKey {
    package static var defaultValue: [DrawnMenu] { [] }

    package static func reduce(value: inout [DrawnMenu], nextValue: () -> [DrawnMenu]) {
        value.append(contentsOf: nextValue())
    }
}

extension Act {
    private static let symbols = [
        "plus": "plus", "gear": "gearshape", "share": "square.and.arrow.up", "info": "info.circle",
        "filter": "line.3.horizontal.decrease", "more": "ellipsis",
    ]

    internal var bad: Bool { tone?.rawValue == "bad" }

    internal var symbol: String? { Self.symbols[icon ?? ""] ?? icon.flatMap { blocksIconSymbols[$0] } }

    internal func off(_ disabled: Set<String>, _ pending: Set<String>) -> Bool {
        Source(self).sent().map { disabled.contains($0.action) || pending.contains($0.action) } == true
    }
}

extension [Act] {
    /// Where a menu draws its one rule: above the first `bad` entry when a plain one comes before it.
    internal var rule: Int? { firstIndex(where: \.bad).flatMap { $0 > 0 ? $0 : nil } }
}
