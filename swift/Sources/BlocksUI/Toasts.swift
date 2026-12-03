import Blocks
import Observation
import SwiftUI

/// The answers' toasts: one shown at a time over the screen, at most `wait` waiting, each gone after its tone's time.
@MainActor @Observable
public final class Toasts {
    /// The toast on screen, its milliseconds left of `life` (0: no timeout) and whether its undo is out.
    public struct Shown: Equatable, Sendable {
        public let toast: Toast
        public let life: Int
        public internal(set) var left: Int
        public internal(set) var busy = false
        internal let id: Int
    }

    public static let wait = 3
    public static let gap = 160
    public static let tick = 1000

    public private(set) var shown: Shown?
    public private(set) var waiting: [Toast] = []
    /// The pointer, a touch or focus is on the toast: its clock stops.
    public var held = false
    private(set) var gapLeft: Int?
    private var made = 0
    @ObservationIgnored private let announce: @MainActor (AttributedString) -> Void

    /// `announce` reads a shown toast out; by default a VoiceOver announcement, at once for bad and polite otherwise.
    public init(announce: @escaping @MainActor (AttributedString) -> Void = { AccessibilityNotification.Announcement($0).post() }) {
        self.announce = announce
    }

    /// How long a toast lasts by its tone in milliseconds; 0 for bad, which stays until dismissed.
    public static func life(_ t: Toast) -> Int { t.tone == .bad ? 0 : t.undo != nil ? 8000 : t.tone == .warn ? 6000 : 4000 }

    /// Shows `toast`, or queues it behind the one shown; `first` (an undo's answer) replaces the one shown at once.
    public func say(_ toast: Toast, first: Bool = false) {
        let toast = toast.title.isEmpty ? Toast(fallback: toast.fallback, id: toast.id, title: "Done", tone: toast.tone, undo: toast.undo) : toast
        if first || (shown == nil && gapLeft == nil) {
            gapLeft = nil
            return show(toast)
        }
        waiting.append(toast)
        if waiting.count > Self.wait { waiting.remove(at: waiting.firstIndex { $0.tone != .bad } ?? 0) }
    }

    /// Closes the shown toast; the next waiting one shows `gap` ms later.
    public func dismiss() {
        guard shown != nil else { return }
        shown = nil
        held = false
        if !waiting.isEmpty { gapLeft = Self.gap }
    }

    /// `ms` milliseconds pass: the gap runs down, else the shown toast's clock unless it is held.
    public func pass(_ ms: Int) {
        if let gap = gapLeft {
            gapLeft = gap > ms ? gap - ms : nil
            if gapLeft == nil, !waiting.isEmpty { show(waiting.removeFirst()) }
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

    internal var wake: Int? { gapLeft ?? shown.flatMap { $0.life > 0 && !held ? min(Self.tick, $0.left) : nil } }

    private func show(_ toast: Toast) {
        made += 1
        held = false
        let life = Self.life(toast)
        shown = Shown(toast: toast, life: life, left: life, id: made)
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
        .task(id: Wake(ms: toasts.wake, left: toasts.shown?.left)) {
            guard let ms = toasts.wake, (try? await Task.sleep(for: .milliseconds(ms))) != nil else { return }
            toasts.pass(ms)
        }
        .onChange(of: hover || touch || focus || heard) { toasts.held = $1 }
        .modifier(Confirming(pending: $pending) { _ in send() })
    }

    private func card(_ shown: Toasts.Shown) -> some View {
        let palette = look.palette
        let t = shown.toast
        let held = hover || touch || focus || heard
        return ToastBlock(block: t, floating: true) {
            let n = toasts.waiting.count
            if n > 0 {
                Text("+\(n)").ui(Scale.meta, .regular, look).monospacedDigit().foregroundStyle(palette.mute)
                    .accessibilityLabel("\(n) more")
            }
            if let u = t.undo, undo != nil {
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
            Button { toasts.dismiss() } label: { Text("×").foregroundStyle(palette.mute) }
                .accessibilityLabel("dismiss").focused($focus).modifier(Hit())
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
        .onLongPressGesture(minimumDuration: .infinity) {} onPressingChanged: { touch = $0 }
    }

    private func send() {
        guard let undo else { return }
        Task { await toasts.undo(undo) }
    }
}

private struct Wake: Equatable {
    let ms: Int?
    let left: Int?
}

private struct Hit: ViewModifier {
    func body(content: Content) -> some View {
        content.buttonStyle(.plain).frame(minWidth: 44, minHeight: 44).contentShape(Rectangle())
    }
}
