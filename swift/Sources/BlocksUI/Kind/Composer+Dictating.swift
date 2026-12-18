import Blocks
import SwiftUI

/// What a dictation shows and sends: the field's text then the words heard, whether any word is heard yet, and the level from 0 to 1.
internal struct Dictation: Equatable {
    internal let typed: String
    internal let heard: String
    internal let level: Double

    internal init(_ on: Dictating, typed: String) {
        self.typed = typed.trimmingCharacters(in: .whitespacesAndNewlines)
        heard = (on.heard ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        level = min(1, max(0, on.level ?? 0))
    }

    internal var text: String { [typed, heard].filter { !$0.isEmpty }.joined(separator: " ") }
    internal var sends: Bool { !heard.isEmpty }
}

/// A composer's dictation in place of its pill: the words heard after the field's text up to 3 lines, a waveform at the level, Stop (Esc) and Send (Return).
internal struct DictatingBar: View {
    @Environment(\.look) private var look
    @State private var nonce = UUID().uuidString
    internal let on: Dictating
    internal let typed: String
    internal let post: (String, [String: JSONValue]) -> Void

    private var words: AttributedString {
        let d = Dictation(on, typed: typed)
        var said = AttributedString(d.typed.isEmpty ? "" : d.typed + " ")
        said.foregroundColor = look.palette.mute
        said.append(AttributedString(d.heard))
        return said
    }

    internal var body: some View {
        let d = Dictation(on, typed: typed)
        VStack(alignment: .leading, spacing: Scale.pad) {
            Text(words).ui(Scale.title, .regular, look).foregroundStyle(look.palette.foreground)
                .lineLimit(3).truncationMode(.head).frame(maxWidth: .infinity, alignment: .leading)
            HStack(spacing: Scale.pad) {
                LevelWave(level: d.level).foregroundStyle(look.palette.green)
                Button { post(on.stop, ["text": .string(d.text)]) } label: { CardButton(title: "Stop", kbd: ["Esc"]).fixedSize() }
                    .buttonStyle(.plain).accessibilityLabel("Stop and edit")
                    .modifier(Identified(id: on.stop, action: true))
                    #if !os(watchOS)
                        .keyboardShortcut(.cancelAction)
                    #endif
                Button { post(on.send, ["text": .string(d.text), "nonce": .string(nonce)]) } label: {
                    CardButton(title: "Send", primary: true, kbd: ["↩"]).fixedSize()
                }
                .buttonStyle(.plain).accessibilityLabel("Send").disabled(!d.sends)
                .modifier(Identified(id: on.send, action: true))
                #if !os(watchOS)
                    .keyboardShortcut(.defaultAction)
                #endif
            }
        }
        .padding(Scale.pad * 2).surface(look, radius: Scale.hit, floating: true)
        .accessibilityElement(children: .contain).accessibilityLabel("Dictating")
    }
}

internal struct LevelWave: View {
    internal let level: Double
    private static let shape: [Double] = [0.6, 0.8, 0.6, 1, 0.6, 0.8, 0.6]

    internal var body: some View {
        HStack(spacing: Scale.mark) {
            ForEach(Array(Self.shape.enumerated()), id: \.offset) { _, k in
                Capsule().frame(width: Scale.mark, height: Scale.icon * (0.15 + level * 0.85 * k))
            }
        }
        .frame(maxWidth: .infinity, minHeight: Scale.icon, alignment: .leading).accessibilityHidden(true)
    }
}
