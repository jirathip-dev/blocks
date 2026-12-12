#if !os(watchOS)
    import Blocks
    import CoreText
    import ImageIO
    import SwiftUI
    import UniformTypeIdentifiers

    extension SignatureField: FieldKind {
        internal var start: JSONValue? { .array(held.ids.map(JSONValue.string)) }
        internal var edit: FieldEdit { .sign(self) }

        internal var held: [FileRow] {
            file.map { [FileRow(key: $0.id, name: $0.name ?? $0.id, size: 0, mime: "image/png", state: .done($0))] } ?? []
        }
    }

    internal enum Ink {
        static let line: CGFloat = 2.5
        static let margin: CGFloat = 16
        static let most = (wide: CGFloat(1200), tall: CGFloat(400))
        static let shown = (wide: CGFloat(240), tall: CGFloat(80))
        static let dash: [CGFloat] = [6, 5]
        static let letter: CGFloat = 64
        static let face = "SnellRoundhand"

        static func path(_ strokes: [[CGPoint]]) -> Path {
            var p = Path()
            for s in strokes {
                guard let first = s.first else { continue }
                p.move(to: first)
                if s.count == 1 { p.addLine(to: first) }
                for (a, b) in zip(s.dropFirst(), s.dropFirst(2) + [s.last ?? first]) {
                    p.addQuadCurve(to: CGPoint(x: (a.x + b.x) / 2, y: (a.y + b.y) / 2), control: a)
                }
            }
            return p
        }

        static func png(_ strokes: [[CGPoint]], to url: URL) -> Bool {
            let all = strokes.flatMap(\.self)
            guard let x0 = all.map(\.x).min(), let x1 = all.map(\.x).max(), let y0 = all.map(\.y).min(), let y1 = all.map(\.y).max() else { return false }
            let pad = margin + line, w = x1 - x0 + pad * 2, h = y1 - y0 + pad * 2
            return write(w, h, flip: true, to: url) { cx in
                cx.translateBy(x: pad - x0, y: pad - y0)
                cx.setLineWidth(line)
                cx.setLineCap(.round)
                cx.setLineJoin(.round)
                cx.addPath(path(strokes).cgPath)
                cx.strokePath()
            }
        }

        static func lettered(_ name: String, to url: URL) -> Bool {
            guard !name.isEmpty else { return false }
            let font = CTFontCreateWithName(face as CFString, letter, nil)
            let text = CTLineCreateWithAttributedString(NSAttributedString(string: name, attributes: [NSAttributedString.Key(kCTFontAttributeName as String): font]))
            var up: CGFloat = 0, down: CGFloat = 0
            let wide = CGFloat(CTLineGetTypographicBounds(text, &up, &down, nil))
            return write(wide + margin * 2, up + down + margin * 2, flip: false, to: url) { cx in
                cx.textPosition = CGPoint(x: margin, y: margin + down)
                CTLineDraw(text, cx)
            }
        }

        private static func write(_ w: CGFloat, _ h: CGFloat, flip: Bool, to url: URL, draw: (CGContext) -> Void) -> Bool {
            let k = min(2, most.wide / w, most.tall / h)
            guard
                let cx = CGContext(
                    data: nil, width: Int((w * k).rounded()), height: Int((h * k).rounded()), bitsPerComponent: 8, bytesPerRow: 0,
                    space: CGColorSpace(name: CGColorSpace.sRGB) ?? CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            else { return false }
            cx.translateBy(x: 0, y: flip ? h * k : 0)
            cx.scaleBy(x: k, y: flip ? -k : k)
            draw(cx)
            guard let image = cx.makeImage(), let out = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else { return false }
            CGImageDestinationAddImage(out, image, nil)
            return CGImageDestinationFinalize(out)
        }
    }

    /// A pad at 3:1 (or filling its place) with a baseline, a "×" and the hint; a drag draws in the text colour and `drawn` follows each stroke's end.
    internal struct SignPad: View {
        @Environment(\.look) private var look
        @Binding internal var strokes: [[CGPoint]]
        internal var off = false
        internal var fill = false
        internal var drawn: () -> Void = {}
        @State private var live: [CGPoint]?

        internal var body: some View {
            let palette = look.palette
            let pad = Canvas { cx, size in
                var base = Path()
                base.move(to: CGPoint(x: size.width / 14, y: size.height * 3 / 4))
                base.addLine(to: CGPoint(x: size.width * 13 / 14, y: size.height * 3 / 4))
                cx.stroke(base, with: .color(palette.mute.opacity(0.55)), lineWidth: 1)
                cx.stroke(Ink.path(strokes + (live.map { [$0] } ?? [])), with: .color(palette.foreground), style: StrokeStyle(lineWidth: Ink.line, lineCap: .round, lineJoin: .round))
            }
            .overlay {
                GeometryReader { g in
                    Text("×").ui(Scale.title, .regular, look).foregroundStyle(palette.mute)
                        .position(x: g.size.width / 14 + Scale.gap, y: g.size.height * 3 / 4 - Scale.title)
                    if strokes.isEmpty && live == nil {
                        Text(fieldWord(off ? "signOff" : "signHere")).ui(Scale.title, .regular, look).foregroundStyle(palette.mute)
                            .position(x: g.size.width / 2, y: g.size.height / 2)
                    }
                }
                .accessibilityHidden(true)
            }
            .overlay(RoundedRectangle(cornerRadius: look.radius(10)).strokeBorder(palette.edge, style: StrokeStyle(lineWidth: 1, dash: Ink.dash)))
            .contentShape(Rectangle())
            .opacity(off ? 0.6 : 1)
            .modifier(
                Inked(on: !off) { live = $0 } drawn: {
                    strokes.append($0)
                    live = nil
                    drawn()
                })
            .accessibilityElement().accessibilityAddTraits(.isImage)
            .accessibilityLabel("\(fieldWord("signPad")): \(fieldWord(strokes.isEmpty ? "signEmpty" : "signed"))")
            if fill { pad } else { pad.aspectRatio(3, contentMode: .fit).fixedSize(horizontal: false, vertical: true) }
        }
    }

    internal struct SignatureRow: View {
        @Environment(\.look) private var look
        @Environment(\.onFile) private var onFile
        @Environment(\.uploads) private var uploads
        @Environment(\.formId) private var form
        @Environment(\.screenId) private var screen
        @Environment(\.edit) private var edit
        #if os(iOS)
            @Environment(\.horizontalSizeClass) private var size
        #endif
        @State private var strokes: [[CGPoint]] = []
        @State private var editing = false
        @State private var full = false
        @State private var kept: [FileRow]?
        @State private var task: Task<Void, Never>?
        @State private var made: URL?
        @State private var typing = false
        @State private var typed = ""
        @State private var alt: String?
        @FocusState private var naming: Bool
        internal let field: SignatureField

        private var rows: [FileRow] { uploads.wrappedValue[field.name] ?? field.held }
        private var label: String { field.label ?? field.name }
        private var off: Bool { onFile == nil }

        private var inPlace: Bool {
            #if os(iOS)
                size != .compact
            #else
                true
            #endif
        }

        private var name: String {
            let words = label.lowercased().split { !$0.isLetter && !$0.isNumber }
            return (words.isEmpty ? "signature" : words.joined(separator: "-")) + ".png"
        }

        internal var body: some View {
            let palette = look.palette
            VStack(alignment: .leading, spacing: Scale.gap) {
                FieldBadgeRow(badge: field.badge) {
                    Text(label).ui(Scale.cell, .regular, look).foregroundStyle(palette.mute)
                }
                if let error = field.error { Text(error).ui(Scale.count, .regular, look).foregroundStyle(palette.red) }
                if let was = field.was { Text("\(fieldWord("was")) \(was)").ui(Scale.count, .regular, look).foregroundStyle(palette.lead) }
                if let doc = field.doc { Text(doc).ui(Scale.count, .regular, look).foregroundStyle(palette.mute) }
                if field.enabled == .lit(.bool(false)) {
                    if let r = rows.first { shown(r) }
                } else if let r = rows.first, !editing {
                    shown(r)
                    HStack(spacing: Scale.gap) {
                        Text(status(r)).ui(Scale.count, .regular, look).foregroundStyle(r.state == .failed ? palette.red : palette.mute)
                        if r.state == .failed { button("retry") { send() } }
                        button("signChange") { change() }.disabled(off)
                    }
                } else {
                    if typing {
                        TextField(fieldWord("signName"), text: $typed)
                            .font(.custom(Ink.face, size: Ink.letter / 2))
                            .focused($naming)
                            .onSubmit { letter() }
                            .onChange(of: naming) { if !naming { letter() } }
                            .accessibilityLabel("\(fieldWord("signName")): \(label)")
                    } else {
                        SignPad(strokes: $strokes, off: off) { take(inPlace: true) }
                            .allowsHitTesting(inPlace)
                            .overlay { if !inPlace && !off { Color.clear.contentShape(Rectangle()).onTapGesture { full = true } } }
                            .overlay(RoundedRectangle(cornerRadius: look.radius(10)).strokeBorder(field.error == nil ? Color.clear : palette.red, lineWidth: 1))
                    }
                    HStack(spacing: Scale.gap) {
                        button("signClear") { clear() }.disabled(off || (typing ? typed.isEmpty : strokes.isEmpty))
                        if field.typed != false && !off {
                            button(typing ? "signDraw" : "signType") {
                                typing.toggle()
                                naming = typing
                            }
                        }
                        if kept != nil { button("cancel") { (strokes, editing, kept) = ([], false, nil) } }
                        if let r = rows.first, !settled(r) {
                            Text(status(r)).ui(Scale.count, .regular, look).foregroundStyle(r.state == .failed ? palette.red : palette.mute)
                        }
                    }
                }
            }
            .ui(Scale.meta, .semibold, look)
            .accessibilityElement(children: .contain).accessibilityLabel(label)
            #if os(iOS)
                .fullScreenCover(isPresented: $full) {
                    FullPad(label: label) { done in
                        strokes = done
                        take(inPlace: false)
                    }
                }
            #endif
        }

        @ViewBuilder private func shown(_ r: FileRow) -> some View {
            let src: URL? = if case .done(let ref) = r.state, let s = ref.src { URL(string: s) } else { nil }
            AsyncImage(url: made ?? src) { $0.renderingMode(.template).resizable().scaledToFit().foregroundStyle(look.palette.foreground) } placeholder: { Text(r.name).ui(Scale.count, .regular, look) }
                .frame(maxWidth: Ink.shown.wide, maxHeight: Ink.shown.tall, alignment: .leading)
                .accessibilityLabel(alt ?? label)
        }

        private func settled(_ r: FileRow) -> Bool { if case .done = r.state { true } else { false } }

        private func status(_ r: FileRow) -> String {
            switch r.state {
            case .uploading(let part): fieldWord("uploading", ["p": "\(Int((part * 100).rounded()))"])
            case .failed: fieldWord("failed")
            default: r.size > 0 ? "\(r.name) · \(max(1, r.size / 1024)) KB" : r.name
            }
        }

        private func button(_ word: String, _ tap: @escaping () -> Void) -> some View {
            Button(fieldWord(word), action: tap).accessibilityLabel("\(fieldWord(word)): \(label)").frame(minHeight: 44)
        }

        private func set(_ next: [FileRow]) {
            uploads.wrappedValue[field.name] = next
            edit([field.name: Behaviour.lit(.null, .array(next.ids.map(JSONValue.string)))])
        }

        private func change() {
            if inPlace || typing { (kept, editing, strokes) = (rows, true, []) } else { full = true }
        }

        private func clear() {
            task?.cancel()
            (strokes, typed) = ([], "")
            set(kept ?? [])
        }

        private func take(inPlace: Bool) {
            let url = scratch
            guard Ink.png(strokes, to: url) else { return }
            (made, kept, editing, alt) = (url, nil, inPlace, nil)
            if !inPlace { strokes = [] }
            send()
        }

        private func letter() {
            let name = typed.trimmingCharacters(in: .whitespacesAndNewlines), url = scratch
            guard editing || rows.isEmpty, Ink.lettered(name, to: url) else { return }
            (made, kept, editing, alt) = (url, nil, false, name)
            send()
        }

        private var scratch: URL { FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString)-\(name)") }

        private func send() {
            guard let onFile, let made else { return }
            task?.cancel()
            let key = made.lastPathComponent, size = (try? made.resourceValues(forKeys: [.fileSizeKey]).fileSize).flatMap { $0.map(UInt64.init) } ?? 0
            let moved = { (state: FileRow.State) in set([FileRow(key: key, name: name, size: size, mime: "image/png", state: state)]) }
            let about = Picked(
                screen: screen, block: form, field: field.name, name: name, mime: "image/png", size: size,
                progress: { part in moved(.uploading(min(1, max(0, part)))) })
            moved(.uploading(0))
            task = Task {
                let ref = try? await onFile(made, about)
                if !Task.isCancelled { moved(ref.map(FileRow.State.done) ?? .failed) }
            }
        }
    }

    #if os(iOS)
        private struct FullPad: View {
            @Environment(\.dismiss) private var dismiss
            @Environment(\.look) private var look
            @Environment(\.verticalSizeClass) private var height
            @State private var strokes: [[CGPoint]] = []
            let label: String
            let done: ([[CGPoint]]) -> Void

            var body: some View {
                VStack(spacing: Scale.gap) {
                    HStack {
                        Button(fieldWord("cancel")) { dismiss() }.frame(minHeight: 44)
                        Text(label).ui(Scale.title, .semibold, look).lineLimit(1)
                        Spacer()
                    }
                    if height != .compact { Text(fieldWord("sideways")).ui(Scale.meta, .regular, look).foregroundStyle(look.palette.mute) }
                    SignPad(strokes: $strokes, fill: true)
                    HStack {
                        Button(fieldWord("signClear")) { strokes = [] }.disabled(strokes.isEmpty).frame(minHeight: 44)
                        Spacer()
                        Button(fieldWord("signDone")) {
                            done(strokes)
                            dismiss()
                        }
                        .buttonStyle(.borderedProminent).disabled(strokes.isEmpty).frame(minHeight: 44)
                    }
                }
                .padding().background(look.palette.background).accessibilityLabel(label)
            }
        }
    #endif
#endif
