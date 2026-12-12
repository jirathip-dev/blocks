import Blocks
import SwiftUI

internal struct FieldRow: View {
    @Environment(\.look) private var look
    @Environment(\.focus) private var focus
    @Environment(\.behaved) private var behaved
    @Environment(\.edit) private var edit
    @State private var editing = false
    @State private var draft = ""
    @State private var revealed = false
    internal let field: any FieldKind
    @Binding internal var edits: [String: JSONValue]

    private var name: String { field.name }
    private var value: JSONValue? {
        edits[name] ?? (behaved.set.contains(name) ? behaved.state[name]?.json : nil) ?? field.start
    }

    private var options: [String]? {
        if case .pick(let all) = field.edit { all } else { nil }
    }

    @ViewBuilder internal var body: some View {
        switch field.edit {
        case .slide(let f): SliderRow(field: f, edits: $edits)
        #if !os(watchOS)
            case .files(let f): UploadRow(field: f)
            case .scan(let f): ScanRow(field: f)
            case .sign(let f): SignatureRow(field: f)
        #endif
        case .search(let f): SearchRow(field: f, edits: $edits)
        case .lines(let f): LinesRow(field: f, edits: $edits)
        case .money(let f): MoneyRow(field: f, edits: $edits)
        case .choose(let f): ChooseRow(field: f, edits: $edits)
        case .tick(let f): TickRow(field: f, edits: $edits)
        case .date(let f): DateRow(field: f, edits: $edits)
        default:
            if let f = field as? ColourField { ColourRow(field: f, edits: $edits) } else { row }
        }
    }

    private var row: some View {
        let palette = look.palette
        let held = copyable
        return HStack(spacing: Scale.gap) {
            Button(action: tap) {
                HStack {
                    if tick { Image(systemName: value?.bool == true ? "checkmark.square.fill" : "square").foregroundStyle(palette.lead) }
                    VStack(alignment: .leading, spacing: 2) {
                        Text(field.label ?? name).ui(14, .regular, look).foregroundStyle(palette.mute)
                        if let note { Text(note.text).ui(11, .regular, look).foregroundStyle(note.tint) }
                    }
                    Spacer()
                    if !tick { Text(revealed ? held ?? "" : field.shown(value, edited: edits[name] != nil)).ui(14, .regular, look) }
                }
                .contentShape(.rect)
            }
            .buttonStyle(.plain).disabled(behaved.view.disabled.contains(name))
            if let held { FieldCopy(value: held, reveal: field is SecretField ? $revealed : nil) }
        }
        .padding(.horizontal, 12).frame(minHeight: 38).padding(.vertical, note == nil ? 0 : 4)
        .background(palette.background.opacity(0.5), in: .rect(cornerRadius: look.radius(10)))
        .overlay {
            if focus == name { RoundedRectangle(cornerRadius: look.radius(10)).strokeBorder(palette.lead, lineWidth: 2) }
        }
        .id(name)
        .alert(field.label ?? name, isPresented: typing) { editor }
        .confirmationDialog(field.label ?? name, isPresented: picking) {
            ForEach(options ?? [], id: \.self) { option in
                Button(option) { set(.string(option)) }
            }
            if (field as? PickerField)?.clear == true { Button(fieldWord("clear"), role: .destructive) { set(.string("")) } }
        }
    }

    private var copyable: String? {
        guard edits[name] == nil, Clipboard.can else { return nil }
        let held: String? =
            switch field {
            case let f as SecretField where f.set == true && f.reveal == true: f.value
            case let f as Blocks.TextField where f.enabled == .lit(.bool(false)): value?.string
            default: nil
            }
        return held?.isEmpty == false ? held : nil
    }

    private var tick: Bool { (field as? ToggleField)?.as == .check }

    private var note: (text: String, tint: Color)? {
        let palette = look.palette
        if behaved.edited.contains(name), let say = behaved.view.says[name] { return (say, palette.red) }
        if let error = field.error { return (error, palette.red) }
        if let was = field.was { return ("\(fieldWords["was"]?.en ?? "was") \(was)", palette.lead) }
        return field.doc.map { ($0, palette.mute) }
    }

    private var typing: Binding<Bool> {
        Binding(get: { editing && options == nil }, set: { editing = $0 })
    }

    private var picking: Binding<Bool> {
        Binding(get: { editing && options != nil }, set: { editing = $0 })
    }

    @ViewBuilder private var editor: some View {
        if case .type(secure: true, _, _) = field.edit {
            SecureField(name, text: $draft)
        } else if case .type(_, let hint, _) = field.edit {
            SwiftUI.TextField(hint ?? name, text: $draft)
        }
        Button("OK") { set(.string(draft)) }
        Button("Cancel", role: .cancel) {}
    }

    private func set(_ v: JSONValue) {
        edits[name] = v
        edit([name: Lit(v)])
    }

    private func tap() {
        switch field.edit {
        case .flip: set(.bool(value?.bool != true))
        case .type(secure: true, _, _): (draft, editing) = ("", true)
        default: (draft, editing) = (value?.string ?? "", true)
        }
    }
}

/// A locked or set field's buttons inside its trailing edge: a secret's reveal, and a copy that says "Copied" for a moment.
internal struct FieldCopy: View {
    @Environment(\.look) private var look
    @State private var copied = false
    internal let value: String
    internal let reveal: Binding<Bool>?

    internal var body: some View {
        HStack(spacing: Scale.gap) {
            if let reveal {
                Button {
                    reveal.wrappedValue.toggle()
                } label: {
                    Image(systemName: reveal.wrappedValue ? "eye.slash" : "eye")
                }
                .accessibilityLabel(fieldWord(reveal.wrappedValue ? "conceal" : "reveal"))
            }
            Button {
                Clipboard.copy(value)
                copied = true
                Task {
                    try? await Task.sleep(for: .seconds(Scale.copied))
                    copied = false
                }
            } label: {
                if copied { Text(fieldWord("copied")).ui(Scale.count, .regular, look) } else { Image(systemName: "doc.on.doc") }
            }
            .accessibilityLabel(fieldWord(copied ? "copied" : "copy"))
        }
        .buttonStyle(.plain).foregroundStyle(look.palette.mute)
    }
}
