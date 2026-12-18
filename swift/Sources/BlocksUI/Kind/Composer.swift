import Blocks
import SwiftUI
#if !os(watchOS)
    import PhotosUI
    import UniformTypeIdentifiers
#endif

/// A composer's send in flight: its nonce, kept for a retry until the send lands or the draft changes.
internal struct Outbox {
    private var nonce: String?

    internal mutating func values(
        _ text: String, picks: [String: JSONValue], files: [JSONValue] = [], q: UInt64?
    ) -> [String: JSONValue] {
        let nonce = nonce ?? UUID().uuidString
        self.nonce = nonce
        var values = picks.merging(["text": .string(text), "files": .array(files), "nonce": .string(nonce)]) { $1 }
        if let q { values["q"] = .number(Double(q)) }
        return values
    }

    @MainActor
    internal mutating func send(
        block: Composer, draft: String, picks: [String: JSONValue], files: ComposerFiles,
        editing: Queued?, steer: String? = nil
    ) -> BlockAction? {
        let done = files.done
        guard !draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || !done.isEmpty, !files.uploading else {
            return nil
        }
        let queue = steer == nil && (block.working != nil || editing != nil) ? block.acts?["queue"] : nil
        let action = steer ?? queue ?? block.action
        let values = values(draft, picks: picks, files: done, q: queue == nil ? nil : editing?.q)
        return BlockAction(action: action, values: (block.values ?? [:]).merging(values) { $1 })
    }

    internal mutating func settle(_ ok: Bool) { if ok { nonce = nil } }

    internal mutating func edited() { nonce = nil }
}

/// The pill's last button: call while the field is empty and the composer has `acts.call`, else send.
internal struct PillGo: Equatable {
    internal let said: String
    internal let action: String
    internal let calls: Bool

    internal init(_ block: Composer, draft: String, files: Int = 0) {
        let empty = draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && files == 0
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
    @Environment(\.onFile) private var onFile
    @Environment(\.fileRows) private var given
    @Environment(\.screenId) private var screen
    @Environment(\.screenID) private var screenID
    @Environment(\.onSendFollow) private var onSendFollow
    @Environment(\.accessibilityReduceMotion) private var reduce
    @Environment(\.blocksConversation) private var profile
    @State private var draft: String
    @State private var picks: [String: JSONValue] = [:]
    @State private var editing: Queued?
    @State private var outbox = Outbox()
    @State private var files = ComposerFiles()
    @State private var open = false
    #if !os(watchOS)
        @State private var pickingFiles = false
        @State private var pickingPhotos = false
        @State private var photos: [PhotosPickerItem] = []
    #endif
    internal let block: Composer

    internal init(block: Composer) {
        self.block = block
        _draft = State(initialValue: block.look == .pill ? block.values?["text"]?.string ?? "" : "")
    }

    private var working: Working? { block.working }
    private var activeRows: [FileRow] { given?[block.id ?? "files"] ?? given?["files"] ?? files.rows }
    private var attachOff: Bool { onFile == nil || files.rows.count >= ComposerFiles.limit }
    private var hasAddMenu: Bool { block.add?.menu?.isEmpty == false }

    private var voiceMotion: Animation? {
        guard !reduce, !look.still, look.motion > 0 else { return nil }
        return eased(look.easing, (look.tiles ?? .default).enter * look.motion)
    }

    internal var caret: Color? { block.caret.flatMap(look.palette.series) ?? profile?.tint }

    internal var body: some View {
        Group {
            if block.look == .pill {
                VStack(alignment: .leading, spacing: Scale.pad * 2) {
                    above
                    if profile?.personal != true || !hasAddMenu { chips }
                    suggestions
                    if let on = block.dictating {
                        DictatingBar(on: on, typed: draft) { post($0, $1) }
                    } else {
                        pill
                            .opacity(profile?.voice == nil ? 1 : 0)
                            .allowsHitTesting(profile?.voice?.locked != true)
                            .accessibilityHidden(profile?.voice != nil)
                            .overlay {
                                if let bar = profile?.voice {
                                    RecordingBar(bar: bar, post: record)
                                        .transition(voiceMotion == nil ? .identity : .opacity.combined(with: .scale(scale: 0.96, anchor: .trailing)))
                                }
                            }
                            .animation(voiceMotion, value: profile?.voice != nil)
                    }
                }
            } else {
                box
            }
        }
        .onChange(of: draft) { outbox.edited() }
        .onReceive(NotificationCenter.default.publisher(for: .blocksFill)) { note in
            if note.object as? String == screen, let text = note.userInfo?["text"] as? String { draft = text }
        }
        #if !os(watchOS)
            .fileImporter(isPresented: $pickingFiles, allowedContentTypes: [.item], allowsMultipleSelection: true) { result in
                if let urls = try? result.get(), !urls.isEmpty {
                    files.add(urls, screen: screen ?? screenID, block: block.id, onFile: onFile)
                    outbox.edited()
                }
            }
            .photosPicker(
                isPresented: $pickingPhotos, selection: $photos,
                maxSelectionCount: max(1, ComposerFiles.limit - files.rows.count))
            .onChange(of: photos) { _, picked in takePhotos(picked) }
        #endif
    }

    @ViewBuilder private var above: some View {
        if let working {
            if profile?.personal == true {
                WorkingLine(working: working, stop: name("stop")) { post($0, [:]) }
            } else { strip(working) }
        }
        ForEach(Array((block.queued ?? []).enumerated()), id: \.offset) { _, item in queued(item) }
        if !activeRows.isEmpty { attached(activeRows) }
    }

    private var box: some View {
        VStack(alignment: .leading, spacing: 8) {
            above
            HStack(alignment: .bottom, spacing: 8) {
                attachButton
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
    }

    private var pill: some View {
        let go = PillGo(block, draft: draft, files: activeRows.count)
        let tiles = look.tiles ?? .default
        let motion = PillMotion(still: reduce || look.still || look.motion == 0)
        let ease = motion.still ? nil : eased(look.easing, tiles.enter * look.motion)
        return HStack(spacing: Scale.pad) {
            if hasAddMenu {
                Button { withAnimation(ease ?? .linear(duration: 0)) { open.toggle() } } label: {
                    round("+").rotationEffect(.degrees(open ? motion.turn : 0))
                }
                .buttonStyle(.plain).accessibilityLabel(open ? "Close" : "More")
            } else {
                attachButton
            }
            SwiftUI.TextField(block.placeholder ?? "", text: $draft, axis: .vertical).lineLimit(1...6)
                .ui(Scale.title, .regular, look).textFieldStyle(.plain).tint(caret).accessibilityLabel("message")
            if let mic = name("mic"), name("voice") != nil, profile != nil {
                HoldMic(recording: profile?.voice?.locked == false, dictate: { post(mic, [:]) }, voice: record) { round("mic") }
            } else if let mic = name("mic") {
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

    private var attachChoices: [MenuChoice] {
        #if !os(watchOS)
            [
                MenuChoice("Photo", symbol: "photo", off: attachOff) { pickingPhotos = true },
                MenuChoice("File", symbol: "doc", off: attachOff) { pickingFiles = true },
            ]
        #else
            []
        #endif
    }

    private var attachButton: some View {
        MenuButton(name: "attach", said: "Attach", choices: attachChoices) {
            round("+", off: attachOff)
        }
        .disabled(attachOff)
    }

    private func attached(_ rows: [FileRow]) -> some View {
        let strip = HStack(spacing: Token.s2) {
            ForEach(rows, id: \.key) { row in attachmentChip(row) }
        }
        return ViewThatFits(in: .horizontal) {
            strip
            ScrollView(.horizontal, showsIndicators: false) { strip }
                .modifier(ScrollEdgeFade(axis: .horizontal))
        }
    }

    private func attachmentChip(_ row: FileRow) -> some View {
        HStack(spacing: Scale.gap) {
            if let thumb = files.thumbs[row.key] {
                Image(decorative: thumb, scale: 1).resizable().aspectRatio(contentMode: .fill)
                    .frame(width: Scale.figure, height: Scale.figure)
                    .clipShape(RoundedRectangle(cornerRadius: look.radius(Scale.gap)))
                    .accessibilityElement(children: .ignore).accessibilityLabel(row.name)
            } else if case .done(let ref) = row.state, let src = ref.src, !src.isEmpty {
                Picture(src: src, alt: row.name)
                    .frame(width: Scale.figure, height: Scale.figure)
                    .clipShape(RoundedRectangle(cornerRadius: look.radius(Scale.gap)))
                    .accessibilityElement(children: .ignore).accessibilityLabel(row.name)
            } else {
                Text(row.name).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.foreground)
                    .lineLimit(1).truncationMode(.middle)
            }
            if case .uploading(let part) = row.state {
                Text(fieldWord("uploading", ["p": "\(Int((part * 100).rounded()))"]))
                    .ui(Scale.count, .regular, look).foregroundStyle(look.palette.mute)
            } else if row.state == .failed {
                Button(fieldWord("retry")) {
                    files.retry(row, screen: screen ?? screenID, block: block.id, onFile: onFile)
                }
                .buttonStyle(.plain).ui(Scale.count, .semibold, look).foregroundStyle(look.palette.red)
                .accessibilityLabel("\(fieldWord("retry")) \(row.name)")
            }
            Button("×") {
                files.remove(row)
                outbox.edited()
            }
            .buttonStyle(.plain).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute)
            .frame(minWidth: Scale.icon, minHeight: Scale.icon).contentShape(.rect)
            .accessibilityLabel("remove \(row.name)")
        }
        .padding(.horizontal, Scale.gap).padding(.vertical, Scale.pad)
        .background(look.palette.card)
        .clipShape(RoundedRectangle(cornerRadius: look.radius(Scale.gap)))
        .overlay(
            RoundedRectangle(cornerRadius: look.radius(Scale.gap))
                .strokeBorder(row.state == .failed ? look.palette.red : look.palette.edge, lineWidth: 1))
    }

    #if !os(watchOS)
        private func takePhotos(_ picked: [PhotosPickerItem]) {
            guard !picked.isEmpty else { return }
            photos = []
            let (screen, blockId, handle) = (self.screen ?? self.screenID, block.id, onFile)
            Task { @MainActor in
                var staged: [URL] = []
                for item in picked {
                    if let url = await ComposerFiles.stage(item) { staged.append(url) }
                }
                if !staged.isEmpty {
                    files.add(staged, screen: screen, block: blockId, onFile: handle, staged: true)
                    outbox.edited()
                }
            }
        }
    #endif

    private func round(_ word: String, off: Bool = false) -> some View {
        let icons = ["+": "plus", "mic": "mic", "send": "arrow.up", "call": "waveform"]
        return Group {
            if profile != nil, let icon = icons[word] {
                if word == "call" || word == "send" {
                    Image(systemName: icon).font(.body.bold())
                        .frame(width: Scale.avatar + Token.s2, height: Scale.avatar + Token.s2)
                        .foregroundStyle(look.palette.foreground)
                        .background((profile?.tint ?? look.palette.lead).opacity(Token.wash), in: Circle())
                } else { Image(systemName: icon).font(.body) }
            } else {
                Text(word).ui(Scale.meta, .regular, look)
            }
        }.foregroundStyle(off ? look.palette.mute : look.palette.foreground)
            .frame(minWidth: 44, minHeight: 44).contentShape(.rect)
    }

    private func menu(_ items: [Act]) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            if profile?.personal == true { chips }
            ForEach(Array(items.enumerated()), id: \.offset) { _, item in
                if let children = item.menu, !children.isEmpty {
                    Menu(item.label) {
                        ForEach(Array(children.enumerated()), id: \.offset) { _, child in
                            ActButton(source: Source(child), values: carried(child)) { Text(child.label) }.simultaneousGesture(TapGesture().onEnded { open = false })
                        }
                    }.frame(minHeight: Scale.hit)
                } else {
                    ActButton(source: Source(item), values: carried(item)) {
                        Text(item.label).ui(Scale.cell, .regular, look).foregroundStyle(look.palette.foreground)
                            .frame(maxWidth: .infinity, minHeight: Scale.hit, alignment: .leading)
                            .padding(.horizontal, Scale.gap * 2).contentShape(.rect)
                    }.buttonStyle(.plain).simultaneousGesture(TapGesture().onEnded { open = false })
                }
            }
        }
        .frame(width: Scale.fold).padding(.vertical, Scale.pad).surface(look)
        .accessibilityElement(children: .contain).accessibilityLabel("More")
    }

    private func carried(_ item: Act) -> [String: JSONValue] {
        (block.values ?? [:]).merging(item.values ?? [:]) { $1 }
    }

    private func record(_ phase: String) {
        post(name("voice"), ["phase": .string(phase)])
    }

    @ViewBuilder private var suggestions: some View {
        if profile?.commands == true, draft.hasPrefix("/"), !draft.contains(where: { $0.isWhitespace }) {
            let choices = Conversation.matches((profile?.shortcuts ?? []) + (block.add?.menu ?? []), draft: draft)
            if !choices.isEmpty {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: Scale.gap) {
                        ForEach(Array(choices.enumerated()), id: \.offset) { _, item in
                            ActButton(source: Source(item), values: carried(item)) { Text("/" + item.label).frame(minHeight: Scale.hit) }
                                .simultaneousGesture(TapGesture().onEnded { draft = "" })
                        }
                    }
                }
            }
        }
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
        guard let a = outbox.send(block: block, draft: draft, picks: picks, files: files, editing: editing, steer: steer) else {
            return
        }
        Task { @MainActor in
            var ok = true
            if let acted { ok = await acted(a) } else { act(a) }
            outbox.settle(ok)
            if ok {
                (draft, editing) = ("", nil)
                files.clear()
                onSendFollow?()
            }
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

    @ViewBuilder private func queued(_ item: Queued) -> some View {
        if profile?.personal == true {
            let values = ["q": JSONValue.number(Double(item.q))]
            HStack(spacing: Token.s2) {
                Button { (editing, draft) = (item, item.text) } label: {
                    Label(item.text, systemImage: "clock").lineLimit(2)
                }.accessibilityHint("Edit queued message")
                Spacer(minLength: 0)
                Button("Send now") { post(name("steer"), values) }
                    .foregroundStyle(look.palette.link).fixedSize()
                    .modifier(Identified(id: name("steer"), action: true))
                Button { post(name("unqueue"), values) } label: {
                    Image(systemName: "xmark").frame(width: Scale.hit, height: Scale.hit)
                }.accessibilityLabel("Remove queued message")
                    .modifier(Identified(id: name("unqueue"), action: true))
            }
            .buttonStyle(.plain).ui(Scale.meta, .regular, look)
            .padding(.leading, Token.s2 + Scale.pad)
            .background(look.palette.card, in: RoundedRectangle(cornerRadius: look.radius(Token.s4)))
        } else { queueRow(item) }
    }

    private func queueRow(_ item: Queued) -> some View {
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
                        if profile != nil {
                            Text(cur ?? key).ui(Scale.meta, .medium, look)
                            Image(systemName: "chevron.down").font(.caption2)
                        } else {
                            Text(said).ui(13, .regular, look)
                        }
                    }
                    .foregroundStyle(profile == nil ? look.palette.foreground : look.palette.mute)
                    .padding(.horizontal, profile == nil ? 10 : Token.s2).frame(height: profile == nil ? 28 : Scale.hit)
                    .overlay { if profile == nil { Rectangle().strokeBorder(look.palette.edge, lineWidth: 1) } }
                }
            }
        }
    }
}
