import Blocks
import SwiftUI

extension TickField: FieldKind {
    internal var start: JSONValue? { on == true ? value?.json ?? .string("") : .bool(false) }
    internal var edit: FieldEdit { .tick(self) }

    /// Whether the row holds its form's submit at `v`: ticked, with an `error`, its amount still the one the error is about.
    internal func holds(_ v: JSONValue?) -> Bool {
        error != nil && v?.bool != false && (v?.string ?? "") == (value?.json.string ?? "")
    }
}

internal struct TickRow: View {
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.edit) private var edit
    internal let field: TickField
    @Binding internal var edits: [String: JSONValue]

    private var now: JSONValue? {
        edits[field.name] ?? (behaved.set.contains(field.name) ? behaved.state[field.name]?.json : nil) ?? field.start
    }

    private var note: (text: String, tint: Color)? {
        let palette = look.palette
        if let error = field.error { return (error, palette.red) }
        if let def = field.defaultNote(now) { return (def, palette.amber) }
        if let was = field.was { return ("\(fieldWords["was"]?.en ?? "was") \(was)", palette.lead) }
        return field.doc.map { ($0, palette.mute) }
    }

    internal var body: some View {
        let palette = look.palette
        let on = now?.bool != false
        let warn = field.isChanged(now) && field.error == nil
        let typed = Binding { on ? now?.string ?? "" : field.value?.json.string ?? "" } set: { set(.string($0)) }
        HStack(alignment: .top, spacing: Scale.gap) {
            Button { set(on ? .bool(false) : field.value?.json ?? .string("")) } label: {
                Image(systemName: on ? "checkmark.square.fill" : "square").foregroundStyle(warn ? palette.amber : palette.lead)
            }
            .buttonStyle(.plain).accessibilityLabel(field.label ?? field.name).accessibilityAddTraits(on ? .isSelected : [])
            VStack(alignment: .leading, spacing: Scale.pad) {
                FieldBadgeRow(badge: field.badge) {
                    Text(field.label ?? field.name).ui(Scale.cell, .regular, look).foregroundStyle(palette.foreground)
                }
                if let sub = field.sub { Text(sub).ui(Scale.count, .regular, look).foregroundStyle(palette.mute) }
            }
            Spacer(minLength: 0)
            VStack(alignment: .trailing, spacing: Scale.pad) {
                amount(typed).disabled(!on).foregroundStyle(on ? (warn ? palette.amber : palette.foreground) : palette.mute)
                if let note { Text(note.text).ui(Scale.count, .regular, look).foregroundStyle(note.tint).multilineTextAlignment(.trailing) }
            }
            .frame(width: Scale.strip, alignment: .trailing)
        }
        .disabled(behaved.view.disabled.contains(field.name))
    }

    private func amount(_ typed: Binding<String>) -> some View {
        let box = SwiftUI.TextField(field.placeholder ?? "", text: typed).ui(Scale.cell, .regular, look)
            .multilineTextAlignment(.trailing).accessibilityLabel(field.label ?? field.name)
        #if os(iOS)
            return box.keyboardType(field.keyboard == .number ? .decimalPad : .default)
        #else
            return box
        #endif
    }

    private func set(_ v: JSONValue) {
        edits[field.name] = v
        edit([field.name: Lit(v)])
    }
}
