import Blocks
import SwiftUI

/// A composer's send in flight: its nonce, kept for a retry until the send lands or the draft changes.
internal struct Outbox {
    private var nonce: String?

    internal mutating func values(_ text: String, picks: [String: JSONValue], q: UInt64?) -> [String: JSONValue] {
        let nonce = nonce ?? UUID().uuidString
        self.nonce = nonce
        var values = picks.merging(["text": .string(text), "nonce": .string(nonce)]) { $1 }
        if let q { values["q"] = .number(Double(q)) }
        return values
    }

    internal mutating func settle(_ ok: Bool) { if ok { nonce = nil } }

    internal mutating func edited() { nonce = nil }
}

/// The pill's last button: call while the field is empty and the composer has `acts.call`, else send.
internal struct PillGo: Equatable {
    internal let said: String
    internal let action: String
    internal let calls: Bool

    internal init(_ block: Composer, draft: String) {
        let empty = draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        let call = empty ? block.acts?["call"] : nil
        (said, action, calls) = call.map { ("Call", $0, true) } ?? ("Send", block.action, false)
    }
}

/// How the pill moves: call and send trade places by scale and fade, and + grows its menu from its own corner; still, they swap and the menu only fades.
internal struct PillMotion {
    internal let still: Bool
    internal var shrunk: CGFloat { still ? 1 : 0.6 }
    internal var seed: CGFloat { still ? 1 : 0.4 }
    internal var turn: Double { 45 }
    internal var morph: AnyTransition { still ? .identity : .scale(scale: shrunk).combined(with: .opacity) }
    internal var grow: AnyTransition { still ? .opacity : .scale(scale: seed, anchor: .bottomLeading).combined(with: .opacity) }
}

internal struct ComposerBlock: View {
    @Environment(\.look) private var look
    @Environment(\.act) private var act
    @Environment(\.acted) private var acted
    @Environment(\.accessibilityReduceMotion) private var reduce
    @State private var draft: String
    @State private var picks: [String: JSONValue] = [:]
    @State private var editing: Queued?
    @State private var outbox = Outbox()
    @State private var open = false
    internal let block: Composer

    internal init(block: Composer) {
        self.block = block
        _draft = State(initialValue: block.look == .pill ? block.values?["text"]?.string ?? "" : "")
    }

    private var working: Working? { block.working }

    internal var caret: Color? { block.caret.flatMap(look.palette.series) }

    internal var body: some View {
        if block.look == .pill {
            VStack(alignment: .leading, spacing: Scale.pad * 2) {
                above
                chips
                pill
            }
            .onChange(of: draft) { outbox.edited() }
        } else {
            box
        }
    }

    @ViewBuilder private var above: some View {
        if let working { strip(working) }
        ForEach(Array((block.queued ?? []).enumerated()), id: \.offset) { _, item in queued(item) }
    }

    private var box: some View {
        VStack(alignment: .leading, spacing: 8) {
            above
            HStack(alignment: .bottom, spacing: 8) {
                SwiftUI.TextField(block.placeholder ?? "", text: $draft, axis: .vertical).lineLimit(1...6)
                    .ui(15, .regular, look).textFieldStyle(.plain).padding(.horizontal, 12).padding(.vertical, 9).tint(caret)
                    .background(look.palette.background).accessibilityLabel("message")
                Button { send() } label: { CardButton(title: sendLabel, primary: true).fixedSize() }
                    .modifier(Identified(id: block.action, action: true))
                    .pressable(block.action)
                    #if !os(watchOS)
                        .keyboardShortcut(.return, modifiers: .command)
                        .contextMenu {
                            if let steer = name("steer"), working != nil { Button("steer now") { send(steer) } }
                        }
                    #endif
            }
            chips
        }
        .padding(12).surface(look, radius: 22)
        .onChange(of: draft) { outbox.edited() }
    }

    private var pill: some View {
        let go = PillGo(block, draft: draft)
        let tiles = look.tiles ?? .default
        let motion = PillMotion(still: reduce || look.still || look.motion == 0)
        let ease = motion.still ? nil : eased(look.easing, tiles.enter * look.motion)
        return HStack(spacing: Scale.pad) {
            Button { withAnimation(ease ?? .linear(duration: 0)) { open.toggle() } } label: {
                round("+").rotationEffect(.degrees(open ? motion.turn : 0))
            }
            .buttonStyle(.plain).accessibilityLabel(open ? "Close" : "More")
            SwiftUI.TextField(block.placeholder ?? "", text: $draft, axis: .vertical).lineLimit(1...6)
                .ui(Scale.title, .regular, look).textFieldStyle(.plain).tint(caret).accessibilityLabel("message")
            if let mic = name("mic") {
                Button { post(mic, [:]) } label: { round("mic") }.buttonStyle(.plain)
                    .accessibilityLabel("Dictate").modifier(Identified(id: mic, action: true))
            }
            Button { if go.calls { post(go.action, [:]) } else { send() } } label: {
                ZStack {
                    if go.calls { round("call").transition(motion.morph) } else { round("send").transition(motion.morph) }
                }
            }
            .buttonStyle(.plain).accessibilityLabel(go.said).modifier(Identified(id: go.action, action: true))
            #if !os(watchOS)
                .keyboardShortcut(.return, modifiers: .command)
            #endif
        }
        .animation(ease, value: go.calls)
        .padding(Scale.pad).surface(look, radius: 44, floating: true)
        .overlay(alignment: .topLeading) {
            if open, let items = block.add?.menu, !items.isEmpty {
                menu(items).alignmentGuide(.top) { $0[.bottom] + Scale.gap }.transition(motion.grow)
            }
        }
    }

    private func round(_ word: String) -> some View {
        Text(word).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.foreground)
            .frame(minWidth: 44, minHeight: 44).contentShape(.rect)
    }

    private func menu(_ items: [Act]) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(items.enumerated()), id: \.offset) { _, item in
                Button {
                    open = false
                    post(item.action, item.values ?? [:])
                } label: {
                    Text(item.label).ui(Scale.cell, .regular, look).foregroundStyle(look.palette.foreground)
                        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading).padding(.horizontal, Scale.gap * 2)
                        .contentShape(.rect)
                }
                .buttonStyle(.plain).modifier(Identified(id: item.action, action: true))
            }
        }
        .frame(width: Scale.fold).padding(.vertical, Scale.pad).surface(look)
        .accessibilityElement(children: .contain).accessibilityLabel("More")
    }

    private var sendLabel: String {
        editing != nil ? "save" : working != nil && name("queue") != nil ? "queue" : block.label ?? "send"
    }

    private func name(_ key: String) -> String? { block.acts?[key] }

    private func post(_ action: String?, _ values: [String: JSONValue]) {
        guard let action else { return }
        act(BlockAction(action: action, values: (block.values ?? [:]).merging(values) { $1 }))
    }

    private func send(_ steer: String? = nil) {
        guard !draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }
        let queue = steer == nil && (working != nil || editing != nil) ? name("queue") : nil
        let action = steer ?? queue ?? block.action
        let values = outbox.values(draft, picks: picks, q: queue == nil ? nil : editing?.q)
        let a = BlockAction(action: action, values: (block.values ?? [:]).merging(values) { $1 })
        Task { @MainActor in
            var ok = true
            if let acted { ok = await acted(a) } else { act(a) }
            outbox.settle(ok)
            if ok { (draft, editing) = ("", nil) }
        }
    }

    private func strip(_ working: Working) -> some View {
        let since = working.since.date
        return HStack(spacing: 8) {
            Circle().fill(look.palette.foreground).frame(width: 6, height: 6)
            Clocked(every: 1) { now in
                let seconds = Int(max(0, now.timeIntervalSince(since ?? now)))
                Text("working \(clock(seconds))").ui(13, .regular, look)
            }
            Spacer(minLength: 4)
            if let stop = name("stop") {
                Button("stop") { post(stop, [:]) }.buttonStyle(.plain).foregroundStyle(look.palette.red)
                    .modifier(Identified(id: stop, action: true))
            }
        }
        .foregroundStyle(look.palette.mute)
    }

    private func queued(_ item: Queued) -> some View {
        let q = JSONValue.number(Double(item.q))
        return HStack(spacing: 10) {
            Text(item.text).ui(14, .regular, look).lineLimit(2)
            Spacer(minLength: 4)
            Button("send now") { post(name("steer"), ["q": q]) }.foregroundStyle(look.palette.foreground)
                .modifier(Identified(id: name("steer"), action: true))
            Button("edit") { (editing, draft) = (item, item.text) }
            Button("remove") { post(name("unqueue"), ["q": q]) }.foregroundStyle(look.palette.red)
                .modifier(Identified(id: name("unqueue"), action: true))
        }
        .buttonStyle(.plain).ui(13, .regular, look).foregroundStyle(look.palette.mute)
    }

    private var chips: some View {
        HStack(spacing: 8) {
            ForEach(Array((block.chips ?? []).enumerated()), id: \.offset) { _, chip in
                let key = chip.name
                let cur = picks[key]?.string ?? chip.cur
                let said = cur.map { "\(key) \($0)" } ?? key
                MenuButton(
                    name: key, said: said, options: chip.all, checked: cur, sends: name("model"), values: block.values ?? [:]
                ) { picks[key] = .string($0) } label: {
                    HStack(spacing: Scale.pad) {
                        if let icon = chip.icon { Text(icon).ui(Token.fs, .regular, look).accessibilityHidden(true) }
                        Text(said).ui(13, .regular, look)
                    }
                    .foregroundStyle(look.palette.foreground).padding(.horizontal, 10).frame(height: 28)
                    .overlay(Rectangle().strokeBorder(look.palette.edge, lineWidth: 1))
                }
            }
        }
    }
}
