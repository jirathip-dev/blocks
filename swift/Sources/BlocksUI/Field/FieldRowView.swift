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
        case .affixedText(let f): AffixedTextRow(field: f, edits: $edits)
        case .affixedSecret(let f): AffixedSecretRow(field: f, edits: $edits)
        case .lines(let f): LinesRow(field: f, edits: $edits)
        case .money(let f): MoneyRow(field: f, edits: $edits)
        case .code(let f): CodeRow(field: f, edits: $edits)
        case .choose(let f): ChooseRow(field: f, edits: $edits)
        case .tick(let f): TickRow(field: f, edits: $edits)
        case .date(let f): DateRow(field: f, edits: $edits)
        case .time(let f): TimeFieldRow(field: f, edits: $edits)
        case .number(let f): NumberRow(field: f, edits: $edits)
        case .cascade(let f): CascadeRow(field: f, edits: $edits)
        default:
            if let f = field as? ColourField { ColourRow(field: f, edits: $edits) } else { row }
        }
    }

    private var row: some View {
        let palette = look.palette
        let held = copyable
        let off = behaved.view.disabled.contains(name)
        let changed = field.isChanged(value)
        let def = field.defaultNote(value)
        let hasError = (behaved.edited.contains(name) && behaved.view.says[name] != nil) || field.error != nil
        let warn = changed && !hasError
        let hint = changed ? (def ?? fieldWord("changed")) : ""
        let title = HStack(spacing: Scale.gap) {
            Text(field.label ?? name).ui(14, .regular, look).foregroundStyle(palette.mute)
            if field is ToggleField, changed { ChangedDot() }
        }
        let shown = revealed ? held ?? "" : field.shown(value, edited: edits[name] != nil)
        let valueText = Text(shown).ui(14, .regular, look).foregroundStyle(warn ? palette.amber : palette.foreground)
        let check = Image(systemName: value?.bool == true ? "checkmark.square.fill" : "square")
            .foregroundStyle(warn ? palette.amber : palette.lead)
        return HStack(spacing: Scale.gap) {
            if let badge = field.badge, badge.popover != nil {
                HStack {
                    if tick {
                        Button(action: tap) { check }
                            .buttonStyle(.plain).disabled(off)
                            .accessibilityLabel(field.label ?? name)
                            .accessibilityHint(hint)
                            .accessibilityAddTraits(value?.bool == true ? .isSelected : [])
                    }
                    stack {
                        FieldBadgeRow(badge: badge) {
                            if tick { title } else { Button(action: tap) { title }.buttonStyle(.plain).disabled(off) }
                        }
                    }
                    Spacer()
                    if !tick {
                        Button(action: tap) { valueText }
                            .buttonStyle(.plain).disabled(off)
                            .accessibilityLabel(shown.isEmpty ? (field.label ?? name) : "\(field.label ?? name), \(shown)")
                            .accessibilityHint(hint)
                    }
                }
            } else {
                Button(action: tap) {
                    HStack {
                        if tick { check }
                        stack { FieldBadgeRow(badge: field.badge) { title } }
                        Spacer()
                        if !tick { valueText }
                    }
                    .contentShape(.rect)
                }
                .buttonStyle(.plain).disabled(off).accessibilityHint(hint)
            }
            if let held { FieldCopy(value: held, reveal: field is SecretField ? $revealed : nil) }
        }
        .padding(.horizontal, 12).frame(minHeight: 38).padding(.vertical, note == nil ? 0 : 4)
        .background(palette.background.opacity(0.5), in: .rect(cornerRadius: look.radius(10)))
        .overlay {
            if focus == name {
                RoundedRectangle(cornerRadius: look.radius(10)).strokeBorder(palette.lead, lineWidth: 2)
            } else if warn {
                RoundedRectangle(cornerRadius: look.radius(Scale.meta)).strokeBorder(palette.amber, lineWidth: 1)
            }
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

    private func stack<Header: View>(@ViewBuilder header: () -> Header) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            header()
            if let note { Text(note.text).ui(11, .regular, look).foregroundStyle(note.tint) }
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
        if let def = field.defaultNote(value) { return (def, palette.amber) }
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

internal struct FieldBadgeRow<Title: View>: View {
    internal let badge: Blocks.Label?
    @ViewBuilder internal let title: () -> Title

    internal var body: some View {
        if let badge {
            ViewThatFits(in: .horizontal) {
                HStack(spacing: Token.s2) {
                    title()
                    Pill(badge: badge)
                }
                .fixedSize(horizontal: true, vertical: false)
                VStack(alignment: .leading, spacing: Scale.pad) {
                    title()
                    Pill(badge: badge)
                }
            }
        } else {
            title()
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
