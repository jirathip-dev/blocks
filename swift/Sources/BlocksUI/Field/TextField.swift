import Blocks
import SwiftUI

extension Blocks.TextField: FieldKind {
    internal var start: JSONValue? { value?.json }
    internal var edit: FieldEdit {
        if currency != nil { return .money(self) }
        return lines == nil ? .type(secure: false, hint: placeholder, number: keyboard == .number) : .lines(self)
    }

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
        if let def = field.defaultNote(.string(text)) { return (def, palette.amber) }
        if let was = field.was { return ("\(fieldWords["was"]?.en ?? "was") \(was)", palette.lead) }
        return field.doc.map { ($0, palette.mute) }
    }

    internal var body: some View {
        let palette = look.palette
        let lines = Int(Swift.max(1, field.lines ?? 1))
        let changed = field.isChanged(.string(text))
        let def = field.defaultNote(.string(text))
        let hasError = (behaved.edited.contains(field.name) && behaved.view.says[field.name] != nil) || field.error != nil
        let warn = changed && !hasError
        VStack(alignment: .leading, spacing: Scale.pad) {
            FieldBadgeRow(badge: field.badge) {
                Text(field.label ?? field.name).ui(Scale.cell, .regular, look).foregroundStyle(palette.mute)
            }
            if let note { Text(note.text).ui(Scale.count, .regular, look).foregroundStyle(note.tint) }
            SwiftUI.TextField(field.placeholder ?? "", text: $text, axis: .vertical)
                .lineLimit(lines...(lines * 2)).ui(Scale.cell, .regular, look).accessibilityLabel(field.label ?? field.name)
                .accessibilityHint(changed ? (def ?? fieldWord("changed")) : "")
                .foregroundStyle(warn ? palette.amber : palette.foreground)
                .padding(Scale.gap).background(palette.background.opacity(Scale.blink), in: .rect(cornerRadius: look.radius(Scale.cell)))
                .overlay {
                    if warn { RoundedRectangle(cornerRadius: look.radius(Scale.cell)).strokeBorder(palette.amber, lineWidth: 1) }
                }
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

/// A currency amount typed in place: the code before it, the digits grouped in threes as they are typed, the raw number sent.
internal struct MoneyRow: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.edit) private var edit
    @State private var text: String
    internal let field: Blocks.TextField
    @Binding internal var edits: [String: JSONValue]

    internal init(field: Blocks.TextField, edits: Binding<[String: JSONValue]>) {
        self.field = field
        _edits = edits
        let start = edits.wrappedValue[field.name] ?? field.value?.json
        _text = State(initialValue: Blocks.TextField.grouped(start?.string ?? start?.number.map { FieldValue.number($0).option } ?? ""))
    }

    private var now: JSONValue {
        Blocks.TextField.ungrouped(text).map(JSONValue.number) ?? .string(text)
    }

    private var note: (text: String, tint: Color)? {
        let palette = look.palette
        if behaved.edited.contains(field.name), let say = behaved.view.says[field.name] { return (say, palette.red) }
        if let error = field.error { return (error, palette.red) }
        if let def = field.defaultNote(now) { return (def, palette.amber) }
        if let was = field.was { return ("\(fieldWord("was")) \(was)", palette.lead) }
        return field.doc.map { ($0, palette.mute) }
    }

    internal var body: some View {
        let palette = look.palette
        let changed = field.isChanged(now)
        let def = field.defaultNote(now)
        let hasError = (behaved.edited.contains(field.name) && behaved.view.says[field.name] != nil) || field.error != nil
        let warn = changed && !hasError
        VStack(alignment: .leading, spacing: Scale.pad) {
            FieldBadgeRow(badge: field.badge) {
                Text(field.label ?? field.name).ui(Scale.cell, .regular, look).foregroundStyle(palette.mute)
            }
            if let note { Text(note.text).ui(Scale.count, .regular, look).foregroundStyle(note.tint) }
            HStack(spacing: Scale.gap) {
                Text(field.currency ?? "").ui(Scale.cell, .regular, look).foregroundStyle(palette.mute).accessibilityHidden(true)
                let input = SwiftUI.TextField(field.placeholder ?? "", text: $text)
                    .ui(Scale.cell, .regular, look).monospacedDigit().accessibilityLabel(field.label ?? field.name)
                    .accessibilityHint(changed ? (def ?? fieldWord("changed")) : "")
                    .foregroundStyle(warn ? palette.amber : palette.foreground)
                #if os(iOS)
                    input.keyboardType(.decimalPad)
                #else
                    input
                #endif
            }
            .padding(Scale.gap).background(palette.background.opacity(Scale.blink), in: .rect(cornerRadius: look.radius(Scale.cell)))
            .overlay {
                if warn { RoundedRectangle(cornerRadius: look.radius(Scale.cell)).strokeBorder(palette.amber, lineWidth: 1) }
            }
        }
        .disabled(behaved.view.disabled.contains(field.name))
        .onChange(of: text) { _, typed in commit(typed) }
    }

    private func commit(_ typed: String) {
        let shown = Blocks.TextField.grouped(typed)
        if shown != typed { text = shown }
        let v = Blocks.TextField.ungrouped(shown).map(JSONValue.number) ?? .null
        edits[field.name] = v
        edit([field.name: Lit(v)])
    }
}
