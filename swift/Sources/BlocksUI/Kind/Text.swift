import Blocks
import SwiftUI

internal struct TextBlock: View {
    @Environment(\.look) private var look
    @Environment(\.proseContext) private var proseContext
    #if os(iOS)
        @Environment(\.horizontalSizeClass) private var sizeClass
    #endif
    internal let block: Blocks.Text

    private var compactWidth: Bool {
        #if os(iOS)
            sizeClass == .compact
        #else
            false
        #endif
    }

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
        let footnote = block.style?.rawValue == "footnote" && block.rhythm == nil
        let isMarkdown = block.markdown != nil
        let metrics = isMarkdown ? look.proseMetrics(context: proseContext, rhythm: block.rhythm, compact: compactWidth) : nil
        Clocked { now in
            let text = Relative.filled(markdown, until: until, at: now)
            let view = Group {
                if let metrics, text.contains("```") {
                    fenced(text, footnote: footnote, metrics: metrics)
                } else {
                    inline(text, footnote: footnote, metrics: metrics)
                }
            }
            if let measure = metrics?.measure {
                view.frame(maxWidth: CGFloat(measure), alignment: .leading)
            } else {
                view
            }
        }
    }

    @ViewBuilder
    private func inline(_ text: String, footnote: Bool, metrics: ProseMetrics?) -> some View {
        let options = AttributedString.MarkdownParsingOptions(interpretedSyntax: .inlineOnlyPreservingWhitespace)
        let attr = (try? AttributedString(markdown: Self.linked(text), options: options)) ?? AttributedString(text)
        let size: CGFloat = footnote ? Scale.meta : metrics.map { CGFloat($0.bodySize) } ?? Scale.glyph
        let space: CGFloat = footnote ? 0 : metrics.map { CGFloat(max(0, $0.lineHeight - $0.bodySize)) } ?? 0
        Text(attr)
            .ui(size, .regular, look)
            .lineSpacing(space)
            .foregroundStyle(look.palette.tone(block.tone?.rawValue) ?? (footnote ? look.palette.mute : look.palette.foreground))
            .fixedSize(horizontal: false, vertical: true)
    }

    private func fenced(_ text: String, footnote: Bool, metrics: ProseMetrics) -> some View {
        let pieces = Self.splitFences(text).filter { piece in
            if case .text(let s) = piece { return !s.isEmpty }
            return true
        }
        return VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(pieces.enumerated()), id: \.offset) { index, piece in
                let prev: ProsePartKind? = index > 0 ? Self.pieceKind(pieces[index - 1]) : nil
                let gap = CGFloat(metrics.gapBefore(prev: prev, curr: Self.pieceKind(piece)))
                Group {
                    switch piece {
                    case .text(let s):
                        inline(s, footnote: footnote, metrics: metrics)
                    case .code(let lang, let body):
                        ProseCode(shown: body, copy: body, lang: lang, metrics: metrics, caret: nil)
                    }
                }
                .padding(.top, gap)
            }
        }
    }

    private enum Piece {
        case text(String)
        case code(String?, String)
    }

    private static func pieceKind(_ piece: Piece) -> ProsePartKind {
        switch piece {
        case .text: .para
        case .code: .code
        }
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
