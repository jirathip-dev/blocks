import Blocks
import SwiftUI

internal struct FieldsBlock: View {
    @Environment(\.look) private var look
    @Environment(\.card) private var context
    @Environment(\.behaved) private var behaved
    @Environment(\.form) private var shared
    @Environment(\.forms) private var forms
    @Environment(\.act) private var act
    @Environment(\.fileRows) private var given
    @State private var own: [String: JSONValue] = [:]
    @State private var files: [String: [FileRow]] = [:]
    internal let block: Blocks.Form

    private var uploads: Binding<[String: [FileRow]]> { given.map { .constant($0) } ?? $files }

    private var waits: String? {
        block.allFields.flatMap { uploads.wrappedValue[$0.kind.name] ?? [] }.waits
    }

    private var held: Bool {
        block.allFields.contains { f in
            guard case .tick(let t) = f else { return false }
            return t.holds(own[t.name] ?? t.start)
        }
    }

    private var live: Binding<[String: JSONValue]>? {
        guard block.submit == nil, block.autosave == nil, let action = block.action else { return nil }
        return Binding {
            own
        } set: { edits in
            let changed = edits.filter { key, value in
                guard own[key] != value else { return false }
                if case .text(let t) = block.allFields.first(where: { $0.kind.name == key }), let code = t.code, code > 0 {
                    return (value.string?.count ?? 0) == Int(code)
                }
                return true
            }
            own = edits
            if !changed.isEmpty { act(BlockAction(action: action, block: block.id, values: changed)) }
        }
    }

    private func toggleGroup(_ patch: [String: JSONValue], edits: Binding<[String: JSONValue]>) {
        if block.submit == nil, block.autosave == nil, let action = block.action {
            own.merge(patch) { $1 }
            act(BlockAction(action: action, block: block.id, values: patch))
        } else {
            var next = edits.wrappedValue
            next.merge(patch) { $1 }
            edits.wrappedValue = next
        }
    }

    @ViewBuilder internal var body: some View {
        if look.tiles != nil, context.tint == nil {
            fields.padding(14).frame(maxWidth: .infinity, alignment: .leading).surface(look)
        } else {
            fields
        }
    }

    @ViewBuilder private func rows(_ edits: Binding<[String: JSONValue]>) -> some View {
        ForEach(Array((block.fields ?? []).enumerated()), id: \.offset) { _, field in
            if !behaved.view.hidden.contains(field.kind.name) {
                if (try? JSONValue(field))?["divider"]?.bool == true { Divider() }
                FieldRow(field: field.kind, edits: edits)
            }
        }
    }

    private var fields: some View {
        let edits = live ?? (block.submit == nil && block.autosave == nil ? shared ?? $own : $own)
        return VStack(alignment: .leading, spacing: 10) {
            if block.inline == true {
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: Token.s2) { rows(edits) }
                    VStack(alignment: .leading, spacing: Token.s2) { rows(edits) }
                }
            } else {
                rows(edits)
            }
            ForEach(Array((block.groups ?? []).enumerated()), id: \.offset) { _, group in
                FieldGroupView(block: block, group: group, edits: edits) { patch in
                    toggleGroup(patch, edits: edits)
                }
            }
            if let save = block.autosave { Autosaved(save: save, values: block.fieldValues.merging(own) { $1 }) }
            if let submit = block.submit {
                let source = Source(action: submit.action, values: submit.values)
                if let waits { Text(waits).ui(Scale.count, .regular, look).foregroundStyle(look.palette.mute) }
                HStack(spacing: Token.s2) {
                    if let beside = block.beside {
                        ActButton(source: Source(beside)) {
                            CardButton(title: beside.label, tint: context.tint)
                        }
                    }
                    ActButton(source: source, values: block.fieldValues.merging(own) { $1 }.merging(uploadValues) { $1 }) {
                        CardButton(title: submit.label, primary: true, tint: context.tint)
                    }
                    .disabled(block.id.map(behaved.view.disabled.contains) == true || waits != nil || held)
                }
            }
        }
        .environment(\.uploads, uploads).environment(\.formId, block.id).environment(\.submitForm, submitForm)
        .onChange(of: edits.wrappedValue, initial: true) { _, now in publish(now) }
        .onChange(of: uploads.wrappedValue) { _, _ in publish(edits.wrappedValue) }
    }

    private var submitForm: (@MainActor ([String: JSONValue]) -> Void)? {
        guard let submit = block.submit else { return nil }
        return { extra in
            let merged = block.fieldValues.merging(own) { $1 }.merging(uploadValues) { $1 }.merging(extra) { $1 }
            let off: Bool = block.id.map { id in
                let nextState = behaved.state.merging(merged.mapValues(Lit.init)) { $1 }
                let json = (try? JSONValue(block)) ?? .null
                return Behaviour(json, state: nextState).disabled.contains(id)
            } ?? false
            guard !off, waits == nil, !held, submit.off != true else { return }
            if let sent = Source(action: submit.action, values: submit.values).sent(values: merged) { act(sent) }
        }
    }

    private var uploadValues: [String: JSONValue] {
        block.allFields.reduce(into: [String: JSONValue]()) { out, f in
            if let rows = uploads.wrappedValue[f.kind.name] { out[f.kind.name] = .array(rows.ids.map(JSONValue.string)) }
        }
    }

    private func publish(_ now: [String: JSONValue]) {
        guard let id = block.id else { return }
        forms?.values[id] = block.fieldValues.merging(now) { $1 }.merging(uploadValues) { $1 }
        if waits != nil || held { forms?.busy.insert(id) } else { forms?.busy.remove(id) }
    }
}

private struct SubmitFormKey: EnvironmentKey {
    fileprivate static var defaultValue: (@MainActor ([String: JSONValue]) -> Void)? { nil }
}

extension EnvironmentValues {
    internal var submitForm: (@MainActor ([String: JSONValue]) -> Void)? {
        get { self[SubmitFormKey.self] }
        set { self[SubmitFormKey.self] = newValue }
    }
}
