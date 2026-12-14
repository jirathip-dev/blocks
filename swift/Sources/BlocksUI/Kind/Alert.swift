import Blocks
import SwiftUI

internal struct AlertBlock: View {
    @Environment(\.look) private var look
    @Environment(\.locale) private var locale
    @Environment(\.thai) private var screenThai
    @State private var gone = false
    private let fire = Fire()
    internal let block: Blocks.Alert

    internal var body: some View {
        if !gone {
            let tone = self.tone
            HStack(alignment: .top, spacing: Token.s3) {
                Text(mark).ui(Token.fs, .bold, look).foregroundStyle(tone)
                    .frame(width: Scale.avatar, height: Scale.avatar)
                    .background(tone.opacity(look.tint(Token.wash, outline: 0)), in: look.pill)
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: Token.s2) {
                    Text(block.title).ui(Token.fs, .semibold, look).foregroundStyle(look.palette.foreground)
                        .fixedSize(horizontal: false, vertical: true)
                    if let body = block.body, !body.isEmpty {
                        Text(Self.markdown(body)).ui(Token.fs, .regular, look).foregroundStyle(look.palette.foreground)
                            .tint(look.palette.link).fixedSize(horizontal: false, vertical: true)
                    }
                    if !acts.isEmpty {
                        ViewThatFits(in: .horizontal) {
                            HStack(spacing: Token.s2) { buttons }
                            VStack(alignment: .leading, spacing: Token.s2) { buttons }
                        }
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.vertical, Scale.pad)
                if dismissible { dismiss }
            }
            .padding(.vertical, Token.s3).padding(.leading, Token.s4).padding(.trailing, dismissible ? Scale.pad : Token.s4)
            .background(look.palette.card)
            .background(tone.opacity(look.tint(Self.wash, outline: 0)))
            .clipShape(.rect(cornerRadius: look.radius(Token.s3)))
            .overlay(RoundedRectangle(cornerRadius: look.radius(Token.s3)).strokeBorder(look.palette.edge, lineWidth: 1))
            .overlay(RoundedRectangle(cornerRadius: look.radius(Token.s3)).strokeBorder(border, lineWidth: 1))
            .accessibilityElement(children: .contain)
            .onAppear {
                if block.tone == .bad { AccessibilityNotification.Announcement(block.title).post() }
            }
        }
    }

    private static let wash = 0.08

    private var acts: [Act] { Array((block.actions ?? []).prefix(3)) }

    @ViewBuilder private var buttons: some View {
        ForEach(Array(acts.enumerated()), id: \.offset) { index, item in
            ActButton(source: Source(item)) {
                CardButton(title: item.label, primary: index == 0, tint: index == 0 ? nil : look.palette.link, compact: true)
            }
            .frame(minHeight: 44).fixedSize()
        }
    }

    private var dismiss: some View {
        Button {
            if case .string(let action) = block.dismiss {
                let values: [String: JSONValue] = ["id": block.id.map(JSONValue.string) ?? .null]
                fire(Source(action: action), action: action, values: values)
            }
            gone = true
        } label: {
            Text("×").ui(Scale.title, .regular, look).foregroundStyle(look.palette.mute)
        }
        .modifier(Hit())
        .accessibilityLabel(dismissName)
    }

    private var dismissible: Bool {
        switch block.dismiss {
        case .bool(true), .string: true
        default: false
        }
    }

    private var dismissName: String {
        let thai = screenThai || locale.language.languageCode == .thai
        let word = fieldWords["dismissNamed"].map { thai ? $0.th : $0.en } ?? "Dismiss {title}"
        return word.replacingOccurrences(of: "{title}", with: block.title)
    }

    private var mark: String {
        if let icon = block.icon, !icon.trimmingCharacters(in: .whitespaces).isEmpty { return icon }
        return switch block.tone {
        case .ok: "✓"
        case .warn: "!"
        case .bad: "×"
        default: "i"
        }
    }

    private var tone: Color {
        let palette = look.palette
        return switch block.tone {
        case .ok: palette.green
        case .warn: palette.amber
        case .bad: palette.red
        default: palette.lead
        }
    }

    private var border: Color { tone.opacity(Self.rim) }

    private static let rim = 0.28

    private static func markdown(_ text: String) -> AttributedString {
        let options = AttributedString.MarkdownParsingOptions(interpretedSyntax: .inlineOnlyPreservingWhitespace)
        return (try? AttributedString(markdown: text, options: options)) ?? AttributedString(text)
    }
}
