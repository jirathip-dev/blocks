import Blocks
import SwiftUI

/// The picker's emoji: the quick reactions, then Unicode's groups (Smileys & people first) with each emoji's CLDR name.
internal enum Emoji {
    internal static let quick = ["👍", "❤️", "😂", "🎉", "😮", "🙏"]

    private static let raw: [(String, String)] = [
        ("Smileys & people", "😀 grinning face|😃 grinning face with big eyes|😄 grinning face with smiling eyes|😁 beaming face with smiling eyes|😆 grinning squinting face|🥹 face holding back tears|😅 grinning face with sweat|🤣 rolling on the floor laughing|😂 face with tears of joy|🙂 slightly smiling face|😉 winking face|😊 smiling face with smiling eyes|😇 smiling face with halo|🥰 smiling face with hearts|😍 smiling face with heart-eyes|🤩 star-struck|😘 face blowing a kiss|😋 face savoring food|😛 face with tongue|🤔 thinking face|🫡 saluting face|🤗 smiling face with open hands|😐 neutral face|😶 face without mouth|🙄 face with rolling eyes|😏 smirking face|😴 sleeping face|🤓 nerd face|😎 smiling face with sunglasses|🥳 partying face|😌 relieved face|🤯 exploding head|😭 loudly crying face|😮 face with open mouth|😢 crying face|😡 enraged face|👍 thumbs up|👎 thumbs down|👏 clapping hands|🙌 raising hands|🙏 folded hands|👋 waving hand|💪 flexed biceps|👀 eyes"),
        ("Animals & nature", "🐶 dog face|🐱 cat face|🦊 fox|🐻 bear|🐼 panda|🐸 frog|🐵 monkey face|🦄 unicorn|🐝 honeybee|🦋 butterfly|🌱 seedling|🌸 cherry blossom|🌻 sunflower|🌈 rainbow|☀️ sun|🌙 crescent moon"),
        ("Food & drink", "☕ hot beverage|🍕 pizza|🍔 hamburger|🌮 taco|🍣 sushi|🍩 doughnut|🍪 cookie|🎂 birthday cake|🍎 red apple|🍌 banana|🍓 strawberry|🥑 avocado|🍿 popcorn|🍺 beer mug|🍷 wine glass|🥂 clinking glasses"),
        ("Activities", "🎉 party popper|🎊 confetti ball|🎈 balloon|🎁 wrapped gift|🏆 trophy|🥇 1st place medal|⚽ soccer ball|🎮 video game"),
        ("Objects", "💡 light bulb|📌 pushpin|📎 paperclip|🔒 locked|🔑 key|🛠️ hammer and wrench|💻 laptop|🚀 rocket"),
        ("Symbols", "❤️ red heart|💯 hundred points|🔥 fire|✨ sparkles|⭐ star|✅ check mark button|❌ cross mark|⚠️ warning|❓ red question mark|➕ plus"),
    ]

    internal static let groups: [(name: String, emoji: [(emoji: String, name: String)])] = raw.map { name, all in
        let emoji = all.split(separator: "|").map { pair in
            let at = pair.firstIndex(of: " ") ?? pair.endIndex
            return (String(pair[..<at]), String(pair[at...].dropFirst()))
        }
        return (name, emoji)
    }

    private static let names = Dictionary(groups.flatMap(\.emoji).map { ($0.emoji, $0.name) }) { a, _ in a }

    /// An emoji's CLDR name; one the picker does not know reads its Unicode name.
    internal static func name(_ emoji: String) -> String {
        names[emoji] ?? emoji.unicodeScalars.first?.properties.name?.lowercased() ?? ""
    }

    /// The groups whose emoji's name or the emoji itself holds `query` (any case); every group for an empty one.
    internal static func found(_ query: String) -> [(name: String, emoji: [(emoji: String, name: String)])] {
        let k = query.trimmingCharacters(in: .whitespaces).lowercased()
        guard !k.isEmpty else { return groups }
        return groups.map { g in (g.name, g.emoji.filter { $0.name.contains(k) || $0.emoji == k }) }.filter { !$0.1.isEmpty }
    }
}

/// A message's reactions as its chips draw them, and what a chip's tap or a pick sends with `react`.
internal struct Reacting: Equatable {
    internal static let pop = 0.24
    internal var all: [Reaction]

    internal var shown: [Reaction] { all.filter { $0.count > 0 } }

    /// A count as its chip shows it: up to 999, then 1.2k, then 12k.
    internal static func counted(_ n: UInt64) -> String {
        if n < 1000 { return String(n) }
        if n < 10000 {
            let tenths = n / 100
            return tenths % 10 == 0 ? "\(tenths / 10)k" : "\(tenths / 10).\(tenths % 10)k"
        }
        return "\(n / 1000)k"
    }

    /// A chip's name: the emoji and its CLDR name, the count, and whether I reacted.
    internal static func said(_ r: Reaction) -> String {
        ([[r.emoji, Emoji.name(r.emoji)].filter { !$0.isEmpty }.joined(separator: " "), String(r.count)]
            + (r.mine == true ? ["you reacted"] : [])).joined(separator: ", ")
    }

    /// A chip tapped: mine flips and the count moves by one; the values `react` sends.
    internal mutating func tap(_ emoji: String) -> [String: JSONValue] {
        let on = all.first { $0.emoji == emoji }?.mine != true
        set(emoji, on)
        return ["emoji": .string(emoji), "on": .bool(on)]
    }

    /// An emoji picked: added as mine; nil, and nothing sent, when it is mine already.
    internal mutating func pick(_ emoji: String) -> [String: JSONValue]? {
        guard all.first(where: { $0.emoji == emoji })?.mine != true else { return nil }
        return tap(emoji)
    }

    private mutating func set(_ emoji: String, _ on: Bool) {
        guard let at = all.firstIndex(where: { $0.emoji == emoji }) else {
            if on { all.append(Reaction(count: 1, emoji: emoji, mine: true)) }
            return
        }
        guard (all[at].mine == true) != on else { return }
        all[at].count = on ? all[at].count + 1 : all[at].count - min(all[at].count, 1)
        all[at].mine = on
        all.removeAll { $0.count == 0 }
    }
}

/// A message's chips under its bubble, then the add chip; a tap or a pick flips mine at once and sends `react`.
internal struct Reactions: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @Environment(\.accessibilityReduceMotion) private var reduce
    @State private var local: Reacting?
    @Binding internal var picking: Bool
    internal let block: Blocks.Message

    internal var body: some View {
        let reacting = local ?? Reacting(all: block.reactions ?? [])
        let shown = reacting.shown
        PillRow(gap: Scale.pad) {
            ForEach(shown, id: \.emoji) { r in
                Chip(reaction: r, live: block.react != nil) { send(reacting) { $0.tap(r.emoji) } }
                    .transition(
                        .asymmetric(
                            insertion: reduce ? .opacity : .scale(scale: 0.6).combined(with: .opacity), removal: .identity))
            }
            if block.react != nil, !shown.isEmpty {
                Button { picking = true } label: {
                    Image(systemName: "face.smiling").ui(Scale.cell, .regular, look).foregroundStyle(look.palette.mute)
                        .padding(.horizontal, Token.s2).frame(minHeight: Chip.height)
                        .overlay(look.pill.stroke(look.palette.edge, lineWidth: 1))
                        .frame(minWidth: 44, minHeight: 44).contentShape(.rect)
                }
                .buttonStyle(.plain).pointer().accessibilityLabel("Add reaction")
            }
        }
        .animation(look.motion == 0 ? nil : eased(look.easing, Reacting.pop * look.motion), value: shown.map(\.emoji))
        .frame(minWidth: 1, minHeight: 1)
        .modifier(
            Picking(open: $picking) {
                EmojiPicker(mine: Set(shown.filter { $0.mine == true }.map(\.emoji))) { emoji in
                    picking = false
                    send(reacting) { $0.pick(emoji) }
                }
            })
        .onChange(of: block.reactions) { local = nil }
    }

    private func send(_ from: Reacting, _ change: (inout Reacting) -> [String: JSONValue]?) {
        var next = from
        guard let react = block.react, let values = change(&next) else { return }
        local = next
        act(BlockAction(action: react, values: values))
    }
}

/// The picker as a popover anchored to its opener, a sheet with a grab handle on a phone.
private struct Picking<Sheet: View>: ViewModifier {
    @Binding fileprivate var open: Bool
    @ViewBuilder fileprivate let sheet: Sheet

    fileprivate func body(content: Content) -> some View {
        #if os(watchOS)
            content.sheet(isPresented: $open) { sheet }
        #else
            content.popover(isPresented: $open) {
                sheet.presentationCompactAdaptation(.sheet).presentationDragIndicator(.visible)
            }
        #endif
    }
}

private struct Chip: View {
    fileprivate static var height: CGFloat { 32 }
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    @State private var rises = 0
    fileprivate let reaction: Reaction
    fileprivate let live: Bool
    fileprivate let tap: () -> Void

    fileprivate var body: some View {
        if live {
            Button(action: tap) { pill.frame(minWidth: 44, minHeight: 44).contentShape(.rect) }
                .buttonStyle(.plain).pointer()
                .accessibilityLabel(Reacting.said(reaction))
                .accessibilityAddTraits(reaction.mine == true ? .isSelected : [])
        } else {
            pill.accessibilityElement(children: .ignore).accessibilityLabel(Reacting.said(reaction))
        }
    }

    private var pill: some View {
        let mine = reaction.mine == true
        let half = Reacting.pop / 2 * look.motion
        return HStack(spacing: Scale.pad) {
            if mine { Text("✓").accessibilityHidden(true) }
            Text(reaction.emoji)
            Text(Reacting.counted(reaction.count)).monospacedDigit()
        }
        .ui(Scale.meta, .semibold, look).foregroundStyle(look.palette.foreground)
        .padding(.horizontal, Token.s2).frame(height: Self.height)
        .background(mine ? look.palette.edge : look.palette.background, in: look.pill)
        .overlay(look.pill.stroke(look.palette.edge, lineWidth: 1))
        .keyframeAnimator(initialValue: 1.0, trigger: rises) { content, scale in
            content.scaleEffect(scale)
        } keyframes: { _ in
            CubicKeyframe(1.12, duration: half)
            CubicKeyframe(1, duration: half)
        }
        .onChange(of: reaction.count) { old, new in
            if new > old, !reduce, !look.still, look.motion > 0 { rises += 1 }
        }
    }
}

/// The emoji picker: the quick picks (mine filled), the search field focused on open, then the groups' named buttons.
private struct EmojiPicker: View {
    @Environment(\.look) private var look
    @Environment(\.dismiss) private var dismiss
    @FocusState private var focused: Bool
    @State private var query = ""
    fileprivate let mine: Set<String>
    fileprivate let pick: (String) -> Void

    fileprivate var body: some View {
        let found = Emoji.found(query)
        VStack(alignment: .leading, spacing: Token.s2) {
            HStack {
                Text("Add reaction").ui(Scale.title, .semibold, look).foregroundStyle(look.palette.foreground)
                Spacer()
                Button { dismiss() } label: {
                    Text("×").ui(Scale.title, .regular, look).foregroundStyle(look.palette.mute)
                        .frame(minWidth: 44, minHeight: 44).contentShape(.rect)
                }
                .buttonStyle(.plain).accessibilityLabel("Close")
            }
            HStack(spacing: Scale.pad) {
                ForEach(Emoji.quick, id: \.self) { emoji in
                    key(emoji).background(mine.contains(emoji) ? look.palette.edge : look.palette.line, in: look.pill)
                }
            }
            .accessibilityElement(children: .contain).accessibilityLabel("Quick reactions")
            TextField("Search emoji", text: $query).textFieldStyle(.plain).focused($focused)
                .padding(.horizontal, Token.s2).frame(minHeight: 44)
                .background(look.palette.line, in: look.pill)
                .onSubmit { if let first = found.first?.emoji.first { pick(first.emoji) } }
            ScrollView {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 44), spacing: Scale.pad)], alignment: .leading) {
                    ForEach(found, id: \.name) { group in
                        Section {
                            ForEach(group.emoji, id: \.emoji) { key($0.emoji) }
                        } header: {
                            Text(group.name).ui(Scale.meta, .semibold, look).foregroundStyle(look.palette.mute)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }
                    }
                }
            }
        }
        .padding(Token.s4)
        .frame(idealWidth: Self.wide, maxWidth: Self.wide)
        .onAppear { focused = true }
    }

    private static var wide: CGFloat { 340 }

    private func key(_ emoji: String) -> some View {
        Button { pick(emoji) } label: {
            Text(emoji).ui(Scale.title * 1.5, .regular, look).frame(minWidth: 44, minHeight: 44).contentShape(.rect)
        }
        .buttonStyle(.plain).pointer().accessibilityLabel(Emoji.name(emoji))
    }
}
