import Blocks
import SwiftUI

/// A row the command bar's arrow keys reach: its id and what a tap on it does.
internal struct CommandRow: Equatable {
    internal let id: String
    internal let run: @MainActor () -> Void

    internal static func == (a: Self, b: Self) -> Bool { a.id == b.id }
}

internal struct CommandRows: PreferenceKey {
    internal static var defaultValue: [CommandRow] { [] }

    internal static func reduce(value: inout [CommandRow], nextValue: () -> [CommandRow]) { value += nextValue() }
}

extension EnvironmentValues {
    @Entry internal var commandRow: String?
}

internal struct CommandOption: ViewModifier {
    @Environment(\.commandRow) private var highlighted
    @Environment(\.look) private var look
    internal let id: String?
    internal let run: @MainActor () -> Void

    internal func body(content: Content) -> some View {
        if let highlighted, let id {
            content
                .overlay(alignment: .leading) {
                    if highlighted == id { Rectangle().fill(look.palette.edge).frame(width: Scale.mark) }
                }
                .accessibilityAddTraits(highlighted == id ? .isSelected : [])
                .preference(key: CommandRows.self, value: [CommandRow(id: id, run: run)])
        } else {
            content
        }
    }
}

internal struct Commanded<Drawn: View>: ViewModifier {
    internal let node: LayoutNode<LayoutPlace>?
    internal let draw: (LayoutNode<LayoutPlace>) -> Drawn
    @State private var open = false
    @State private var after: (@MainActor () -> Void)?

    internal func body(content: Content) -> some View {
        #if os(watchOS)
            content
        #else
            if let node, let key = node.commandKey, let k = key.key.first {
                let shortcut = KeyboardShortcut(KeyEquivalent(k), modifiers: key.mod ? .command : [])
                content
                    .toolbar {
                        ToolbarItem(placement: .primaryAction) {
                            Button {
                                open.toggle()
                            } label: {
                                Label("Search", systemImage: "magnifyingglass")
                            }
                            .keyboardShortcut(shortcut)
                        }
                    }
                    .sheet(
                        isPresented: $open,
                        onDismiss: {
                            after?()
                            after = nil
                        }
                    ) {
                        CommandBar(node: node, shortcut: shortcut, content: draw) {
                            after = $0
                            open = false
                        }
                    }
            } else {
                content
            }
        #endif
    }
}

#if !os(watchOS)
    private struct CommandBar<Drawn: View>: View {
        let node: LayoutNode<LayoutPlace>
        let shortcut: KeyboardShortcut
        let content: (LayoutNode<LayoutPlace>) -> Drawn
        let run: (@escaping @MainActor () -> Void) -> Void
        @Environment(\.dismiss) private var dismiss
        @State private var query = ""
        @State private var read = ""
        @State private var rows: [CommandRow] = []
        @State private var at = 0
        @FocusState private var focused: Bool

        var body: some View {
            NavigationStack {
                content(node.querying(read))
                    .environment(\.commandRow, rows.indices.contains(at) ? rows[at].id : "")
                    .environment(\.commandQuery, query)
                    .onPreferenceChange(CommandRows.self) { [$rows, $at] in
                        $rows.wrappedValue = $0
                        $at.wrappedValue = 0
                    }
                    .navigationTitle(node.label ?? node.id)
                    .toolbar {
                        ToolbarItem(placement: .cancellationAction) {
                            Button("Close", systemImage: "xmark") { dismiss() }.keyboardShortcut(shortcut)
                        }
                    }
            }
            .searchable(text: $query)
            .searchFocused($focused)
            .onSubmit(of: .search) { go() }
            .onKeyPress(.downArrow) {
                at = min(at + 1, max(rows.count - 1, 0))
                return .handled
            }
            .onKeyPress(.upArrow) {
                at = max(at - 1, 0)
                return .handled
            }
            .onKeyPress(.return) {
                go()
                return .handled
            }
            .task(id: query) {
                try? await Task.sleep(for: .milliseconds(Self.pause))
                if !Task.isCancelled { read = query }
            }
            .onAppear { focused = true }
        }

        private static var pause: Int { 120 }

        private func go() {
            guard rows.indices.contains(at) else { return }
            run(rows[at].run)
        }
    }
#endif
