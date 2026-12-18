import Blocks
import SwiftUI

internal struct MessageBlock: View {
    @Environment(\.look) private var look
    @Environment(\.blocksConversation) private var profile
    @Environment(\.continues) private var continues
    @Environment(\.appBlocks) private var appBlocks
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var size
    #endif
    internal let block: Blocks.Message

    @Environment(\.arrived) private var arrived
    @Environment(\.screenID) private var screen
    @Environment(\.thai) private var thai
    @Environment(\.litMessage) private var lit

    @State private var picking = false
    @State private var pending: Source?
    private let fire = Fire()

    private var compact: Bool {
        #if os(iOS)
            size == .compact
        #else
            false
        #endif
    }

    internal var body: some View {
        Group {
            if let activity = block.activity, activity.shimmer == true {
                Shimmer(activity: activity)
            } else if block.role == .system {
                if let activity = block.activity { Shimmer(activity: activity) } else { Divided(block: block) }
            } else if block.look == .group {
                menued(Grouped(block: block) { bubble } chips: { reactions })
            } else if block.role == .owner {
                menued(owned)
            } else if profile?.personal == true {
                menued(personal)
            } else {
                menued(spoken)
            }
        }
        .padding(.vertical, profile?.spacious == true && !continues ? Scale.pad : 0)
        .environment(\.proseContext, .compact)
        .background(lit != nil && lit == block.id ? look.palette.edge : .clear)
        .modifier(Arrives(fresh: block.id.map(arrived.contains) ?? false, sent: profile != nil && block.role == .owner))
        .id(block.id)
    }

    @ViewBuilder private var reactions: some View {
        if block.react != nil || !(block.reactions ?? []).isEmpty { Reactions(picking: $picking, block: block) }
    }

    private var bubble: some View {
        VStack(alignment: .leading, spacing: Scale.gap) {
            MessageBlocks(messageID: block.id, blocks: block.blocks ?? [])
            files()
            if let activity = block.activity { Doing(name: block.name, activity: activity) }
        }
    }

    @ViewBuilder private func menued(_ content: some View) -> some View {
        let menu = block.menu ?? []
        let react = block.react != nil
        if menu.isEmpty, !react {
            content
        } else {
            content
                #if !os(watchOS)
                    .contextMenu {
                        if react { Button("Add reaction…") { picking = true } }
                        MenuItems(acts: menu) { item in
                            let source = Source(item)
                            if source.confirm == nil { fire(source) } else { pending = source }
                        }
                    }
                #endif
                .accessibilityActions { if react { Button("Add reaction") { picking = true } } }
                .modifier(Confirming(pending: $pending) { fire($0) })
        }
    }

    private var owned: some View {
        let blocks = block.blocks ?? []
        let attached = block.files ?? []
        let share = Capped.share(compact: compact)
        return VStack(alignment: .trailing, spacing: Scale.pad) {
            if !blocks.isEmpty || block.activity != nil {
                Capped(share: share, end: true) {
                    Bubble(mine: true, tinted: true) {
                        VStack(alignment: .leading, spacing: Scale.gap) {
                            MessageBlocks(messageID: block.id, blocks: blocks)
                            if let activity = block.activity {
                                Doing(name: block.name, activity: activity).transition(.opacity)
                            }
                        }
                    }
                }
            }
            if !attached.isEmpty {
                Capped(share: share, end: true) {
                    VStack(alignment: .trailing, spacing: Scale.pad) {
                        files(trailing: true)
                    }
                }
            }
            if let time = block.time, !time.isEmpty {
                Text(profile == nil ? time : time.date?.formatted(date: .omitted, time: .shortened) ?? time).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute).fixedSize()
            }
            reactions.fixedSize(horizontal: true, vertical: false)
        }
        .frame(maxWidth: .infinity, alignment: .trailing)
        .animation(
            look.motion == 0 ? nil : eased(look.easing, (look.tiles ?? .default).enter * look.motion),
            value: block.activity == nil)
    }

    private var personal: some View {
        VStack(alignment: .leading, spacing: Scale.pad) {
            MessageBlocks(messageID: block.id, blocks: block.blocks ?? [], personal: true, compact: compact)
            files()
            if let activity = block.activity { Doing(name: block.name, activity: activity) }
            reactions
        }.frame(maxWidth: .infinity, alignment: .leading)
    }

    private var spoken: some View {
        HStack(alignment: .top, spacing: Token.s2) {
            if continues { Color.clear.frame(width: Scale.avatar, height: 1) } else { avatar }
            VStack(alignment: .leading, spacing: Scale.gap) {
                if !continues { head }
                MessageBlocks(messageID: block.id, blocks: block.blocks ?? [])
                files()
                if let activity = block.activity {
                    Doing(name: block.name, activity: activity).transition(.opacity)
                }
                reactions
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .animation(
                look.motion == 0 ? nil : eased(look.easing, (look.tiles ?? .default).enter * look.motion),
                value: block.activity == nil)
        }
    }

    private var head: some View {
        let word = Role.all.contains(block.role) ? block.role.rawValue : Role.agent.rawValue
        return HStack(alignment: .firstTextBaseline, spacing: Scale.gap) {
            Text(block.name).ui(Scale.title, .bold, look).foregroundStyle(look.palette.foreground)
                .lineLimit(1).truncationMode(.tail)
                .accessibilityLabel(block.mood == .needsYou ? block.name + (fieldWords["asks"].map { thai ? $0.th : $0.en } ?? "") : block.name)
            Text(word).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute).fixedSize()
            if let time = block.time, !time.isEmpty {
                Text(profile == nil ? time : time.date?.formatted(date: .omitted, time: .shortened) ?? time).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute).fixedSize()
            }
        }
    }

    @ViewBuilder private var avatar: some View {
        if look.terminal, block.avatar == nil, appBlocks?.avatar == nil {
            FaceGlyph(mask: Mask.of(nil, seed: block.name), state: "idle").accessibilityHidden(true)
        } else {
            drawn
        }
    }

    private var drawn: some View {
        let palette = look.palette
        let key = "\(screen ?? ""):\(block.id ?? ""):\(block.name)"
        return ArrivingSlot(key: key, name: block.name, arriving: block.arriving == true, size: Scale.avatar) {
            face(palette)
        }
        .moved(key, block.mood, rise: (look.tiles ?? .default).rise, round: false)
        .accessibilityHidden(true)
    }

    private func face(_ palette: Palette) -> some View {
        Group {
            if let draw = appBlocks?.avatar, let json = try? JSONValue(block) {
                draw(json)
            } else if let src = block.avatar {
                Picture(src: src, alt: nil)
            } else {
                Text(block.name.first.map { String($0).uppercased() } ?? "").ui(Scale.cell, .bold, look)
                    .foregroundStyle(palette.foreground)
                    .frame(maxWidth: .infinity, maxHeight: .infinity).background(palette.line)
            }
        }
        .frame(width: Scale.avatar, height: Scale.avatar).clipShape(.rect(cornerRadius: look.radius(Scale.pad)))
        .accessibilityHidden(true)
    }

    @ViewBuilder private func files(trailing: Bool = false) -> some View {
        let files = block.files ?? []
        let images = files.filter { $0.src != nil }
        if !images.isEmpty {
            let strip = HStack(spacing: Token.s2) {
                ForEach(Array(images.enumerated()), id: \.offset) { _, file in
                    Attached(file: file) {
                        Picture(src: file.src ?? "", alt: file.name, fit: true)
                            .frame(width: Scale.strip * 2, height: Scale.strip)
                            .clipShape(.rect(cornerRadius: look.radius(Scale.gap)))
                    }
                }
            }
            ViewThatFits(in: .horizontal) {
                strip
                ScrollView(.horizontal, showsIndicators: false) { strip }
            }
        }
        ForEach(Array(files.filter { $0.src == nil }.enumerated()), id: \.offset) { _, file in
            Attached(file: file) { FileLine(name: file.name, trailing: trailing) }
        }
    }
}

internal struct Doing: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    internal let name: String
    internal let activity: Activity

    internal var still: Bool { activity.shimmer == false || reduce || look.still || look.motion == 0 }

    internal var body: some View {
        let tiles = look.tiles ?? .default
        let since = activity.since.date
        HStack(alignment: .firstTextBaseline, spacing: Scale.pad) {
            ZStack(alignment: .leading) {
                SheenText(text: activity.phrase, size: Scale.cell, still: still)
                    .help(activity.phrase).id(activity.phrase)
                    .transition(
                        reduce
                            ? .opacity
                            : .asymmetric(
                                insertion: .offset(y: tiles.rise).combined(with: .opacity),
                                removal: .offset(y: -tiles.rise).combined(with: .opacity)))
            }
            .clipped()
            Clocked(every: 1) { now in
                let seconds = Int(max(0, now.timeIntervalSince(since ?? now)))
                if seconds >= 10 {
                    Text("· \(clock(seconds))").ui(Scale.meta, .regular, look).monospacedDigit().fixedSize()
                }
            }
            .accessibilityHidden(true)
        }
        .foregroundStyle(look.palette.mute)
        .animation(look.motion == 0 ? nil : eased(look.easing, tiles.enter * look.motion), value: activity.phrase)
        .task(id: activity.phrase) {
            guard (try? await Task.sleep(for: .seconds(Scale.settled))) != nil else { return }
            var said = AttributedString("\(name): \(activity.phrase)")
            said.accessibilitySpeechAnnouncementPriority = .low
            AccessibilityNotification.Announcement(said).post()
        }
    }
}

private struct Attached<Label: View>: View {
    fileprivate let file: Attachment
    @ViewBuilder fileprivate let label: Label

    fileprivate var body: some View {
        ActButton(source: Source(tap: file.tap)) { label.contentShape(.rect) }
            .frame(minWidth: 44, minHeight: 44).accessibilityLabel(file.name).help(file.name)
            .accessibilityAddTraits(file.tap.url == nil ? .isButton : .isLink)
    }
}

private struct FileLine: View {
    @Environment(\.look) private var look
    fileprivate let name: String
    fileprivate var trailing = false

    fileprivate var body: some View {
        let dot = name.lastIndex(of: ".")
        HStack(spacing: Token.s2) {
            Text(dot.map { String(name[name.index(after: $0)...]) } ?? "").ui(Scale.meta, .bold, look)
                .foregroundStyle(look.palette.mute).fixedSize()
            Text(dot.map { String(name[..<$0]) } ?? name).ui(Scale.cell, .regular, look)
                .foregroundStyle(look.palette.foreground).lineLimit(1).truncationMode(.tail)
        }
        .padding(.horizontal, Token.s2).frame(maxWidth: trailing ? nil : .infinity, minHeight: 44, alignment: .leading)
        .overlay(Rectangle().strokeBorder(look.palette.edge, lineWidth: 1))
    }
}

/// Which messages came after the screen first drew: those past the last one already seen, so neither the first draw nor a scroll-back load moves.
internal final class Arrivals {
    private var said: [String]?
    private var screen: String?
    private(set) var fresh: Set<String> = []

    internal func saw(_ ids: [String], in screen: String? = nil) -> Set<String> {
        if screen != self.screen { (said, fresh, self.screen) = (nil, [], screen) }
        if let said {
            let known = Set(said)
            let last = ids.lastIndex(where: known.contains).map { $0 + 1 } ?? 0
            fresh.formUnion(ids[last...].filter { !known.contains($0) })
        }
        fresh.formIntersection(ids)
        said = ids
        return fresh
    }

    internal static func messages(_ v: JSONValue) -> [String] {
        switch v {
        case .object(let o):
            let own = o["type"] == .string("message") ? o["id"]?.string : nil
            return (own.map { [$0] } ?? []) + o.keys.sorted().flatMap { messages(o[$0] ?? .null) }
        case .array(let a): return a.flatMap(messages)
        default: return []
        }
    }
}

/// How a new message comes in: a fade, and a rise from below unless motion is reduced.
internal struct MessageMotion {
    internal let still: Bool
    internal let rise: CGFloat
    internal func offset(shown: Bool) -> CGFloat { shown || still ? 0 : rise }
    internal func opacity(shown: Bool) -> Double { shown ? 1 : 0 }
}

private struct Arrives: ViewModifier {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    @State private var shown = false
    let fresh: Bool
    let sent: Bool

    func body(content: Content) -> some View {
        let tiles = look.tiles ?? .default
        let motion = MessageMotion(still: reduce || look.still, rise: tiles.rise)
        let seen = shown || !fresh || look.motion == 0
        content
            .scaleEffect(sent && !seen && !reduce && !look.still ? 0.96 : 1, anchor: .bottomTrailing)
            .opacity(motion.opacity(shown: seen)).offset(y: motion.offset(shown: seen))
            .onAppear {
                guard fresh, !shown else { return }
                withAnimation(eased(look.easing, tiles.enter * look.motion)) { shown = true }
            }
    }
}

/// A screen's messages: which arrived after it first drew, for each message's `Arrives`.
internal struct MessagesArrive: ViewModifier {
    @State private var arrivals = Arrivals()
    let screen: Screen

    func body(content: Content) -> some View {
        let json = (try? JSONValue(screen)) ?? .null
        content.environment(\.arrived, arrivals.saw(Arrivals.messages(json), in: screen.id))
    }
}

/// A screen's `at`: scrolled a quarter of the view down on first draw, then lit for 2 s and faded, or turned off at once under Reduce Motion.
internal struct OpensAt: ViewModifier {
    private static let held: Double = 2
    private static let quarter: CGFloat = 0.25
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    @State private var lit = true
    let at: String?

    func body(content: Content) -> some View {
        ScrollViewReader { proxy in
            content.environment(\.litMessage, lit ? at : nil)
                .onAppear { if let at { proxy.scrollTo(at, anchor: UnitPoint(x: 0, y: Self.quarter)) } }
                .task {
                    guard at != nil else { return }
                    try? await Task.sleep(for: .seconds(Self.held))
                    let fade = reduce || look.motion == 0 ? nil : eased(look.easing, (look.tiles ?? .default).enter * look.motion)
                    withAnimation(fade) { lit = false }
                }
        }
    }
}

extension EnvironmentValues {
    @Entry internal var arrived: Set<String> = []
    @Entry internal var litMessage: String?
}

private struct MessageBlocks: View {
    @Environment(\.folds) private var folds
    let messageID: String?
    let blocks: [Block]
    var personal = false
    var compact = false

    var body: some View {
        let runs = personal ? PersonalTranscript.runs(blocks) : messageRuns(blocks)
        VStack(alignment: .leading, spacing: Scale.gap) {
            ForEach(Array(runs.enumerated()), id: \.offset) { _, run in
                let slice = Array(blocks[run.start..<run.end])
                if run.grouped {
                    let tag = slice.first?.id ?? "\(run.start)"
                    let key = "trace:\(messageID ?? ""):\(tag)"
                    let state: ToolState? = { if case .tool(let tool) = slice.first { return tool.state }; return nil }()
                    TraceRail(
                        head: personal ? PersonalTranscript.title(slice) : autoGroupSummary(slice),
                        running: state == .running,
                        failed: state == .failed,
                        open: folds.open.contains(key),
                        toggle: { folds.flip(key) },
                        blocks: slice)
                } else if personal, case .prose = slice.first {
                    Capped(share: Capped.share(compact: compact), end: false) {
                        Bubble(mine: false) { BlockStack(blocks: slice) }
                    }
                } else {
                    BlockStack(blocks: slice)
                }
            }
        }
    }
}
