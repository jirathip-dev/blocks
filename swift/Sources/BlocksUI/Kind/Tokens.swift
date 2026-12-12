import Blocks
import SwiftUI

/// A To: bar's picks: the tokens, the typed text and the rows it shows; each pick or removal gives the values `action` sends.
internal struct ToBar: Equatable {
    internal static let debounce = 0.12
    internal var tokens: [BarToken]
    internal var query: String
    internal let rows: [Block]

    /// The rows not picked yet whose title or subtitle holds the typed text (any case).
    internal var shown: [Row] {
        let picked = Set(tokens.map(\.id))
        let k = query.trimmingCharacters(in: .whitespaces).lowercased()
        return rows.compactMap { block in
            guard case .row(let row) = block, !picked.contains(Self.id(row)) else { return nil }
            let sub: String? = if case .string(let s) = row.subtitle { s } else { nil }
            let words = [row.title, sub].compactMap { $0?.lowercased() }
            return k.isEmpty || words.contains { $0.contains(k) } ? row : nil
        }
    }

    internal static func id(_ row: Row) -> String { row.id ?? row.title ?? "" }

    /// A row picked: it becomes the last token and the text clears.
    internal mutating func pick(_ row: Row) -> [String: JSONValue] {
        let id = Self.id(row)
        tokens.append(BarToken(avatar: row.figure?.avatar, id: id, name: row.title ?? id))
        query = ""
        return ["tokens": left, "picked": .string(id)]
    }

    /// A token removed by its ×, or the last one by Backspace in the empty field; nil when there is none.
    internal mutating func remove(_ id: String? = nil) -> (name: String, values: [String: JSONValue])? {
        let at = if let id { tokens.firstIndex { $0.id == id } } else { tokens.indices.last }
        guard let at else { return nil }
        let gone = tokens.remove(at: at)
        return (gone.name, ["tokens": left, "removed": .string(gone.id)])
    }

    private var left: JSONValue { .array(tokens.map { .string($0.id) }) }
}

internal struct TokensBlock: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var size
    #endif
    @FocusState private var focused: Bool
    @State private var local: ToBar?
    @State private var typed = false
    @State private var active = 0
    internal let block: Tokens

    private var bar: ToBar { local ?? ToBar(tokens: block.tokens, query: block.query ?? "", rows: block.rows) }

    internal var body: some View {
        let bar = bar
        let shown = bar.shown
        VStack(alignment: .leading, spacing: Scale.pad) {
            PillRow(gap: Scale.pad) {
                Text(block.label).ui(Scale.cell, .regular, look).foregroundStyle(look.palette.mute).frame(minHeight: 44)
                ForEach(bar.tokens, id: \.id) { token in
                    TokenPill(token: token) { remove(token.id) }
                }
                field(shown)
            }
            .padding(.horizontal, Token.s2)
            .overlay(alignment: .bottom) { Rectangle().fill(look.palette.line).frame(height: 1) }
            if focused || !bar.query.isEmpty { list(shown) }
        }
        .onChange(of: block.tokens) { local = nil }
        .onChange(of: block.query) { local = nil }
        .task(id: bar.query) {
            guard typed, let filter = block.filter else { return }
            guard (try? await Task.sleep(for: .seconds(ToBar.debounce))) != nil else { return }
            act(BlockAction(action: filter, values: ["query": .string(bar.query)]))
        }
    }

    private func field(_ shown: [Row]) -> some View {
        let text = Binding(
            get: { bar.query },
            set: { q in
                var next = bar
                next.query = q
                (local, typed, active) = (next, true, 0)
            })
        return TextField(block.placeholder ?? "", text: text)
            .textFieldStyle(.plain).ui(Scale.cell, .regular, look).focused($focused)
            .frame(minWidth: Self.field, minHeight: 44)
            .accessibilityLabel(block.label)
            .onSubmit { if shown.indices.contains(active) { pick(shown[active]) } }
            #if !os(watchOS)
                .onKeyPress(.delete) {
                    guard bar.query.isEmpty, !bar.tokens.isEmpty else { return .ignored }
                    remove(nil)
                    return .handled
                }
                .onKeyPress(.downArrow) {
                    active = min(active + 1, max(shown.count - 1, 0))
                    return .handled
                }
                .onKeyPress(.upArrow) {
                    active = max(active - 1, 0)
                    return .handled
                }
                .onKeyPress(.escape) {
                    focused = false
                    return .handled
                }
            #endif
    }

    private static var field: CGFloat { 120 }

    @ViewBuilder private func list(_ shown: [Row]) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            if shown.isEmpty {
                Text(block.empty ?? "No matches").ui(Scale.cell, .regular, look).foregroundStyle(look.palette.mute)
                    .padding(Token.s2).frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            }
            ForEach(Array(shown.enumerated()), id: \.offset) { at, row in
                BlockNode(block: .row(Self.bare(row)))
                    .environment(\.act) { _ in pick(row) }
                    .overlay(alignment: .trailing) { if at < 9, keys { keycap(at) } }
                    .background(at == active ? look.palette.line : .clear, in: .rect(cornerRadius: look.radius(Token.s2)))
                    .background { shortcut(at, row) }
            }
        }
        .padding(Scale.pad)
        .background(look.palette.card, in: .rect(cornerRadius: look.radius(Token.s2)))
        .overlay(RoundedRectangle(cornerRadius: look.radius(Token.s2)).stroke(look.palette.edge, lineWidth: 1))
        .padding(.horizontal, Token.s2)
    }

    private static func bare(_ row: Row) -> Row {
        var row = row
        row.accessory = Accessory.none
        return row
    }

    private var keys: Bool {
        #if os(iOS)
            size != .compact
        #elseif os(watchOS)
            false
        #else
            true
        #endif
    }

    private func keycap(_ at: Int) -> some View {
        Text("⌘\(at + 1)").ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute)
            .padding(.trailing, Token.s2).accessibilityHidden(true)
    }

    @ViewBuilder private func shortcut(_ at: Int, _ row: Row) -> some View {
        #if !os(watchOS)
            if at < 9 {
                Button("") { pick(row) }.keyboardShortcut(KeyEquivalent(Character(String(at + 1))), modifiers: .command)
                    .opacity(0).accessibilityHidden(true)
            }
        #endif
    }

    private func pick(_ row: Row) {
        var next = bar
        let values = next.pick(row)
        (local, active, typed) = (next, 0, false)
        act(BlockAction(action: block.action, values: values))
    }

    private func remove(_ id: String?) {
        var next = bar
        guard let (name, values) = next.remove(id) else { return }
        local = next
        AccessibilityNotification.Announcement("Removed \(name)").post()
        act(BlockAction(action: block.action, values: values))
    }
}

private struct TokenPill: View {
    @Environment(\.look) private var look
    fileprivate let token: BarToken
    fileprivate let remove: () -> Void

    fileprivate var body: some View {
        let tint = Hue.of(token.name, token.color, look.palette)
        HStack(spacing: Scale.pad) {
            Group {
                if let src = token.avatar {
                    Picture(src: src, alt: nil)
                } else {
                    Text(token.name.first.map { String($0).uppercased() } ?? "").ui(Scale.count, .semibold, look)
                        .foregroundStyle(look.palette.background).frame(maxWidth: .infinity, maxHeight: .infinity)
                        .background(tint)
                }
            }
            .frame(width: Self.face, height: Self.face).clipShape(Circle()).accessibilityHidden(true)
            Text(token.name).ui(Scale.cell, .regular, look).foregroundStyle(look.palette.foreground).lineLimit(1)
            Button(action: remove) {
                Text("×").ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute)
                    .frame(minWidth: 44, minHeight: 44).contentShape(.rect)
            }
            .buttonStyle(.plain).pointer().accessibilityLabel("Remove \(token.name)")
            .frame(width: Self.height, height: Self.height)
        }
        .padding(.leading, Scale.pad).frame(height: Self.height)
        .background(look.palette.card, in: look.pill)
        .overlay(look.pill.stroke(look.palette.edge, lineWidth: 1))
        .frame(minHeight: 44)
    }

    private static var face: CGFloat { 20 }
    private static var height: CGFloat { 28 }
}
