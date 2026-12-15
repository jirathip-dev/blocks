import Blocks
import SwiftUI

internal struct SheetBlock: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @State private var values: [String: JSONValue] = [:]
    internal let block: Modal

    internal var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                DismissButton(block: block, changed: !values.isEmpty)
                Spacer()
                Text(block.title).ui(16, .semibold, look)
                Spacer()
                if let done = block.done {
                    DoneButton(done: done, values: block.blocks.fieldValues.merging(values) { $1 }, off: block.doneOff(behaved.state, values))
                }
            }
            ModalColumns(blocks: block.blocks, spacing: 14).environment(\.form, $values)
                .environment(\.onSurface, true)
        }
        .floating(look, pad: Token.s4)
        .interactiveDismissDisabled(block.busy == true || (block.unsaved != nil && !values.isEmpty))
    }
}

/// A modal's dismiss: sends its `close`, asks `unsaved` first once a field inside changed, and does nothing while it is `busy`.
internal struct DismissButton: View {
    @Environment(\.look) private var look
    internal let block: Modal
    internal let changed: Bool

    internal var body: some View {
        let ask = changed ? Confirmation(block.unsaved, label: nil) : nil
        ActButton(source: Source(action: block.close, confirm: ask)) {
            Text(block.cancel ?? (block.close == nil ? "" : "close")).ui(16, .regular, look).foregroundStyle(look.palette.link)
        }
        .disabled(block.busy == true)
    }
}
