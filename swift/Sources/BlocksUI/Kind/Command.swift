import Blocks
import SwiftUI

/// A command the palette's filter left, with the character ranges of its label the text matched.
internal struct CommandFound {
    internal let item: CommandItem
    internal let hits: [Range<Int>]
}

/// A group as drawn: its heading and the commands left in it.
internal struct CommandShown {
    internal let key: Int
    internal let heading: String?
    internal let items: [CommandFound]
}

extension CommandItem {
    internal var on: Bool { disabled != true }
}

extension Blocks.Command {
    internal static let debounce = 0.12

    private static func fold(_ s: String) -> [String] {
        s.map { String($0).folding(options: [.caseInsensitive, .diacriticInsensitive], locale: nil) }
    }

    private static func substring(_ label: String, _ q: [String]) -> [Range<Int>]? {
        let cs = fold(label)
        guard q.count <= cs.count else { return nil }
        for i in 0...(cs.count - q.count) where Array(cs[i..<(i + q.count)]) == q { return [i..<(i + q.count)] }
        return nil
    }

    private static func subsequence(_ label: String, _ q: [String]) -> [Range<Int>]? {
        let cs = fold(label)
        var out: [Range<Int>] = []
        var i = 0
        for c in q where c != " " {
            while i < cs.count, cs[i] != c { i += 1 }
            guard i < cs.count else { return nil }
            if let last = out.last, last.upperBound == i { out[out.count - 1] = last.lowerBound..<(i + 1) } else { out.append(i..<(i + 1)) }
            i += 1
        }
        return out
    }

    /// The groups drawn for text `q`, as the web palette's `commandSeen`: substring matches first, then label subsequence matches, each in order; empty groups hidden.
    internal func seen(_ q: String) -> [CommandShown] {
        let want = Self.fold(q.trimmingCharacters(in: .whitespaces))
        let joined = want.joined()
        return groups.enumerated().compactMap { k, g in
            let items: [CommandFound]
            if want.isEmpty {
                items = g.items.map { CommandFound(item: $0, hits: []) }
            } else {
                var first: [CommandFound] = []
                var loose: [CommandFound] = []
                for c in g.items {
                    if let r = Self.substring(c.label, want) {
                        first.append(CommandFound(item: c, hits: r))
                    } else if ([c.subtitle ?? ""] + (c.keywords ?? [])).contains(where: { Self.fold($0).joined().contains(joined) }) {
                        first.append(CommandFound(item: c, hits: []))
                    } else if let r = Self.subsequence(c.label, want) {
                        loose.append(CommandFound(item: c, hits: r))
                    }
                }
                items = first + loose
            }
            return items.isEmpty ? nil : CommandShown(key: k, heading: g.heading, items: items)
        }
    }

    internal var emptyState: Blocks.EmptyState { self.empty ?? .string("No results") }

    internal func queried(_ q: String) -> BlockAction? {
        self.query.map { BlockAction(action: $0, values: ["q": .string(q)]) }
    }
}

#if !os(watchOS)
    extension CommandItem {
        internal var keys: KeyboardShortcut? {
            guard let chord = shortcut else { return nil }
            var mods: EventModifiers = []
            var key: Character?
            for k in chord {
                switch k.lowercased() {
                case "mod", "⌘", "cmd", "command", "meta": mods.insert(.command)
                case "ctrl", "⌃", "control": mods.insert(.control)
                case "alt", "⌥", "opt", "option": mods.insert(.option)
                case "shift", "⇧": mods.insert(.shift)
                default: key = k.lowercased().first
                }
            }
            return key.map { KeyboardShortcut(KeyEquivalent($0), modifiers: mods) }
        }
    }
#endif

extension EnvironmentValues {
    /// The ⌘K bar's search text, set inside the bar: a command palette there filters by it and draws no field of its own.
    @Entry internal var commandQuery: String?
}

internal struct CommandBlock: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @Environment(\.commandQuery) private var barQuery
    @Environment(\.isPresented) private var presented
    @Environment(\.dismiss) private var dismiss
    @State private var typed: String?
    @State private var active: String?
    @FocusState private var focused: Bool
    private let fire = Fire()
    internal let block: Blocks.Command

    private var q: String { barQuery ?? typed ?? "" }

    internal var body: some View {
        let shown = block.seen(q)
        let order = shown.flatMap { $0.items.map(\.item) }.filter(\.on)
        let current = order.first { $0.id == active }?.id ?? order.first?.id
        VStack(alignment: .leading, spacing: 0) {
            if barQuery == nil { field(order, current) }
            if shown.isEmpty {
                EmptyText(state: block.emptyState).padding(Token.s3)
            } else {
                ScrollViewReader { scroll in
                    VStack(alignment: .leading, spacing: Token.s2) {
                        ForEach(shown, id: \.key) { group in
                            section(group, current)
                        }
                    }
                    .padding(Token.s2)
                    .onChange(of: current) { _, id in
                        if let id { scroll.scrollTo(id) }
                    }
                }
            }
            if let foot = block.footer, !foot.isEmpty, presented, barQuery == nil { footer(foot) }
        }
        .background(shortcuts)
        .frame(maxWidth: .infinity, alignment: .leading)
        .task(id: typed) {
            guard let t = typed, barQuery == nil, let sent = block.queried(t) else { return }
            guard (try? await Task.sleep(for: .seconds(Blocks.Command.debounce))) != nil else { return }
            act(sent)
        }
    }

    private func field(_ order: [CommandItem], _ current: String?) -> some View {
        let name = block.placeholder ?? "Search commands"
        let text = Binding(get: { typed ?? "" }, set: { typed = $0 })
        return HStack(spacing: Scale.gap) {
            Image(systemName: "magnifyingglass").foregroundStyle(look.palette.mute).accessibilityHidden(true)
            keyed(
                TextField(name, text: text).textFieldStyle(.plain).ui(Scale.cell, .regular, look)
                    .focused($focused).accessibilityLabel(name).accessibilityAddTraits(.isSearchField)
                    .onSubmit { run(order.first { $0.id == current }) },
                order, current)
        }
        .padding(.horizontal, Token.s3).frame(minHeight: 44)
        .overlay(alignment: .bottom) { Rectangle().fill(look.palette.edge).frame(height: 1) }
    }

    @ViewBuilder private func keyed(_ input: some View, _ order: [CommandItem], _ current: String?) -> some View {
        #if os(watchOS)
            input
        #else
            input.onKeyPress(keys: [.upArrow, .downArrow, .home, .end, .escape]) { press in
                move(press.key, order, current) ? .handled : .ignored
            }
        #endif
    }

    private func move(_ key: KeyEquivalent, _ order: [CommandItem], _ current: String?) -> Bool {
        let at = order.firstIndex { $0.id == current } ?? 0
        switch key {
        case .downArrow: active = order.indices.contains(at + 1) ? order[at + 1].id : order.last?.id
        case .upArrow: active = at > 0 && order.indices.contains(at - 1) ? order[at - 1].id : order.first?.id
        case .home: active = order.first?.id
        case .end: active = order.last?.id
        default:
            if presented { dismiss() } else if !(typed ?? "").isEmpty { typed = "" } else { return false }
        }
        return true
    }

    private func run(_ c: CommandItem?) {
        guard let c, c.on, let tap = c.tap else { return }
        fire(Source(tap: tap))
        if presented { dismiss() }
    }

    private func section(_ group: CommandShown, _ current: String?) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            if let heading = group.heading {
                Text(heading).ui(Token.meta, .semibold, look).foregroundStyle(look.palette.mute)
                    .padding(.horizontal, Token.s2).padding(.vertical, Scale.pad)
                    .accessibilityAddTraits(.isHeader)
            }
            ForEach(group.items, id: \.item.id) { found in
                row(found, current).id(found.item.id)
            }
        }
        .accessibilityElement(children: .contain)
    }

    @ViewBuilder private func row(_ found: CommandFound, _ current: String?) -> some View {
        let c = found.item
        let on = current == c.id && barQuery == nil
        let drawn = Button {
            run(c)
        } label: {
            line(found, on)
        }
        .buttonStyle(.plain).pointer().disabled(!c.on)
        .accessibilityAddTraits(on ? .isSelected : [])
        if barQuery != nil, c.on {
            drawn.modifier(CommandOption(id: c.id) { run(c) })
        } else {
            drawn
        }
    }

    private func line(_ found: CommandFound, _ on: Bool) -> some View {
        let c = found.item
        let palette = look.palette
        return HStack(spacing: Token.s3) {
            if let icon = c.icon?.trimmingCharacters(in: .whitespaces), !icon.isEmpty {
                IconTile(icon: icon).opacity(c.on ? 1 : Scale.held)
            }
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .firstTextBaseline, spacing: Token.s2) { words(found, on) }
                VStack(alignment: .leading, spacing: 0) { words(found, on) }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            if let badge = c.badge { Pill(badge: badge) }
            #if !os(watchOS)
                if let keys = c.shortcut, !keys.isEmpty { KbdCaps(keys: keys) }
            #endif
        }
        .padding(.horizontal, Token.s2).padding(.vertical, Scale.pad)
        .frame(minHeight: 44)
        .background(on ? palette.lead.opacity(Token.wash) : .clear, in: RoundedRectangle(cornerRadius: look.radius(Token.s2)))
        .overlay(alignment: .leading) {
            if on { Capsule().fill(palette.lead).frame(width: Token.ring).padding(.vertical, Scale.pad) }
        }
        .contentShape(.rect)
    }

    @ViewBuilder private func words(_ found: CommandFound, _ on: Bool) -> some View {
        let c = found.item
        let palette = look.palette
        Text(Self.marked(c.label, found.hits)).ui(Token.fs, .regular, look)
            .foregroundStyle(c.on ? palette.foreground : palette.mute).lineLimit(1)
        if let sub = c.subtitle, !sub.isEmpty {
            Text(sub).ui(Token.meta, .regular, look).foregroundStyle(on ? palette.foreground : palette.mute).lineLimit(1)
        }
    }

    private static func marked(_ label: String, _ hits: [Range<Int>]) -> AttributedString {
        var out = AttributedString(label)
        let n = out.characters.count
        for r in hits where r.upperBound <= n {
            let from = out.characters.index(out.startIndex, offsetBy: r.lowerBound)
            let to = out.characters.index(out.startIndex, offsetBy: r.upperBound)
            out[from..<to].inlinePresentationIntent = .stronglyEmphasized
        }
        return out
    }

    private func footer(_ hints: [CommandHint]) -> some View {
        HStack(spacing: Token.s3) {
            ForEach(Array(hints.enumerated()), id: \.offset) { _, hint in
                HStack(spacing: Scale.pad) {
                    #if !os(watchOS)
                        KbdCaps(keys: hint.kbd, prose: true)
                    #endif
                    Text(hint.label).ui(Token.meta, .regular, look).foregroundStyle(look.palette.mute)
                }
            }
        }
        .padding(.horizontal, Token.s3).padding(.vertical, Token.s2)
        .frame(maxWidth: .infinity, alignment: .leading)
        .overlay(alignment: .top) { Rectangle().fill(look.palette.edge).frame(height: 1) }
    }

    @ViewBuilder private var shortcuts: some View {
        #if !os(watchOS)
            ZStack {
                ForEach(block.groups.flatMap(\.items).filter(\.on), id: \.id) { c in
                    if let keys = c.keys {
                        Button(c.label) { run(c) }.keyboardShortcut(keys).opacity(0).accessibilityHidden(true)
                    }
                }
            }
            .frame(width: 0, height: 0).clipped()
        #endif
    }
}
