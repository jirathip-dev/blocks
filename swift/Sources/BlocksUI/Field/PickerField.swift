import Blocks
import SwiftUI

extension PickerField: FieldKind {
    internal var start: JSONValue? { multi == true ? values.map { .array($0.map(JSONValue.string)) } : value?.json }
    internal var edit: FieldEdit { searched ? .choose(self) : .pick(options ?? []) }
}

/// A picker with a search box: typing filters its options, the arrow keys move the highlight and Return picks it; with `multi` the picked ones are chips with a remove button, with `create` the typed text is offered as new, and with `query` the typed text is sent for the host to answer with new options.
internal struct ChooseRow: View {
    private static let quiet = 250
    @Environment(\.look) private var look
    @Environment(\.behaved) private var behaved
    @Environment(\.edit) private var edit
    @Environment(\.act) private var act
    @State private var q = ""
    @State private var sent = ""
    @State private var lit = 0
    @FocusState private var typing: Bool
    internal let field: PickerField
    @Binding internal var edits: [String: JSONValue]

    private var now: JSONValue? {
        edits[field.name] ?? (behaved.set.contains(field.name) ? behaved.state[field.name]?.json : nil) ?? field.start
    }

    private var picked: [String] {
        guard field.multi == true else { return [now?.string ?? now?.number.map { FieldValue.number($0).option }].compactMap(\.self).filter { !$0.isEmpty } }
        if case .array(let all) = now { return all.compactMap(\.string) }
        return []
    }

    private var rows: [(text: String, value: String)] {
        let (hits, add) = field.shortlist(q, picked: field.multi == true ? picked : [])
        return hits.map { ($0, $0) } + (add.map { [(fieldWord("pickAdd", ["q": $0]), $0)] } ?? [])
    }

    private var changed: Bool { field.isChanged(now) }
    private var defNote: String? { field.defaultNote(now) }
    private var warn: Bool {
        changed && !((behaved.edited.contains(field.name) && behaved.view.says[field.name] != nil) || field.error != nil)
    }

    private var note: (text: String, tint: Color)? {
        let palette = look.palette
        if behaved.edited.contains(field.name), let say = behaved.view.says[field.name] { return (say, palette.red) }
        if let error = field.error { return (error, palette.red) }
        if let def = defNote { return (def, palette.amber) }
        if let was = field.was { return ("\(fieldWord("was")) \(was)", palette.lead) }
        return field.doc.map { ($0, palette.mute) }
    }

    internal var body: some View {
        let palette = look.palette
        VStack(alignment: .leading, spacing: Scale.pad) {
            FieldBadgeRow(badge: field.badge) {
                Text(field.label ?? field.name).ui(Scale.cell, .regular, look).foregroundStyle(palette.mute)
            }
            if let note { Text(note.text).ui(Scale.count, .regular, look).foregroundStyle(note.tint) }
            if field.multi == true, !picked.isEmpty { chips }
            box
            if typing || !q.isEmpty { list }
        }
        .disabled(behaved.view.disabled.contains(field.name))
        .task(id: q) {
            guard let query = field.query, q != sent else { return }
            if (try? await Task.sleep(for: .milliseconds(Self.quiet))) == nil { return }
            sent = q
            act(BlockAction(action: query, values: [field.name: .string(q)]))
        }
    }

    private var chips: some View {
        let palette = look.palette
        return ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: Scale.pad) {
                ForEach(picked, id: \.self) { x in
                    HStack(spacing: Scale.pad) {
                        Text(x).ui(Scale.meta, .regular, look).foregroundStyle(warn ? palette.amber : palette.foreground)
                        Button { set(picked.filter { $0 != x }) } label: { Image(systemName: "xmark").ui(Scale.count, .regular, look) }
                            .buttonStyle(.plain).accessibilityLabel(fieldWord("pickDrop", ["x": x]))
                    }
                    .padding(.horizontal, Scale.gap).padding(.vertical, Scale.pad)
                    .background(palette.background.opacity(Scale.blink), in: .capsule)
                    .overlay { if warn { Capsule().strokeBorder(palette.amber, lineWidth: 1) } }
                }
            }
        }
    }

    private var box: some View {
        let palette = look.palette
        let shown = field.multi == true ? nil : picked.first
        let input = SwiftUI.TextField(shown ?? fieldWord("pickFind"), text: $q)
            .ui(Scale.cell, .regular, look).accessibilityLabel(field.label ?? field.name)
            .accessibilityHint(changed ? (defNote ?? fieldWord("changed")) : "")
            .focused($typing).onSubmit(pickLit).onChange(of: q) { lit = 0 }
            .padding(Scale.gap).background(palette.background.opacity(Scale.blink), in: .rect(cornerRadius: look.radius(Scale.cell)))
            .overlay {
                if warn { RoundedRectangle(cornerRadius: look.radius(Scale.cell)).strokeBorder(palette.amber, lineWidth: 1) }
            }
        #if os(watchOS)
            return input
        #else
            return input
                .onKeyPress(.downArrow) { move(1) }
                .onKeyPress(.upArrow) { move(-1) }
                .onKeyPress(.escape) {
                    (q, typing) = ("", false)
                    return .handled
                }
        #endif
    }

    private var list: some View {
        let palette = look.palette
        let all = rows
        return VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(all.enumerated()), id: \.offset) { i, row in
                Button { choose(row.value) } label: {
                    Text(row.text).ui(Scale.cell, .regular, look).frame(maxWidth: .infinity, alignment: .leading)
                        .padding(Scale.gap).contentShape(.rect)
                }
                .buttonStyle(.plain)
                .background(i == lit ? palette.lead.opacity(Scale.tick) : .clear, in: .rect(cornerRadius: look.radius(Scale.cell)))
                .accessibilityAddTraits(i == lit ? .isSelected : [])
            }
            if all.isEmpty { Text(fieldWord("none")).ui(Scale.meta, .regular, look).foregroundStyle(palette.mute).padding(Scale.gap) }
        }
    }

    #if !os(watchOS)
        private func move(_ by: Int) -> KeyPress.Result {
            let n = rows.count
            guard n > 0 else { return .ignored }
            lit = (lit + by + n) % n
            return .handled
        }
    #endif

    private func pickLit() {
        let all = rows
        guard all.indices.contains(lit) else { return }
        choose(all[lit].value)
    }

    private func choose(_ o: String) {
        q = ""
        if field.multi == true {
            set(picked.contains(o) ? picked : picked + [o])
        } else {
            typing = false
            edits[field.name] = .string(o)
            edit([field.name: Lit(.string(o))])
        }
    }

    private func set(_ all: [String]) {
        let v = JSONValue.array(all.map(JSONValue.string))
        edits[field.name] = v
        edit([field.name: Behaviour.lit(.null, v)])
    }
}
