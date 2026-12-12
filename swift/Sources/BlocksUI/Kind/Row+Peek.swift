import Blocks
import SwiftUI

/// A row's peek: its stack, title and value over its `peek` blocks, lifted above its menu on a long press.
internal struct PeekCard: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    internal let row: Row

    internal var body: some View {
        let palette = look.palette
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: Token.s2) {
                if let figure = row.figure, figure.avatars?.isEmpty == false { Faces(figure: figure, size: Scale.faces.head) }
                Text(row.title ?? "").ui(Scale.title, .semibold, look).foregroundStyle(palette.foreground).lineLimit(1)
                Spacer(minLength: Scale.pad)
                if let value = row.value {
                    RelativeValue { value.text(at: $0, behaved.view.values) }.ui(Scale.meta, .regular, look).foregroundStyle(palette.mute)
                }
            }
            .padding(Token.s4)
            Rectangle().fill(palette.line).frame(height: 1)
            BlockStack(blocks: row.peek ?? []).padding(Token.s4)
        }
        .frame(width: Scale.peek, alignment: .leading).background(palette.background)
    }
}

#if !os(watchOS)
    internal struct PeekMenu<Items: View>: ViewModifier {
        internal let row: Row?
        internal let items: Items

        @ViewBuilder
        internal func body(content: Content) -> some View {
            if let row, row.peek?.isEmpty == false {
                content.contextMenu { items } preview: { PeekCard(row: row) }
            } else {
                content.contextMenu { items }
            }
        }
    }
#endif

extension Row {
    internal var opened: [Act] {
        guard peek?.isEmpty == false, let tap else { return [] }
        return [Act(label: "Open \(title ?? "")".trimmingCharacters(in: .whitespaces), tap: tap)]
    }
}
