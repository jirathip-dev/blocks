import Blocks
import SwiftUI

internal func affixAccessibilityHint(prefix: Affix?, suffix: Affix?) -> String {
    [prefix?.textPart, suffix?.textPart, prefix?.kbdPart.map(Kbd.ariaLabel), suffix?.kbdPart.map(Kbd.ariaLabel)]
        .compactMap { $0 }
        .joined(separator: ", ")
}

internal struct AffixedTextRow: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.edit) private var edit
    @FocusState private var focused: Bool
    @State private var text: String
    internal let field: Blocks.TextField
    @Binding internal var edits: [String: JSONValue]

    internal init(field: Blocks.TextField, edits: Binding<[String: JSONValue]>) {
        self.field = field
        _edits = edits
        let start = edits.wrappedValue[field.name] ?? field.value?.json
        _text = State(initialValue: start?.string ?? start?.number.map { FieldValue.number($0).option } ?? "")
    }

    private var note: (text: String, tint: Color)? {
        let palette = look.palette
        if behaved.edited.contains(field.name), let say = behaved.view.says[field.name] { return (say, palette.red) }
        if let error = field.error { return (error, palette.red) }
        if let def = field.defaultNote(.string(text)) { return (def, palette.amber) }
        if let was = field.was { return ("\(fieldWord("was")) \(was)", palette.lead) }
        return field.doc.map { ($0, palette.mute) }
    }

    internal var body: some View {
        let palette = look.palette
        let locked = field.enabled == .lit(.bool(false))
        let off = behaved.view.disabled.contains(field.name)
        let changed = field.isChanged(.string(text))
        let def = field.defaultNote(.string(text))
        let hasError = (behaved.edited.contains(field.name) && behaved.view.says[field.name] != nil) || field.error != nil
        let warn = changed && !hasError
        let stroke = focused ? palette.lead : hasError ? palette.red : warn ? palette.amber : palette.edge
        let affixHint = affixAccessibilityHint(prefix: field.prefix, suffix: field.suffix)
        let hint = [affixHint, changed ? (def ?? fieldWord("changed")) : ""].filter { !$0.isEmpty }.joined(separator: ", ")
        VStack(alignment: .leading, spacing: Scale.pad) {
            FieldBadgeRow(badge: field.badge) {
                Text(field.label ?? field.name).ui(Scale.cell, .regular, look).foregroundStyle(palette.mute)
            }
            if let note { Text(note.text).ui(Scale.count, .regular, look).foregroundStyle(note.tint) }
            HStack(spacing: Scale.gap) {
                if let prefix = field.prefix { AffixView(affix: prefix) }
                let input = SwiftUI.TextField(field.placeholder ?? "", text: $text)
                    .textFieldStyle(.plain)
                    .focused($focused)
                    .ui(Scale.cell, .regular, look)
                    .foregroundStyle(warn ? palette.amber : palette.foreground)
                    .accessibilityLabel(field.label ?? field.name)
                    .accessibilityHint(hint)
                    .disabled(off)
                #if os(iOS)
                    input.keyboardType(field.keyboard == .number ? .decimalPad : .default)
                #else
                    input
                #endif
                if let suffix = field.suffix { AffixView(affix: suffix) }
                if locked, Clipboard.can, !text.isEmpty {
                    FieldCopy(value: text, reveal: nil)
                }
            }
            .padding(.horizontal, Token.s2).frame(minHeight: 44)
            .background(palette.card, in: .rect(cornerRadius: look.radius(Scale.cell)))
            .overlay {
                RoundedRectangle(cornerRadius: look.radius(Scale.cell))
                    .strokeBorder(stroke, lineWidth: focused ? Token.ring : 1)
            }
        }
        .onChange(of: text) { _, typed in
            edits[field.name] = .string(typed)
            edit([field.name: .string(typed)])
        }
    }
}

internal struct AffixedSecretRow: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.edit) private var edit
    @FocusState private var focused: Bool
    @State private var text: String
    @State private var revealed = false
    internal let field: SecretField
    @Binding internal var edits: [String: JSONValue]

    internal static func initialText(for field: SecretField, edits: [String: JSONValue]) -> String {
        if let edited = edits[field.name]?.string { return edited }
        if field.set == true, field.reveal == true, let stored = field.value { return stored }
        return ""
    }

    internal init(field: SecretField, edits: Binding<[String: JSONValue]>) {
        self.field = field
        _edits = edits
        _text = State(initialValue: Self.initialText(for: field, edits: edits.wrappedValue))
    }

    private var note: (text: String, tint: Color)? {
        let palette = look.palette
        if behaved.edited.contains(field.name), let say = behaved.view.says[field.name] { return (say, palette.red) }
        if let error = field.error { return (error, palette.red) }
        if let def = field.defaultNote(edits[field.name]) { return (def, palette.amber) }
        if let was = field.was { return ("\(fieldWord("was")) \(was)", palette.lead) }
        return field.doc.map { ($0, palette.mute) }
    }

    private var copyable: String? {
        guard edits[field.name] == nil, Clipboard.can, field.set == true, field.reveal == true else { return nil }
        return field.value?.isEmpty == false ? field.value : nil
    }

    internal var body: some View {
        let palette = look.palette
        let off = behaved.view.disabled.contains(field.name)
        let current = edits[field.name]
        let changed = field.isChanged(current)
        let def = field.defaultNote(current)
        let hasError = (behaved.edited.contains(field.name) && behaved.view.says[field.name] != nil) || field.error != nil
        let warn = changed && !hasError
        let stroke = focused ? palette.lead : hasError ? palette.red : warn ? palette.amber : palette.edge
        let held = copyable
        let placeholder = field.set == true ? "••••••••" : (field.label ?? field.name)
        let affixHint = affixAccessibilityHint(prefix: field.prefix, suffix: field.suffix)
        let hint = [affixHint, changed ? (def ?? fieldWord("changed")) : ""].filter { !$0.isEmpty }.joined(separator: ", ")
        VStack(alignment: .leading, spacing: Scale.pad) {
            FieldBadgeRow(badge: field.badge) {
                Text(field.label ?? field.name).ui(Scale.cell, .regular, look).foregroundStyle(palette.mute)
            }
            if let note { Text(note.text).ui(Scale.count, .regular, look).foregroundStyle(note.tint) }
            HStack(spacing: Scale.gap) {
                if let prefix = field.prefix { AffixView(affix: prefix) }
                Group {
                    if revealed {
                        SwiftUI.TextField(placeholder, text: $text).textFieldStyle(.plain)
                    } else {
                        SecureField(placeholder, text: $text).textFieldStyle(.plain)
                    }
                }
                .focused($focused)
                .ui(Scale.cell, .regular, look)
                .foregroundStyle(warn ? palette.amber : palette.foreground)
                .accessibilityLabel(field.label ?? field.name)
                .accessibilityHint(hint)
                .disabled(off)
                if let suffix = field.suffix { AffixView(affix: suffix) }
                if let held {
                    FieldCopy(value: held, reveal: $revealed)
                }
            }
            .padding(.horizontal, Token.s2).frame(minHeight: 44)
            .background(palette.card, in: .rect(cornerRadius: look.radius(Scale.cell)))
            .overlay {
                RoundedRectangle(cornerRadius: look.radius(Scale.cell))
                    .strokeBorder(stroke, lineWidth: focused ? Token.ring : 1)
            }
        }
        .onChange(of: text) { _, typed in
            edits[field.name] = .string(typed)
            edit([field.name: .string(typed)])
        }
    }
}
