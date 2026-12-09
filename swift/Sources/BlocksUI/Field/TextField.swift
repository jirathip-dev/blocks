import Blocks
import SwiftUI

extension Blocks.TextField: FieldKind {
    internal var start: JSONValue? { value?.json }
    internal var edit: FieldEdit { lines == nil ? .type(secure: false, hint: placeholder, number: keyboard == .number) : .lines(self) }

    internal func shown(_ value: JSONValue?, edited: Bool) -> String {
        value?.string ?? value?.number?.formatted() ?? placeholder ?? ""
    }
}

/// A box of several lines typed in place: Return adds a line, it grows with its text to twice its `lines` then scrolls, and with `max` it takes no more and counts under the box.
internal struct LinesRow: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.edit) private var edit
    @State private var text: String
    internal let field: Blocks.TextField
    @Binding internal var edits: [String: JSONValue]

    internal init(field: Blocks.TextField, edits: Binding<[String: JSONValue]>) {
        self.field = field
        _edits = edits
        _text = State(initialValue: edits.wrappedValue[field.name]?.string ?? field.value?.json.string ?? "")
    }

    private var note: (text: String, tint: Color)? {
        let palette = look.palette
        if behaved.edited.contains(field.name), let say = behaved.view.says[field.name] { return (say, palette.red) }
        if let error = field.error { return (error, palette.red) }
        if let was = field.was { return ("\(fieldWords["was"]?.en ?? "was") \(was)", palette.lead) }
        return field.doc.map { ($0, palette.mute) }
    }

    internal var body: some View {
        let palette = look.palette
        let lines = Int(Swift.max(1, field.lines ?? 1))
        VStack(alignment: .leading, spacing: Scale.pad) {
            Text(field.label ?? field.name).ui(Scale.cell, .regular, look).foregroundStyle(palette.mute)
            if let note { Text(note.text).ui(Scale.count, .regular, look).foregroundStyle(note.tint) }
            SwiftUI.TextField(field.placeholder ?? "", text: $text, axis: .vertical)
                .lineLimit(lines...(lines * 2)).ui(Scale.cell, .regular, look).accessibilityLabel(field.label ?? field.name)
                .padding(Scale.gap).background(palette.background.opacity(Scale.blink), in: .rect(cornerRadius: look.radius(Scale.cell)))
            if let max = field.max {
                Text("\(text.utf16.count)/\(max)").ui(Scale.count, .regular, look).foregroundStyle(palette.mute)
                    .frame(maxWidth: .infinity, alignment: .trailing)
            }
        }
        .disabled(behaved.view.disabled.contains(field.name))
        .onChange(of: text) { _, typed in commit(typed) }
    }

    private func commit(_ typed: String) {
        var kept = typed
        if let max = field.max { while kept.utf16.count > Int(max) { kept.removeLast() } }
        if kept != typed { text = kept }
        edits[field.name] = .string(kept)
        edit([field.name: .string(kept)])
    }
}
