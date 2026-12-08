import Blocks
import Observation
import SwiftUI

/// The answers' toasts: one shown at a time over the screen, at most `wait` waiting, each gone after its tone's time; a toast whose id is shown or waiting replaces it in place.
@MainActor @Observable
public final class Toasts {
    /// The toast on screen, its milliseconds left of `life` (0: no timeout) and whether its undo is out.
    public struct Shown: Equatable, Sendable {
        public let toast: Toast
        public let life: Int
        public internal(set) var left: Int
        public internal(set) var busy = false
        /// A pending ("working…") toast: no clock, no close, no undo, no swipe.
        public let pending: Bool
        internal let id: Int
        internal var hold: Int?
        internal var next: Toast??
    }

    /// A slow action's ticket from `pend`, settled once with its answer.
    public struct Pending: Hashable, Sendable {
        internal let id: String
    }

    private struct Delay {
        let pending: Pending
        let title: String
        var left: Int
    }

    private struct Item: Equatable {
        var toast: Toast
        var pending = false
    }

    public static let wait = 3
    public static let gap = 160
    public static let tick = 1000
    /// A pending toast shows only after this many ms, and once shown stays at least `hold` ms.
    public static let delay = 400
    public static let hold = 600
    /// A swipe down past this share of the toast's height dismisses it, as does a flick faster than `fling` points a second.
    public static let swipe = 0.4
    public static let fling = 500.0
    /// How far up a toast follows a drag that goes up, in points.
    public static let lift = 8.0

    public private(set) var shown: Shown?
    private var queue: [Item] = []
    /// The toasts waiting behind the shown one, oldest first.
    public var waiting: [Toast] { queue.map(\.toast) }
    /// The pointer, a touch, a drag or focus is on the toast: its clock stops.
    public var held = false
    private(set) var gapLeft: Int?
    private(set) var beat = 0
    private var delays: [Delay] = []
    private var made = 0
    @ObservationIgnored private let announce: @MainActor (AttributedString) -> Void

    /// `announce` reads a shown toast out; by default a VoiceOver announcement, at once for bad and polite otherwise.
    public init(announce: @escaping @MainActor (AttributedString) -> Void = { AccessibilityNotification.Announcement($0).post() }) {
        self.announce = announce
    }

    /// How long a toast lasts by its tone in milliseconds; 0 for bad, which stays until dismissed.
    public static func life(_ t: Toast) -> Int { t.tone == .bad ? 0 : t.undo != nil ? 8000 : t.tone == .warn ? 6000 : 4000 }

    /// Where a toast dragged `dy` points down is drawn: as far down, and up a third of it, at most `lift`.
    public static func follow(_ dy: Double) -> Double { dy >= 0 ? dy : max(dy / 3, -lift) }

    /// Shows `toast`, or queues it behind the one shown; one with the id of the shown or a waiting toast replaces it in place; `first` (an undo's answer) replaces the one shown at once.
    public func say(_ toast: Toast, first: Bool = false) {
        add(Item(toast: titled(toast)), first: first)
    }

    /// A slow action starts: a pending toast titled `title` shows if `settle` has not come `delay` ms later.
    public func pend(_ title: String = "Working…") -> Pending {
        made += 1
        let p = Pending(id: "\u{0}\(made)")
        delays.append(Delay(pending: p, title: title, left: Self.delay))
        return p
    }

    /// The action of `pending` answered: `toast` (none: the pending toast just goes) shows, morphing the pending toast into it once it has stood `hold` ms.
    public func settle(_ pending: Pending, with toast: Toast?) {
        let item = toast.map { Item(toast: titled($0)) }
        if let at = delays.firstIndex(where: { $0.pending == pending }) {
            delays.remove(at: at)
        } else if put(pending.id, item) {
            return
        }
        if let item { add(item) }
    }

    /// Closes the shown toast, unless it is pending; the next waiting one shows `gap` ms later.
    public func dismiss() {
        if shown?.pending == false { drop() }
    }

    private func drop() {
        guard shown != nil else { return }
        shown = nil
        held = false
        if !queue.isEmpty { gapLeft = Self.gap }
    }

    /// A drag of `dy` points down on a toast `height` tall ends at `speed` points a second: past `swipe` of its height or faster than `fling` dismisses it; a pending toast stays.
    @discardableResult public func swiped(by dy: Double, of height: Double, speed: Double) -> Bool {
        guard let s = shown, !s.pending, dy > height * Self.swipe || speed > Self.fling else { return false }
        dismiss()
        return true
    }

    /// `ms` milliseconds pass: a pending toast's hold runs down, pending toasts come due, then the gap, else the shown toast's clock unless it is held.
    public func pass(_ ms: Int) {
        beat += 1
        if let hold = shown?.hold {
            if hold > ms {
                shown?.hold = hold - ms
            } else {
                shown?.hold = nil
                if let next = shown?.next { change(next) }
            }
        }
        let due = delays.filter { $0.left <= ms }
        delays = delays.filter { $0.left > ms }.map { Delay(pending: $0.pending, title: $0.title, left: $0.left - ms) }
        for d in due { add(Item(toast: Toast(id: d.pending.id, title: d.title, tone: .working), pending: true)) }
        if let gap = gapLeft {
            gapLeft = gap > ms ? gap - ms : nil
            if gapLeft == nil, !queue.isEmpty { show(queue.removeFirst()) }
        } else if var s = shown, s.life > 0, !held {
            s.left -= ms
            if s.left > 0 { shown = s } else { dismiss() }
        }
    }

    /// Sends the shown toast's undo through `send`; closes the toast when it went, else keeps it to try again.
    public func undo(_ send: @MainActor (BlockAction) async -> Bool) async {
        guard let s = shown, !s.busy, let undo = s.toast.undo else { return }
        shown?.busy = true
        let sent = await send(BlockAction(action: undo.action, values: undo.values ?? [:]))
        guard shown?.id == s.id else { return }
        if sent { dismiss() } else { shown?.busy = false }
    }

    internal var wake: Int? {
        let clock = shown.flatMap { $0.life > 0 && !held ? min(Self.tick, $0.left) : nil }
        return ([gapLeft ?? clock, shown?.hold].compactMap { $0 } + delays.map(\.left)).min()
    }

    private func titled(_ toast: Toast) -> Toast {
        toast.title.isEmpty ? Toast(fallback: toast.fallback, id: toast.id, title: "Done", tone: toast.tone, undo: toast.undo) : toast
    }

    private func add(_ item: Item, first: Bool = false) {
        if first || (shown == nil && gapLeft == nil) {
            gapLeft = nil
            return show(item)
        }
        if put(item.toast.id, item) { return }
        queue.append(item)
        if queue.count > Self.wait { queue.remove(at: queue.firstIndex { $0.toast.tone != .bad } ?? 0) }
    }

    private func put(_ id: String?, _ item: Item?) -> Bool {
        guard let id else { return false }
        if shown?.toast.id == id {
            if shown?.hold != nil { shown?.next = .some(item?.toast) } else { change(item?.toast) }
            return true
        }
        guard let at = queue.firstIndex(where: { $0.toast.id == id }) else { return false }
        if let item { queue[at] = item } else { queue.remove(at: at) }
        return true
    }

    private func change(_ toast: Toast?) {
        guard let toast, let s = shown else { return drop() }
        let life = Self.life(toast)
        shown = Shown(toast: toast, life: life, left: life, pending: false, id: s.id)
        read(toast)
    }

    private func show(_ item: Item) {
        made += 1
        held = false
        let life = item.pending ? 0 : Self.life(item.toast)
        shown = Shown(toast: item.toast, life: life, left: life, pending: item.pending, id: made, hold: item.pending ? Self.hold : nil)
        read(item.toast)
    }

    private func read(_ toast: Toast) {
        var said = AttributedString(toast.title)
        said.accessibilitySpeechAnnouncementPriority = toast.tone == .bad ? .high : .default
        announce(said)
    }
}

extension View {
    /// Shows `toasts` at the bottom over this view; `undo` sends a toast's undo and says whether it went.
    public func toasts(_ toasts: Toasts, undo: (@MainActor (BlockAction) async -> Bool)? = nil) -> some View {
        overlay(alignment: .bottom) { ToastStack(toasts: toasts, undo: undo) }
    }
}

internal struct ToastStack: View {
    @Environment(\.look) private var look
    @Environment(\.accessibilityReduceMotion) private var reduce
    @FocusState private var focus: Bool
    @AccessibilityFocusState private var heard: Bool
    @State private var hover = false
    @State private var touch = false
    @State private var drag = 0.0
    @State private var height = 1.0
    @State private var pending: Source?
    internal let toasts: Toasts
    internal let undo: (@MainActor (BlockAction) async -> Bool)?

    internal var body: some View {
        let tiles = look.tiles ?? .default
        let still = reduce || look.motion == 0
        ZStack {
            if let shown = toasts.shown {
                card(shown).id(shown.id)
                    .transition(still ? .opacity : .opacity.combined(with: .offset(y: tiles.rise)))
            }
        }
        .frame(maxWidth: Scale.toast)
        .padding(.horizontal, Scale.pad * 2).padding(.bottom, BlocksView.inset)
        .animation(look.motion == 0 ? nil : eased(look.easing, tiles.enter * look.motion), value: toasts.shown?.id)
        .animation(still ? nil : eased(look.easing, tiles.enter * look.motion), value: toasts.shown?.toast)
        .task(id: Wake(ms: toasts.wake, beat: toasts.beat)) {
            guard let ms = toasts.wake, (try? await Task.sleep(for: .milliseconds(ms))) != nil else { return }
            toasts.pass(ms)
        }
        .onChange(of: hover || touch || focus || heard || drag != 0) { toasts.held = $1 }
        .modifier(Confirming(pending: $pending) { _ in send() })
    }

    private func card(_ shown: Toasts.Shown) -> some View {
        let palette = look.palette
        let t = shown.toast
        let held = hover || touch || focus || heard
        let ease = reduce || look.motion == 0 ? nil : eased(look.easing, (look.tiles ?? .default).enter * look.motion)
        return ToastBlock(block: t, floating: true) {
            let n = toasts.waiting.count
            if n > 0 {
                Text("+\(n)").ui(Scale.meta, .regular, look).monospacedDigit().foregroundStyle(palette.mute)
                    .accessibilityLabel("\(n) more")
            }
            if let u = t.undo, undo != nil, !shown.pending {
                let label = u.label.map { $0.isEmpty ? "undo" : $0 } ?? "undo"
                Button {
                    let source = Source(action: u.action, values: u.values, confirm: Confirmation(u.confirm, label: label))
                    if source.confirm == nil { send() } else { pending = source }
                } label: {
                    Text(shown.busy ? "\(label)…" : label).lineLimit(1).truncationMode(.tail)
                        .foregroundStyle(shown.busy ? palette.mute : palette.link)
                }
                .disabled(shown.busy)
                .focused($focus)
                .modifier(Hit())
            }
            if !shown.pending {
                Button { toasts.dismiss() } label: { Text("×").foregroundStyle(palette.mute) }
                    .accessibilityLabel("dismiss").focused($focus).modifier(Hit())
            }
        }
        .ui(Scale.cell, .regular, look)
        .overlay(alignment: .bottom) {
            if shown.life > 0 {
                ZStack(alignment: .leading) {
                    Rectangle().fill(palette.line)
                    Rectangle().fill(held ? palette.mute : palette.lead)
                        .scaleEffect(x: Double(shown.left) / Double(shown.life), anchor: .leading)
                        .animation(reduce ? nil : .linear(duration: Double(Toasts.tick) / 1000), value: shown.left)
                }
                .frame(height: Scale.mark - 1).padding(.leading, Scale.mark).accessibilityHidden(true)
            }
        }
        .accessibilityFocused($heard)
        .accessibilityAction(.escape) { toasts.dismiss() }
        #if !os(watchOS)
            .onHover { hover = $0 }
            .onKeyPress(.escape) {
                toasts.dismiss()
                return .handled
            }
        #endif
        .onGeometryChange(for: Double.self) { $0.size.height } action: { height = max(1, $0) }
        .offset(y: Toasts.follow(drag))
        .opacity(1 - max(0, drag) / height / 2)
        .onLongPressGesture(minimumDuration: .infinity) {} onPressingChanged: { touch = $0 }
        .simultaneousGesture(
            DragGesture()
                .onChanged { if !shown.pending { drag = $0.translation.height } }
                .onEnded {
                    if toasts.swiped(by: $0.translation.height, of: height, speed: $0.velocity.height) { drag = 0 } else { withAnimation(ease) { drag = 0 } }
                },
            isEnabled: !shown.pending)
    }


    private func send() {
        guard let undo else { return }
        Task { await toasts.undo(undo) }
    }
}

private struct Wake: Equatable {
    let ms: Int?
    let beat: Int
}

internal struct Hit: ViewModifier {
    internal func body(content: Content) -> some View {
        content.buttonStyle(.plain).frame(minWidth: 44, minHeight: 44).contentShape(Rectangle())
    }
}
