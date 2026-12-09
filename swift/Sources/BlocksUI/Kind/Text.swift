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
            let options = AttributedString.MarkdownParsingOptions(interpretedSyntax: .inlineOnlyPreservingWhitespace)
            Text((try? AttributedString(markdown: Self.linked(text), options: options)) ?? AttributedString(text))
                .ui(footnote ? 12 : 16, .regular, look).foregroundStyle(look.palette.tone(block.tone?.rawValue) ?? (footnote ? look.palette.mute : look.palette.foreground))
                .fixedSize(horizontal: false, vertical: true)
        }
    }

    private static func linked(_ text: String) -> String {
        text.replacing(/\[[^\]]+\]\([^)\s]+\)|<[^>\s]+>|`[^`]*`|(https?:\/\/[^\s<]*[^\s<.,;:!?)])/) { match in
            match.output.1.map { "<\($0)>" } ?? String(match.output.0)
        }
    }
}
