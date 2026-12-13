import Blocks
import SwiftUI

internal struct TextBlock: View {
    @Environment(\.look) private var look
    internal let block: Blocks.Text

    internal var body: some View {
        if block.parts != nil {
            ProseBlock(block: block)
        } else {
            line
        }
    }

    @ViewBuilder private var line: some View {
        let markdown = block.markdown ?? block.text ?? ""
        let until = block.until?.date
        let footnote = block.style?.rawValue == "footnote"
        Clocked { now in
            let text = Relative.filled(markdown, until: until, at: now)
            if block.markdown != nil, text.contains("```") {
                fenced(text, footnote: footnote)
            } else {
                inline(text, footnote: footnote)
            }
        }
    }

    private func inline(_ text: String, footnote: Bool) -> some View {
        let options = AttributedString.MarkdownParsingOptions(interpretedSyntax: .inlineOnlyPreservingWhitespace)
        return Text((try? AttributedString(markdown: Self.linked(text), options: options)) ?? AttributedString(text))
            .ui(footnote ? Scale.meta : Scale.glyph, .regular, look)
            .foregroundStyle(look.palette.tone(block.tone?.rawValue) ?? (footnote ? look.palette.mute : look.palette.foreground))
            .fixedSize(horizontal: false, vertical: true)
    }

    private func fenced(_ text: String, footnote: Bool) -> some View {
        let pieces = Self.splitFences(text)
        return VStack(alignment: .leading, spacing: Token.s2) {
            ForEach(Array(pieces.enumerated()), id: \.offset) { _, piece in
                switch piece {
                case .text(let s):
                    if !s.isEmpty { inline(s, footnote: footnote) }
                case .code(let lang, let body):
                    ProseCode(shown: body, copy: body, lang: lang, caret: nil)
                }
            }
        }
    }

    private enum Piece {
        case text(String)
        case code(String?, String)
    }

    private static func splitFences(_ text: String) -> [Piece] {
        let parts = text.components(separatedBy: "```")
        return parts.enumerated().map { index, part in
            if index % 2 == 1 {
                let (lang, body) = Self.parseFence(part)
                return .code(lang.isEmpty ? nil : lang, body)
            }
            var plain = index > 0 && part.hasPrefix("\n") ? String(part.dropFirst()) : part
            if index < parts.count - 1, plain.hasSuffix("\n") { plain.removeLast() }
            return .text(plain)
        }
    }

    private static func parseFence(_ part: String) -> (String, String) {
        let lang: String
        let rest: Substring
        if let nl = part.firstIndex(of: "\n") {
            let head = part[..<nl]
            let valid = !head.isEmpty && head.utf8.allSatisfy {
                ($0 >= 48 && $0 <= 57) || ($0 >= 65 && $0 <= 90) || ($0 >= 97 && $0 <= 122) || $0 == 95 || $0 == 43 || $0 == 45
            }
            if valid {
                lang = String(head)
                rest = part[part.index(after: nl)...]
            } else {
                lang = ""
                rest = part.hasPrefix("\n") ? part.dropFirst() : part[...]
            }
        } else {
            lang = ""
            rest = part[...]
        }
        return (lang, rest.hasSuffix("\n") ? String(rest.dropLast()) : String(rest))
    }

    private static func linked(_ text: String) -> String {
        text.replacing(/\[[^\]]+\]\([^)\s]+\)|<[^>\s]+>|`[^`]*`|(https?:\/\/[^\s<]*[^\s<.,;:!?)])/) { match in
            match.output.1.map { "<\($0)>" } ?? String(match.output.0)
        }
    }
}
